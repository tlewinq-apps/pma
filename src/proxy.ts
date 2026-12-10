import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { anonymousResponse, DEMO_HOME, DEMO_READ_ONLY, signedOutResponse } from "@/lib/auth";

export async function proxy(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const db = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        // Propagate refreshed tokens to the request (so server components see them) and the response.
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  // Also refreshes an expired session and writes the new cookies, which a page or server action cannot always do.
  const { data: { user } } = await db.auth.getUser();
  const path = req.nextUrl.pathname;
  let denied: NextResponse | null = null;
  if (!user) {
    const signedOut = signedOutResponse(path);
    if (signedOut === "unauthorized") denied = NextResponse.json({ error: "unauthorized" }, { status: 401 });
    else if (signedOut === "sign-in") denied = NextResponse.redirect(signInUrl(req));
    else if (signedOut === "explore") denied = NextResponse.redirect(exploreUrl(req));
  } else if (user.is_anonymous) {
    // A public demo visitor: read the demo, change nothing (src/lib/auth.ts).
    const anon = anonymousResponse(req.method, path);
    if (anon === "read-only") denied = NextResponse.json({ error: DEMO_READ_ONLY }, { status: 403 });
    else if (anon === "demo-home") denied = NextResponse.redirect(new URL(DEMO_HOME, req.url));
  }
  if (denied) {
    const out = denied;
    res.cookies.getAll().forEach((c) => out.cookies.set(c));
    return out;
  }
  return res;
}

/** /explore, which opens a read-only demo session and then the demo page that was asked for. */
function exploreUrl(req: NextRequest): URL {
  const url = new URL("/explore", req.url);
  url.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search);
  return url;
}

/** /sign-in, carrying the page that was asked for (path and query) so the sign-in link brings the person back to it. */
function signInUrl(req: NextRequest): URL {
  const url = new URL("/sign-in", req.url);
  const next = req.nextUrl.pathname + req.nextUrl.search;
  if (next !== "/") url.searchParams.set("next", next);
  return url;
}

// Paths skipped here never reach the proxy, so each must be public in isPublicPath() (src/lib/auth.ts;
// tests/unit/auth.test.ts checks). /invite and /join are public but not skipped: the proxy refreshes their session and
// signedOutResponse lets signed-out visitors through. Must be a static literal for Next.
export const config = { matcher: ["/((?!(?:sign-in|auth|api/widget|api/cron|api/github/webhook|api/drafts/callback|api/v1|api/mcp|api/slack/events|api/slack/interactions|api/granola/webhook|oauth/posthog-client\\.json)(?:/|$)|widget\\.js$|favicon\\.ico$|og\\.jpg$|landing/|_next/).*)"] };
