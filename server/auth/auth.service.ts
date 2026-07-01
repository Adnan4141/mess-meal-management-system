import { prisma } from "@/db/prisma";
import {
  generateCsrfToken,
  generateFamilyId,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "@/lib/jwt";
import { setAuthCookies, clearAuthCookies } from "@/lib/cookies";
import { REFRESH_TOKEN_EXPIRY_DAYS } from "@/lib/constants";
import { verifyPassword, hashPassword } from "@/server/auth/password";
import type { SessionUser } from "@/types";

export async function authenticateUser(
  email: string,
  password: string,
): Promise<SessionUser | null> {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  });

  if (!user || !user.isActive) return null;

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return null;

  return {
    id: user.id,
    email: user.email,
    role: user.role,
    memberId: user.memberId,
  };
}

export async function createSession(user: SessionUser) {
  const familyId = generateFamilyId();
  const accessToken = await signAccessToken(user);
  const refreshToken = await signRefreshToken(user.id, familyId);
  const csrfToken = generateCsrfToken();
  const tokenHash = await hashToken(refreshToken);

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash,
      familyId,
      expiresAt,
    },
  });

  await setAuthCookies(accessToken, refreshToken, csrfToken);
  return csrfToken;
}

export async function rotateRefreshToken(refreshToken: string) {
  const payload = await verifyRefreshToken(refreshToken);
  if (!payload) return null;

  const tokenHash = await hashToken(refreshToken);
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!stored || stored.revoked || stored.expiresAt < new Date()) {
    if (stored) {
      await prisma.refreshToken.updateMany({
        where: { familyId: stored.familyId },
        data: { revoked: true },
      });
    }
    return null;
  }

  if (!stored.user.isActive) return null;

  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revoked: true },
  });

  const user: SessionUser = {
    id: stored.user.id,
    email: stored.user.email,
    role: stored.user.role,
    memberId: stored.user.memberId,
  };

  const newRefreshToken = await signRefreshToken(user.id, stored.familyId);
  const newTokenHash = await hashToken(newRefreshToken);
  const accessToken = await signAccessToken(user);
  const csrfToken = generateCsrfToken();

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: newTokenHash,
      familyId: stored.familyId,
      expiresAt,
    },
  });

  await setAuthCookies(accessToken, newRefreshToken, csrfToken);
  return { user, csrfToken };
}

export async function revokeRefreshToken(refreshToken: string) {
  const tokenHash = await hashToken(refreshToken);
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
  if (stored) {
    await prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revoked: true },
    });
  }
}

export async function revokeAllUserTokens(userId: string) {
  await prisma.refreshToken.updateMany({
    where: { userId, revoked: false },
    data: { revoked: true },
  });
}

export async function logout() {
  await clearAuthCookies();
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<{ success: boolean; error?: string }> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { success: false, error: "User not found" };

  const valid = await verifyPassword(currentPassword, user.passwordHash);
  if (!valid) return { success: false, error: "Current password is incorrect" };

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  await revokeAllUserTokens(userId);
  return { success: true };
}

export async function getUserById(id: string): Promise<SessionUser | null> {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || !user.isActive) return null;
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    memberId: user.memberId,
  };
}
