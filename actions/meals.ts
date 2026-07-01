"use server";

import { revalidatePath } from "next/cache";
import { mealUpdateSchema } from "@/schemas";
import { canEditMeal, getClientIp, requireAuth } from "@/lib/rbac";
import {
  getMealEntry,
  getMonthGrid,
  upsertMealEntry,
} from "@/server/repositories/meal.repository";
import { createAuditLog } from "@/server/services/audit.service";
import type { ActionResult, MealValue, MonthGridData } from "@/types";

export async function updateMealAction(input: {
  memberId: string;
  date: string;
  meal: MealValue;
}): Promise<ActionResult<MonthGridData>> {
  const session = await requireAuth();
  const parsed = mealUpdateSchema.safeParse(input);

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  if (!canEditMeal(session, parsed.data.memberId)) {
    return { success: false, error: "You do not have permission to edit this meal" };
  }

  const existing = await getMealEntry(parsed.data.memberId, parsed.data.date);
  const oldMeal = existing?.meal ?? 0;

  await upsertMealEntry(parsed.data.memberId, parsed.data.date, parsed.data.meal);

  const ip = await getClientIp();
  await createAuditLog({
    userId: session.id,
    action: "UPDATE",
    entity: "MealEntry",
    entityId: `${parsed.data.memberId}:${parsed.data.date}`,
    oldValue: String(oldMeal),
    newValue: String(parsed.data.meal),
    ipAddress: ip,
  });

  const [year, month] = parsed.data.date.split("-").map(Number);
  revalidatePath("/meals");
  revalidatePath("/dashboard");

  const grid = await getMonthGrid(year, month);
  return { success: true, data: grid };
}

export async function getMonthGridAction(
  year: number,
  month: number,
): Promise<MonthGridData> {
  await requireAuth();
  return getMonthGrid(year, month);
}
