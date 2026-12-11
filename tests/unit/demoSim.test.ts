import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import type { IssueDetail } from "@/lib/queries/issueDetail";
import { SIM_DRAFT_MS, SIM_FLOW, SIM_ME, SIM_SIGN_IN, SIM_WRITE_MS, nameOf, simulate, simulatePatch, simulateSolutions, withDemoProposals, type SimStep } from "@/lib/demo/sim";
import { provenanceLabel } from "@/lib/proposals";
import { buildHandoffTask, handoffInputFor } from "@/lib/handoff/task";
import { GENERIC_PROFILE } from "@/lib/product/profile";
import { DIAGNOSIS_RUN_MS, diagnosisState } from "@/lib/diagnosis/model";
import { DEMO_MOCKUPS, SIM_FINDINGS, SIM_PROPOSALS } from "@/lib/demo/mockups.generated";
import { stageOf } from "@/components/triage/views";
import { ISSUES, WAITING_ON_FIRST_STEP } from "../../scripts/demo/snapshot";

const NOW = Date.parse("2026-12-10T12:00:00Z");
const solution = (id: string, title: string, target: string, recommended = false) => ({
  id, rank: 1, title, summary: `${title}, in short.`, tradeoffs: null, effort: "S", risk: "low", recommended, mode: "variant", target_frames: [target],
  origin: "ai" as const, edited_at: null, edited_by_email: null, has_original: false,
});
const issue = (o: Partial<IssueDetail> = {}): IssueDetail => ({
  project_id: "p", id: "i1", short_id: "ABC123", title: "Restore purchase does nothing", problem_statement: "Restore spins and nothing happens.",
  type: "bug", lane: null, status: "new", importance: 5, ease: 3, people_count: 1, decision: null, breakdown: null, owner_id: null, owner_email: null,
  project: { kind: "demo" } as IssueDetail["project"], job: null, quotes: [], emotion: null, audiences: [],
  flow: [{ frame_id: "plus/paywall", title: "Pacely Plus", confidence: 0.9, evidence: null }],
  solutions: [solution("s1", "Say what Restore found, with Retry", "plus/paywall", true), solution("s2", "Something else", "plus/paywall")],
  screens: [{ frame_id: "plus/paywall", title: "Pacely Plus", suggested: true }],
  draft: null, activity: [], followups: null, diagnosis: null, reporters: { slack: [], others: [{ name: "Noah Kim", where: "Support call" }] },
  pull_requests: [], build: null, ...o,
});
const steps = (r: ReturnType<typeof simulate>): SimStep[] => { if ("error" in r) throw new Error(r.error); return r.steps; };
const stage = (d: IssueDetail, now: number) => stageOf({ status: d.status as never, draft: d.draft, proposal: { count: d.solutions.length }, type: d.type, diagnosis: d.diagnosis }, now);

describe("a demo visitor's first step", () => {
  it("runs, then finds the ready-made cause, then has proposals written from it", () => {
    const [running, done, written] = steps(simulate(issue(), "diagnose", null, NOW));
    expect(running.at).toBe(0);
    expect(diagnosisState("bug", running.d.diagnosis, NOW)).toBe("running");
    expect(running.d.diagnosis?.steps.join(" ")).toContain("Noah Kim");
    expect(done.at).toBe(DIAGNOSIS_RUN_MS);
    expect(done.d.diagnosis?.status).toBe("done");
    expect(done.d.diagnosis?.finding?.headline).toBe(SIM_FINDINGS["Restore purchase does nothing"].headline);
    // Proposals land after the finding, as the page waits for them (Workspace's writingFromDiagnosis).
    expect(written.at).toBe(DIAGNOSIS_RUN_MS + SIM_WRITE_MS);
    expect(written.d.activity[0].kind).toBe("proposals_ready");
    expect(Date.parse(written.d.activity[0].at)).toBeGreaterThanOrEqual(Date.parse(done.d.diagnosis!.finished_at!));
    expect(stage(written.d, NOW + DIAGNOSIS_RUN_MS + SIM_WRITE_MS)).toBe("proposal_ready");
  });
  it("writes the ready-made proposals for an issue seeded without any", () => {
    const [w] = steps(simulate(issue({ title: "App slow to open", solutions: [] }), "propose", null, NOW));
    expect(w.at).toBe(SIM_WRITE_MS);
    expect(w.d.solutions.map((s) => s.title)).toEqual(SIM_PROPOSALS["App slow to open"].map((s) => s.title));
  });
});

