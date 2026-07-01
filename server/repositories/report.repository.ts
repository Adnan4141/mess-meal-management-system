import { prisma } from "@/db/prisma";
import { getMonthDates, parseDateKey } from "@/lib/date-utils";
import { getMembersForMonth } from "@/server/repositories/meal.repository";

export async function getDailyReport(dateKey: string) {
  const date = parseDateKey(dateKey);
  const entries = await prisma.mealEntry.findMany({
    where: { date },
    include: { member: { select: { name: true } } },
    orderBy: { member: { sortOrder: "asc" } },
  });

  const total = entries.reduce((sum, e) => sum + e.meal, 0);
  return { date: dateKey, entries, total };
}

export async function getMonthlyReport(year: number, month: number) {
  const dates = getMonthDates(year, month);
  const startDate = parseDateKey(dates[0]);
  const endDate = parseDateKey(dates[dates.length - 1]);
  const members = await getMembersForMonth(year, month);

  const entries = await prisma.mealEntry.findMany({
    where: {
      date: { gte: startDate, lte: endDate },
      memberId: { in: members.map((m) => m.id) },
    },
  });

  const memberTotals: Record<string, number> = {};
  const dailyTotals: Record<string, number> = {};

  for (const member of members) {
    memberTotals[member.id] = 0;
  }
  for (const date of dates) {
    dailyTotals[date] = 0;
  }

  for (const entry of entries) {
    const dateKey = entry.date.toISOString().split("T")[0];
    memberTotals[entry.memberId] = (memberTotals[entry.memberId] ?? 0) + entry.meal;
    dailyTotals[dateKey] = (dailyTotals[dateKey] ?? 0) + entry.meal;
  }

  const grandTotal = Object.values(memberTotals).reduce((s, v) => s + v, 0);

  return {
    year,
    month,
    members: members.map((m) => ({
      id: m.id,
      name: m.name,
      total: memberTotals[m.id] ?? 0,
    })),
    dailyTotals,
    grandTotal,
  };
}

export async function getMemberReport(memberId: string, year: number, month: number) {
  const dates = getMonthDates(year, month);
  const startDate = parseDateKey(dates[0]);
  const endDate = parseDateKey(dates[dates.length - 1]);

  const member = await prisma.member.findUnique({ where: { id: memberId } });
  if (!member) return null;

  const entries = await prisma.mealEntry.findMany({
    where: {
      memberId,
      date: { gte: startDate, lte: endDate },
    },
    orderBy: { date: "asc" },
  });

  const entryMap = new Map(
    entries.map((e) => [e.date.toISOString().split("T")[0], e.meal]),
  );

  const daily = dates.map((date) => ({
    date,
    meal: entryMap.get(date) ?? 0,
  }));

  const total = daily.reduce((sum, d) => sum + d.meal, 0);

  return { member, daily, total, year, month };
}

export async function getAllMembersForFilter() {
  return prisma.member.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, isActive: true },
  });
}
