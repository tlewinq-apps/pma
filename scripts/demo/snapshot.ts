// A pre-computed pipeline result for the Pacely demo sources, so the UI can be explored before any
// Anthropic / Voyage key exists. Rubric values are hand-labelled (the same judgments the rate stage makes);
// importance, ease, people count and lane come from the app's real scoring code.
import { alignSpan } from "../../src/lib/text";
import { aggregateSignals, computeEase, explainImportance, peopleParts, routeLane, type ScoreInputs } from "../../src/lib/scoring";
import type { IssueType, Lane, Scope } from "../../src/lib/types";
import { parseAlertRules, type AlertRules } from "../../src/lib/alerts/rules";
import { checkSteps, fallbackFinding } from "../../src/lib/diagnosis/checks";
import type { Diagnosis, DiagnosisFinding } from "../../src/lib/diagnosis/model";
import { SCREENS } from "./pacely";

/**
 * One issue of each type still waits on its first step, so someone exploring can press Run diagnostics, Scope it,
 * Find where it fits and Map the steps for themselves. Every other issue starts with that step done.
 */
export const WAITING_ON_FIRST_STEP = ["restore-purchase", "streak-freeze", "find-long-runs", "challenge-steps"] as const;

/** Hand-written findings for the issues a demo is likeliest to open; the rest are built by fallbackFinding. */
const FINDINGS: Record<string, Omit<DiagnosisFinding, "where" | "confidence">> = {
  "plan-days-reset": {
    headline: "Saving the plan sends an empty list of training days when only the race date changed, and the server treats an empty list as every day.",
    cause: "Saving the plan sends an empty list of training days when only the race date changed, and the server treats an empty list as every day.",
    facts: [], evidence: ["14 runners had their training days set to all seven this week, right after changing their race date.", "None of them had touched the day chips."],
    logging_added: ["A log line for each plan save, with which fields changed and the training days before and after."],
  },
  "weekly-summary": {
    headline: "One This week recap on Today every Sunday: distance against the goal, the longest run, and next week's key workout.",
    facts: [{ label: "Who wants it", text: "Runners on a plan who sit down on Sunday to look back and get ready for the week." }, { label: "How they cope today", text: "They add up their runs from Past workouts by hand, or screenshot Progress." }],
    evidence: ["\"I add up my week on Sunday night, and I'd love the app to just tell me.\""], logging_added: [],
  },
  "repeat-challenge": {
    headline: "It fits on the Challenge screen, as a Rematch button when a challenge ends, that starts the same challenge with the same friend.",
    facts: [{ label: "There today", text: "A finished challenge disappears on Sunday night, and its settings go with it." }, { label: "It touches", text: "The Challenge screen, and the friend's row in Friends where a running rematch would show." }],
    evidence: ["A runner sets up the same weekly challenge from scratch every Monday."], logging_added: [],
  },
  "no-race-option": {
    headline: "Ask whether there's a race before the race date field, so runners without one never make a date up.",
    facts: [{ label: "Steps today", text: "Goal, then a race date, training days, a reminder, and only then the small link under Continue." }, { label: "Where people stall", text: "At Race date, where nothing says a race is optional." }],
    evidence: ["A runner invented a race date in June and only then found the link."], logging_added: [],
  },
};

const screenTitle = (frame: string | undefined) => (frame ? SCREENS.find((s) => s.frame_id === frame)?.title ?? frame : null);

/** The seeded first-step state: none for the issues left for a visitor to run, otherwise a finished run from three days ago. */
function seededDiagnosis(spec: IssueSpec, now: string): Diagnosis | null {
  if ((WAITING_ON_FIRST_STEP as readonly string[]).includes(spec.key)) return null;
  const where = screenTitle(spec.screens.at(-1)?.frame_id) ?? "the affected screen";
  const reporter = spec.units[0]?.speakers[0] ?? null;
  const hand = FINDINGS[spec.key];
  const finding: DiagnosisFinding = hand
    ? { ...hand, where, confidence: "likely" }
    : fallbackFinding(spec.type, { title: spec.title, problem: spec.problem, suspected_cause: spec.rubric.suspected_cause, screen: where, reporter });
  const started = Date.parse(now) - 3 * 86_400_000;
  return {
    status: "done", started_at: new Date(started).toISOString(), finished_at: new Date(started + 12_000).toISOString(), by: null,
    steps: checkSteps(spec.type, where, reporter), finding, simulated: true,
  };
}

/** The community-call sample lifts the training days bug by about 8, so the demo's jump alert fires at 8 points. */
export const DEMO_JUMP_POINTS = 8;

/**
 * Alert rules after a re-seed: choices already made in Settings (recipients, blocking bugs, digest) are kept, and the
 * jump alert is reset so the coffee-morning sample triggers it. A project with no rules yet alerts every member.
 */
