// Signing setup in to Supabase without hunting for an access token. Supabase's own CLI (`supabase login`, run through
// npx, nothing to install) signs in in the browser and keeps the token where the system keeps passwords: the macOS
// keychain, the Linux secret service, or ~/.supabase/access-token where neither exists. Setup reads it back from
// there, only to call Supabase's API for this run; it never prints it or writes it into the project. Where it can't be
// read (Windows' credential manager, a locked keyring), setup falls back to pasting a token, as before.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/** Where the CLI files its token: service "Supabase CLI", account = the profile ("supabase" by default). */
export const KEYRING_SERVICE = "Supabase CLI";
export const KEYRING_ACCOUNT = "supabase";
/** The CLI version setup runs; a major version pinned so a new release can't change the flow under it. */
export const CLI = "supabase@3";

/** A stored value as the token: go-keyring writes "go-keyring-base64:<base64>" (or hex) on macOS. Null if it isn't one. */
export function decodeStored(raw: string | null | undefined): string | null {
  let v = (raw ?? "").trim();
  if (!v) return null;
  if (v.startsWith("go-keyring-base64:")) v = Buffer.from(v.slice("go-keyring-base64:".length), "base64").toString("utf8").trim();
  else if (v.startsWith("go-keyring-encoded:")) v = Buffer.from(v.slice("go-keyring-encoded:".length), "hex").toString("utf8").trim();
  return /^sbp_[A-Za-z0-9_]+$/.test(v) ? v : null;
}

type Run = (cmd: string, args: string[]) => { status: number | null; stdout: string };
const run: Run = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 10_000 });
  return { status: r.status, stdout: r.stdout ?? "" };
};

/** The token the Supabase CLI saved on this computer, or null. Tries the system's password store, then the file. */
export function storedToken(opts: { platform?: NodeJS.Platform; run?: Run; home?: string; readFile?: (p: string) => string | null } = {}): string | null {
  const platform = opts.platform ?? process.platform, exec = opts.run ?? run;
  const readFile = opts.readFile ?? ((p: string) => (existsSync(p) ? readFileSync(p, "utf8") : null));
  const tries: [string, string[]][] = platform === "darwin"
    ? [["security", ["find-generic-password", "-s", KEYRING_SERVICE, "-a", KEYRING_ACCOUNT, "-w"]]]
    : platform === "linux" ? [["secret-tool", ["lookup", "service", KEYRING_SERVICE, "username", KEYRING_ACCOUNT]]] : [];
  for (const [cmd, args] of tries) {
    try {
      const r = exec(cmd, args);
      const token = r.status === 0 ? decodeStored(r.stdout) : null;
      if (token) return token;
    } catch { /* no such tool: try the next way */ }
  }
  return decodeStored(readFile(join(opts.home ?? homedir(), ".supabase", "access-token")));
}

/** The command setup runs. `--agent no`: a person is at this terminal, even when setup was started from an AI tool
 * (the CLI otherwise detects one and refuses to prompt). */
export const LOGIN_ARGS = ["--yes", CLI, "login", "--agent", "no"];

/**
 * Runs `supabase login` in this terminal: it opens the browser, you approve there, and it asks for the short
 * verification code the page shows. True if it finished.
 */
export function browserLogin(): boolean {
  const npx = process.platform === "win32" ? "npx.cmd" : "npx";
  const r = spawnSync(npx, LOGIN_ARGS, { stdio: "inherit" });
  return r.status === 0;
}
