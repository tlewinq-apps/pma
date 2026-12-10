// The public demo's ready-made mock-ups. A visitor's Mock it up plays in the browser (src/lib/demo/sim.ts) and shows
// one of these: the recommended proposal of each Pacely issue, drawn as edits to the real screen in
// demo/pacely-design, with what changed marked as the design agent marks it (data-pma). `npm run demo:mockups` applies
// the edits, checks each result parses as a Marver frame, renders before and after to public/landing/mockups and writes
// src/lib/demo/mockups.generated.ts. No model is called, so a fresh copy of PMA gets the same demo.

export type DemoMockup = {
  /** The issue's title, as seeded (scripts/demo/snapshot.ts). */
  issue: string;
  /** The proposal it draws (its title). */
  solution: string;
  frame_id: string;
  /** What changed, in one line, as the design agent writes it. */
  changed: string;
  /** Style keys added to the frame's `s` table. */
  styles?: string;
  /** [find, replace] on the screen's source; each find must occur once. */
  edits: [string, string][];
};

export const MOCKUPS: DemoMockup[] = [
  {
    issue: "Restore purchase does nothing", solution: "Say what Restore found, with Retry", frame_id: "plus/paywall",
    changed: "After Restore purchase the screen stays put and says what it found: no purchase on this account, with Retry and Contact support.",
    styles: `notice: { display: "flex", flexDirection: "column", gap: 6, background: "#3a2a22", border: "1px solid #ff8a6b", borderRadius: 14, padding: 14 },
  noticeHead: { fontSize: 15, fontWeight: 700, margin: 0 },
  noticeRow: { display: "flex", gap: 10, marginTop: 4 },
  retry: { flex: 1, border: 0, borderRadius: 10, padding: 10, fontSize: 14, fontWeight: 600, background: "#fff", color: "#1f1a17" },
  support: { flex: 1, border: "1px solid #6b5b52", borderRadius: 10, padding: 10, fontSize: 14, background: "none", color: "#fff" },`,
    edits: [["<button style={s.link}>Restore purchase</button>", `<button style={s.link}>Restore purchase</button>
      <div style={s.notice} data-pma="new"><p style={s.noticeHead}>No Plus purchase found</p><p style={s.muted}>Check you're signed in to the App Store account you paid with, then try again.</p><div style={s.noticeRow}><button style={s.retry}>Retry</button><button style={s.support}>Contact support</button></div></div>`]],
  },
  {
    issue: "Changing the race date resets training days", solution: "Keep every field when saving", frame_id: "onboarding/plan",
    changed: "Saving keeps the training days the runner chose, and a line above Continue confirms what changed.",
    styles: `saved: { display: "flex", flexDirection: "column", gap: 2, background: "#eaf6ee", border: "1px solid #b9e0c6", borderRadius: 12, padding: 12 },
  savedHead: { fontSize: 14, fontWeight: 700, color: "#1d6b3a", margin: 0 },
  savedText: { fontSize: 13, color: "#2f5c40", margin: 0 },`,
    edits: [
      ['<p style={s.kicker}>Step 2 of 3</p>', '<p style={s.kicker}>Edit plan</p>'],
      ['<label style={s.label}>Race date<input style={s.input} value="March 22, 2027" /></label>', '<label style={s.label}>Race date<input style={s.input} value="April 5, 2027" data-pma="changed" /></label>'],
      ['<div style={s.days}>', '<div style={s.days} data-pma="changed">'],
      ['<button style={s.primary} data-goto="today/index">Continue</button>', `<div style={s.saved} data-pma="new"><p style={s.savedHead}>Race date moved to April 5</p><p style={s.savedText}>Training days kept: Tue, Thu and Sun.</p></div>
      <button style={s.primary} data-goto="today/index">Continue</button>`],
    ],
  },
  {
    issue: "Workout reminder arrives at the wrong time", solution: "Follow the phone's time zone", frame_id: "settings/reminders",
    changed: "Send at follows the phone's time zone and names it, so 6:30 AM in Tokyo is 6:30 AM in Tokyo.",
    edits: [['<p style={s.muted}>Your local time</p>', '<p style={s.muted} data-pma="changed">Follows your phone: Tokyo (GMT+9)</p>']],
  },
  {
    issue: "Can't restart a finished challenge", solution: "Rematch button when it ends", frame_id: "challenge/head-to-head",
    changed: "A finished challenge shows the result and a Rematch button that starts the same challenge for next week.",
    styles: `rematch: { border: 0, borderRadius: 12, padding: 16, fontSize: 16, fontWeight: 600, background: "#1f1a17", color: "#fff" },`,
    edits: [
      ['<h1 style={s.h1}>Most distance this week</h1>', '<h1 style={s.h1}>Most distance last week</h1>'],
      ['<p style={s.muted}>Leo leads by 5.7 km. Ends Sunday at midnight.</p>', '<p style={s.muted} data-pma="changed">Leo won by 5.7 km. Finished Sunday at midnight.</p>'],
      ['<button style={s.primary}>Send a cheer</button>', '<button style={s.rematch} data-pma="new">Rematch next week</button>\n      <button style={s.primary}>Send a cheer</button>'],
    ],
  },
  {
    issue: "No way to find past long runs", solution: "Workout type chips", frame_id: "workout/summary",
    changed: "Chips above Past workouts filter the list by type: All, Long run, Intervals, Easy run, Race.",
    styles: `filters: { display: "flex", gap: 6 },
  filterOn: { padding: "6px 10px", borderRadius: 999, fontSize: 13, background: "#1f1a17", color: "#fff" },
  filterOff: { padding: "6px 10px", borderRadius: 999, fontSize: 13, background: "#fff", color: "#7a6e66", border: "1px solid #f0dcd0" },`,
    edits: [
      ['<p style={s.label}>Past workouts</p>', `<p style={s.label}>Past workouts</p>
      <div style={s.filters} data-pma="new"><span style={s.filterOff}>All</span><span style={s.filterOn}>Long run</span><span style={s.filterOff}>Intervals</span><span style={s.filterOff}>Easy run</span><span style={s.filterOff}>Race</span></div>`],
      ['<div style={s.past}><span>Thu, Dec 3 · Intervals</span><strong>7.5 km</strong></div>', '<div style={s.past} data-pma="changed"><span>Sun, Nov 29 · Long run</span><strong>12.5 km</strong></div>'],
      ['<div style={s.past}><span>Tue, Dec 1 · Easy run</span><strong>5.0 km</strong></div>', '<div style={s.past} data-pma="changed"><span>Sun, Nov 22 · Long run</span><strong>11.0 km</strong></div>'],
    ],
  },
  {
    issue: "No race option is hidden", solution: "Ask about a race first", frame_id: "onboarding/plan",
    changed: "A Training for a race? switch opens the plan; off, Race date goes away and the plan is a steady week.",
    styles: `toggle: { display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", border: "1px solid #f0dcd0", borderRadius: 12, padding: "12px 14px", fontSize: 16 },
  off: { width: 48, height: 28, borderRadius: 14, background: "#e8dcd4", display: "flex", justifyContent: "flex-start", padding: 3, boxSizing: "border-box" },
  knob: { width: 22, height: 22, borderRadius: 11, background: "#fff" },`,
    edits: [
      ['<h1 style={s.h1}>What are you training for?</h1>', '<h1 style={s.h1} data-pma="changed">How do you want to train?</h1>'],
      ['<p style={s.muted}>Your plan builds up to race day around the days you can run.</p>', `<p style={s.muted}>Your plan fits around the days you can run.</p>
      <div style={s.toggle} data-pma="new"><span>Training for a race?</span><span style={s.off}><span style={s.knob} /></span></div>`],
      ['<label style={s.label}>Goal<input style={s.input} value="Half marathon" /></label>', '<label style={s.label}>Goal<input style={s.input} value="Run 3 times a week" data-pma="changed" /></label>'],
      ['<label style={s.label}>Race date<input style={s.input} value="March 22, 2027" /></label>\n', ''],
      ['<button style={s.small}>I\'m not training for a race</button>\n', ''],
    ],
  },
  {
    issue: "Starting a challenge takes too many taps", solution: "Recent friends on Today", frame_id: "today/index",
    changed: "Challenge a friend shows recent rivals right on Today, so a challenge is two taps away.",
    styles: `rivals: { display: "flex", gap: 8 },
  rival: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, background: "#fff", border: "1px solid #f0dcd0", borderRadius: 12, padding: 10, fontSize: 13 },
  avatar: { width: 34, height: 34, borderRadius: 17, background: "#ffe4da", color: "#ff5a36", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" },`,
    edits: [['<div style={s.row}>\n        <button style={s.chip} data-goto="friends/list">Challenge a friend</button>', `<p style={s.label} data-pma="new">CHALLENGE AGAIN</p>
      <div style={s.rivals} data-pma="new"><div style={s.rival}><span style={s.avatar}>L</span>Leo</div><div style={s.rival}><span style={s.avatar}>A</span>Ana</div><div style={s.rival}><span style={s.avatar}>C</span>Chris</div></div>
      <div style={s.row}>
        <button style={s.chip} data-goto="friends/list">Challenge a friend</button>`]],
  },
  {
    issue: "Trial doesn't say it becomes yearly", solution: "Show the price after the trial", frame_id: "plus/paywall",
    changed: "Under 7 days free, the price after the trial and the day it's charged, plus a reminder the day before.",
    styles: `terms: { fontSize: 14, color: "#fff", margin: 0, textAlign: "center" },`,
    edits: [['<p style={s.price}>7 days free</p>', `<p style={s.price}>7 days free</p>
      <p style={s.terms} data-pma="new">Then $59.99 a year, charged on day 8. We'll remind you the day before.</p>`]],
  },
  {
    issue: "Weekly training recap", solution: "This week recap on Today", frame_id: "today/index",
    changed: "On Sundays a recap card opens Today: the week's distance against the goal, the longest run and next week's key workout.",
    styles: `recap: { background: "#1f1a17", color: "#fff", borderRadius: 16, padding: 18, display: "flex", flexDirection: "column", gap: 6 },
  recapLabel: { fontSize: 12, fontWeight: 700, letterSpacing: 1, color: "#ff8a6b", margin: 0 },
  recapLine: { fontSize: 14, color: "#e8dcd4", margin: 0 },`,
    edits: [
      ['<p style={s.kicker}>Tuesday, week 6 of 12</p>', '<p style={s.kicker} data-pma="changed">Sunday, week 6 of 12</p>'],
      ['<section style={s.card}>\n        <p style={s.label}>TODAY\'S WORKOUT</p>', `<section style={s.recap} data-pma="new">
        <p style={s.recapLabel}>YOUR WEEK</p>
        <p style={s.big}>24.6 of 25 km</p>
        <p style={s.recapLine}>Longest run: 12.5 km on Sunday</p>
        <p style={s.recapLine}>Next week's key workout: 6 x 800 m intervals</p>
      </section>
      <section style={s.card}>
        <p style={s.label}>TODAY'S WORKOUT</p>`],
    ],
  },
  {
    issue: "Keep the streak on rest days", solution: "Planned rest days keep the streak", frame_id: "today/index",
    changed: "On a planned rest day Today says so, and the streak stays safe without a workout.",
    styles: `rest: { display: "flex", flexDirection: "column", gap: 2, background: "#eaf6ee", border: "1px solid #b9e0c6", borderRadius: 12, padding: 12 },
  restHead: { fontSize: 14, fontWeight: 700, color: "#1d6b3a", margin: 0 },
  restText: { fontSize: 13, color: "#2f5c40", margin: 0 },`,
    edits: [
      ['<p style={s.kicker}>Tuesday, week 6 of 12</p>', '<p style={s.kicker}>Monday, week 6 of 12</p>'],
      ['<p style={s.big}>Easy run, 5 km</p>', '<p style={s.big} data-pma="changed">Rest day</p>'],
      ['<p style={s.muted}>Keep it conversational: 6:10 to 6:40 per km.</p>\n        <button style={s.primary} data-goto="workout/summary">Start workout</button>', `<p style={s.muted}>Your plan rests today, so your legs are ready for Tuesday.</p>
        <div style={s.rest} data-pma="new"><p style={s.restHead}>Your 12 day streak is safe</p><p style={s.restText}>Planned rest days count toward it.</p></div>`],
    ],
  },
  {
    issue: "Progress terms go unexplained", solution: "Explain each number where it's shown", frame_id: "progress/stats",
    changed: "Training load and VO2 max each get one plain line under the number.",
    styles: `hint: { fontSize: 12, color: "#7a6e66", margin: 0 },`,
    edits: [
      ['<p style={s.muted}>Training load</p><p style={s.num}>412</p>', '<p style={s.muted}>Training load</p><p style={s.num}>412</p><p style={s.hint} data-pma="new">How hard your last 7 days were. Higher than usual: rest well.</p>'],
      ['<p style={s.muted}>VO2 max</p><p style={s.num}>44</p>', '<p style={s.muted}>VO2 max</p><p style={s.num}>44</p><p style={s.hint} data-pma="new">Your aerobic fitness. 44 is good for your age.</p>'],
    ],
  },
  {
    issue: "Shared progress image is cut off", solution: "Size the share image to fit its content", frame_id: "progress/stats",
    changed: "Share progress previews the image first, sized to fit the personal bests.",
    styles: `preview: { fontSize: 12, color: "#7a6e66", margin: 0, textAlign: "center" },`,
    edits: [['<button style={s.primary}>Share progress</button>', '<button style={s.primary} data-pma="changed">Preview and share</button>'],
      ['      <div style={s.row}>\n        <button style={s.primary}', '      <p style={s.preview} data-pma="new">The image grows to fit both personal bests.</p>\n      <div style={s.row}>\n        <button style={s.primary}']],
  },
];

