// The first run: how far setup is (the sidebar's ring and the Desk's card), the first-run Desk's three states (ways in,
// reading the first feedback, waiting for the Claude key) and the notice's words for owners and for members.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined }) }));

import { setupSteps, setupSummary, type OnboardingState } from "@/lib/product/onboarding";
import { FirstRunDesk } from "@/components/onboarding/FirstRunDesk";
import { ClaudeNotice } from "@/components/onboarding/ClaudeNotice";
import { SAMPLE_FEEDBACK } from "@/lib/product/firstRun";
import { onlyDemo } from "@/lib/demo/publicDemo";

const fresh: OnboardingState = { repo: false, claude: false, profile: false, slack: false, tools: 0, feedback: false, team: false };
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");

describe("setupSummary", () => {
  it("counts the steps that ask for something, not the welcome or the last page", () => {
    expect(setupSummary(setupSteps(fresh))).toEqual({ done: 0, total: 7, complete: false, next: "intro" });
  });

  it("is complete once every required step is done, whatever optional ones are left", () => {
    const s = setupSummary(setupSteps({ ...fresh, repo: true, claude: true, profile: true, feedback: true }, { tools: { sentry: true } }));
    expect(s).toMatchObject({ done: 6, total: 7, complete: true, next: "done" });
    // Sentry is required: without it setup isn't complete, and Start here opens on it.
    expect(setupSummary(setupSteps({ ...fresh, repo: true, claude: true, profile: true, feedback: true }))).toMatchObject({ complete: false, next: "sentry" });
  });

  it("counts a picked tool's screen", () => {
    expect(setupSummary(setupSteps(fresh, { picked: ["slack"] })).total).toBe(8);
  });
});

const progress = { done: 2, total: 6, complete: false, next: "github" as const, claude: true };
const desk = (over: Partial<Parameters<typeof FirstRunDesk>[0]> = {}) =>
  text(renderToStaticMarkup(createElement(FirstRunDesk, { appName: "Stride", base: "/acme/stride", progress, reading: 0, waiting: 0, canEdit: true, ...over })));

describe("the first-run Desk", () => {
  it("offers three ways in, an example and how far setup is", () => {
    const t = desk();
    expect(t).toContain("Your Desk fills up as feedback arrives");
    for (const w of ["Try a sample", "Paste a real conversation", "Connect where it lives"]) expect(t).toContain(w);
    expect(t).toContain("Example: what lands here");
    expect(t).toContain("2 of 6 steps done");
    expect(t).not.toContain("Claude key");
  });

  it("says the first feedback is being read, without the ways in", () => {
    const t = desk({ reading: 1 });
    expect(t).toContain("PMA is reading your first feedback");
    expect(t).not.toContain("Try a sample");
  });

  it("puts the key first when there's none, and doesn't promise a minute or two", () => {
    const t = desk({ progress: { ...progress, claude: false }, reading: 1, waiting: 1 });
    expect(t).toContain("One piece of feedback is waiting for it.");
    expect(t).not.toContain("PMA is reading");
    expect(desk({ progress: { ...progress, claude: false } })).toContain("once your Claude key is in");
  });

  it("leaves the setup card out once setup is done, and for members", () => {
    expect(desk({ progress: { ...progress, complete: true } })).not.toContain("Finish setting up");
    expect(desk({ canEdit: false })).not.toContain("Finish setting up");
  });
});

describe("the Claude key notice", () => {
  const notice = (canEdit: boolean, waiting = 0) => renderToStaticMarkup(createElement(ClaudeNotice, { href: "/a/b/welcome?step=claude", canEdit, waiting }));

  it("gives owners the way to add it", () => {
    expect(notice(true)).toContain('href="/a/b/welcome?step=claude"');
    expect(text(notice(true, 3))).toContain("3 pieces of feedback are waiting for it.");
  });

  it("tells members who adds it, with no button", () => {
    expect(notice(false)).not.toContain("href=");
    expect(text(notice(false))).toContain("An owner or admin adds the key.");
  });
});

it("labels the sample as a sample", () => {
  expect(SAMPLE_FEEDBACK.who).toMatch(/sample/i);
  expect(SAMPLE_FEEDBACK.where).toMatch(/sample/i);
});

describe("a company of your own beside the demo", () => {
  const app = (slug: string, role: string) => ({ org: { slug }, role });
  it("lets the demo's owner (your login on your own copy) make one", () => {
    expect(onlyDemo([app("demo", "owner")])).toBe(true);
  });
  it("never a demo visitor, someone with a company already, or someone in none", () => {
    expect(onlyDemo([app("demo", "viewer")])).toBe(false);
    expect(onlyDemo([app("demo", "owner"), app("acme", "owner")])).toBe(false);
    expect(onlyDemo([])).toBe(false);
  });
});
