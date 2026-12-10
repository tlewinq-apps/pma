import { NextResponse } from "next/server";
import { userDb } from "@/lib/db/server";
import { passwordSignInEnabled } from "@/lib/env";
import { safeNext } from "@/lib/links";

/**
 * Email and password sign-in, for a copy of PMA run on someone's own machine: `npm run setup` makes the login and turns
 * this on in .env.local (PMA_PASSWORD_SIGN_IN=1), so trying PMA locally needs no GitHub OAuth App. Anywhere it isn't
 * turned on, such as the live site, this route doesn't exist and sign-in is GitHub only.
 */
export async function POST(req: Request) {
  if (!passwordSignInEnabled()) return NextResponse.json({ error: "not found" }, { status: 404 });
  const url = new URL(req.url);
  // Only the sign-in page itself may post here: another site can't sign a visitor in to an account of its choosing.
  const origin = req.headers.get("origin");
  if (origin && origin !== url.origin) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const form = await req.formData().catch(() => null);
  const field = (name: string) => { const v = form?.get(name); return typeof v === "string" ? v : ""; };
  const next = safeNext(field("next") || null);
  const email = field("email").trim().toLowerCase();
  const password = field("password");
  const back = () => NextResponse.redirect(new URL(`/sign-in?error=password${next ? `&next=${encodeURIComponent(next)}` : ""}`, url), 303);
  if (!email || !password) return back();

  const { error } = await (await userDb()).auth.signInWithPassword({ email, password });
  if (error) return back();
  return NextResponse.redirect(new URL(next ?? "/", url), 303);
}