/**
 * Proposals for the issues seeded without any, so a visitor's Write proposals has something to show. Same shape as
 * the seeded solutions (scripts/demo/snapshot.ts).
 */
export const SIM_PROPOSALS: Record<string, { title: string; summary: string; tradeoffs: string; effort: "S" | "M" | "L"; risk: "low" | "medium" | "high"; recommended?: boolean; target_frames: string[] }[]> = {
  "App slow to open": [
    { title: "Show Today before the sync finishes", summary: "Open on Today from what's on the phone, and sync runs in the background with a small Syncing note.", tradeoffs: "Numbers can change a moment after opening.", effort: "M", risk: "low", recommended: true, target_frames: ["today/index"] },
    { title: "Sync only the last week first", summary: "Fetch the last seven days before anything older, so Today has what it needs sooner.", tradeoffs: "Older stats fill in later.", effort: "M", risk: "medium", target_frames: ["today/index"] },
  ],
  "Shared progress image is cut off": [
    { title: "Size the share image to fit its content", summary: "Draw the share image at the height its content needs, and preview it before sharing.", tradeoffs: "Tall images get cropped by some apps' previews.", effort: "S", risk: "low", recommended: true, target_frames: ["progress/stats"] },
    { title: "A square image with bests only", summary: "Share a square card with the two personal bests and the week's distance.", tradeoffs: "Drops the weekly bars.", effort: "S", risk: "low", target_frames: ["progress/stats"] },
  ],
  "Progress terms go unexplained": [
    { title: "Explain each number where it's shown", summary: "One plain line under Training load and VO2 max saying what it means for this runner.", tradeoffs: "Adds text to a compact screen.", effort: "S", risk: "low", recommended: true, target_frames: ["progress/stats"] },
    { title: "Tap a number to learn about it", summary: "Tapping Training load or VO2 max opens a short sheet that explains it.", tradeoffs: "Hidden until tapped.", effort: "S", risk: "low", target_frames: ["progress/stats"] },
  ],
};

