import { NextRequest, NextResponse } from "next/server";
import { rotateRefreshToken } from "@/server/auth/auth.service";
import { getRefreshToken } from "@/lib/cookies";
import { apiRateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rateCheck = apiRateLimit(ip);
  if (!rateCheck.success) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const refreshToken = request.cookies.get("refresh_token")?.value ?? (await getRefreshToken());
  if (!refreshToken) {
    return NextResponse.json({ error: "No refresh token" }, { status: 401 });
  }

  const result = await rotateRefreshToken(refreshToken);
  if (!result) {
    return NextResponse.json({ error: "Invalid refresh token" }, { status: 401 });
  }

  return NextResponse.json({ success: true });
}
