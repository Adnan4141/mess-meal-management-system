import { Suspense } from "react";
import { requireAuth } from "@/lib/rbac";
import { getMonthGrid } from "@/server/repositories/meal.repository";
import { getCurrentYearMonth } from "@/lib/date-utils";
import { MealsPageClient } from "@/features/meals/components/meals-page-client";
import { Skeleton } from "@/components/ui/skeleton";

async function MealsContent({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; month?: string }>;
}) {
  const user = await requireAuth();
  const params = await searchParams;
  const { year: currentYear, month: currentMonth } = getCurrentYearMonth();
  const year = params.year ? parseInt(params.year, 10) : currentYear;
  const month = params.month ? parseInt(params.month, 10) : currentMonth;

  const gridData = await getMonthGrid(year, month);

  return (
    <MealsPageClient initialData={gridData} user={user} year={year} month={month} />
  );
}

export default function MealsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; month?: string }>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Meal Management</h1>
        <p className="text-muted-foreground">
          Spreadsheet-style meal tracking — changes auto-save
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-[600px] w-full" />}>
        <MealsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
