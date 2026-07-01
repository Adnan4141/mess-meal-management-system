import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAccessToken } from "@/lib/cookies";
import { verifyAccessToken } from "@/lib/jwt";
import { getUserById } from "@/server/auth/auth.service";
import type { SessionUser } from "@/types";

export async function getSession(): Promise<SessionUser | null> {
  const token = await getAccessToken();
  if (!token) return null;

  const payload = await verifyAccessToken(token);
  if (!payload) return null;

  return getUserById(payload.id);
}

export async function requireAuth(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireAdmin(): Promise<SessionUser> {
  const session = await requireAuth();
  if (session.role !== "ADMIN") redirect("/dashboard");
  return session;
}

export function canEditMeal(user: SessionUser, memberId: string): boolean {
  if (user.role === "ADMIN") return true;
  return user.memberId === memberId;
}

export async function getClientIp(): Promise<string | null> {
  const headersList = await headers();
  return (
    headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headersList.get("x-real-ip") ??
    null
  );
}
