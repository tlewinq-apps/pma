// How far an app's setup is, cheaply enough for every page: one read of its connections and two counts, against the
// same step model Start here walks. Start here itself reads more (each tool's full card); this is for the sidebar's
// progress ring, the first-run Desk and the Claude-key notice. Cached per request.
import { cache } from "react";
import { cookies } from "next/headers";
import { serviceDb } from "@/lib/db/server";
import { stateOf } from "@/lib/connections/view";
import { onboardingState, parsePickedTools, pickedToolsCookie, setupSteps, setupSummary, type SetupStepKey } from "./onboarding";

export type SetupProgress = { done: number; total: number; complete: boolean; next: SetupStepKey; claude: boolean };

type AppRow = { id: string; org_id: string; kind?: string | null; repo_full_name: string | null; product_profile: unknown };

export const setupProgress = cache(async (app: AppRow): Promise<SetupProgress | null> => {
  // The demo's key, repository and tools are PMA's: there's nothing for its visitors to set up.
  if (app.kind === "demo") return null;
  const db = serviceDb();
  const [conns, sources, members, jar] = await Promise.all([
    db.from("connections").select("kind, status").eq("org_id", app.org_id).or(`project_id.is.null,project_id.eq.${app.id}`),
    db.from("sources").select("id", { count: "exact", head: true }).eq("project_id", app.id),
    db.from("org_members").select("user_id", { count: "exact", head: true }).eq("org_id", app.org_id),
    cookies(),
  ]);
  const on = (kind: string) => (conns.data ?? []).some((c) => c.kind === kind && stateOf(c as Parameters<typeof stateOf>[0]) === "connected");
  const tools = { sentry: on("sentry"), posthog: on("posthog"), granola: on("granola"), marver: on("marver") };
  const state = onboardingState({
    repo_full_name: app.repo_full_name, product_profile: app.product_profile, sources: sources.count ?? 0, members: members.count ?? 1,
    claude: on("anthropic"), slack: on("slack"), tools: Object.values(tools).filter(Boolean).length,
  });
  const picked = parsePickedTools(jar.get(pickedToolsCookie(app.id))?.value);
  return { ...setupSummary(setupSteps(state, { tools, picked })), claude: state.claude };
});
