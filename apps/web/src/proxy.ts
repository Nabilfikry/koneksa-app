import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Pemeriksaan ringan di tepi: tanpa cookie sesi -> ke /login.
 * Ini bukan pengamanan utama; role & kepemilikan tetap dicek di server (layout + tRPC).
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/app/:path*", "/pemda/:path*", "/onboarding", "/verifikasi-email"],
};
