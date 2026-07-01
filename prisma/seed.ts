import { PrismaClient, Role } from "@prisma/client";
import * as argon2 from "argon2";

const prisma = new PrismaClient();

const MEMBERS = [
  "Adnan",
  "Rupom Vai",
  "Siam",
  "Mahbub",
  "Nafis",
  "Rasel",
  "Ajoy",
  "Al Amin Vai",
];

const ITEM_CATEGORIES = [
  { name: "Rice", slug: "rice", defaultUnit: "kg", sortOrder: 0 },
  { name: "Chicken", slug: "chicken", defaultUnit: "kg", sortOrder: 1 },
  { name: "Egg", slug: "egg", defaultUnit: "pcs", sortOrder: 2 },
  { name: "Fish", slug: "fish", defaultUnit: "kg", sortOrder: 3 },
  { name: "Oil", slug: "oil", defaultUnit: "L", sortOrder: 4 },
  { name: "Vegetables", slug: "vegetables", defaultUnit: "kg", sortOrder: 5 },
  { name: "Salt", slug: "salt", defaultUnit: "kg", sortOrder: 6 },
  { name: "Milk", slug: "milk", defaultUnit: "L", sortOrder: 7 },
  { name: "Others", slug: "others", defaultUnit: "pcs", sortOrder: 8 },
];

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@mess.local";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "Admin@12345";
  const passwordHash = await argon2.hash(adminPassword);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash,
      role: Role.ADMIN,
      isActive: true,
    },
  });

  for (let i = 0; i < MEMBERS.length; i++) {
    const name = MEMBERS[i];
    const existing = await prisma.member.findFirst({ where: { name } });
    if (!existing) {
      await prisma.member.create({
        data: {
          name,
          sortOrder: i,
          isActive: true,
        },
      });
    }
  }

  await prisma.settings.upsert({
    where: { key: "mess" },
    update: {
      value: {
        name: "Mess Meal Management",
        timezone: "Asia/Dhaka",
      },
    },
    create: {
      key: "mess",
      value: {
        name: "Mess Meal Management",
        timezone: "Asia/Dhaka",
      },
    },
  });

  for (const cat of ITEM_CATEGORIES) {
    await prisma.itemCategory.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, defaultUnit: cat.defaultUnit, sortOrder: cat.sortOrder },
      create: cat,
    });
  }

  const members = await prisma.member.findMany({ orderBy: { sortOrder: "asc" } });
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let day = 1; day <= Math.min(daysInMonth, 7); day++) {
    const date = new Date(Date.UTC(year, month, day));
    for (const member of members) {
      const meal = Math.floor(Math.random() * 3);
      await prisma.mealEntry.upsert({
        where: {
          memberId_date: {
            memberId: member.id,
            date,
          },
        },
        update: {},
        create: {
          memberId: member.id,
          date,
          meal,
        },
      });
    }
  }

  console.log("Seed completed successfully");
  console.log(`Admin: ${adminEmail} / ${adminPassword}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
