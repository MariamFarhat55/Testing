const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  console.log("Updating all papers to 'الفصل الثاني'...");
  
  const result = await prisma.paper.updateMany({
    data: {
      semester: "الفصل الثاني",
    },
  });

  console.log(`Successfully updated ${result.count} papers.`);
  
  console.log("Updating all books to 'الفصل الثاني' as well (just in case)...");
  const bookResult = await prisma.book.updateMany({
    data: {
      semester: "الفصل الثاني",
    },
  });
  console.log(`Successfully updated ${bookResult.count} books.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
