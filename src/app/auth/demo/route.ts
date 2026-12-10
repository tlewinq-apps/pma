import { NextResponse } from "next/server";
import { userDb } from "@/lib/db/server";
import { demoTarget, joinPublicDemo } from "@/lib/demo/publicDemo";

/**
 * Opens the public demo (from /explore's form). A signed-out visitor gets an anonymous session that is a viewer of the
 * demo company, then the demo page they asked for. A POST, so link previews and crawlers, which only GET, never make
 * sessions. Someone already signed in with GitHub keeps their own session and is sent on as they are.
 */
export async function POST(req: Request) {
  const url = new URL(req.url);
  const form = await req.formData().catch(() => null);
  const next = demoTarget(typeof form?.get("next") === "string" ? (form.get("next") as string) : null);
  const db = await userDb();
  const { data: { user } } = await db.auth.getUser();
  if (user && !user.is_anonymous) return NextResponse.redirect(new URL(next, url), 303);
  let id = user?.id ?? null;
  if (!id) {
    const { data, error } = await db.auth.signInAnonymously();
    if (error || !data.user) {
      console.error("[demo] anonymous sign-in failed", error?.message);
      return NextResponse.redirect(new URL(`/explore?error=1&next=${encodeURIComponent(next)}`, url), 303);
    }
    id = data.user.id;
  }
  try {
    if (!(await joinPublicDemo(id))) return NextResponse.redirect(new URL("/explore?error=missing", url), 303);
  } catch (e) {
    console.error("[demo]", (e as Error).message);
    return NextResponse.redirect(new URL(`/explore?error=1&next=${encodeURIComponent(next)}`, url), 303);
  }
  return NextResponse.redirect(new URL(next, url), 303);
}