/** What a visitor's first step finds on the issues seeded without one (WAITING_ON_FIRST_STEP), by issue title. */
export const SIM_FINDINGS: Record<string, { headline: string; facts: { label: string; text: string }[]; evidence: string[]; logging_added: string[] }> = {
  "Restore purchase does nothing": {
    headline: "Restore asks the store about the account on the new phone, finds no purchase, and the Plus screen drops the empty answer without a word.",
    facts: [],
    evidence: ["Every restore in the last week that found nothing was on a phone signed in less than a day earlier.", "The Plus screen has no state for an empty or failed restore, so it only stops the spinner."],
    logging_added: ["A log line for every restore: what the store answered, whether the account matched, and how long it took."],
  },
  "Keep the streak on rest days": {
    headline: "Runners on a plan lose their streak on the rest days the plan gives them; counting planned rest days covers most of the asks.",
    facts: [
      { label: "Who wants it", text: "runner-1187, and runners on a plan with one or two rest days a week." },
      { label: "How they cope today", text: "Some log a short walk on rest days only to keep the streak." },
      { label: "What Today does", text: "Today shows the streak, but knows nothing about rest days in the plan." },
    ],
    evidence: ["Could I freeze my streak on a rest day?"], logging_added: [],
  },
  "No way to find past long runs": {
    headline: "It fits above Past workouts on the workout summary, where runners already look back.",
    facts: [
      { label: "There today", text: "Past workouts lists runs by date only, newest first." },
      { label: "It touches", text: "Only the Past workouts list; every workout already carries a type." },
    ],
    evidence: ["Long runs are only listed by date."], logging_added: [],
  },
  "Starting a challenge takes too many taps": {
    headline: "A challenge takes five taps over three screens, and most runners challenge the same one or two friends.",
    facts: [
      { label: "Steps today", text: "Today, Challenge a friend, Friends, the friend's row, pick a challenge, Start." },
      { label: "Where people stall", text: "Picking the challenge, which is the same almost every time." },
    ],
    evidence: ["It takes too many taps to start a challenge."], logging_added: [],
  },
};

/**
 * The landing page's before and after (public/landing/pacely-fix-*.png): the training days bug as a runner meets it (the
 * race date moved, and every day switched on), then the mock-up of its fix. Edits to the same screen, as above.
 */
export const LANDING_FIX = {
  issue: "Changing the race date resets training days",
  before: [
    ['<p style={s.kicker}>Step 2 of 3</p>', '<p style={s.kicker}>Edit plan</p>'],
    ['<label style={s.label}>Race date<input style={s.input} value="March 22, 2027" /></label>', '<label style={s.label}>Race date<input style={s.input} value="April 5, 2027" /></label>'],
    ['<span style={s.dayOff}>Mon</span>', '<span style={s.dayOn}>Mon</span>'],
    ['<span style={s.dayOff}>Wed</span>', '<span style={s.dayOn}>Wed</span>'],
    ['<span style={s.dayOff}>Fri</span>', '<span style={s.dayOn}>Fri</span>'],
    ['<span style={s.dayOff}>Sat</span>', '<span style={s.dayOn}>Sat</span>'],
  ] as [string, string][],
};
