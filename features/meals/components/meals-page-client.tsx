"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { MealGrid } from "@/features/meals/components/meal-grid";
import type { MonthGridData, SessionUser } from "@/types";

export function MealsPageClient({
  initialData,
  user,
  year,
  month,
}: {
  initialData: MonthGridData;
  user: SessionUser;
  year: number;
  month: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleMonthChange = (newYear: number, newMonth: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("year", String(newYear));
    params.set("month", String(newMonth));
    router.push(`/meals?${params.toString()}`);
  };

  return (
    <MealGrid
      initialData={initialData}
      user={user}
      year={year}
      month={month}
      onMonthChange={handleMonthChange}
    />
  );
}
