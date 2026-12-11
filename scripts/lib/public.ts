// The parts of `npm run dev:public` (scripts/dev-public.ts) and setup's Slack step that decide things, kept apart from
// the processes and prompts so they can be tested. A copy on a laptop is at http://localhost:3000, which Slack can't
// reach; dev:public runs it behind a tunnel (a free cloudflared quick tunnel, or an address you bring with --url) and
// gives it that public https address as APP_URL.
import { slackManifest } from "../../src/lib/slack/manifest";
import type { AuthConfig } from "./setup";

/** Every cloudflared quick tunnel address, for Supabase's redirect list: each run gets a new one. */
export const QUICK_TUNNEL_PATTERN = "https://*.trycloudflare.com/**";

/** The quick tunnel's address in cloudflared's log output, or null while it hasn't printed one. */
export function tunnelUrlIn(text: string): string | null {
  return /https:\/\/[a-z0-9-]+\.trycloudflare\.com/.exec(text)?.[0] ?? null;
}

/** Why an address given with --url can't be used, or null. It must be https and nothing but the origin. */
export function publicUrlProblem(url: string): string | null {
  let u: URL;
  try { u = new URL(url); } catch { return "That isn't a URL."; }
  if (u.protocol !== "https:") return "Slack only calls https addresses.";
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname)) return "That's this machine; Slack needs an address on the internet.";
  if (u.pathname !== "/" || u.search || u.hash) return "Give just the address, like https://pma.example.ngrok-free.app.";
  return null;
}

const isQuickTunnel = (url: string) => /^https:\/\/[a-z0-9-]+\.trycloudflare\.com\/?$/.test(url);

/**
 * The redirect list with what GitHub sign-in needs on a public address: every quick tunnel (the pattern), or the one
 * address given. Null when the list already has it. Email sign-in needs nothing here; GitHub sign-in returns to
 * <address>/auth/callback, which Supabase only allows when it is listed.
 */
export function publicAuthPatch(current: AuthConfig, url?: string): { uri_allow_list: string } | null {
  const have = (current.uri_allow_list ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const want = !url || isQuickTunnel(url) ? QUICK_TUNNEL_PATTERN : `${url.replace(/\/+$/, "")}/auth/callback`;
  return have.includes(want) ? null : { uri_allow_list: [...have, want].join(",") };
}

/** Whether a public address is on Supabase's redirect list, so dev:public can say when GitHub sign-in won't work there. */
export function signInCovers(list: string | null | undefined, url: string): boolean {
  const have = (list ?? "").split(",").map((s) => s.trim());
  return have.includes(`${url.replace(/\/+$/, "")}/auth/callback`) || (isQuickTunnel(url) && have.includes(QUICK_TUNNEL_PATTERN));
}

export const SLACK_KEYS = ["SLACK_CLIENT_ID", "SLACK_CLIENT_SECRET", "SLACK_SIGNING_SECRET"] as const;
/** The address the local Slack app was last pointed at, kept in .env.local by dev:public. */
export const SLACK_URL_KEY = "PMA_SLACK_APP_URL";

/**
 * Where this copy's Slack app stands for the address it runs at: none (no app yet), partial (some of its three values
 * are missing), moved (its URLs point at an older address, as after a quick tunnel restarts) or ready.
 */
export function slackState(env: Record<string, string | undefined>, url: string): "none" | "partial" | "moved" | "ready" {
  const set = SLACK_KEYS.filter((k) => env[k]?.trim());
  if (!set.length) return "none";
  if (set.length < SLACK_KEYS.length) return "partial";
  return (env[SLACK_URL_KEY] ?? "").replace(/\/+$/, "") === url.replace(/\/+$/, "") ? "ready" : "moved";
}

/** The Slack manifest for a copy on a laptop: named PMA local, so it isn't taken for a team's PMA app. */
export function localSlackManifest(url: string) {
  const m = slackManifest(url);
  return { ...m, display_information: { ...m.display_information, name: "PMA local" }, features: { ...m.features, bot_user: { ...m.features.bot_user, display_name: "pma-local" } } };
}

/** Slack's Create New App page with the manifest filled in: pick a workspace, then Next and Create. */
export function slackCreateAppUrl(manifest: object): string {
  return `https://api.slack.com/apps?new_app=1&manifest_json=${encodeURIComponent(JSON.stringify(manifest))}`;
}
