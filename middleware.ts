import { NextResponse, type NextRequest } from "next/server";
import { verifyAccessToken } from "@/lib/jwt";
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from "@/lib/constants";

const publicPaths = ["/login", "/api/auth/refresh"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    publicPaths.some((p) => pathname.startsWith(p)) ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon")
  ) {
    if (pathname === "/login") {
      const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
      if (accessToken) {
        const user = await verifyAccessToken(accessToken);
        if (user) {
          return NextResponse.redirect(new URL("/dashboard", request.url));
        }
      }
    }
    return NextResponse.next();
  }

  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  if (accessToken) {
    const user = await verifyAccessToken(accessToken);
    if (user) {
      const response = NextResponse.next();
      response.headers.set("x-user-id", user.id);
      response.headers.set("x-user-role", user.role);
      response.headers.set("x-user-email", user.email);
      if (user.memberId) {
        response.headers.set("x-user-member-id", user.memberId);
      }
      return response;
    }
  }

  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  if (refreshToken) {
    try {
      const refreshUrl = new URL("/api/auth/refresh", request.url);
      const refreshResponse = await fetch(refreshUrl, {
        method: "POST",
        headers: { Cookie: request.headers.get("cookie") ?? "" },
      });

      if (refreshResponse.ok) {
        const response = NextResponse.next();
        const setCookies = refreshResponse.headers.getSetCookie?.() ?? [];
        for (const cookie of setCookies) {
          response.headers.append("set-cookie", cookie);
        }
        return response;
      }
    } catch {
      // fall through to redirect
    }
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("from", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
