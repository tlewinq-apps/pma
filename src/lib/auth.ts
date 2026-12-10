// Public (ungated) paths: a signed-out request to one of them is let through. src/proxy.ts skips most of them entirely
// (its `config.matcher`, which must remain a static literal for Next), and every path the matcher skips must be listed
// here. /invite and /join are public but still go through the proxy, so a signed-in visitor's session is refreshed
// there; their server actions check the token and the session themselves.
const PUBLIC_PREFIXES = ["/sign-in", "/auth", "/explore", "/invite", "/join", "/api/widget", "/api/cron", "/api/github/webhook", "/api/drafts/callback", "/api/v1", "/api/mcp", "/api/slack/events", "/api/slack/interactions", "/api/granola/webhook", "/oauth/posthog-client.json"];
export function isPublicPath(pathname: string): boolean {
  // The link-preview image (LinkedIn and Slack fetch it signed out) and the landing page's pictures (public/landing).
  if (pathname === "/widget.js" || pathname === "/favicon.ico" || pathname === "/og.jpg" || pathname.startsWith("/_next/") || pathname.startsWith("/landing/")) return true;
  return PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

/** The public demo's Desk: the demo company ("demo") and its Pacely app, which anyone may look at without signing in. */
export const DEMO_HOME = "/demo/pacely";

/** The message an anonymous demo visitor gets when they try to change something, in the app or straight at the database. */
export const DEMO_READ_ONLY = "This is the public demo, so nothing here can be changed. Sign in with GitHub to try PMA on your own app.";

const underDemo = (pathname: string) => pathname === "/demo" || pathname.startsWith("/demo/");

/** The home page: the landing page for anyone who isn't signed in to a company, or a member's last app. Exact, never a prefix. */
const LANDING = "/";

/**
 * What the proxy does with a signed-out request: let the landing page and the public paths through, send the demo's
 * pages to /explore (which opens a read-only demo session), answer an API call 401, and send any other page to sign-in.
 */
export function signedOutResponse(pathname: string): "pass" | "unauthorized" | "sign-in" | "explore" {
  if (pathname === LANDING || isPublicPath(pathname)) return "pass";
  if (pathname.startsWith("/api/")) return "unauthorized";
  return underDemo(pathname) ? "explore" : "sign-in";
}

/**
 * What the proxy does with a request from an anonymous session (a public demo visitor, made by /auth/demo). Such a
 * visitor only reads: any request that could change something is refused, whatever the path. The landing page shows;
 * other pages outside the demo, and the demo's settings (connections, keys, members), send them back to the demo's Desk. API reads pass, and RLS
 * answers them as a viewer of the demo company only. The database refuses an anonymous write on its own as well
 * (supabase/migrations/0045_public_demo.sql), so this is the first of two locks, not the only one.
 */
export function anonymousResponse(method: string, pathname: string): "pass" | "read-only" | "demo-home" {
  if (method !== "GET" && method !== "HEAD") return "read-only";
  if (pathname === LANDING || pathname.startsWith("/api/") || isPublicPath(pathname)) return "pass";
  if (!underDemo(pathname)) return "demo-home";
  return /^\/demo(\/[^/]+)?\/settings(\/|$)/.test(pathname) ? "demo-home" : "pass";
}
