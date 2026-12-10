"use client";
import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { Button } from "@/components/ui/button";
import { safeNext } from "@/lib/links";
import { GitHubMark } from "./GitHubMark";

/**
 * Signs in with GitHub (Supabase Auth's GitHub provider), making the account on the first visit, and comes back to
 * `next` through /auth/callback. `next` is checked again here before it goes into the redirect.
 */
export function GitHubSignIn({ next, label = "Continue with GitHub", quiet = false }: { next?: string | null; label?: string; quiet?: boolean }) {
  const [pending, setPending] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function go() {
    setPending(true); setErr(null);
    const db = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const back = safeNext(next ?? null);
    const redirectTo = `${location.origin}/auth/callback${back ? `?next=${encodeURIComponent(back)}` : ""}`;
    const { error } = await db.auth.signInWithOAuth({ provider: "github", options: { redirectTo } });
    // On success the browser is already on its way to GitHub.
    if (error) { setPending(false); setErr("Couldn't reach GitHub. Try again in a moment."); }
  }
  return (
    <div className="space-y-2">
      <Button className="w-full gap-2" variant={quiet ? "outline" : "default"} type="button" onClick={go} disabled={pending}>
        <GitHubMark />
        {pending ? "Opening GitHub…" : label}
      </Button>
      {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
    </div>
  );
}
