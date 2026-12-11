// Start here's checklist for a customer app: which setup steps are done. Pure: the welcome page counts the app's
// sources and the company's members and passes them in.
import { parseProfile, type ProfileSource } from "./profile";

export type OnboardingState = { repo: boolean; claude: boolean; profile: boolean; slack: boolean; tools: number; feedback: boolean; team: boolean };

/**
 * Connected a repository; added the company's Claude key (required); saved a product profile; has its Slack channels
 * (optional); how many more tools are connected (Marver, PostHog, Granola; optional); has at least one piece of
 * feedback; has a teammate (optional).
 */
export function onboardingState(app: { repo_full_name: string | null; product_profile: unknown; sources: number; members: number; claude?: boolean; slack?: boolean; tools?: number }): OnboardingState {
  return {
    repo: !!app.repo_full_name,
    claude: !!app.claude,
    profile: parseProfile(app.product_profile) !== null,
    slack: !!app.slack,
    tools: app.tools ?? 0,
    feedback: app.sources > 0,
    team: app.members >= 2,
  };
}

/** Step 1 is done once the repository, the Claude key and the product description are all in. */
export const setupDone = (s: Pick<OnboardingState, "repo" | "claude" | "profile">) => s.repo && s.claude && s.profile;

/** Slack and the other tools open once the code and the key are in: Slack cards and mock-ups need both to be useful. */
export const toolsUnlocked = (s: Pick<OnboardingState, "repo" | "claude">) => s.repo && s.claude;

/** Start here's screens, one thing to do on each, in the order they're walked. */
export type SetupStepKey = "intro" | "claude" | "github" | "product" | "tools" | "slack" | "sentry" | "posthog" | "granola" | "marver" | "feedback" | "team" | "done";
export type SetupSection = "Basics" | "Connect your tools" | "Get going";
export type SetupStep = { key: SetupStepKey; label: string; section: SetupSection; optional: boolean; done: boolean };
export type SetupTools = Partial<Record<"sentry" | "posthog" | "granola" | "marver", boolean>>;

/** The tools "Your tools" offers, in the order their screens follow it. */
export const PICKABLE_TOOLS = ["slack", "sentry", "posthog", "granola", "marver"] as const;
export type PickableTool = (typeof PICKABLE_TOOLS)[number];
/** Tools every company connects: their screen is always in the walk, and setup isn't complete without them. */
export const REQUIRED_TOOLS: readonly PickableTool[] = ["sentry"];
const TOOL_LABEL: Record<PickableTool, string> = { slack: "Slack", sentry: "Sentry", posthog: "PostHog", granola: "Granola", marver: "Marver" };

/** The cookie that keeps an app's picks from "Your tools", so its screens stay in the walk across visits. */
export const pickedToolsCookie = (appId: string) => `pma_setup_tools_${appId}`;

/**
 * The tools in a cookie's value, known ones only, in screen order; null when there was no choice yet (no cookie),
 * so "Your tools" isn't ticked for someone who never saw it. An empty choice ("none of these") is [].
 */
export function parsePickedTools(v: string | null | undefined): PickableTool[] | null {
  if (v == null) return null;
  const said = new Set(v.split(",").map((x) => x.trim()));
  return PICKABLE_TOOLS.filter((t) => said.has(t));
}

/**
 * The steps for an app, grouped in the order the work depends on. Basics: the repository (PMA reads the code), the
 * Claude key (everything runs on it), then the product description (drafted from that code, which needs both). Connect
 * your tools: "Your tools" asks which ones the team uses, and each picked one gets its own screen after it. Sentry is
 * required (REQUIRED_TOOLS), so its screen is always there; the rest are optional: Slack (feedback in, issue cards out), Sentry (crashes and user feedback), PostHog (errors and rage clicks,
 * so urgency counts real people), Granola (call notes), Marver (the design canvas mock-ups are drawn on). A tool that
 * is already connected keeps its screen whatever was picked, and so does one named in the URL (an OAuth hand-off
 * comes back to its own screen). Get going: the first feedback (already done when a tool brought some in), the team,
 * and the tour. The demo's key, repository, description and tools are PMA's, so it walks the welcome, how feedback is
 * sorted, joining Slack and the tour. Welcome counts as done once anything else is.
 */
