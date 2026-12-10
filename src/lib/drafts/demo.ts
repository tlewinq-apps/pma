// Demo drafter, pure core. When no design repo + GitHub token is configured, Implement still runs end to end:
// the draft is recorded as `demo`, advances to ready after DEMO_DRAFT_MS (checked lazily on read, no timers), and
// gets schematic before/after frames rendered here. The database side lives in demoRepo.ts.
import { branchName } from "./callback";

export const DEMO_DRAFT_MS = 6_000;

export type DraftBackend = "github" | "mock" | "demo";

/**
 * Whether the deployment's GITHUB_TOKEN may act for an app: only for the demo app. Any company owner or admin can
 * point their own app at any public repository (POST /api/apps/[appId]/repo), so a customer app never dispatches,
 * merges, closes or reads anything with that token. Its repository is read through openRepo (no token) until the
 * PMA GitHub App gives it a token of its own.
 */
export function mayUseDeploymentToken(kind: string | null | undefined): boolean {
  return kind === "demo";
}

/**
 * Who drafts a mockup. `mock` (DRAFT_BACKEND=mock) plays the GitHub Action in-app through the real dispatch and
 * callback contract (drafts/mockRunner.ts); `github` runs Marver in Actions, for the demo app only (it needs the
 * deployment's token, see mayUseDeploymentToken); `demo` renders schematic frames directly.
 */
export function draftBackend(
  app: { kind: string | null | undefined; repo_full_name: string | null | undefined },
  token: string | null | undefined,
  mode: string | null | undefined = process.env.DRAFT_BACKEND,
): DraftBackend {
  if (mode === "mock") return "mock";
  return mayUseDeploymentToken(app.kind) && app.repo_full_name && token ? "github" : "demo";
}

export function demoAdvanceDue(d: { status: string; demo: boolean; created_at: string } | null | undefined, now: number): boolean {
  if (!d || !d.demo || d.status !== "dispatched") return false;
  const t = Date.parse(d.created_at);
  return Number.isFinite(t) && now - t >= DEMO_DRAFT_MS;
}

export const demoBranch = (shortId: string, title: string, draftId: string) => branchName(shortId, title, draftId).replace(/^pma\//, "demo/");

export { demoFrameModel, renderDemoFrame, type DemoFrameInput, type DemoFrameModel } from "./demoFrame";
