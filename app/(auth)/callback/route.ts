import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Auth callback route.
 *
 * Handles OAuth redirects (Google) and magic link redirects.
 * Exchanges the auth code for a session and redirects to the intended page.
 *
 * IMPORTANT: Cookies must be set on the Response object via `response.cookies.set()`,
 * not just on the request. Otherwise the browser won't store the session cookie.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    // Create a response to forward cookies
    const response = NextResponse.redirect(`${origin}${next}`);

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
            cookiesToSet.forEach(({ name, value, options }) => {
              // Set on request (for this handler)
              request.cookies.set(name, value);
              // Set on response (so browser stores the session cookie)
              response.cookies.set(name, value, options as Record<string, unknown>);
            });
          },
        },
      },
    );

    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return response;
    }
  }

  // Return the user to an error page with instructions
  return NextResponse.redirect(`${origin}?error=auth_callback_failed`);
}