describe("a demo visitor's mock-up", () => {
  it("draws the ready-made shots for the proposal they were made for, then ships on Approve", () => {
    const [start, ready] = steps(simulate(issue(), "draft", { solutionId: "s1" }, NOW));
    expect(stage(start.d, NOW)).toBe("drafting");
    expect(ready.at).toBe(SIM_DRAFT_MS);
    expect(stage(ready.d, NOW)).toBe("review");
    const m = DEMO_MOCKUPS["Restore purchase does nothing"];
    expect(ready.d.draft?.before).toEqual([{ frame_id: "plus/paywall", url: m.current }]);
    expect(ready.d.draft?.after).toEqual([{ frame_id: "plus/paywall", url: m.proposed }]);
    expect(ready.d.draft?.frames[0].changed).toBe(m.changed);
    const [shipped] = steps(simulate(ready.d, "approve", null, NOW + 10_000));
    expect(stage(shipped.d, NOW)).toBe("shipped");
  });
  it("draws a schematic of any other proposal, and draws again after Request changes", () => {
    const [, ready] = steps(simulate(issue(), "draft", { solutionId: "s2" }, NOW));
    expect(ready.d.draft?.after[0].url).toMatch(/^data:image\/svg\+xml/);
    const [again, redrawn] = steps(simulate(ready.d, "request-changes", { note: "Bigger Retry" }, NOW));
    expect(again.d.activity[0]).toMatchObject({ kind: "changes_requested", payload: { note: "Bigger Retry" } });
    expect(stage(redrawn.d, NOW)).toBe("review");
  });
  it("says to sign in for what it doesn't play, and keeps header edits in the browser", () => {
    expect(simulate(issue(), "flow", null, NOW)).toEqual({ error: SIM_FLOW });
    expect(simulate(issue(), "followups", null, NOW)).toEqual({ error: SIM_SIGN_IN });
    expect(simulatePatch(issue(), { assign: "me" }, NOW)).toMatchObject({ owner_email: "you@demo" });
    expect(simulatePatch(issue(), { title: "Restore is broken" }, NOW)).toMatchObject({ title: "Restore is broken" });
  });
});

describe("the ready-made results", () => {
  const byTitle = new Map(ISSUES.map((i) => [i.title, i]));
  it("match a seeded issue and one of its proposals, and their shots exist", () => {
    for (const [title, m] of Object.entries(DEMO_MOCKUPS)) {
      const spec = byTitle.get(title);
      expect(spec, title).toBeTruthy();
      const proposals = spec!.solutions.length ? spec!.solutions : SIM_PROPOSALS[title] ?? [];
      expect(proposals.map((s) => s.title), title).toContain(m.solution);
      for (const url of [m.current, m.proposed]) expect(existsSync(`public${url}`), url).toBe(true);
    }
  });
  it("give every issue left for a visitor a finding, and every issue without proposals some", () => {
    for (const key of WAITING_ON_FIRST_STEP) expect(SIM_FINDINGS[ISSUES.find((i) => i.key === key)!.title], key).toBeTruthy();
    for (const i of ISSUES.filter((x) => !x.solutions.length)) expect(SIM_PROPOSALS[i.title], i.key).toBeTruthy();
  });
});

