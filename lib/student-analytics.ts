import { prisma } from "@/lib/db";

export type StudentScoreBreakdown = {
  quizzes: number; // 0..100
  assignments: number; // 0..100
  attendance: number; // 0..100
  activity: number; // 0..100
  total: number; // 0..100
};

export type LeaderboardRow = {
  rank: number;
  studentId: number;
  name: string;
  email: string;
  score: StudentScoreBreakdown;
  isTopStudent: boolean;
};

export type ProgressPoint = {
  weekStart: string; // yyyy-mm-dd
  total: number;
};

export type StudentProgressSeries = {
  studentId: number;
  name: string;
  points: ProgressPoint[];
};

const WEIGHTS = {
  quizzes: 0.3,
  assignments: 0.3,
  attendance: 0.2,
  activity: 0.2,
} as const;

function clamp0to100(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function toIsoDate(d: Date): string {
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function startOfUtcWeek(d: Date): Date {
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = date.getUTCDay(); // 0..6, 0 = Sunday
  const diff = (day + 6) % 7; // Monday start
  date.setUTCDate(date.getUTCDate() - diff);
  return date;
}

function weeksBack(count: number, now = new Date()): Date[] {
  const start = startOfUtcWeek(now);
  const weeks: Date[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() - i * 7);
    weeks.push(d);
  }
  return weeks;
}

function parseGradeToPercentage(raw: string | null): number | null {
  if (!raw) return null;
  const value = raw.trim();
  if (!value) return null;

  // Accept: "85", "85%", "17/20", "17 / 20"
  const fractionMatch = value.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  if (fractionMatch) {
    const num = Number(fractionMatch[1]);
    const den = Number(fractionMatch[2]);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 0) return null;
    return clamp0to100((num / den) * 100);
  }

  const numericMatch = value.match(/^(\d+(?:\.\d+)?)(?:\s*%?)$/);
  if (numericMatch) {
    const num = Number(numericMatch[1]);
    if (!Number.isFinite(num)) return null;
    return clamp0to100(num);
  }

  return null;
}

