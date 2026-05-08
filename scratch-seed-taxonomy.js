const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const stages = [
    "المرحلة الابتدائية",
    "المرحلة المتوسطة",
    "المرحلة الثانوية"
  ];
  
  const grades = [
    "الصف الأول",
    "الصف الثاني",
    "الصف الثالث",
    "الصف الرابع",
    "الصف الخامس",
    "الصف السادس"
  ];
  
  const semesters = [
    "الفصل الدراسي الأول",
    "الفصل الدراسي الثاني"
  ];

  for (const name of stages) {
    await prisma.bookStage.upsert({ where: { name }, update: {}, create: { name } });
  }

  for (const name of grades) {
    await prisma.bookGrade.upsert({ where: { name }, update: {}, create: { name } });
  }

  for (const name of semesters) {
    await prisma.bookSemester.upsert({ where: { name }, update: {}, create: { name } });
  }

  console.log("Taxonomy seeded.");
}

main().catch(console.error).finally(() => prisma.$disconnect());