export function setupSteps(s: OnboardingState, opts: { demo?: boolean; tools?: SetupTools; picked?: readonly PickableTool[] | null } = {}): SetupStep[] {
  const t = opts.tools ?? {};
  const started = s.claude || s.repo || s.profile || s.feedback;
  if (opts.demo) {
    return [
      { key: "intro", label: "Welcome", section: "Basics", optional: false, done: true },
      { key: "feedback", label: "Feedback", section: "Get going", optional: false, done: s.feedback },
      { key: "slack", label: "Slack", section: "Connect your tools", optional: true, done: false },
      { key: "done", label: "Tour", section: "Get going", optional: false, done: false },
    ];
  }
  const connected: Record<PickableTool, boolean> = { slack: s.slack, sentry: !!t.sentry, posthog: !!t.posthog, granola: !!t.granola, marver: !!t.marver };
  const picked = new Set(opts.picked ?? []);
  const shown = PICKABLE_TOOLS.filter((k) => REQUIRED_TOOLS.includes(k) || picked.has(k) || connected[k]);
  return [
    { key: "intro", label: "Welcome", section: "Basics", optional: false, done: started },
    { key: "github", label: "Repository", section: "Basics", optional: false, done: s.repo },
    { key: "claude", label: "Claude", section: "Basics", optional: false, done: s.claude },
    { key: "product", label: "Product", section: "Basics", optional: false, done: s.profile },
    { key: "tools", label: "Your tools", section: "Connect your tools", optional: true, done: opts.picked != null || PICKABLE_TOOLS.some((k) => picked.has(k) || connected[k]) },
    ...shown.map((k) => ({ key: k, label: TOOL_LABEL[k], section: "Connect your tools" as const, optional: !REQUIRED_TOOLS.includes(k), done: connected[k] })),
    { key: "feedback", label: "Feedback", section: "Get going", optional: false, done: s.feedback },
    { key: "team", label: "Team", section: "Get going", optional: true, done: s.team },
    { key: "done", label: "Done", section: "Get going", optional: false, done: false },
  ];
}

/** The step named in the URL, when it's one of this app's. */
export function stepFrom(v: unknown, steps: SetupStep[]): SetupStepKey | null {
  return typeof v === "string" && steps.some((s) => s.key === v) ? (v as SetupStepKey) : null;
}

/**
 * Where Start here opens with no step in the URL: the tour's page for a first sign-in into an app that already has
 * issues; the welcome for the demo or an app nobody has started; otherwise the first required step still to do, and
 * the last page once they're all done.
 */
export function startStep(steps: SetupStep[], opts: { demo?: boolean; tour?: boolean; hasIssues?: boolean } = {}): SetupStepKey {
  if (opts.tour && opts.hasIssues) return "done";
  if (opts.demo) return "intro";
  const open = steps.find((s) => s.key !== "done" && !s.optional && !s.done);
  return open?.key ?? "done";
}

/** The steps either side of this one (null at the ends). */
export function neighbours(steps: SetupStep[], key: SetupStepKey): { prev: SetupStep | null; next: SetupStep | null; index: number } {
  const index = Math.max(0, steps.findIndex((s) => s.key === key));
  return { prev: steps[index - 1] ?? null, next: steps[index + 1] ?? null, index };
}

/** Whose feedback the Desk sorts: the demo's "Runner feedback", a described app's "Feedback from shoppers", else "Feedback". */
export function deskFeedbackFrom(project: ProfileSource): string {
  if (project.kind === "demo") return "Runner feedback";
  const p = parseProfile(project.product_profile);
  return p ? `Feedback from ${p.audience}` : "Feedback";
}

/**
 * How far setup is, for the sidebar and the first-run Desk: the steps that ask for something (not the welcome or the
 * last page), how many are done, whether every required one is, and the step Start here would open on.
 */
export function setupSummary(steps: SetupStep[]): { done: number; total: number; complete: boolean; next: SetupStepKey } {
  const counted = steps.filter((s) => s.key !== "intro" && s.key !== "done");
  return {
    done: counted.filter((s) => s.done).length,
    total: counted.length,
    complete: counted.every((s) => s.optional || s.done),
    next: startStep(steps),
  };
}
