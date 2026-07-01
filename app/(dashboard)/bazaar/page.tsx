import { Suspense } from "react";
import { requireAdmin } from "@/lib/rbac";
import { getCurrentYearMonth } from "@/lib/date-utils";
import { getBazaarPageDataAction } from "@/actions/bazaar";
import { BazaarPageClient } from "@/features/bazaar/components/bazaar-page-client";
import { Skeleton } from "@/components/ui/skeleton";

async function BazaarContent({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; month?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const { year: currentYear, month: currentMonth } = getCurrentYearMonth();
  const year = params.year ? parseInt(params.year, 10) : currentYear;
  const month = params.month ? parseInt(params.month, 10) : currentMonth;

  const { bazaars, summary, categories, members } = await getBazaarPageDataAction(year, month);

  return (
    <BazaarPageClient
      bazaars={bazaars}
      summary={summary}
      categories={categories}
      members={members}
      year={year}
      month={month}
    />
  );
}

export default function BazaarPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; month?: string }>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Bazaar</h1>
        <p className="text-muted-foreground">
          Record mess purchases — fill only what you bought, totals calculate automatically
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-[500px] w-full" />}>
        <BazaarContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