describe("the demo's proposals", () => {
  it("offers a choice on every issue: two or more proposals, seeded or ready to write", () => {
    for (const i of ISSUES) {
      const n = i.solutions.length || (SIM_PROPOSALS[i.title]?.length ?? 0);
      expect(n, i.title).toBeGreaterThanOrEqual(2);
      expect(i.solutions.filter((s) => s.recommended).length, i.title).toBeLessThanOrEqual(1);
    }
  });
  it("fills in seeded proposals a database seeded earlier is missing, once each and with one recommended", () => {
    const d = withDemoProposals(issue({ solutions: [solution("s1", "Say what Restore found, with Retry", "plus/paywall", true)] }));
    expect(d.solutions.map((s) => s.title)).toEqual(ISSUES.find((i) => i.title === "Restore purchase does nothing")!.solutions.map((s) => s.title));
    expect(d.solutions.filter((s) => s.recommended)).toHaveLength(1);
    expect(new Set(d.solutions.map((s) => s.id)).size).toBe(d.solutions.length);
    expect(withDemoProposals(d)).toBe(d);
    // An issue with none yet gets them when a visitor asks (simulate's propose), not before.
    const none = issue({ solutions: [] });
    expect(withDemoProposals(none)).toBe(none);
  });
  it("lets a visitor write their own, edit PMA's, restore it and remove their own", () => {
    const ok = (r: ReturnType<typeof simulateSolutions>) => { if ("error" in r) throw new Error(r.error); return r; };
    const added = ok(simulateSolutions(issue(), "POST", "", { text: "Ask them to sign in with the account they bought Plus on. Then retry." }, NOW));
    const own = added.d.solutions.find((s) => s.id === added.id)!;
    expect(own).toMatchObject({ title: "Ask them to sign in with the account they bought Plus on", origin: "pm", target_frames: ["plus/paywall"] });
    expect(provenanceLabel(own, SIM_ME).label).toBe("Yours");
    expect(added.d.activity[0].kind).toBe("proposal_added");

    const edited = ok(simulateSolutions(added.d, "PATCH", "/s1", { text: "Say what Restore found." }, NOW)).d;
    const s1 = edited.solutions.find((s) => s.id === "s1")!;
    expect(s1).toMatchObject({ summary: "Say what Restore found.", title: "Say what Restore found, with Retry", has_original: true });
    expect(provenanceLabel(s1, SIM_ME).label).toBe("Edited by you");
    const restored = ok(simulateSolutions(edited, "PATCH", "/s1", { restore: true }, NOW)).d.solutions.find((s) => s.id === "s1")!;
    expect(restored).toMatchObject({ summary: "Say what Restore found, with Retry, in short.", has_original: false, edited_at: null });

    expect(simulateSolutions(edited, "DELETE", "/s1", null, NOW)).toHaveProperty("error");
    expect(ok(simulateSolutions(edited, "DELETE", `/${added.id}`, null, NOW)).d.solutions.some((s) => s.id === added.id)).toBe(false);
    expect(simulateSolutions(issue(), "POST", "", { text: "  " }, NOW)).toEqual({ error: "Write what you would do" });
  });
  it("names a visitor's proposal by its first sentence, kept short", () => {
    expect(nameOf("Add a Retry button.\nIt should also log the failure.")).toBe("Add a Retry button");
    expect(nameOf("When Restore finds nothing on this account, say which store account it checked and how to switch").length).toBeLessThanOrEqual(60);
  });
  it("builds Copy task for Claude Code from a visitor's own proposal", () => {
    const d = issue({ project: { kind: "demo", repo_full_name: null, profile: GENERIC_PROFILE } as unknown as IssueDetail["project"] });
    const md = buildHandoffTask(handoffInputFor(d, { repo_full_name: null, watched_branch: null }, { id: "x", title: "Sign in again", summary: "Ask for the account Plus was bought on.", tradeoffs: null }));
    expect(md).toContain("Sign in again");
    expect(md).toContain("PMA: ABC123");
  });
});
