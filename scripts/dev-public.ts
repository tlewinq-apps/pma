// npm run dev:public [-- --url https://your-address] [--port 3000]
//
// `npm run dev` at a public https address, for what has to reach PMA from the internet: Slack above all (and Sign in
// with PostHog). Without --url it opens a free cloudflared quick tunnel (no account; a new address each run). With
// --url it uses an address you already point at this machine, such as an ngrok static domain, so Slack is set up once.
//
// PMA runs with APP_URL set to that address for this run only; .env.local keeps http://localhost:3000. The first run
// opens Slack's Create New App page filled in for the address and asks for the app's three values (written to
// .env.local). When a quick tunnel's address changes, it copies the updated manifest for you to paste into the app.
// Open PMA at the public address, not localhost: Add to Slack comes back there. Nothing secret is printed.
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mergeEnv, parseEnv } from "./lib/setup";
import { localSlackManifest, publicUrlProblem, slackCreateAppUrl, slackState, SLACK_URL_KEY, tunnelUrlIn } from "./lib/public";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENV_FILE = path.join(ROOT, ".env.local");
const args = process.argv.slice(2);
const option = (name: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const PORT = Number(option("port") ?? 3000);
const TTY = !!process.stdin.isTTY;

const say = (s = "") => console.log(s);
const bold = (s: string) => `\x1b[1m${s}\x1b[0m`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const open = (url: string) => { if (process.platform === "darwin") spawnSync("open", [url]); };

class Stop extends Error {}

async function ask(question: string, secret = false): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: TTY });
  let muted = false;
  const io = rl as unknown as { _writeToOutput: (s: string) => void };
  io._writeToOutput = (s: string) => { if (!muted) process.stdout.write(s); else if (/[\r\n]/.test(s)) process.stdout.write("\n"); };
  const answer = new Promise<string>((resolve) => rl.question(question, (a) => { rl.close(); resolve(a.trim()); }));
  muted = secret;
  return answer;
}

const children: ChildProcess[] = [];
function stopAll() { for (const c of children) if (c.exitCode === null) c.kill("SIGTERM"); }
for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, () => { stopAll(); process.exit(0); });

/** Starts a cloudflared quick tunnel to the dev server's port and resolves with its address. */
async function quickTunnel(): Promise<string> {
  if (spawnSync("cloudflared", ["--version"]).error) {
    say("This needs cloudflared, Cloudflare's free tunnel (no account needed). Install it, then run this again:");
    say(process.platform === "darwin" ? "\n  brew install cloudflared\n" : "\n  https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/\n");
    say("Or bring your own address: npm run dev:public -- --url https://your-address");
    throw new Stop();
  }
  const tunnel = spawn("cloudflared", ["tunnel", "--no-autoupdate", "--url", `http://localhost:${PORT}`], { stdio: ["ignore", "pipe", "pipe"] });
  children.push(tunnel);
  let log = "";
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`cloudflared gave no address in 45 seconds. Its output:\n${log.slice(-1500)}`)), 45_000);
    const read = (d: Buffer) => {
      log += d.toString();
      const url = tunnelUrlIn(log);
      if (url) { clearTimeout(timer); resolve(url); }
    };
    tunnel.stdout!.on("data", read);
    tunnel.stderr!.on("data", read);
    tunnel.on("exit", (code) => { clearTimeout(timer); reject(new Error(`cloudflared stopped (exit ${code}). Its output:\n${log.slice(-1500)}`)); });
  });
}

/**
 * The dev server, with APP_URL set to the public address for this run. Its output is held while setup questions are
 * on screen, then shown.
 */
let held: string[] | null = [];
function startDev(appUrl: string): ChildProcess {
  const dev = spawn(process.execPath, [path.join(ROOT, "node_modules", "next", "dist", "bin", "next"), "dev", "-p", String(PORT)], {
    cwd: ROOT, env: { ...process.env, APP_URL: appUrl }, stdio: ["ignore", "pipe", "pipe"],
  });
  children.push(dev);
  const out = (d: Buffer) => (held ? held.push(d.toString()) : process.stdout.write(d));
  dev.stdout!.on("data", out);
  dev.stderr!.on("data", out);
  dev.on("exit", (code) => { if (code !== null && code !== 0) { release(); say(`\nThe dev server stopped (exit ${code}).`); stopAll(); process.exit(code); } });
  return dev;
}
function release() { if (held) { for (const s of held) process.stdout.write(s); held = null; } }

/** Waits until PMA answers at the public address (a new quick tunnel takes a few seconds to be reachable). */
async function waitUntilUp(url: string) {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`${url}/sign-in`, { signal: AbortSignal.timeout(8000) });
      if (r.ok) return;
    } catch { /* not yet */ }
    await sleep(2000);
  }
  release();
  throw new Error(`PMA didn't answer at ${url} within two minutes. The output above may say why.`);
}

