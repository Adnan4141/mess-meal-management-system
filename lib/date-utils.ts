import { formatInTimeZone } from "date-fns-tz";
import { TIMEZONE } from "@/lib/constants";
import type { MealValue } from "@/types";

export function formatDateKey(date: Date): string {
  return formatInTimeZone(date, TIMEZONE, "yyyy-MM-dd");
}

export function getMonthDates(year: number, month: number): string[] {
  const dates: string[] = [];
  const daysInMonth = new Date(year, month, 0).getDate();
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(Date.UTC(year, month - 1, day));
    dates.push(formatDateKey(date));
  }
  return dates;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function getTodayKey(): string {
  return formatInTimeZone(new Date(), TIMEZONE, "yyyy-MM-dd");
}

export function getCurrentYearMonth(): { year: number; month: number } {
  const now = new Date();
  const year = parseInt(formatInTimeZone(now, TIMEZONE, "yyyy"), 10);
  const month = parseInt(formatInTimeZone(now, TIMEZONE, "M"), 10);
  return { year, month };
}

export function entryKey(memberId: string, dateKey: string): string {
  return `${memberId}:${dateKey}`;
}

export function isValidMeal(value: number): value is MealValue {
  return value === 0 || value === 1 || value === 2;
}

export function getMealCellClass(meal: MealValue): string {
  switch (meal) {
    case 0:
      return "bg-background";
    case 1:
      return "bg-blue-50 dark:bg-blue-950/40";
    case 2:
      return "bg-green-50 dark:bg-green-950/40";
    default:
      return "bg-background";
  }
}
