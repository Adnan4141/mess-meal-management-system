import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { ACCESS_TOKEN_EXPIRY } from "@/lib/constants";
import type { SessionUser } from "@/types";

const accessSecret = new TextEncoder().encode(
  process.env.JWT_ACCESS_SECRET ?? "dev-access-secret",
);
const refreshSecret = new TextEncoder().encode(
  process.env.JWT_REFRESH_SECRET ?? "dev-refresh-secret",
);

type TokenPayload = JWTPayload & {
  sub: string;
  email?: string;
  role?: "ADMIN" | "MEMBER";
  memberId?: string | null;
  familyId?: string;
  type: "access" | "refresh";
};

export async function signAccessToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    email: user.email,
    role: user.role,
    memberId: user.memberId,
    type: "access",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_EXPIRY)
    .sign(accessSecret);
}

export async function signRefreshToken(userId: string, familyId: string): Promise<string> {
  return new SignJWT({
    familyId,
    type: "refresh",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(refreshSecret);
}

export async function verifyAccessToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify<TokenPayload>(token, accessSecret);
    if (payload.type !== "access") return null;
    return {
      id: payload.sub!,
      email: payload.email!,
      role: payload.role!,
      memberId: payload.memberId ?? null,
    };
  } catch {
    return null;
  }
}

export async function verifyRefreshToken(
  token: string,
): Promise<{ userId: string; familyId: string } | null> {
  try {
    const { payload } = await jwtVerify<TokenPayload>(token, refreshSecret);
    if (payload.type !== "refresh" || !payload.familyId) return null;
    return { userId: payload.sub!, familyId: payload.familyId };
  } catch {
    return null;
  }
}

export function generateCsrfToken(): string {
  return crypto.randomUUID();
}

export function generateFamilyId(): string {
  return crypto.randomUUID();
}

export async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