const readEnv = () => (existsSync(ENV_FILE) ? parseEnv(readFileSync(ENV_FILE, "utf8")) : {});
const writeEnv = (values: Record<string, string>) => writeFileSync(ENV_FILE, mergeEnv(existsSync(ENV_FILE) ? readFileSync(ENV_FILE, "utf8") : "", values), { mode: 0o600 });

/** First run: Slack's Create New App page, filled in, then the app's three values. True when they were saved. */
async function createSlackApp(url: string): Promise<boolean> {
  say(bold("\nSlack"));
  say("PMA has no Slack app yet. Making one takes two minutes; it's free and stays in your workspace.");
  if ((await ask("Set it up now? [Y/n] ")).match(/^n/i)) { say("Skipped. Run this again whenever you want Slack."); return false; }
  const link = slackCreateAppUrl(localSlackManifest(url));
  say("\n1. Slack's Create New App page opens, filled in for this address. Sign in, pick your workspace, then Next and");
  say("   Create. (If it doesn't open, the link is below.)");
  open(link);
  say(`\n   ${link}\n`);
  say("2. On the app's Basic Information page, under App Credentials, copy each value here.");
  const id = await ask("   Client ID: ");
  if (!/^\d+\.\d+$/.test(id)) { say("   That isn't a Slack Client ID (it looks like 1234567890.1234567890). Run this again to retry."); return false; }
  const secret = await ask("   Client Secret: ", true);
  const signing = await ask("   Signing Secret: ", true);
  if (!secret || !signing) { say("   Both secrets are needed. Run this again to retry."); return false; }
  writeEnv({ SLACK_CLIENT_ID: id, SLACK_CLIENT_SECRET: secret, SLACK_SIGNING_SECRET: signing, [SLACK_URL_KEY]: url });
  say("   Saved to .env.local.");
  return true;
}

/** A quick tunnel came back at a new address: the Slack app's URLs have to follow it. */
async function moveSlackApp(url: string) {
  say(bold("\nSlack"));
  say("This tunnel's address is new, so your Slack app still points at the old one. Update it:");
  const json = JSON.stringify(localSlackManifest(url), null, 2);
  const copied = process.platform === "darwin" && spawnSync("pbcopy", { input: json }).status === 0;
  const file = path.join(ROOT, ".next", "slack-manifest.json");
  try { writeFileSync(file, json); } catch { /* .next may not exist yet; the clipboard has it */ }
  say("1. Open https://api.slack.com/apps, choose PMA local, then App Manifest in the sidebar.");
  say(`2. Replace the manifest with the new one (${copied ? "it's on your clipboard; " : ""}also in .next/slack-manifest.json) and Save.`);
  say("   Slack checks the new events address; PMA is already answering there.");
  say("   With an address that stays the same (--url), you do this once.");
  open("https://api.slack.com/apps");
  if (!TTY) return;
  await ask("Press Enter once it's saved. ");
  writeEnv({ [SLACK_URL_KEY]: url });
}

async function main() {
  if (!existsSync(ENV_FILE)) { say("There's no .env.local yet. Run npm run setup first."); throw new Stop(); }
  let url = option("url")?.replace(/\/+$/, "");
  if (url) {
    const problem = publicUrlProblem(url);
    if (problem) { say(`--url: ${problem}`); throw new Stop(); }
    say(`Using ${url}. It has to forward to http://localhost:${PORT}.`);
  } else {
    say("Opening a free cloudflared tunnel...");
    url = await quickTunnel();
  }

  let dev = startDev(url);
  say(`Starting PMA at ${url} ...`);
  await waitUntilUp(url);

  const state = slackState(readEnv(), url);
  if (TTY && (state === "none" || state === "partial")) {
    if (await createSlackApp(url)) {
      // The dev server read .env.local at start; restart it so the Slack values are in.
      dev.removeAllListeners("exit");
      dev.kill("SIGTERM");
      await new Promise((r) => dev.once("exit", r));
      dev = startDev(url);
      await waitUntilUp(url);
    }
  } else if (state === "moved") {
    await moveSlackApp(url);
  } else if (state === "none" || state === "partial") {
    say("Slack isn't set up. Run npm run dev:public in a terminal to set it up.");
  }

  const ready = slackState(readEnv(), url) === "ready";
  say(`\n${bold("PMA is at")} ${url}`);
  say("Open it there, not on localhost, and sign in with your email and password.");
  if (ready) say("Slack: in your company's Settings, press Add to Slack and approve it on Slack's page.");
  say("Stop with Ctrl+C. The address stops working when this does.\n");
  release();
}

main().catch((e) => {
  release();
  if (!(e instanceof Stop)) console.error(`\n\x1b[31m${(e as Error).message}\x1b[0m`);
  stopAll();
  process.exit(1);
});
