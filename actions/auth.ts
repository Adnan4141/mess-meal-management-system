"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import {
  authenticateUser,
  createSession,
  logout,
  revokeAllUserTokens,
  revokeRefreshToken,
} from "@/server/auth/auth.service";
import { loginSchema } from "@/schemas";
import { loginRateLimit } from "@/lib/rate-limit";
import { getRefreshToken } from "@/lib/cookies";
import type { ActionResult } from "@/types";

export async function loginAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const headersList = await headers();
  const ip = headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rateCheck = loginRateLimit(ip);
  if (!rateCheck.success) {
    return { success: false, error: "Too many login attempts. Please try again later." };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const user = await authenticateUser(parsed.data.email, parsed.data.password);
  if (!user) {
    return { success: false, error: "Invalid email or password" };
  }

  await createSession(user);
  redirect("/dashboard");
}

export async function logoutAction() {
  const refreshToken = await getRefreshToken();
  if (refreshToken) {
    await revokeRefreshToken(refreshToken);
  }
  await logout();
  redirect("/login");
}

export async function logoutEverywhereAction(): Promise<ActionResult> {
  const { requireAuth } = await import("@/lib/rbac");
  const session = await requireAuth();
  await revokeAllUserTokens(session.id);
  await logout();
  redirect("/login");
}
