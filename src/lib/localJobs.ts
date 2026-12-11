// The scheduled jobs for a copy running on a laptop (npm run dev or dev:public). On a server, something outside the
// app calls the cron routes: pg_cron every 5 minutes (/api/cron/process) and Vercel once a day (/api/cron/daily). A
// local copy has neither, so the dev server calls them itself, with the same CRON_SECRET, while it runs:
//   - /api/cron/process every 5 minutes: retries feedback, picks up Build it runs, catches Slack up, refreshes Sentry;
//   - /api/cron/daily when it hasn't run for a day (the last run is kept in .next/, so restarts don't repeat it):
//     ages priorities, posts the Slack digest, and runs the Granola, PostHog and Sentry catch-ups.
// Started from src/instrumentation.ts in development only. PMA_LOCAL_JOBS=0 turns it off.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export const PROCESS_EVERY_MS = 5 * 60_000;
export const DAILY_EVERY_MS = 24 * 60 * 60_000;
const FIRST_RUN_AFTER_MS = 20_000; // let the server finish starting
const DAILY_CHECK_MS = 60 * 60_000;
const STATE_FILE = path.join(process.cwd(), ".next", "pma-local-jobs.json");

/** Whether the daily job is due: never run, an unreadable time, or a day or more ago. */
export function dailyDue(lastRun: string | null | undefined, now: number): boolean {
  const t = lastRun ? Date.parse(lastRun) : NaN;
  return !Number.isFinite(t) || now - t >= DAILY_EVERY_MS;
}

/** One short line for the terminal when /api/cron/process did something, or null when it had nothing to do. */
export function processSummary(body: { processed?: number; builds?: number; sentry?: number } | null): string | null {
  if (!body) return null;
  const parts = [
    body.processed ? `${body.processed} feedback ${body.processed === 1 ? "source" : "sources"} retried` : "",
    body.builds ? `${body.builds} Build it ${body.builds === 1 ? "run" : "runs"} picked up` : "",
    body.sentry ? `Sentry refreshed for ${body.sentry} ${body.sentry === 1 ? "app" : "apps"}` : "",
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

/** Why the jobs won't start here, or null when they will. */
export function localJobsProblem(env: Record<string, string | undefined>): string | null {
  if (env.PMA_LOCAL_JOBS === "0") return "off (PMA_LOCAL_JOBS=0)";
  if (!env.CRON_SECRET) return "off: CRON_SECRET isn't set in .env.local (npm run setup adds one)";
  return null;
}

const log = (s: string) => console.log(`[jobs] ${s}`);

async function call(route: "process" | "daily"): Promise<unknown> {
  // The port is set once the dev server listens, which is before the first run.
  const r = await fetch(`http://localhost:${process.env.PORT || 3000}/api/cron/${route}`, {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` }, signal: AbortSignal.timeout(300_000),
  });
  if (!r.ok) throw new Error(`/api/cron/${route} answered ${r.status}`);
  return r.json().catch(() => null);
}

function lastDaily(): string | null {
  try { return (JSON.parse(readFileSync(STATE_FILE, "utf8")) as { daily?: string }).daily ?? null; } catch { return null; }
}
function saveDaily(at: string) {
  try {
    if (!existsSync(path.dirname(STATE_FILE))) mkdirSync(path.dirname(STATE_FILE), { recursive: true });
    writeFileSync(STATE_FILE, JSON.stringify({ daily: at }));
  } catch { /* a missing record only means the daily job may run again */ }
}

const g = globalThis as { __pmaLocalJobs?: boolean };

export function startLocalJobs() {
  if (g.__pmaLocalJobs) return; // the dev server can load this more than once
  g.__pmaLocalJobs = true;
  const problem = localJobsProblem(process.env);
  if (problem) { log(`Scheduled jobs are ${problem}.`); return; }
  log("Scheduled jobs run here while the dev server does: feedback retries and Sentry every 5 minutes, the daily catch-up once a day.");

  let processing = false;
  const runProcess = async () => {
    if (processing) return; // the last run is still going
    processing = true;
    try {
      const summary = processSummary((await call("process")) as Parameters<typeof processSummary>[0]);
      if (summary) log(summary);
    } catch (e) {
      log(`The 5-minute job failed: ${(e as Error).message}`);
    } finally {
      processing = false;
    }
  };
  let dailyRunning = false;
  const runDaily = async () => {
    if (dailyRunning || !dailyDue(lastDaily(), Date.now())) return;
    dailyRunning = true;
    try {
      await call("daily");
      saveDaily(new Date().toISOString());
      log("Daily catch-up done: priorities aged; Granola, PostHog and Sentry refreshed; the Slack digest posted where set up.");
    } catch (e) {
      log(`The daily job failed: ${(e as Error).message}. It tries again within the hour.`);
    } finally {
      dailyRunning = false;
    }
  };

  setTimeout(() => {
    void runProcess().then(runDaily);
    setInterval(() => void runProcess(), PROCESS_EVERY_MS).unref();
    setInterval(() => void runDaily(), DAILY_CHECK_MS).unref();
  }, FIRST_RUN_AFTER_MS).unref();
}
