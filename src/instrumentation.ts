// Runs once when the server starts. In development (a copy on a laptop) it starts the scheduled jobs a server would
// get from pg_cron and Vercel (src/lib/localJobs.ts). Deployed, it does nothing.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "development") return;
  (await import("./lib/localJobs")).startLocalJobs();
}
