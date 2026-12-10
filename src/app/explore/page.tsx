import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/app/BrandMark";
import { demoTarget } from "@/lib/demo/publicDemo";
import { ExploreForm } from "./ExploreForm";

export const metadata: Metadata = {
  title: "PMA demo",
  description: "Look around PMA with Pacely, a sample running app with a Plus subscription: user feedback sorted into issues and ranked by urgency, mock-ups on the real screens, and pull requests out. No sign-in needed.",
  openGraph: {
    title: "PMA, the Product Manager Assistant",
    description: "Feedback in, shipped fixes out. Look around the live demo, no sign-in needed.",
    images: [{ url: "/og.jpg", width: 1200, height: 630 }],
  },
};

const ERRORS: Record<string, string> = {
  missing: "The demo isn't set up on this copy of PMA yet.",
};

/**
 * The public demo's front door. Signed-out visitors to any /demo page land here (src/proxy.ts), and the page opens a
 * read-only demo session by itself. Link previews read this page's title and image, and never open a session.
 */
export default async function Explore({ searchParams }: { searchParams: Promise<{ next?: string | string[]; error?: string | string[] }> }) {
  const { next, error } = await searchParams;
  const target = demoTarget(typeof next === "string" ? next : null);
  const err = typeof error === "string" ? ERRORS[error] ?? "The demo didn't open. Try again in a moment." : null;
  return (
    <main className="ground grid min-h-dvh place-items-center px-4">
      <div className="rise-in w-full max-w-sm space-y-4 rounded-2xl bg-card p-8 shadow-pop">
        <BrandMark className="size-10" />
        <h1 className="text-3xl font-semibold">PMA demo</h1>
        <p className="text-sm text-muted-foreground">
          Pacely is a sample running app with a Plus subscription. Its runners&apos; feedback is sorted into issues
          and ranked by urgency. A short tour walks one issue from a complaint to a shipped fix: press anything, it
          plays out in your browser and nothing is saved. No sign-in needed.
        </p>
        <ExploreForm next={target} auto={!err} />
        {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
        <p className="text-sm text-muted-foreground">
          Want it on your own product? <Link href="/sign-in" className="font-medium text-foreground underline underline-offset-4">Sign in with GitHub</Link>
        </p>
      </div>
    </main>
  );
}
