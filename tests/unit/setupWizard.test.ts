// Start here, one step per screen: the steps' order (basics, Your tools and a screen per picked tool, then feedback, team and the tour),
// where it opens, the tools waiting on the Claude key and repository, what each screen says once its connector is in,
// and a repository name that ends in "." never getting a second full stop.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined }) }));
vi.mock("@/components/app/AppContext", () => ({ useApp: () => ({ api: (p: string) => `/api/apps/x${p}`, appId: "x" }) }));

import { neighbours, parsePickedTools, PICKABLE_TOOLS, setupSteps, startStep, stepFrom, type OnboardingState } from "@/lib/product/onboarding";
import { stepContent, type StepContext } from "@/components/onboarding/SetupSteps";
import { SetupStage, StepFrame } from "@/components/onboarding/SetupWizard";

const fresh: OnboardingState = { repo: false, claude: false, profile: false, slack: false, tools: 0, feedback: false, team: false };
const off = (tool: string) => ({ tool, state: "off", reason: null });
const cards = [
  { ...off("claude"), last4: null, sharedFallback: false },
  { ...off("slack"), offered: true, reachable: false, team: null, channels: [], needsChannels: false, prefix: "closet", error: null },
  { ...off("marver"), repo: null, path: null, screens: null, flows: null, appRepo: "acme/Closet." },
  { ...off("posthog"), region: null, project: null, auth: null, pick: null, lastSync: null },
  { ...off("sentry"), org: null, project: null, selfHosted: false, pick: null, lastSync: null },
  { ...off("granola"), last4: null, webhook: false, here: true, target: null, lastSync: null },
] as never[];

function ctx(state: OnboardingState, over: Partial<StepContext> = {}): StepContext {
  // Every tool picked, so each tool's screen is in the walk.
  const steps = setupSteps(state, { picked: PICKABLE_TOOLS });
  return {
    state, steps, path: "/acme/app/welcome", base: "/acme/app", href: (p) => `/acme/app${p}`, membersHref: "/acme/settings/members",
    canEdit: true, appName: "Closet", companyName: "Acme", who: "what people say about Closet", repo: state.repo ? "acme/Closet." : null, branch: null,
    profile: null, sources: 0, members: 1, widgetSnippet: "<script></script>", apiUrl: "http://x/api/v1/feedback",
    cards, flash: null, github: null, githubFlash: null, demo: null, tour: null, appId: "x", picked: null, connectedTools: {}, ...over,
  };
}
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ");
const screen = (key: Parameters<typeof stepContent>[0], c: StepContext) =>
  text(renderToStaticMarkup(createElement(StepFrame, { steps: c.steps, current: key, path: c.path, ...stepContent(key, c) })));

describe("setupSteps", () => {
  it("walks the basics, Your tools, Sentry (required), then feedback, the team and the tour: nine screens before any tool is picked", () => {
    expect(setupSteps(fresh).map((s) => s.key)).toEqual(["intro", "github", "claude", "product", "tools", "sentry", "feedback", "team", "done"]);
    expect(setupSteps(fresh).filter((s) => s.optional).map((s) => s.key)).toEqual(["tools", "team"]);
    expect(setupSteps(fresh, { picked: [] }).find((s) => s.key === "sentry")).toMatchObject({ optional: false, done: false });
    expect(setupSteps(fresh, { tools: { sentry: true } }).find((s) => s.key === "sentry")?.done).toBe(true);
  });

  it("gives each picked tool a screen after Your tools, in a fixed order", () => {
    expect(setupSteps(fresh, { picked: ["marver", "slack"] }).map((s) => s.key)).toEqual(["intro", "github", "claude", "product", "tools", "slack", "sentry", "marver", "feedback", "team", "done"]);
    expect(setupSteps(fresh, { picked: PICKABLE_TOOLS }).filter((s) => s.optional).map((s) => s.key)).toEqual(["tools", "slack", "posthog", "granola", "marver", "team"]);
  });

  it("keeps a connected tool's screen whatever was picked", () => {
    expect(setupSteps({ ...fresh, slack: true }, { picked: [] }).map((s) => s.key)).toContain("slack");
    expect(setupSteps(fresh, { tools: { granola: true } }).find((s) => s.key === "granola")?.done).toBe(true);
  });

  it("counts Your tools as done once a choice is made, even none, or a tool is connected", () => {
    const tools = (o: Parameters<typeof setupSteps>[1]) => setupSteps(fresh, o).find((s) => s.key === "tools")?.done;
    expect(tools({})).toBe(false);
    expect(tools({ picked: [] })).toBe(true);
    expect(tools({ tools: { sentry: true } })).toBe(true);
  });

  it("reads the picks from the cookie: known tools only, and no cookie is no choice yet", () => {
    expect(parsePickedTools(undefined)).toBeNull();
    expect(parsePickedTools("")).toEqual([]);
    expect(parsePickedTools("marver, slack,evil,slack")).toEqual(["slack", "marver"]);
  });

  it("gives the demo the welcome, how feedback is sorted, joining Slack and the tour", () => {
    expect(setupSteps(fresh, { demo: true }).map((s) => s.key)).toEqual(["intro", "feedback", "slack", "done"]);
  });

  it("ticks each tool's screen from its own connection", () => {
    const steps = setupSteps({ ...fresh, tools: 1 }, { tools: { sentry: true }, picked: PICKABLE_TOOLS });
    expect(steps.find((s) => s.key === "sentry")?.done).toBe(true);
    expect(steps.find((s) => s.key === "posthog")?.done).toBe(false);
  });
});

