import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Auth middleware for route protection.
 *
 * - Public routes: /, /login, /register, /auth/callback, /features, /pricing, /about, /blog
 * - Protected routes: /dashboard/*, /reports/*, /alerts/*, /settings/*, /profile/*
 * - API routes: /api/* (handled individually)
 */

const publicRoutes = new Set([
  "/",
  "/login",
  "/register",
  "/auth/callback",
  "/features",
  "/pricing",
  "/about",
  "/blog",
  "/privacy",
  "/terms",
  "/gdpr",
  "/help",
  "/contact",
  "/status",
  "/changelog",
  "/forgot-password",
]);

const authRoutes = new Set(["/login", "/register"]);

const protectedPrefixes = ["/dashboard", "/reports", "/alerts", "/settings", "/profile"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip middleware for static files and Next.js internals
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/static") ||
    pathname.startsWith("/icons") ||
    pathname.startsWith("/images") ||
    pathname.startsWith("/favicon") ||
    pathname === "/favicon.ico" ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Create Supabase client for session check
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: {
            name: string;
            value: string;
            options?: Record<string, unknown>;
          }[],
        ) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
        },
      },
    },
  );

  const {
    data: { session },
  } = await supabase.auth.getSession();

  const isAuthenticated = !!session;
  const isPublicRoute = publicRoutes.has(pathname);
  const isAuthRoute = authRoutes.has(pathname);
  const isProtectedRoute = protectedPrefixes.some((prefix) =>
    pathname.startsWith(prefix),
  );

  // Redirect authenticated users away from auth pages (login/register)
  if (isAuthenticated && isAuthRoute) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Redirect unauthenticated users to login
  if (!isAuthenticated && isProtectedRoute) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Allow public routes and API routes
  if (isPublicRoute || isAuthRoute) {
    return NextResponse.next();
  }

  // For any other route, allow if authenticated, redirect if not
  if (!isAuthenticated && !isPublicRoute) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Skip Next.js internals and static files
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
