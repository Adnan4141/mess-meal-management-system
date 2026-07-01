"use server";

import { changePassword } from "@/server/auth/auth.service";
import { requireAuth, requireAdmin } from "@/lib/rbac";
import { changePasswordSchema, settingsSchema } from "@/schemas";
import { updateSettings } from "@/server/repositories/settings.repository";
import type { ActionResult } from "@/types";

export async function changePasswordAction(input: unknown): Promise<ActionResult> {
  const session = await requireAuth();
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const result = await changePassword(
    session.id,
    parsed.data.currentPassword,
    parsed.data.newPassword,
  );

  if (!result.success) {
    return { success: false, error: result.error ?? "Failed to change password" };
  }

  return { success: true };
}

export async function updateSettingsAction(input: unknown): Promise<ActionResult> {
  await requireAdmin();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await updateSettings(parsed.data);
  return { success: true };
}
