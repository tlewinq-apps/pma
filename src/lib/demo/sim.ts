// The public demo, played in the browser. A visitor to the shared demo can't change anything (lib/auth.ts), so each
// button on an issue plays here instead: what the action does becomes a short timeline of the issue's states, built
// from ready-made results (mockups.generated.ts, from scripts/demo/mockups.ts), and the workspace shows each state when
// its time comes. Nothing is sent or saved; a refresh starts the demo over. Pure: the hook lives in
// components/workspace/useDemoSim.ts.
import type { IssueDetail } from "@/lib/queries/issueDetail";
import type { DiagnosisFinding } from "@/lib/diagnosis/model";
import { DIAGNOSIS_RUN_MS } from "@/lib/diagnosis/model";
import { checkSteps, fallbackFinding } from "@/lib/diagnosis/checks";
import { renderDemoFrame } from "@/lib/drafts/demoFrame";
import { ISSUE_TYPES, type IssueType } from "@/lib/types";
import { defaultScreens, snapshotOriginal } from "@/lib/proposals";
import { DEMO_MOCKUPS, DEMO_SOLUTIONS, SIM_FINDINGS, SIM_PROPOSALS } from "./mockups.generated";

/** How long a simulated proposal-writing run and a simulated mock-up take. */
export const SIM_WRITE_MS = 4_000;
export const SIM_DRAFT_MS = 7_000;

/** One state the issue reaches, `at` ms after the visitor pressed the button. */
export type SimStep = { at: number; d: IssueDetail };
export type SimResult = { error: string } | { steps: SimStep[] };

/** Who a visitor is in the demo: what their own and edited proposals are signed with. */
export const SIM_ME = "you@demo";

/** What the demo says when a button stands for something it doesn't simulate. */
export const SIM_SIGN_IN = "That one needs a real app. Sign in with GitHub to try it on yours.";
/** Create full flow has Claude draw the whole journey, so the demo shows the mock-up's own screens instead. */
export const SIM_FLOW = "In the demo this view shows the mock-up's screens. On your own app, Claude draws the whole journey here.";

const iso = (t: number) => new Date(t).toISOString();
let activityIds = -1;
const act = (kind: string, at: number, payload: Record<string, unknown> = {}): IssueDetail["activity"][number] =>
  ({ id: activityIds--, kind, user_id: null, user_email: "you", payload, at: iso(at) });

const screenOf = (d: IssueDetail) => {
  const f = d.flow.at(-1);
  return f ? f.title ?? f.frame_id : null;
};
const reporterOf = (d: IssueDetail) => d.reporters.slack[0] ?? d.reporters.others[0]?.name ?? null;

/** The finding the first step shows: the ready-made one, else what PMA writes without a model. */
export function simFinding(d: IssueDetail): DiagnosisFinding {
  const where = screenOf(d) ?? "the affected screen";
  const hand = SIM_FINDINGS[d.title];
  if (hand) return { ...hand, where, confidence: "likely" };
  return fallbackFinding(d.type, { title: d.title, problem: d.problem_statement, suspected_cause: d.breakdown?.suspected_cause, screen: where, reporter: reporterOf(d) });
}

/** The issue's proposals, or the ready-made ones when it was seeded without any. */
function proposalsFor(d: IssueDetail): IssueDetail["solutions"] {
  if (d.solutions.length) return d.solutions;
  return (SIM_PROPOSALS[d.title] ?? [{ title: `Fix: ${d.title}`, summary: d.problem_statement, tradeoffs: "", effort: "S" as const, risk: "low" as const, recommended: true, target_frames: d.flow.slice(-1).map((f) => f.frame_id) }])
    .map((s, k) => ({ id: `sim-solution-${k}`, rank: k + 1, title: s.title, summary: s.summary, tradeoffs: s.tradeoffs, effort: s.effort, risk: s.risk, recommended: !!s.recommended, mode: "variant", target_frames: s.target_frames, origin: "ai" as const, edited_at: null, edited_by_email: null, has_original: false }));
}

type Solution = IssueDetail["solutions"][number];

/**
 * The issue with every proposal the demo seeds (scripts/demo/snapshot.ts), so a database seeded before some were added
 * still shows them all. Only fills in an issue that has proposals; one without any gets them when a visitor asks.
 */
