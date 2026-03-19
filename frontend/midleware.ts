/**
 * middleware.ts — root of Next.js project
 * Only /dashboard and future protected routes require auth.
 * Everything else is public.
 */
import { NextRequest, NextResponse } from "next/server";

// Routes that REQUIRE login
const PROTECTED_PATHS = ["/dashboard"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isProtected = PROTECTED_PATHS.some((p) => pathname.startsWith(p));
  if (!isProtected) return NextResponse.next();

  // Check for Flask session OR Better Auth cookie
  const flaskSession    = req.cookies.get("session");
  const betterAuthToken = req.cookies.get("better-auth.session_token");

  if (!flaskSession && !betterAuthToken) {
    const url = new URL("/sign-in", req.url);
    url.searchParams.set("from", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|public/).*)" ],
};