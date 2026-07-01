import { prisma } from "@/db/prisma";
import {
  entryKey,
  formatDateKey,
  getMonthDates,
  getTodayKey,
  parseDateKey,
} from "@/lib/date-utils";
import type { MealValue, MonthGridData } from "@/types";

export async function getMembersForMonth(year: number, month: number) {
  const startDate = new Date(Date.UTC(year, month - 1, 1));
  const endDate = new Date(Date.UTC(year, month, 0));

  const membersWithEntries = await prisma.mealEntry.findMany({
    where: {
      date: { gte: startDate, lte: endDate },
    },
    select: { memberId: true },
    distinct: ["memberId"],
  });

  const memberIdsWithEntries = new Set(membersWithEntries.map((e) => e.memberId));

  const allMembers = await prisma.member.findMany({
    orderBy: { sortOrder: "asc" },
  });

  return allMembers.filter((m) => m.isActive || memberIdsWithEntries.has(m.id));
}

export async function getMonthGrid(year: number, month: number): Promise<MonthGridData> {
  const dates = getMonthDates(year, month);
  const members = await getMembersForMonth(year, month);

  const startDate = parseDateKey(dates[0]);
  const endDate = parseDateKey(dates[dates.length - 1]);

  const entries = await prisma.mealEntry.findMany({
    where: {
      date: { gte: startDate, lte: endDate },
      memberId: { in: members.map((m) => m.id) },
    },
  });

  const entryMap: Record<string, MealValue> = {};
  const rowTotals: Record<string, number> = {};
  const memberTotals: Record<string, number> = {};

  for (const member of members) {
    memberTotals[member.id] = 0;
  }

  for (const date of dates) {
    rowTotals[date] = 0;
  }

  for (const entry of entries) {
    const dateKey = formatDateKey(entry.date);
    const key = entryKey(entry.memberId, dateKey);
    const meal = entry.meal as MealValue;
    entryMap[key] = meal;
    rowTotals[dateKey] = (rowTotals[dateKey] ?? 0) + meal;
    memberTotals[entry.memberId] = (memberTotals[entry.memberId] ?? 0) + meal;
  }

  const grandTotal = Object.values(memberTotals).reduce((sum, v) => sum + v, 0);

  return {
    year,
    month,
    dates,
    members: members.map((m) => ({
      id: m.id,
      name: m.name,
      sortOrder: m.sortOrder,
      isActive: m.isActive,
    })),
    entries: entryMap,
    rowTotals,
    memberTotals,
    grandTotal,
  };
}

export async function upsertMealEntry(
  memberId: string,
  dateKey: string,
  meal: MealValue,
) {
  const date = parseDateKey(dateKey);
  return prisma.mealEntry.upsert({
    where: {
      memberId_date: { memberId, date },
    },
    create: { memberId, date, meal },
    update: { meal },
  });
}

export async function getMealEntry(memberId: string, dateKey: string) {
  const date = parseDateKey(dateKey);
  return prisma.mealEntry.findUnique({
    where: { memberId_date: { memberId, date } },
  });
}

export async function getTodayTotal(): Promise<number> {
  const today = parseDateKey(getTodayKey());
  const result = await prisma.mealEntry.aggregate({
    where: { date: today },
    _sum: { meal: true },
  });
  return result._sum.meal ?? 0;
}

export async function getMonthTotal(year: number, month: number): Promise<number> {
  const dates = getMonthDates(year, month);
  const startDate = parseDateKey(dates[0]);
  const endDate = parseDateKey(dates[dates.length - 1]);

  const result = await prisma.mealEntry.aggregate({
    where: { date: { gte: startDate, lte: endDate } },
    _sum: { meal: true },
  });
  return result._sum.meal ?? 0;
}

export async function getMealsPerMember(year: number, month: number) {
  const dates = getMonthDates(year, month);
  const startDate = parseDateKey(dates[0]);
  const endDate = parseDateKey(dates[dates.length - 1]);

  const members = await getMembersForMonth(year, month);
  const entries = await prisma.mealEntry.groupBy({
    by: ["memberId"],
    where: { date: { gte: startDate, lte: endDate } },
    _sum: { meal: true },
  });

  const totalsMap = new Map(entries.map((e) => [e.memberId, e._sum.meal ?? 0]));

  return members.map((m) => ({
    name: m.name,
    total: totalsMap.get(m.id) ?? 0,
  }));
}

export async function getMonthlyTrend(months = 6) {
  const now = new Date();
  const results: { month: string; total: number }[] = [];

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const total = await getMonthTotal(year, month);
    const label = d.toLocaleString("en-US", { month: "short", year: "2-digit" });
    results.push({ month: label, total });
  }

  return results;
}