export function withDemoProposals(d: IssueDetail): IssueDetail {
  const seeded = DEMO_SOLUTIONS[d.title];
  if (!seeded || !d.solutions.length) return d;
  const have = new Set(d.solutions.map((s) => s.title));
  const missing = seeded.filter((s) => !have.has(s.title));
  if (!missing.length) return d;
  const recommended = d.solutions.some((s) => s.recommended);
  const rank = Math.max(...d.solutions.map((s) => s.rank));
  return { ...d, solutions: [...d.solutions, ...missing.map((s, k): Solution => ({
    id: `sim-seeded-${d.id}-${k}`, rank: rank + k + 1, title: s.title, summary: s.summary, tradeoffs: s.tradeoffs, effort: s.effort, risk: s.risk,
    recommended: !recommended && !!s.recommended, mode: s.mode, target_frames: s.target_frames, origin: "ai", edited_at: null, edited_by_email: null, has_original: false,
  }))] };
}

// PMA's own wording of each proposal a visitor edits, so Restore can put it back.
const originals = new Map<string, Pick<Solution, "title" | "summary" | "tradeoffs" | "effort" | "risk" | "mode" | "target_frames">>();
let ownIds = 0;

/** A name for a proposal a visitor writes: its first sentence, short. On a real app, Claude names it. */
export function nameOf(text: string): string {
  const first = text.trim().split(/(?<=[.!?])\s|\n/)[0].replace(/[.!?]+$/, "").trim();
  if (first.length <= 60) return first;
  const cut = first.slice(0, 60);
  return cut.slice(0, cut.lastIndexOf(" ") > 30 ? cut.lastIndexOf(" ") : 60).trim();
}

/**
 * Write your own, Edit, Restore and Remove on a proposal, played in the browser. `method` and `path` are what the
 * proposal list would have sent to /api/issues/[id]/solutions<path>.
 */
