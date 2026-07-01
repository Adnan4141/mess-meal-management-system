import { prisma } from "@/db/prisma";
import { getTodayTotal, getMonthTotal } from "@/server/repositories/meal.repository";
import { getActiveMemberCount } from "@/server/repositories/member.repository";
import { getRecentAuditLogs } from "@/server/services/audit.service";
import { getCurrentYearMonth } from "@/lib/date-utils";
import type { DashboardStats } from "@/types";

export async function getDashboardStats(): Promise<DashboardStats> {
  const { year, month } = getCurrentYearMonth();
  const [todayTotal, monthTotal, activeMembers, recentLogs] = await Promise.all([
    getTodayTotal(),
    getMonthTotal(year, month),
    getActiveMemberCount(),
    getRecentAuditLogs(8),
  ]);

  return {
    todayTotal,
    monthTotal,
    activeMembers,
    recentUpdates: recentLogs.map((log) => ({
      id: log.id,
      action: log.action,
      entity: log.entity,
      newValue: log.newValue,
      createdAt: log.createdAt,
      userEmail: log.user?.email ?? null,
    })),
  };
}

export async function getSettings() {
  const settings = await prisma.settings.findUnique({ where: { key: "mess" } });
  return (settings?.value as { name: string; timezone: string }) ?? {
    name: "Mess Meal Management",
    timezone: "Asia/Dhaka",
  };
}

export async function updateSettings(data: { name: string }) {
  return prisma.settings.upsert({
    where: { key: "mess" },
    update: { value: { name: data.name, timezone: "Asia/Dhaka" } },
    create: { key: "mess", value: { name: data.name, timezone: "Asia/Dhaka" } },
  });
}
