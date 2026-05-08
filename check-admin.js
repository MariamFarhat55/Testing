const { PrismaClient } = require("@prisma/client");
const { compare } = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  // Find the admin user
  const user = await prisma.user.findUnique({
    where: { email: "admin@example.com" },
  });

  if (!user) {
    console.log("❌ User NOT FOUND in database!");
    return;
  }

  console.log("✅ User found:");
  console.log("  ID:", user.id);
  console.log("  Name:", user.name);
  console.log("  Email:", user.email);
  console.log("  Role:", user.role);
  console.log("  DeletedAt:", user.deletedAt);
  console.log("  PendingApproval:", user.pendingApproval);
  console.log("  PasswordHash:", user.passwordHash);

  // Test password
  const passwords = ["Admin123@", "Admin123!", "admin123@", "admin123!"];
  console.log("\n--- Testing passwords ---");
  for (const pwd of passwords) {
    const match = await compare(pwd, user.passwordHash);
    console.log(`  "${pwd}": ${match ? "✅ MATCH" : "❌ No match"}`);
  }
}

main()
  .catch((e) => {
    console.error("Error:", e.message);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