export function simulateSolutions(d: IssueDetail, method: string, path: string, body: Record<string, unknown> | null, now: number): { error: string } | { d: IssueDetail; id?: string } {
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (method === "POST") {
    if (!text) return { error: "Write what you would do" };
    const id = `sim-own-${++ownIds}`;
    const own: Solution = {
      id, rank: Math.max(0, ...d.solutions.map((s) => s.rank)) + 1, title: nameOf(text), summary: text, tradeoffs: null, effort: null, risk: null,
      recommended: false, mode: "variant", target_frames: defaultScreens(d.solutions, d.flow.map((f) => f.frame_id)),
      origin: "pm", edited_at: iso(now), edited_by_email: SIM_ME, has_original: false,
    };
    return { d: { ...d, solutions: [...d.solutions, own], activity: [act("proposal_added", now, { title: own.title }), ...d.activity] }, id };
  }
  const id = path.replace(/^\//, "");
  const s = d.solutions.find((x) => x.id === id);
  if (!s) return { error: "That proposal is gone. Refresh to start the demo over." };
  const put = (next: Solution | null, kind: string) => ({ d: {
    ...d, solutions: next ? d.solutions.map((x) => (x.id === id ? next : x)) : d.solutions.filter((x) => x.id !== id),
    activity: [act(kind, now, { title: (next ?? s).title }), ...d.activity],
  } });
  if (method === "DELETE") return s.origin === "pm" ? put(null, "proposal_removed") : { error: "PMA's own proposals can be edited, not removed." };
  if (body?.restore) {
    const o = originals.get(id);
    if (!o) return { error: "There's nothing to restore." };
    originals.delete(id);
    return put({ ...s, ...o, edited_at: null, edited_by_email: null, has_original: false }, "proposal_restored");
  }
  if (!text) return { error: "Write what you would do" };
  if (s.origin === "ai" && !originals.has(id)) originals.set(id, snapshotOriginal(s) as Pick<Solution, "title" | "summary" | "tradeoffs" | "effort" | "risk" | "mode" | "target_frames">);
  return put({ ...s, summary: text, ...(s.origin === "pm" ? { title: nameOf(text) } : {}), edited_at: iso(now), edited_by_email: SIM_ME, has_original: s.origin === "ai" }, "proposal_edited");
}

/** The mock-up of one proposal: the ready-made shots when this is the proposal they draw, else a schematic. */
function mockupOf(d: IssueDetail, solution: IssueDetail["solutions"][number]): Pick<NonNullable<IssueDetail["draft"]>, "before" | "after" | "frames"> {
  const m = DEMO_MOCKUPS[d.title];
  if (m && m.solution === solution.title) {
    return { before: [{ frame_id: m.frame_id, url: m.current }], after: [{ frame_id: m.frame_id, url: m.proposed }], frames: [{ frame_id: m.frame_id, path: m.path, changed: m.changed }] };
  }
  const frame_id = solution.target_frames[0] ?? d.flow.at(-1)?.frame_id ?? "screen";
  const title = d.screens.find((s) => s.frame_id === frame_id)?.title ?? frame_id;
  const description = `${title}: ${solution.summary}`;
  return {
    before: [{ frame_id, url: renderDemoFrame({ title, description, side: "before" }) }],
    after: [{ frame_id, url: renderDemoFrame({ title, description, side: "after", proposal: { title: solution.title, summary: solution.summary } }) }],
    frames: [],
  };
}

function drafting(d: IssueDetail, solution: IssueDetail["solutions"][number], now: number, note?: string): SimStep[] {
  const id = `sim-draft-${now}`;
  const base: NonNullable<IssueDetail["draft"]> = {
    id, status: "dispatched", solution_id: solution.id, demo: true, backend: "demo", pr_url: null, pr_number: null, pr_state: null,
    branch: null, before: [], after: [], marver_paths: [], log_url: null, created_at: iso(now), frames: [], flow: null, canvasUrl: null,
  };
  const started = { ...d, status: "drafting", draft: base, activity: [act(note ? "changes_requested" : "draft_requested", now, note ? { note } : { solution: solution.title }), ...d.activity] };
  const ready = { ...started, status: "draft_ready", draft: { ...base, status: "ready", ...mockupOf(d, solution) }, activity: [act("draft_ready", now + SIM_DRAFT_MS), ...started.activity] };
  return [{ at: 0, d: started }, { at: SIM_DRAFT_MS, d: ready }];
}

/**
 * What pressing a button does to the issue, as the states it goes through. `path` and `body` are what the workspace
 * would have sent to /api/issues/[id]/<path>.
 */
export function simulate(d: IssueDetail, path: string, body: Record<string, unknown> | null, now: number): SimResult {
  switch (path) {
    case "diagnose": {
      const steps = checkSteps(d.type, screenOf(d), reporterOf(d));
      const running = { ...d, diagnosis: { status: "running" as const, started_at: iso(now), by: null, steps, simulated: true } };
      const doneAt = now + DIAGNOSIS_RUN_MS;
      const done = { ...running, diagnosis: { ...running.diagnosis, status: "done" as const, finished_at: iso(doneAt), finding: simFinding(d) }, activity: [act("diagnosed", doneAt), ...d.activity] };
      const written = { ...done, solutions: proposalsFor(d), activity: [act("proposals_ready", doneAt + SIM_WRITE_MS), ...done.activity] };
      return { steps: [{ at: 0, d: running }, { at: DIAGNOSIS_RUN_MS, d: done }, { at: DIAGNOSIS_RUN_MS + SIM_WRITE_MS, d: written }] };
    }
    case "propose":
      return { steps: [{ at: SIM_WRITE_MS, d: { ...d, solutions: proposalsFor(d), activity: [act("proposals_ready", now + SIM_WRITE_MS), ...d.activity] } }] };
    case "draft": {
      const s = d.solutions.find((x) => x.id === body?.solutionId);
      return s ? { steps: drafting(d, s, now) } : { error: "Pick a proposal to mock up." };
    }
    case "request-changes": {
      const s = d.solutions.find((x) => x.id === d.draft?.solution_id);
      return s ? { steps: drafting(d, s, now, String(body?.note ?? "")) } : { error: "There's no mock-up to change." };
    }
    case "approve":
      return { steps: [{ at: 1_200, d: { ...d, status: "shipped", activity: [act("shipped", now + 1_200), act("approved", now), ...d.activity] } }] };
    case "flow":
      return { error: SIM_FLOW };
    default:
      return { error: SIM_SIGN_IN };
  }
}

/** The issue changes a visitor can make from its header (assign, rename, re-label), applied in place. */
export function simulatePatch(d: IssueDetail, body: Record<string, unknown>, now: number): IssueDetail | { error: string } {
  if ("assign" in body) return body.assign ? { ...d, owner_id: "sim-you", owner_email: "you@demo", activity: [act("assigned", now), ...d.activity] } : { ...d, owner_id: null, owner_email: null };
  if (typeof body.title === "string") return { ...d, title: body.title };
  if (typeof body.type === "string" && (ISSUE_TYPES as readonly string[]).includes(body.type)) return { ...d, type: body.type as IssueType };
  return { error: SIM_SIGN_IN };
}
