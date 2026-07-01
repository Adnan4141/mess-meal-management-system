"use server";

import { revalidatePath } from "next/cache";
import { memberCreateSchema, memberUpdateSchema } from "@/schemas";
import { requireAdmin } from "@/lib/rbac";
import {
  createMember,
  deleteMember,
  emailExists,
  getAllMembers,
  getMemberById,
  getNextSortOrder,
  updateMember,
} from "@/server/repositories/member.repository";
import type { ActionResult } from "@/types";

export async function getMembersAction() {
  await requireAdmin();
  return getAllMembers();
}

export async function createMemberAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  const parsed = memberCreateSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  if (parsed.data.email) {
    const exists = await emailExists(parsed.data.email);
    if (exists) return { success: false, error: "Email already in use" };
    if (!parsed.data.password) {
      return { success: false, error: "Password is required when email is provided" };
    }
  }

  const sortOrder = parsed.data.sortOrder ?? (await getNextSortOrder());
  const member = await createMember({
    name: parsed.data.name,
    sortOrder,
    email: parsed.data.email || undefined,
    password: parsed.data.password || undefined,
  });

  revalidatePath("/members");
  revalidatePath("/meals");
  return { success: true, data: { id: member.id } };
}

export async function updateMemberAction(input: unknown): Promise<ActionResult> {
  await requireAdmin();
  const parsed = memberUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const existingMember = await getMemberById(parsed.data.id);

  if (parsed.data.email) {
    const exists = await emailExists(parsed.data.email, existingMember?.user?.id);
    if (exists) return { success: false, error: "Email already in use" };
    if (!existingMember?.user && parsed.data.password === "") {
      return { success: false, error: "Password is required when adding login" };
    }
  }

  await updateMember(parsed.data.id, {
    name: parsed.data.name,
    sortOrder: parsed.data.sortOrder,
    isActive: parsed.data.isActive,
    email: parsed.data.email || undefined,
    password: parsed.data.password || undefined,
  });

  revalidatePath("/members");
  revalidatePath("/meals");
  return { success: true };
}

export async function deactivateMemberAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  await updateMember(id, { isActive: false });
  revalidatePath("/members");
  revalidatePath("/meals");
  return { success: true };
}

export async function deleteMemberAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  await deleteMember(id);
  revalidatePath("/members");
  revalidatePath("/meals");
  return { success: true };
}