describe("startStep", () => {
  it("opens on the welcome for a new app, then on the first required step still to do", () => {
    expect(startStep(setupSteps(fresh))).toBe("intro");
    expect(startStep(setupSteps({ ...fresh, claude: true }))).toBe("github");
    expect(startStep(setupSteps({ ...fresh, repo: true }))).toBe("claude");
    expect(startStep(setupSteps({ ...fresh, claude: true, repo: true }))).toBe("product");
    // Optional tools are never where it opens; Sentry is required, so with the basics in it comes next, then feedback.
    expect(startStep(setupSteps({ ...fresh, claude: true, repo: true, profile: true }))).toBe("sentry");
    expect(startStep(setupSteps({ ...fresh, claude: true, repo: true, profile: true }, { tools: { sentry: true } }))).toBe("feedback");
    expect(startStep(setupSteps({ ...fresh, claude: true, repo: true, profile: true, feedback: true }, { tools: { sentry: true } }))).toBe("done");
  });

  it("opens the tour's step for a first sign-in once there are issues, and the welcome for the demo", () => {
    expect(startStep(setupSteps(fresh), { tour: true, hasIssues: true })).toBe("done");
    expect(startStep(setupSteps(fresh), { tour: true, hasIssues: false })).toBe("intro");
    expect(startStep(setupSteps(fresh, { demo: true }), { demo: true })).toBe("intro");
  });

  it("takes a step from the URL only when it's one of this app's", () => {
    expect(stepFrom("sentry", setupSteps(fresh, { picked: ["sentry"] }))).toBe("sentry");
    expect(stepFrom("sentry", setupSteps(fresh))).toBe("sentry"); // required, so always one of the app's
    expect(stepFrom("posthog", setupSteps(fresh))).toBeNull();
    expect(stepFrom("sentry", setupSteps(fresh, { demo: true }))).toBeNull();
    expect(stepFrom("../settings", setupSteps(fresh))).toBeNull();
  });

  it("knows the steps either side", () => {
    const n = neighbours(setupSteps(fresh, { picked: PICKABLE_TOOLS }), "slack");
    expect([n.prev?.key, n.next?.key, n.index]).toEqual(["tools", "sentry", 5]);
    expect(neighbours(setupSteps(fresh), "intro").prev).toBeNull();
    expect(neighbours(setupSteps(fresh), "done").next).toBeNull();
  });
});

describe("the screens", () => {
  it("says where each step sits, and offers to skip what's optional or leave a basic for later", () => {
    const c = ctx(fresh);
    expect(screen("sentry", c)).toContain("Step 7 of 13 · Connect your tools Connect Sentry");
    expect(screen("posthog", c)).toContain("Step 8 of 13 · Connect your tools · Optional");
    expect(screen("posthog", c)).toContain("Skip for now");
    expect(screen("sentry", c)).toContain("Do this later");
    expect(screen("claude", c)).toContain("Do this later");
    expect(screen("intro", c)).toContain("Start setup");
  });

  it("keeps Slack and the tools waiting on the Claude key and the repository, with a way to each", () => {
    const t = screen("sentry", ctx(fresh));
    expect(t).toContain("This opens once your repository and Claude key are in.");
    expect(t).toMatch(/Go to Repository.*Go to Claude/);
    expect(screen("sentry", ctx({ ...fresh, claude: true, repo: true }))).not.toContain("This opens once");
  });

  it("says what's true once a connector is in, and Continue takes over from Skip", () => {
    const state = { ...fresh, claude: true, repo: true };
    const t = screen("github", ctx(state, { branch: "main" }));
    expect(t).toContain("Connected to acme/Closet. on main");
    expect(t).not.toMatch(/Closet\.\./);
    expect(t).toContain("Continue");
    expect(t).not.toContain("Do this later");
  });

  it("lists every step on the last screen, ticked or still to do", () => {
    const t = screen("done", ctx({ ...fresh, claude: true }));
    expect(t).toContain("Almost there");
    expect(t).toMatch(/Claude Done/);
    expect(t).toMatch(/Repository To do/);
    expect(t).toMatch(/Sentry To do/);
    expect(t).toMatch(/PostHog Optional/);
    expect(t).toContain("Go to the Desk");
  });

  it("shows the whole window: where you are, Finish later and the step you're on", () => {
    const html = renderToStaticMarkup(createElement(SetupStage, { steps: setupSteps(fresh), current: "github", path: "/acme/app/welcome", appName: "Closet", exitHref: "/acme/app" }, null));
    expect(text(html)).toMatch(/02 \/ 09/);
    expect(text(html)).toContain("Finish later");
    const current = (html.match(/<a [^>]*aria-current="step"[^>]*>/g) ?? []);
    expect(current).toHaveLength(1);
    expect(current[0]).toContain('href="/acme/app/welcome?step=github"');
  });

  it("offers the tools as tiles on Your tools, with its own way on", () => {
    const t = screen("tools", ctx(fresh));
    expect(t).toContain("What else does your team use?");
    for (const name of ["Slack", "Sentry", "PostHog", "Granola", "Marver"]) expect(t).toContain(name);
    // Sentry is required, so it's always picked and Continue always has somewhere to go.
    expect(t).toContain("Sentry Required");
    expect(t).toContain("Set up Sentry");
    expect((t.match(/Back/g) ?? []).length).toBe(1);
  });
});
