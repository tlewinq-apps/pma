import { describe, expect, it } from "vitest";
import { DAILY_EVERY_MS, dailyDue, localJobsProblem, processSummary } from "@/lib/localJobs";

describe("the scheduled jobs on a laptop", () => {
  const now = Date.parse("2026-12-10T12:00:00Z");

  it("runs the daily job when it never ran, the record is unreadable, or a day has passed", () => {
    expect(dailyDue(null, now)).toBe(true);
    expect(dailyDue("not a date", now)).toBe(true);
    expect(dailyDue(new Date(now - DAILY_EVERY_MS).toISOString(), now)).toBe(true);
    expect(dailyDue(new Date(now - DAILY_EVERY_MS + 60_000).toISOString(), now)).toBe(false);
  });

  it("says nothing when the 5-minute job had nothing to do", () => {
    expect(processSummary({ processed: 0, builds: 0, sentry: 0 })).toBeNull();
    expect(processSummary(null)).toBeNull();
  });

  it("says what the 5-minute job did, in words", () => {
    expect(processSummary({ processed: 1, builds: 0, sentry: 2 })).toBe("1 feedback source retried, Sentry refreshed for 2 apps");
    expect(processSummary({ processed: 3, builds: 1 })).toBe("3 feedback sources retried, 1 Build it run picked up");
  });

  it("starts only with a CRON_SECRET, and can be turned off", () => {
    expect(localJobsProblem({ CRON_SECRET: "x" })).toBeNull();
    expect(localJobsProblem({})).toMatch(/CRON_SECRET/);
    expect(localJobsProblem({ CRON_SECRET: "x", PMA_LOCAL_JOBS: "0" })).toMatch(/PMA_LOCAL_JOBS=0/);
  });
});