export function demoAlertRules(existing: unknown, memberIds: string[]): AlertRules {
  const chosen = !!existing && typeof existing === "object" && Object.keys(existing).length > 0;
  const rules = parseAlertRules(existing);
  return { ...rules, recipients: chosen ? rules.recipients : memberIds, jump: { enabled: true, points: DEMO_JUMP_POINTS } };
}

export type DemoSource = { id: string; kind: string; author: string; channel: string; occurred_at: string; raw_text: string; route?: string };

const DAY = 86_400_000;
/** The day the demo sources were written: their dates are read as how long before this day each one happened. */
export const DEMO_WRITTEN_AT = "2026-10-16T12:00:00Z";
/** The oldest demo feedback lands this many days before the seed, inside urgency's two full-strength weeks. */
export const DEMO_SPAN_DAYS = 12;

/**
 * The demo sources dated relative to now, so a fresh seed reads as current feedback whenever it runs: each keeps its
 * place in the story (oldest first, the widget reports days later, the support call last), with the whole run
 * squeezed into the last DEMO_SPAN_DAYS. Urgency counts people from the last 30 days and fades a report after two
 * quiet weeks, so the September calls would otherwise leave the demo's training days bug at 4 and the Urgent rail empty.
 */
export function datedFromToday<T extends { occurred_at: string }>(sources: T[], now: number = Date.now()): T[] {
  const written = Date.parse(DEMO_WRITTEN_AT);
  const ages = sources.map((s) => { const t = Date.parse(s.occurred_at); return Number.isFinite(t) ? Math.max(0, written - t) : 0; });
  const scale = Math.min(1, (DEMO_SPAN_DAYS * DAY) / Math.max(1, ...ages));
  return sources.map((s, k) => ({ ...s, occurred_at: new Date(now - ages[k] * scale).toISOString() }));
}

type UnitSpec = {
  source: string; quote: string; speakers: string[]; corroborators?: string[]; reported_count?: number;
  sentiment: number; emotion: "frustrated" | "confused" | "neutral" | "pleased" | "delighted";
  signals?: Partial<Record<"blocks_task" | "has_workaround" | "data_loss" | "frequency_words", boolean>>;
};
type SolutionSpec = { title: string; summary: string; tradeoffs: string; effort: "S" | "M" | "L"; risk: "low" | "medium" | "high"; recommended?: boolean; mode: "variant" | "round"; target_frames: string[] };
type IssueSpec = {
  key: string; title: string; problem: string; type: IssueType; job: string | null;
  rubric: { severity: number; clarity: number; scope: Scope; reach: number; rationale: { severity: string; clarity: string; scope: string }; suspected_cause?: string };
  screens: { frame_id: string; confidence: number; evidence: string }[];
  units: UnitSpec[]; solutions: SolutionSpec[];
};

/** Extra sources: in-app widget submissions (so one issue has several recent reports), and a support call about a bug to diagnose. */
export const EXTRA_SOURCES: DemoSource[] = [
  { id: "widget-1", kind: "widget", author: "runner-2291", channel: "In-app widget", occurred_at: "2026-10-12T07:41:00Z", route: "/", raw_text: "The app takes forever to open before my morning run, I just see the Syncing your runs spinner for a while." },
  { id: "widget-2", kind: "widget", author: "runner-0874", channel: "In-app widget", occurred_at: "2026-10-13T16:05:00Z", route: "/", raw_text: "Today keeps showing a loading spinner for ages since the last update." },
  // Feature requests, so the New features rail has real items to triage.
  { id: "widget-3", kind: "widget", author: "runner-1187", channel: "In-app widget", occurred_at: "2026-10-13T08:12:00Z", route: "/", raw_text: "Could I freeze my streak on a rest day? My plan tells me to rest on Monday and then the app takes my streak away for it." },
  // The bug the demo diagnoses first: no error, no repro, and a store or server cause can't be ruled out.
  { id: "support-noah-kim", kind: "paste", author: "Noah Kim", channel: "Support call", occurred_at: "2026-10-15T14:20:00Z", raw_text: "Support call with Noah Kim, a Pacely Plus member.\nStaff: Thanks for calling Pacely support, what's going on?\nNoah: I got a new phone last week and Pacely Plus is gone. I tap Restore purchase, it spins for a second and then nothing happens. No message at all.\nStaff: Have you tried signing out and back in?\nNoah: Yes, twice. My marathon plan is still locked, and I pay for this every year. It's completely blocking me, my race is in six weeks.\nStaff: I'm sorry. Did it show any error?\nNoah: No, nothing. It just goes back to the Plus screen like I never pressed it. It worked on my old phone.\nStaff: Thanks Noah, I'll pass this to the team today." },
  // Two more runners hit by the training days bug, so its issue gathers three channels (the landing page tells this story).
  { id: "widget-5", kind: "widget", author: "runner-4410", channel: "In-app widget", occurred_at: "2026-10-14T06:55:00Z", route: "/plan", raw_text: "I moved my race to April and now my plan has me running every single day. I only run three days a week!" },
  { id: "review-jo-k", kind: "paste", author: "Jo K.", channel: "App Store review", occurred_at: "2026-10-15T09:10:00Z", raw_text: "Three stars. The plans are great, but every time I change my race date it wipes the days I picked and I have to set them all again." },
  { id: "widget-4", kind: "widget", author: "runner-3302", channel: "In-app widget", occurred_at: "2026-10-14T19:40:00Z", route: "/", raw_text: "Can I get a recap of my week every Sunday? I add up my week on Sunday night, and I'd love the app to just tell me." },
];

