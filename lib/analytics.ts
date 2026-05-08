import { prisma } from "@/lib/db";
import { isAdmin, isTeacher } from "@/lib/permissions";

export type StudentScore = {
  studentId: number;
  name: string;
  total: number;
};

export type ProgressPoint = {
  weekStart: string;
  total: number;
};

export type ClassPerformance = {
  classId: number;
  className: string;
  avgScore: number;
};

// Formula: Quizzes 30%, Assignments 30%, Attendance 20%, Activity 20%
function computeStudentScore(user: any): number {
  let quizScore = 0;
  if (user.quizResults?.length) {
    const totalAchieved = user.quizResults.reduce((sum: number, r: any) => sum + r.score, 0);
    const totalMax = user.quizResults.reduce((sum: number, r: any) => sum + r.total, 0);
    if (totalMax > 0) {
      quizScore = (totalAchieved / totalMax) * 30; // Max 30 points
    }
  }

  let assignmentScore = 0;
  if (user.studentSubmissions?.length) {
    let sumGrades = 0;
    let count = 0;
    for (const sub of user.studentSubmissions) {
      if (sub.grade) {
        const gradeValue = parseFloat(sub.grade);
        if (!isNaN(gradeValue)) {
          sumGrades += gradeValue;
          count++;
        }
      }
    }
    if (count > 0) {
      assignmentScore = (sumGrades / (count * 100)) * 30; // Assuming grades are out of 100
    } else {
      // If none scored yet, give flat credit for submitting
      assignmentScore = 15;
    }
  }

  let attendanceScore = 0;
  if (user.attendanceRecords?.length) {
    let score = 0;
    for (const record of user.attendanceRecords) {
      if (record.status === "PRESENT" || record.status === "EXCUSED") score += 100;
      else if (record.status === "LATE") score += 50;
      // ABSENT = 0
    }
    attendanceScore = (score / (user.attendanceRecords.length * 100)) * 20; // Max 20 points
  }

  let activityScore = 0;
  if (user.activityEvents?.length) {
    // Let's cap activity points at 100
    const points = user.activityEvents.reduce((sum: number, e: any) => sum + e.points, 0);
    activityScore = Math.min(100, points) * 0.20; // 1 point = 1%, max 20 points
  }

  return Math.round(quizScore + assignmentScore + attendanceScore + activityScore);
}

export async function getStudentAnalytics(userId: number, role: string) {
  try {
    // Query all relevant students based on role
    let studentsQuery: any = { where: { role: "STUDENT", deletedAt: null } };
    let classesQuery: any = { where: { deletedAt: null } };

  if (isTeacher(role)) {
    // Only student inside teacher's classes
    const teacherClasses = await prisma.class.findMany({
      where: { teacherId: userId, deletedAt: null },
      select: { id: true },
    });
    const classIds = teacherClasses.map((c) => c.id);
    studentsQuery.where.classEnrollments = { some: { classId: { in: classIds } } };
    classesQuery.where.id = { in: classIds };
  }

  const users = await prisma.user.findMany({
    where: studentsQuery.where,
    include: {
      quizResults: true,
      studentSubmissions: true,
      attendanceRecords: true,
      activityEvents: true,
      classEnrollments: true,
    },
    take: 500, // Reasonable cap for UI
  });

  const students: StudentScore[] = users.map((u) => ({
    studentId: u.id,
    name: u.name || "طالب بدون اسم",
    total: computeStudentScore(u),
  }));

  // Sort descending
  students.sort((a, b) => b.total - a.total);

  // Leaderboards
  const topStudents = students.slice(0, 10);
  const strugglingStudents = [...students].reverse().slice(0, 10);

  // Class Performance
  const classes = await prisma.class.findMany({
    where: classesQuery.where,
    include: {
      enrollments: { select: { studentId: true } },
    },
    take: 50,
  });

  const classPerformance: ClassPerformance[] = classes.map((c) => {
    const enrolledIds = new Set(c.enrollments.map((e) => e.studentId));
    let totalScore = 0;
    let count = 0;
    for (const s of students) {
      if (enrolledIds.has(s.studentId)) {
        totalScore += s.total;
        count++;
      }
    }
    return {
      classId: c.id,
      className: c.name,
      avgScore: count > 0 ? Math.round(totalScore / count) : 0,
    };
  });

  // Progress Over Time (last 12 weeks)
  const allEvents = users.flatMap((u) => u.activityEvents || []);
  const allQuizzes = users.flatMap((u) => u.quizResults || []);

  const progressData: ProgressPoint[] = [];
  const now = new Date();
  
  // Create 12 weekly buckets
  for (let i = 11; i >= 0; i--) {
    const weekStart = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
    const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    // Sum points achieved in this week across all relevant students
    const weeklyActivityPts = allEvents
      .filter((e) => e.createdAt >= weekStart && e.createdAt < weekEnd)
      .reduce((sum, e) => sum + e.points, 0);

    const weeklyQuizScores = allQuizzes
      .filter((q) => q.takenAt >= weekStart && q.takenAt < weekEnd)
      .reduce((sum, q) => sum + (q.total > 0 ? (q.score / q.total) * 100 : 0), 0);

    // This is an absolute aggregate representing system activity progress, 
    // bounded arbitrarily to max 100 to fit existing charts
    const aggregated = Math.min(100, Math.round((weeklyActivityPts * 0.5) + (weeklyQuizScores * 0.5)));

    progressData.push({
      weekStart: weekStart.toISOString().slice(0, 10),
      total: isNaN(aggregated) ? 0 : aggregated,
    });
  }

    return {
      topStudents,
      strugglingStudents: strugglingStudents.filter(s => s.total < 50), // Only return if actually struggling
      classPerformance,
      progressData,
      allStudents: students, // For Heatmap
    };
  } catch (error) {
    console.error("[getStudentAnalytics] Failed to fetch analytics:", error);
    return {
      topStudents: [],
      strugglingStudents: [],
      classPerformance: [],
      progressData: [],
      allStudents: [],
    };
  }
}

export async function getPersonalAnalytics(userId: number) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        quizResults: true,
        studentSubmissions: true,
        attendanceRecords: true,
        activityEvents: true,
      },
    });

    if (!user) return null;

    const totalScore = computeStudentScore(user);
    const completedTests = user.quizResults?.length || 0;

    const progressData: ProgressPoint[] = [];
    const now = new Date();
    
    for (let i = 11; i >= 0; i--) {
      const weekStart = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
      const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000);
      
      const weeklyActivityPts = (user.activityEvents || [])
        .filter((e: any) => e.createdAt >= weekStart && e.createdAt < weekEnd)
        .reduce((sum: number, e: any) => sum + e.points, 0);

      const weeklyQuizScores = (user.quizResults || [])
        .filter((q: any) => q.takenAt >= weekStart && q.takenAt < weekEnd)
        .reduce((sum: number, q: any) => sum + (q.total > 0 ? (q.score / q.total) * 100 : 0), 0);

      const aggregated = Math.min(100, Math.round((weeklyActivityPts * 0.5) + (weeklyQuizScores * 0.5)));

      progressData.push({
        weekStart: weekStart.toISOString().slice(0, 10),
        total: isNaN(aggregated) ? 0 : aggregated,
      });
    }

    return {
      totalScore,
      completedTests,
      progressData,
    };
  } catch (error) {
    console.error("[getPersonalAnalytics] Failed to fetch personal analytics:", error);
    return null;
  }
}
