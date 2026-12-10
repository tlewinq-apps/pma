import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { memberUser } from "@/lib/db/app";
import { queryOf } from "@/lib/links";
import { redirectToLastApp } from "@/lib/legacyRedirect";
import { Landing } from "@/components/landing/Landing";

export const metadata: Metadata = {
  title: "PMA, the Product Manager Assistant",
  description: "Open-source: user feedback in, shipped fixes out. PMA sorts feedback into issues ranked by urgency, finds the cause in your code, draws the fix on your real screens and opens the pull request.",
};

/**
 * The home page. A member goes on to the Desk of the app they last opened (or their first app, or /no-company). Anyone
 * else, signed out or looking around the public demo, gets the landing page (src/lib/auth.ts lets "/" through for them).
 */
export default async function Home(props: PageProps<"/">) {
  const sp = await props.searchParams;
  const user = await memberUser();
  // Old deep links (Slack, PR bodies) used /?issue=<id>; the old issue link then finds the company that owns it.
  if (typeof sp.issue === "string") {
    const target = `/issues/${encodeURIComponent(sp.issue)}${queryOf(sp, "issue")}`;
    redirect(user ? target : `/sign-in?next=${encodeURIComponent(target)}`);
  }
  if (!user) return <Landing />;
  return redirectToLastApp("/", sp);
}