export const ISSUES: IssueSpec[] = [
  {
    key: "restore-purchase", title: "Restore purchase does nothing", type: "bug", job: "P01",
    problem: "Members who move to a new phone can't get Pacely Plus back: Restore purchase spins and returns to the Plus screen with no message, so the training plan they pay for stays locked.",
    rubric: {
      severity: 5, clarity: 4, scope: "single_screen", reach: 0.7,
      rationale: { severity: "Paying members lose the plan they pay for, weeks before their race.", clarity: "The failure and the expected result are clear, but there are no error details or steps that reproduce it.", scope: "Likely the restore request and the Plus screen's result state." },
      suspected_cause: "The restore request seems to fail or find no purchase, and the screen shows nothing instead of an error. Whether the app store, the server or the app is at fault is unknown.",
    },
    screens: [{ frame_id: "plus/paywall", confidence: 0.9, evidence: "\"I tap Restore purchase, it spins\"" }],
    units: [
      { source: "support-noah-kim", quote: "I tap Restore purchase, it spins for a second and then nothing happens. No message at all.", speakers: ["Noah Kim"], sentiment: -2, emotion: "frustrated", signals: { blocks_task: true } },
      { source: "support-noah-kim", quote: "No, nothing. It just goes back to the Plus screen like I never pressed it. It worked on my old phone.", speakers: ["Noah Kim"], sentiment: -1, emotion: "frustrated" },
    ],
    // Shown after the diagnosis; with a Claude key, the diagnosis writes three fresh ones from what it found.
    solutions: [
      { title: "Say what Restore found, with Retry", summary: "After Restore purchase, stay on the screen and say whether Plus came back, no purchase was found, or the store couldn't be reached, with Retry and a Contact support link.", tradeoffs: "Explains the failure but doesn't fix why the restore fails; diagnostics still need to find the cause.", effort: "S", risk: "low", recommended: true, mode: "variant", target_frames: ["plus/paywall"] },
      { title: "Name the account Restore checked", summary: "When Restore finds no purchase, say which store account it looked in and offer to sign in with the one Plus was bought on.", tradeoffs: "Fixes the common case of a new phone on a different account; does nothing when the store itself fails.", effort: "M", risk: "low", mode: "variant", target_frames: ["plus/paywall"] },
      { title: "Restore on its own after sign-in", summary: "Check for Plus the first time a member signs in on a new phone, so most never need the Restore button.", tradeoffs: "Removes the step for most members; a silent check can still fail without anyone seeing it.", effort: "M", risk: "medium", mode: "variant", target_frames: ["plus/paywall"] },
    ],
  },
  {
    key: "plan-days-reset", title: "Changing the race date resets training days", type: "bug", job: "C03",
    problem: "Saving a new race date puts the training days back to every day of the week, so the plan quietly schedules seven runs in a row and runners train on their rest days.",
    rubric: { severity: 5, clarity: 5, scope: "single_screen", reach: 0.9, rationale: { severity: "The plan is changed without warning, and runners risk injury on days meant for rest.", clarity: "Exact steps, the field that changed and the result are all given.", scope: "Saving the plan form." } },
    screens: [{ frame_id: "progress/stats", confidence: 0.72, evidence: "\"My plan had me running seven days in a row\"" }, { frame_id: "onboarding/plan", confidence: 0.93, evidence: "\"I moved my race date to March\"" }],
    units: [
      { source: "call", quote: "when I saved it my training days went back to every day of the week. My plan had me running seven days in a row and I never touched the days.", speakers: ["Maya Patel"], sentiment: -2, emotion: "frustrated", signals: { data_loss: true } },
      { source: "call", quote: "I had to pick Tuesday, Thursday and Sunday again by hand.", speakers: ["Maya Patel"], sentiment: -1, emotion: "frustrated", signals: { has_workaround: true } },
      { source: "widget-5", quote: "I moved my race to April and now my plan has me running every single day. I only run three days a week!", speakers: ["runner-4410"], sentiment: -2, emotion: "frustrated", signals: { data_loss: true } },
      { source: "review-jo-k", quote: "every time I change my race date it wipes the days I picked and I have to set them all again.", speakers: ["Jo K."], sentiment: -1, emotion: "frustrated", signals: { frequency_words: true, has_workaround: true } },
    ],
    solutions: [
      { title: "Keep every field when saving", summary: "Save only the field that changed, then show the saved goal, race date and training days before Continue returns to Today.", tradeoffs: "Adds a short confirmation to every edit.", effort: "S", risk: "low", recommended: true, mode: "variant", target_frames: ["onboarding/plan"] },
      { title: "Ask before changing training days", summary: "When a new race date would change the plan, list the training days that change and ask before saving.", tradeoffs: "Keeps runners in control, but adds a question to an edit that should just work.", effort: "S", risk: "low", mode: "variant", target_frames: ["onboarding/plan"] },
      { title: "Undo after saving the plan", summary: "A short Undo bar after saving, which puts the goal, race date and training days back as they were.", tradeoffs: "A safety net, not a fix: the days still reset until someone presses Undo.", effort: "S", risk: "low", mode: "variant", target_frames: ["onboarding/plan"] },
    ],
  },
  {
    key: "reminder-wrong-time", title: "Workout reminder arrives at the wrong time", type: "bug", job: "T02",
    problem: "After travelling, the workout reminder keeps arriving at the old time zone's hour, 3 am instead of 6:30 am, while Reminders still shows 6:30 AM.",
    rubric: { severity: 4, clarity: 5, scope: "new_flow_backend", reach: 0.8, rationale: { severity: "It wakes the runner every night; turning it off is the only way out.", clarity: "The setting, the trip and the wrong time are all named.", scope: "Reminder scheduling, not a screen change." }, suspected_cause: "The send time seems saved in the time zone the runner signed up in, so it doesn't follow the phone after a trip." },
    screens: [{ frame_id: "settings/reminders", confidence: 0.88, evidence: "\"I opened Reminders and it still says Send at 6:30 AM\"" }],
    units: [
      { source: "call", quote: "Since I got back from a trip to Tokyo they arrive at three in the morning, even though I set them for six thirty.", speakers: ["Maya Patel"], sentiment: -2, emotion: "frustrated" },
      { source: "call", quote: "I turned Workout reminder off and on again, and it still comes at three. It wakes me up every night now.", speakers: ["Maya Patel"], sentiment: -2, emotion: "frustrated", signals: { frequency_words: true } },
    ],
    solutions: [
      { title: "Follow the phone's time zone", summary: "Re-schedule the workout reminder whenever the phone's time zone changes, and show the time zone under Send at.", tradeoffs: "Runners who want home time while travelling lose it unless there's a setting for it.", effort: "M", risk: "low", recommended: true, mode: "round", target_frames: ["settings/reminders"] },
      { title: "Ask after a time zone change", summary: "When the phone's time zone changes, ask once whether reminders should follow it or keep home time.", tradeoffs: "Respects travellers who want home time; one more prompt after every trip.", effort: "M", risk: "low", mode: "round", target_frames: ["settings/reminders"] },
      { title: "Show the time zone under Send at", summary: "Name the time zone Send at uses, with a one-tap switch to the phone's.", tradeoffs: "Smallest change; runners still have to notice and fix it themselves.", effort: "S", risk: "low", mode: "round", target_frames: ["settings/reminders"] },
    ],
  },
  {
    key: "app-slow", title: "App slow to open", type: "bug", job: "X01",
    problem: "Opening the app has become several seconds slower since a recent update, sometimes stuck on Syncing your runs or a spinner on Today.",
    rubric: { severity: 2, clarity: 2, scope: "new_flow_backend", reach: 0.6, rationale: { severity: "Annoying, not blocking.", clarity: "No device or timing details yet.", scope: "Startup performance, not a design change." }, suspected_cause: "Something added in the last update probably runs before Today can show, perhaps the run sync. Which step, and on which phones, is unknown." },
    screens: [{ frame_id: "today/index", confidence: 0.62, evidence: "widget route /" }],
    units: [
      { source: "call", quote: "The app has been feeling a bit slow to open lately, it takes a few seconds longer than it used to.", speakers: ["Maya Patel"], sentiment: -1, emotion: "neutral" },
      { source: "widget-1", quote: "The app takes forever to open before my morning run, I just see the Syncing your runs spinner for a while.", speakers: ["runner-2291"], sentiment: -1, emotion: "frustrated" },
      { source: "widget-2", quote: "Today keeps showing a loading spinner for ages since the last update.", speakers: ["runner-0874"], sentiment: -1, emotion: "frustrated", signals: { frequency_words: true } },
    ],
    solutions: [],
  },
  {
    key: "share-image-cropped", title: "Shared progress image is cut off", type: "bug", job: "F02",
    problem: "The progress image made for sharing to Instagram crops the bottom, so the personal bests are missing from the picture.",
    rubric: { severity: 2, clarity: 5, scope: "single_screen", reach: 0.5, rationale: { severity: "An embarrassing share, but nothing is lost.", clarity: "Where it was shared and what is missing are named.", scope: "The share image's layout." }, suspected_cause: "The share image is probably drawn at a fixed height that is too short once the personal bests are added, so the last row falls off." },
    screens: [{ frame_id: "progress/stats", confidence: 0.8, evidence: "\"when I share my progress to Instagram\"" }],
    units: [{ source: "slack", quote: "when I share my progress to Instagram the image cuts off the bottom, so my personal bests aren't in the picture.", speakers: ["Leo Martins"], sentiment: -1, emotion: "neutral" }],
    solutions: [],
  },
  {
    key: "repeat-challenge", title: "Can't restart a finished challenge", type: "add_on", job: "F01",
    problem: "A challenge disappears when it ends on Sunday night, so friends who race every week set it up from scratch each Monday.",
    rubric: { severity: 3, clarity: 5, scope: "single_screen", reach: 0.7, rationale: { severity: "Setting it up again every week slows runners down and some stop bothering.", clarity: "The wanted restart and today's behaviour are both clear.", scope: "A Rematch action on one screen, shown on the friend's row." } },
    screens: [{ frame_id: "challenge/head-to-head", confidence: 0.9, evidence: "\"restart a challenge with the same friend\"" }],
    units: [{ source: "email", quote: "I'd love to restart a challenge with the same friend when it ends. Right now it disappears on Sunday night and I have to set it up from scratch every week.", speakers: ["Sam Rivera"], sentiment: -1, emotion: "neutral", signals: { frequency_words: true } }],
    solutions: [
      { title: "Rematch button when it ends", summary: "When a challenge ends, a Rematch button starts the same challenge with the same friend for next week; a running rematch shows on the friend's row.", tradeoffs: "Friends who want a different challenge still go through the full setup.", effort: "S", risk: "low", recommended: true, mode: "variant", target_frames: ["challenge/head-to-head"] },
      { title: "Repeat every week", summary: "A Repeat every week switch when starting a challenge, so it starts again on its own until either friend turns it off.", tradeoffs: "No tap at all for regular rivals; challenges can keep running after people lose interest.", effort: "M", risk: "low", mode: "variant", target_frames: ["challenge/head-to-head"] },
      { title: "Past challenges with Start again", summary: "Finished challenges stay in a Past list on the challenge screen, each with Start again.", tradeoffs: "Lets runners restart any old challenge, but it's one more list to scroll.", effort: "M", risk: "low", mode: "variant", target_frames: ["challenge/head-to-head"] },
    ],
  },
  {
    key: "find-long-runs", title: "No way to find past long runs", type: "add_on", job: "T03",
    problem: "Past workouts are listed by date only, so runners who want to look back at their long runs before a race scroll for ages.",
    rubric: { severity: 3, clarity: 4, scope: "single_screen", reach: 0.5, rationale: { severity: "Runners scroll for a long time to find workouts.", clarity: "The wanted way to find workouts is clear; which kinds matter is not.", scope: "A filter on the past workouts list." } },
    screens: [{ frame_id: "workout/summary", confidence: 0.85, evidence: "\"past workouts are only listed by date\"" }],
    units: [{ source: "note", quote: "Two runners said they want to look back at their past long runs before a race, but past workouts are only listed by date, so they scroll for ages to find them.", speakers: ["Runner"], reported_count: 1, sentiment: -1, emotion: "frustrated" }],
    solutions: [
      { title: "Workout type chips", summary: "Chips above Past workouts: All, Long run, Intervals, Easy run, Race.", tradeoffs: "Smallest change; runners still scroll within a type.", effort: "S", risk: "low", recommended: true, mode: "round", target_frames: ["workout/summary"] },
      { title: "Longest runs collection", summary: "A Long runs section that lists every run over 12 km, longest first.", tradeoffs: "Answers the request exactly, but only for long runs.", effort: "M", risk: "low", mode: "round", target_frames: ["workout/summary"] },
      { title: "Search workouts", summary: "A search box that matches notes, workout types and distances in past workouts.", tradeoffs: "Most flexible; more to build, and runners must know what to type.", effort: "M", risk: "medium", mode: "round", target_frames: ["workout/summary"] },
    ],
  },
  {
    key: "no-race-option", title: "No race option is hidden", type: "streamline", job: "C01",
    problem: "Runners who aren't training for a race can't see how to say so: the option is a small link under Continue, so they make up a race date and get a plan that builds to a race they never entered.",
    rubric: { severity: 4, clarity: 5, scope: "single_screen", reach: 0.8, rationale: { severity: "A made-up race date gives a plan that peaks and tapers for nothing.", clarity: "Where the option is and what went wrong are both named.", scope: "Moving one choice on one screen." } },
    screens: [{ frame_id: "onboarding/plan", confidence: 0.93, evidence: "\"I couldn't find any way to say so\"" }],
    units: [{ source: "email", quote: "When I set up my plan I'm not training for any race, I just want to run three times a week, and I couldn't find any way to say so. I made up a race date in June, and only afterwards spotted the small link under the Continue button.", speakers: ["Sam Rivera"], sentiment: -1, emotion: "confused" }],
    solutions: [
      { title: "Ask about a race first", summary: "A Training for a race? switch at the top of the plan; turning it off hides Race date and offers a steady weekly plan instead.", tradeoffs: "One more control on the first screen of the plan.", effort: "S", risk: "low", recommended: true, mode: "variant", target_frames: ["onboarding/plan"] },
      { title: "Make Race date optional", summary: "Mark Race date optional, with a No race yet choice under it that builds a steady weekly plan.", tradeoffs: "Smallest change; runners without a race still read past a race question first.", effort: "S", risk: "low", mode: "variant", target_frames: ["onboarding/plan"] },
      { title: "Two kinds of plan up front", summary: "Start the plan with two cards, Train for a race and Run regularly, each leading to its own short setup.", tradeoffs: "Clearest for both groups, but a new first screen to build and keep.", effort: "M", risk: "medium", mode: "variant", target_frames: ["onboarding/plan"] },
    ],
  },
  {
    key: "challenge-steps", title: "Starting a challenge takes too many taps", type: "streamline", job: "F01",
    problem: "Starting a challenge means going to Friends, finding the friend, opening them and choosing a challenge, and even the button on Today only opens the Friends list.",
    rubric: { severity: 3, clarity: 4, scope: "multi_screen", reach: 0.8, rationale: { severity: "A runner gave up halfway the first time.", clarity: "Every step is listed; the wanted shortcut is implied.", scope: "Today, Friends and Challenge." } },
    screens: [{ frame_id: "friends/list", confidence: 0.86, evidence: "\"You go to Friends, find them, tap their name\"" }, { frame_id: "challenge/head-to-head", confidence: 0.7, evidence: "\"then pick which challenge\"" }],
    units: [{ source: "slack", quote: "starting a challenge with a friend takes way too many taps? You go to Friends, find them, tap their name, then pick which challenge.", speakers: ["Leo Martins"], corroborators: ["Ana Souza"], sentiment: -1, emotion: "frustrated" }],
    solutions: [
      { title: "Recent friends on Today", summary: "Challenge a friend on Today opens a sheet of recent rivals, so a challenge is two taps away.", tradeoffs: "Fastest for regulars; still a sheet to scan.", effort: "M", risk: "low", recommended: true, mode: "round", target_frames: ["today/index"] },
      { title: "Challenge on each friend's row", summary: "Each row in Friends starts this week's distance challenge straight away, skipping the challenge choice.", tradeoffs: "Removes a step; runners who want a different challenge lose the choice up front.", effort: "S", risk: "low", mode: "round", target_frames: ["friends/list"] },
      { title: "Remember the last challenge", summary: "Keep the challenge a runner picked last time and skip asking again.", tradeoffs: "Smallest change; saves one step only.", effort: "S", risk: "low", mode: "variant", target_frames: ["challenge/head-to-head"] },
    ],
  },
  {
    key: "stats-terms", title: "Progress terms go unexplained", type: "streamline", job: "C02",
    problem: "Progress shows Training load and VO2 max with no explanation, so runners look them up elsewhere or never know whether a number is good.",
    rubric: { severity: 2, clarity: 4, scope: "copy", reach: 0.7, rationale: { severity: "Runners leave the app to understand their own progress.", clarity: "The confusing terms are named.", scope: "Short explanations on one screen." } },
    screens: [{ frame_id: "progress/stats", confidence: 0.9, evidence: "\"Progress says Training load 412 and nothing explains it\"" }],
    units: [
      { source: "slack", quote: "does anyone actually know what Training load means? Progress says Training load 412 and nothing explains it. I had to look it up.", speakers: ["Chris Park"], corroborators: ["Leo Martins"], sentiment: -1, emotion: "confused" },
      { source: "note", quote: "Everyone liked the Progress charts, but nobody could say what VO2 max means", speakers: ["Runner"], reported_count: 4, sentiment: -1, emotion: "confused" },
    ],
    solutions: [],
  },
  {
    key: "trial-terms-unclear", title: "Trial doesn't say it becomes yearly", type: "streamline", job: "P01",
    problem: "The Pacely Plus screen never says the free trial turns into a $59.99 yearly plan, so runners are surprised by the charge on day eight.",
    rubric: { severity: 4, clarity: 5, scope: "copy", reach: 0.6, rationale: { severity: "An unexpected charge costs trust and invites refunds.", clarity: "The missing price and when it is charged are both named.", scope: "The price line on one screen." } },
    screens: [{ frame_id: "plus/paywall", confidence: 0.9, evidence: "\"nothing on the screen said it would turn into a yearly plan\"" }],
    units: [{ source: "email", quote: "nothing on the screen said it would turn into a yearly plan. I was charged $59.99 on day eight, which I wasn't expecting at all.", speakers: ["Sam Rivera"], sentiment: -2, emotion: "frustrated" }],
    solutions: [
      { title: "Show the price after the trial", summary: "Under 7 days free: \"then $59.99 a year, charged on day 8\", and a reminder the day before the trial ends.", tradeoffs: "Some runners may not start the trial once the price is plain.", effort: "S", risk: "low", recommended: true, mode: "variant", target_frames: ["plus/paywall"] },
      { title: "Pick monthly or yearly first", summary: "Before the trial starts, let runners choose monthly or yearly, each with the price it becomes after the trial.", tradeoffs: "Honest and flexible; a monthly option may bring in less than yearly.", effort: "M", risk: "medium", mode: "variant", target_frames: ["plus/paywall"] },
      { title: "Remind before the trial ends", summary: "A notification two days before the trial ends, with the yearly price and a link to cancel.", tradeoffs: "Fixes the surprise charge, but the Plus screen itself still doesn't say it.", effort: "S", risk: "low", mode: "variant", target_frames: ["plus/paywall"] },
    ],
  },
  {
    key: "weekly-summary", title: "Weekly training recap", type: "new_feature", job: "T01",
    problem: "Runners add up their week by hand every Sunday and want the app to recap it: distance against the goal, the longest run and what's next.",
    rubric: { severity: 2, clarity: 4, scope: "new_flow_backend", reach: 0.7, rationale: { severity: "Planning takes longer, but nothing is blocked.", clarity: "The wanted recap and when it is used are named.", scope: "A new recap and where it shows." } },
    screens: [{ frame_id: "today/index", confidence: 0.7, evidence: "\"a recap of my week every Sunday\"" }],
    units: [{ source: "widget-4", quote: "Can I get a recap of my week every Sunday? I add up my week on Sunday night, and I'd love the app to just tell me.", speakers: ["runner-3302"], sentiment: 0, emotion: "neutral" }],
    solutions: [
      { title: "This week recap on Today", summary: "On Sundays, a card at the top of Today with the week's distance against the goal, the longest run and next week's key workout.", tradeoffs: "Only seen by runners who open the app on Sunday.", effort: "M", risk: "low", recommended: true, mode: "round", target_frames: ["today/index"] },
      { title: "Sunday evening push", summary: "A notification every Sunday evening with three lines about the week, opening the recap.", tradeoffs: "Reaches everyone with reminders on; easy to swipe away.", effort: "M", risk: "low", mode: "round", target_frames: ["settings/reminders"] },
      { title: "Week tab in Progress", summary: "A Week view in Progress that lays out all seven days with each run.", tradeoffs: "Most complete, but a new place to find.", effort: "L", risk: "medium", mode: "round", target_frames: ["progress/stats"] },
    ],
  },
  {
    key: "streak-freeze", title: "Keep the streak on rest days", type: "new_feature", job: "T01",
    problem: "Runners lose their streak on the rest days their own plan gives them, and want a way to keep it.",
    rubric: { severity: 3, clarity: 4, scope: "new_flow_backend", reach: 0.6, rationale: { severity: "Losing a long streak makes runners skip rest, or give up on the streak altogether.", clarity: "The wanted behaviour and when it matters are named.", scope: "A new streak rule and where it shows." } },
    screens: [{ frame_id: "today/index", confidence: 0.75, evidence: "\"keep her streak on a planned rest day\"" }, { frame_id: "settings/reminders", confidence: 0.55, evidence: "\"Streak at risk\" alert fires on rest days" }],
    units: [
      { source: "widget-3", quote: "Could I freeze my streak on a rest day? My plan tells me to rest on Monday and then the app takes my streak away for it.", speakers: ["runner-1187"], sentiment: -1, emotion: "frustrated" },
      { source: "note", quote: "One runner trains five days a week and asked for a way to keep her streak on a planned rest day, because she lost a 40 day streak to a rest day her own plan gave her.", speakers: ["Runner"], sentiment: -1, emotion: "frustrated" },
    ],
    solutions: [
      { title: "Planned rest days keep the streak", summary: "Rest days in the plan count toward the streak automatically, and Streak at risk stays quiet on them.", tradeoffs: "Simplest for runners on a plan; does nothing for unplanned rest.", effort: "S", risk: "low", recommended: true, mode: "round", target_frames: ["today/index"] },
      { title: "Streak freezes", summary: "Two freezes a month that a runner can use on any day, shown next to the streak on Today.", tradeoffs: "Covers unplanned rest too; a new thing to explain.", effort: "M", risk: "low", mode: "round", target_frames: ["today/index"] },
      { title: "Weekly streak", summary: "Count weeks where the runner hit their training days instead of days in a row.", tradeoffs: "Fits training best, but changes what every runner's streak means.", effort: "L", risk: "medium", mode: "round", target_frames: ["today/index"] },
    ],
  },
];

