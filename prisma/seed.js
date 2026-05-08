const { PrismaClient } = require("@prisma/client");
const { hash } = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const adminEmail =
    process.env.ADMIN_EMAIL?.trim().toLowerCase() || "admin@example.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "ChangeMe123!";
  const teacherEmail =
    process.env.TEACHER_EMAIL?.trim().toLowerCase() || "teacher@example.com";
  const teacherPassword = process.env.TEACHER_PASSWORD || "Teacher123!";
  const studentEmail =
    process.env.STUDENT_EMAIL?.trim().toLowerCase() || "student@example.com";
  const studentPassword = process.env.STUDENT_PASSWORD || "Student123!";

  const [adminPasswordHash, teacherPasswordHash, studentPasswordHash] =
    await Promise.all([
      hash(adminPassword, 10),
      hash(teacherPassword, 10),
      hash(studentPassword, 10),
    ]);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: "Admin",
      role: "ADMIN",
      passwordHash: adminPasswordHash,
      deletedAt: null,
    },
    create: {
      name: "مدير المنصة",
      email: adminEmail,
      role: "ADMIN",
      passwordHash: adminPasswordHash,
    },
  });

  await prisma.user.upsert({
    where: { email: teacherEmail },
    update: {
      name: "أستاذ عيد",
      role: "TEACHER",
      passwordHash: teacherPasswordHash,
      deletedAt: null,
    },
    create: {
      name: "أستاذ عيد",
      email: teacherEmail,
      role: "TEACHER",
      passwordHash: teacherPasswordHash,
    },
  });

  await prisma.user.upsert({
    where: { email: studentEmail },
    update: {
      name: "أحمد خالد",
      role: "STUDENT",
      passwordHash: studentPasswordHash,
      deletedAt: null,
    },
    create: {
      name: "أحمد خالد",
      email: studentEmail,
      role: "STUDENT",
      passwordHash: studentPasswordHash,
    },
  });

  await prisma.siteStats.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      totalVisits: 0,
    },
  });

  const quizSlug = "ikhtibar-al-jabr-lsaf-al-thani-al-mutawasit";

  const quiz = await prisma.quiz.upsert({
    where: { slug: quizSlug },
    update: {
      title: "اختبار الجبر - الصف الثاني المتوسط",
      description: "اختبار قصير لمراجعة المهارات الأساسية في الجبر.",
      status: "PUBLISHED",
      timeLimitSec: 900,
      shuffleQ: true,
      shuffleA: false,
      deletedAt: null,
      authorId: admin.id,
    },
    create: {
      title: "اختبار الجبر - الصف الثاني المتوسط",
      slug: quizSlug,
      description: "اختبار قصير لمراجعة المهارات الأساسية في الجبر.",
      status: "PUBLISHED",
      timeLimitSec: 900,
      shuffleQ: true,
      shuffleA: false,
      authorId: admin.id,
    },
  });

  await prisma.question.deleteMany({
    where: { quizId: quiz.id },
  });

  await prisma.question.createMany({
    data: [
      {
        quizId: quiz.id,
        body: "إذا كانت س + 5 = 12، فما قيمة س؟",
        options: ["5", "6", "7", "8"],
        correctIndex: 2,
        order: 0,
      },
      {
        quizId: quiz.id,
        body: "قيمة 3(س - 2) عندما س = 6 تساوي:",
        options: ["8", "10", "12", "14"],
        correctIndex: 2,
        order: 1,
      },
      {
        quizId: quiz.id,
        body: "أي المعادلات التالية تمثل معادلة خطية؟",
        options: ["س^2 + 1 = 0", "2س + 3 = 11", "س × س = 9", "1/س = 2"],
        correctIndex: 1,
        order: 2,
      },
      {
        quizId: quiz.id,
        body: "إذا كان 2س = 18 فإن س = ؟",
        options: ["6", "7", "8", "9"],
        correctIndex: 3,
        order: 3,
      },
      {
        quizId: quiz.id,
        body: "الناتج الصحيح للتعبير 4س + 3س هو:",
        options: ["7س", "12س", "س^2", "4س^2"],
        correctIndex: 0,
        order: 4,
      },
    ],
  });

  console.log("Seed completed successfully.");
  console.log("Admin:", adminEmail, adminPassword);
  console.log("Teacher:", teacherEmail, teacherPassword);
  console.log("Student:", studentEmail, studentPassword);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
