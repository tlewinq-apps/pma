// Shared Pacely demo catalog: the jobs runners hire the app for, and the screens of its built-in Marver canvas
// (demo/pacely-design), standing in for a real design repo until one is connected.

export const JOBS = [
  { code: "T01", section: "Daily training", title: "See today's workout and keep my streak", current_flow_md: "- Open the app\n- Read Today\n- Tap Start workout" },
  { code: "T02", section: "Daily training", title: "Get reminded to run at the right time", current_flow_md: "- Open Reminders\n- Turn on Workout reminder\n- Choose a time" },
  { code: "T03", section: "Daily training", title: "Log how a workout went" },
  { code: "C01", section: "My plan", title: "Set up my training plan", current_flow_md: "- Choose a goal\n- Pick the race date\n- Pick training days\n- Choose a reminder time\n- Continue to Today" },
  { code: "C02", section: "My plan", title: "Understand my progress" },
  { code: "C03", section: "My plan", title: "Change my plan", current_flow_md: "- Open Progress\n- Tap Edit plan\n- Change the goal, race date or training days\n- Continue" },
  { code: "F01", section: "Friends", title: "Challenge a friend", current_flow_md: "- Open Friends\n- Tap a friend\n- Choose a challenge\n- Watch the scores" },
  { code: "F02", section: "Friends", title: "Share my progress" },
  { code: "P01", section: "Pacely Plus", title: "Start or restore Pacely Plus", current_flow_md: "- Tap Try Plus on Today\n- Read what Plus adds\n- Start free trial, or Restore purchase" },
  { code: "X01", section: "Outside the runner jobs", title: "App speed and reliability" },
];

export const SCREENS = [
  { frame_id: "today/index", scene: "today", title: "Today", description: "Today's planned workout with Start workout, the streak, the weekly distance goal, Friends and Log shortcuts, a Try Plus banner" },
  { frame_id: "onboarding/plan", scene: "onboarding", title: "Your plan", description: "Goal, race date, training days as chips, reminder time, Continue; a small I'm not training for a race link. Also opens from Edit plan" },
  { frame_id: "progress/stats", scene: "progress", title: "Progress", description: "Weekly distance bars for six weeks, personal bests, training load and VO2 max, Share progress, Edit plan" },
  { frame_id: "friends/list", scene: "friends", title: "Friends", description: "Friends with their distance this week; tap a friend to open a challenge; Add a friend" },
  { frame_id: "challenge/head-to-head", scene: "challenge", title: "Challenge", description: "You and a friend: which challenge (most distance this week, fastest 5K), who leads, both progress bars, Send a cheer; ends on Sunday" },
  { frame_id: "workout/summary", scene: "workout", title: "Workout summary", description: "After a run: distance, time and pace, how it felt as chips, a note, Save workout; past workouts listed by date" },
  { frame_id: "settings/reminders", scene: "settings", title: "Reminders", description: "Workout reminder push and the time it is sent, Streak at risk alerts, Friend activity" },
  { frame_id: "plus/paywall", scene: "plus", title: "Pacely Plus", description: "What Plus adds (full training plans, audio coaching, advanced stats), the 7 day free trial, Start free trial, Restore purchase" },
];