/** Positive feedback: stored as units and mapped to screens ("What's working"), never issues. */
export const PRAISE: (UnitSpec & { screens: { frame_id: string; confidence: number; evidence: string }[] })[] = [
  { source: "slack", quote: "the streak is the best part of my morning. It actually gets me out the door.", speakers: ["Ana Souza"], sentiment: 2, emotion: "delighted", screens: [{ frame_id: "today/index", confidence: 0.86, evidence: "\"the streak is the best part of my morning\"" }] },
  { source: "note", quote: "three runners mentioned that the weekly distance bar on Today is the first thing they check every morning", speakers: ["Runner"], reported_count: 2, sentiment: 2, emotion: "pleased", screens: [{ frame_id: "today/index", confidence: 0.9, evidence: "\"the weekly distance bar on Today\"" }] },
];

export type BuiltUnit = UnitSpec & { span_start: number; span_end: number; type: string };
export type BuiltIssue = Omit<IssueSpec, "units"> & {
  units: BuiltUnit[]; importance: number; ease: number; lane: Lane; people_count: number; diagnosis: Diagnosis | null;
  breakdown: Record<string, unknown>;
};

function locate(sources: DemoSource[], u: UnitSpec): { span_start: number; span_end: number } {
  const src = sources.find((s) => s.id === u.source);
  if (!src) throw new Error(`unknown source ${u.source}`);
  const span = alignSpan(src.raw_text, u.quote);
  if (!span) throw new Error(`quote not found in ${u.source}: ${u.quote.slice(0, 40)}…`);
  return { span_start: span.start, span_end: span.end };
}

