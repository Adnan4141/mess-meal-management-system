"use server";

import { revalidatePath } from "next/cache";
import { bazaarFormSchema } from "@/schemas/bazaar.schema";
import { getClientIp, requireAdmin } from "@/lib/rbac";
import {
  createBazaar,
  deleteBazaar,
  getActiveMembersForBazaar,
  getBazaarById,
  getBazaarMonthSummary,
  getBazaarsByMonth,
  getItemCategories,
  getLatestBazaar,
  updateBazaar,
} from "@/server/repositories/bazaar.repository";
import { createAuditLog } from "@/server/services/audit.service";
import type { ActionResult } from "@/types";

export async function getBazaarPageDataAction(year: number, month: number) {
  await requireAdmin();
  const [bazaars, summary, categories, members] = await Promise.all([
    getBazaarsByMonth(year, month),
    getBazaarMonthSummary(year, month),
    getItemCategories(),
    getActiveMembersForBazaar(),
  ]);
  return { bazaars, summary, categories, members };
}

export async function getBazaarDetailAction(id: string) {
  await requireAdmin();
  return getBazaarById(id);
}

export async function getLatestBazaarTemplateAction() {
  await requireAdmin();
  return getLatestBazaar();
}

export async function createBazaarAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const session = await requireAdmin();
  const parsed = bazaarFormSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const othersCategory = await getItemCategories().then((cats) =>
    cats.find((c) => c.slug === "others"),
  );

  const items = parsed.data.items.map((item) => {
    const isOthers = othersCategory?.id === item.categoryId;
    return {
      ...item,
      customName: isOthers ? item.customName : undefined,
    };
  });

  const bazaar = await createBazaar({ ...parsed.data, items });

  const ip = await getClientIp();
  await createAuditLog({
    userId: session.id,
    action: "CREATE",
    entity: "Bazaar",
    entityId: bazaar.id,
    newValue: String(bazaar.grandTotal),
    ipAddress: ip,
  });

  revalidatePath("/bazaar");
  return { success: true, data: { id: bazaar.id } };
}

export async function updateBazaarAction(
  id: string,
  input: unknown,
): Promise<ActionResult> {
  const session = await requireAdmin();
  const parsed = bazaarFormSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const existing = await getBazaarById(id);
  if (!existing) return { success: false, error: "Bazaar entry not found" };

  const othersCategory = await getItemCategories().then((cats) =>
    cats.find((c) => c.slug === "others"),
  );

  const items = parsed.data.items.map((item) => {
    const isOthers = othersCategory?.id === item.categoryId;
    return {
      ...item,
      customName: isOthers ? item.customName : undefined,
    };
  });

  await updateBazaar(id, { ...parsed.data, items });

  const ip = await getClientIp();
  await createAuditLog({
    userId: session.id,
    action: "UPDATE",
    entity: "Bazaar",
    entityId: id,
    oldValue: String(existing.grandTotal),
    newValue: String(
      items.reduce((sum, i) => sum + Math.round(i.quantity * i.unitPrice * 100) / 100, 0),
    ),
    ipAddress: ip,
  });

  revalidatePath("/bazaar");
  return { success: true };
}

export async function deleteBazaarAction(id: string): Promise<ActionResult> {
  const session = await requireAdmin();
  const existing = await getBazaarById(id);
  if (!existing) return { success: false, error: "Bazaar entry not found" };

  await deleteBazaar(id);

  const ip = await getClientIp();
  await createAuditLog({
    userId: session.id,
    action: "DELETE",
    entity: "Bazaar",
    entityId: id,
    oldValue: String(existing.grandTotal),
    ipAddress: ip,
  });

  revalidatePath("/bazaar");
  return { success: true };
}
