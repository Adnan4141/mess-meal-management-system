import { Suspense } from "react";
import { requireAuth } from "@/lib/rbac";
import { getTodayKey, getCurrentYearMonth } from "@/lib/date-utils";
import {
  getAllMembersForFilter,
  getDailyReport,
  getMemberReport,
  getMonthlyReport,
} from "@/server/repositories/report.repository";
import { ReportsClient } from "@/features/reports/components/reports-client";
import { Skeleton } from "@/components/ui/skeleton";

async function ReportsContent({
  searchParams,
}: {
  searchParams: Promise<{
    year?: string;
    month?: string;
    date?: string;
    memberId?: string;
  }>;
}) {
  await requireAuth();
  const params = await searchParams;
  const { year: currentYear, month: currentMonth } = getCurrentYearMonth();

  const year = params.year ? parseInt(params.year, 10) : currentYear;
  const month = params.month ? parseInt(params.month, 10) : currentMonth;
  const date = params.date ?? getTodayKey();
  const memberId = params.memberId ?? "";

  const [dailyReport, monthlyReport, memberReport, members] = await Promise.all([
    getDailyReport(date),
    getMonthlyReport(year, month),
    memberId ? getMemberReport(memberId, year, month) : null,
    getAllMembersForFilter(),
  ]);

  return (
    <ReportsClient
      dailyReport={dailyReport}
      monthlyReport={monthlyReport}
      memberReport={memberReport}
      members={members}
      filters={{ year, month, date, memberId }}
    />
  );
}

export default function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{
    year?: string;
    month?: string;
    date?: string;
    memberId?: string;
  }>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
        <p className="text-muted-foreground">
          Generate and export daily, monthly, and member reports
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <ReportsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
