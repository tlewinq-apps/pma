// The public demo: anyone may look around the demo company's Pacely app without signing in. /auth/demo gives the
// visitor an anonymous Supabase session and makes it a `viewer` of the demo company, so every page reads the demo
// through the same RLS as a member. Viewers change nothing: the proxy refuses their writes (src/lib/auth.ts) and so
// does the database (supabase/migrations/0045_public_demo.sql).
import { serviceDb } from "@/lib/db/server";
import { DEMO_HOME } from "@/lib/auth";

/** The demo company's slug (scripts/lib/demo-app.ts makes it). */
export const DEMO_ORG_SLUG = "demo";

/**
 * Whether someone's apps are all in the demo company, with a role that isn't a visitor's: the login npm run setup
 * makes owns the demo, and may still set up a company of its own. A public demo visitor is a viewer and an anonymous
 * account, and never counts.
 */
export function onlyDemo(apps: { org: { slug: string }; role: string }[]): boolean {
  return apps.length > 0 && apps.every((a) => a.org.slug === DEMO_ORG_SLUG && a.role !== "viewer");
}

/** A demo page to open after /explore: `next` when it is one of the demo's own pages, else the demo's Desk. */
export function demoTarget(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || /[\x00-\x1f\x7f\\]/.test(next)) return DEMO_HOME;
  return next === "/demo" || next.startsWith("/demo/") || next.startsWith("/demo?") ? next : DEMO_HOME;
}

/** Makes this anonymous user a viewer of the demo company. Safe to repeat; false when there is no demo company. */
export async function joinPublicDemo(userId: string): Promise<boolean> {
  const db = serviceDb();
  const { data: org, error } = await db.from("organizations").select("id").eq("slug", DEMO_ORG_SLUG).is("deleted_at", null).maybeSingle();
  if (error) throw new Error(`demo company lookup failed: ${error.message}`);
  if (!org) return false;
  const { error: joinError } = await db.from("org_members")
    .upsert({ org_id: org.id, user_id: userId, role: "viewer" }, { onConflict: "org_id,user_id", ignoreDuplicates: true });
  if (joinError) throw new Error(`joining the demo failed: ${joinError.message}`);
  return true;
}