/**
 * Pure: align every quote to its source and score every issue with the production scoring code. `now` is when the
 * newest report counts as heard (the seed treats every issue as reported today).
 */
export function buildSnapshot(sources: DemoSource[], now: string = new Date().toISOString()): { issues: BuiltIssue[]; praise: (BuiltUnit & { screens: { frame_id: string; confidence: number; evidence: string }[] })[] } {
  const issues = ISSUES.map((spec) => {
    const units = spec.units.map((u) => ({ ...u, ...locate(sources, u), type: spec.type }));
    const people = peopleParts(units.map((u) => ({ speakers: u.speakers, corroborators: u.corroborators ?? [], reportedCount: u.reported_count ?? 0 })));
    const peopleCount = people.distinct + 0.5 * people.reported;
    const meanSentiment = units.reduce((a, u) => a + u.sentiment, 0) / units.length;
    const mappingConfidence = spec.screens.length ? Math.max(...spec.screens.map((s) => s.confidence)) : 0;
    const inputs: ScoreInputs = {
      severity: spec.rubric.severity, reach: spec.rubric.reach, peopleCount, meanSentiment, frustrated: units.some((u) => u.emotion === "frustrated"),
      lastReportAt: now, distinctPeople: people.distinct, reportedByOthers: people.reported,
    };
    const { total: importance, points } = explainImportance({ ...inputs, daysSinceLastReport: 0 });
    const signals = aggregateSignals(units.map((u) => ({ severity_signals: u.signals ?? null })));
    const ease = computeEase({ scope: spec.rubric.scope, clarity: spec.rubric.clarity, mappingConfidence });
    const lane = routeLane({ importance, ease, type: spec.type, recentReports7d: units.length });
    return { ...spec, units, importance, ease, lane, people_count: peopleCount, diagnosis: seededDiagnosis(spec, now), breakdown: { ...spec.rubric, peopleCount, mappingConfidence, meanSentiment, inputs, points, signals } };
  });
  const praise = PRAISE.map((p) => ({ ...p, ...locate(sources, p), type: "praise" }));
  return { issues, praise };
}