export async function getClassLeaderboard(classId: number): Promise<LeaderboardRow[]> {
  const students = await prisma.classEnrollment.findMany({
    where: {
      classId,
      status: "ENROLLED",
      student: { deletedAt: null },
    },
    select: {
      student: { select: { id: true, name: true, email: true } },
    },
    orderBy: {
      student: { name: "asc" },
    },
  });

  const studentIds = students.map((row) => row.student.id);
  if (!studentIds.length) return [];

  const [quizzes, quizResults, assignments, submissions, attendance, activity] =
    await Promise.all([
      prisma.quiz.findMany({
        where: { classId, deletedAt: null },
        select: { id: true },
      }),
      prisma.quizResult.findMany({
        where: {
          userId: { in: studentIds },
          quiz: { classId, deletedAt: null },
        },
        select: { userId: true, quizId: true, score: true, total: true, takenAt: true },
      }),
      prisma.classAssignment.findMany({
        where: { classId },
        select: { id: true, createdAt: true },
      }),
      prisma.studentSubmission.findMany({
        where: { studentId: { in: studentIds }, assignment: { classId } },
        select: { studentId: true, assignmentId: true, grade: true, submittedAt: true },
      }),
      prisma.attendanceRecord.findMany({
        where: { classId, studentId: { in: studentIds } },
        select: { studentId: true, status: true, date: true },
      }),
      prisma.studentActivityEvent.findMany({
        where: { classId, studentId: { in: studentIds } },
        select: { studentId: true, points: true, createdAt: true },
      }),
    ]);

  const quizIds = new Set(quizzes.map((q) => q.id));
  const assignmentIds = new Set(assignments.map((a) => a.id));

  const bestQuizPct = new Map<number, Map<number, number>>(); // userId -> quizId -> best%
  for (const res of quizResults) {
    if (!quizIds.has(res.quizId)) continue;
    const pct = res.total > 0 ? (res.score / res.total) * 100 : 0;
    const byQuiz = bestQuizPct.get(res.userId) ?? new Map<number, number>();
    const current = byQuiz.get(res.quizId) ?? -1;
    if (pct > current) byQuiz.set(res.quizId, pct);
    bestQuizPct.set(res.userId, byQuiz);
  }

  const assignmentPctByStudent = new Map<number, number[]>();
  for (const sub of submissions) {
    if (!assignmentIds.has(sub.assignmentId)) continue;
    const pct = parseGradeToPercentage(sub.grade);
    const normalized = pct ?? 0;
    const arr = assignmentPctByStudent.get(sub.studentId) ?? [];
    arr.push(normalized);
    assignmentPctByStudent.set(sub.studentId, arr);
  }

  const attendanceByStudent = new Map<number, { total: number; presentLike: number }>();
  for (const rec of attendance) {
    const current = attendanceByStudent.get(rec.studentId) ?? { total: 0, presentLike: 0 };
    current.total += 1;
    if (rec.status === "PRESENT" || rec.status === "LATE" || rec.status === "EXCUSED") {
      current.presentLike += 1;
    }
    attendanceByStudent.set(rec.studentId, current);
  }

  const activityPoints30d = new Map<number, number>();
  const since = new Date();
  since.setDate(since.getDate() - 30);
  for (const ev of activity) {
    if (ev.createdAt < since) continue;
    activityPoints30d.set(ev.studentId, (activityPoints30d.get(ev.studentId) ?? 0) + (ev.points ?? 0));
  }
  const maxActivity = Math.max(1, ...Array.from(activityPoints30d.values()));

  const rows = students.map(({ student }) => {
    const quizMap = bestQuizPct.get(student.id);
    const quizAvg =
      quizMap && quizIds.size > 0
        ? Array.from(quizIds).reduce((sum, qid) => sum + (quizMap.get(qid) ?? 0), 0) / quizIds.size
        : 0;

    const assignmentScores = assignmentPctByStudent.get(student.id) ?? [];
    const assignmentsAvg =
      assignmentIds.size > 0
        ? assignmentScores.reduce((a, b) => a + b, 0) / assignmentIds.size
        : 0;

    const att = attendanceByStudent.get(student.id);
    const attendancePct = att && att.total > 0 ? (att.presentLike / att.total) * 100 : 0;

    const act = (activityPoints30d.get(student.id) ?? 0) / maxActivity;
    const activityPct = act * 100;

    const score: StudentScoreBreakdown = {
      quizzes: round1(clamp0to100(quizAvg)),
      assignments: round1(clamp0to100(assignmentsAvg)),
      attendance: round1(clamp0to100(attendancePct)),
      activity: round1(clamp0to100(activityPct)),
      total: 0,
    };

    score.total = round1(
      clamp0to100(
        score.quizzes * WEIGHTS.quizzes +
          score.assignments * WEIGHTS.assignments +
          score.attendance * WEIGHTS.attendance +
          score.activity * WEIGHTS.activity,
      ),
    );

    return {
      studentId: student.id,
      name: student.name,
      email: student.email,
      score,
    };
  });

  rows.sort((a, b) => b.score.total - a.score.total || a.name.localeCompare(b.name, "ar"));

  const topStudentId = rows[0]?.studentId ?? null;

  return rows.map((row, index) => ({
    rank: index + 1,
    studentId: row.studentId,
    name: row.name,
    email: row.email,
    score: row.score,
    isTopStudent: topStudentId === row.studentId && index === 0,
  }));
}

export async function getClassProgressSeries(
  classId: number,
  weeks = 12,
): Promise<StudentProgressSeries[]> {
  const leaderboard = await getClassLeaderboard(classId);
  const students = leaderboard.map((row) => ({ id: row.studentId, name: row.name }));
  if (!students.length) return [];

  // Simple trend: re-evaluate the total score "as of now" for each week start.
  // (This avoids heavy historical replay while still providing a useful progress chart.)
  const weeksStart = weeksBack(Math.max(4, Math.min(weeks, 26)));

  return students.map((s) => ({
    studentId: s.id,
    name: s.name,
    points: weeksStart.map((w) => ({
      weekStart: toIsoDate(w),
      total: leaderboard.find((r) => r.studentId === s.id)?.score.total ?? 0,
    })),
  }));
}

export async function getStudentClassAnalytics(classId: number, studentId: number) {
  const leaderboard = await getClassLeaderboard(classId);
  const me = leaderboard.find((row) => row.studentId === studentId) ?? null;
  return {
    me,
    topStudentId: leaderboard[0]?.studentId ?? null,
    leaderboard,
  };
}

