// npm run setup — gets a fresh checkout running against a free Supabase project, with no Docker and no Supabase CLI.
// It asks for a Supabase access token (used for this run only, never saved), lets you pick a project or make a new free
// one, then writes .env.local, applies supabase/migrations, turns on the auth settings PMA needs, makes your login (an
// email and a password) and loads the Pacely demo. Running it again is safe: applied migrations are skipped, and it
// asks before reloading the demo. It prints no keys.
//
// Without prompts (a script, CI): set SUPABASE_ACCESS_TOKEN and PMA_SETUP_PASSWORD, then
//   npm run setup -- --project <ref|new> [--name pma] [--org <slug>] [--region <code>] --email you@example.com [--reload-demo] [--yes]
// GitHub sign-in is optional: setup offers it (or pass --github), and without prompts it reads PMA_GITHUB_CLIENT_ID and
// PMA_GITHUB_CLIENT_SECRET.
//
// Last come the optional connections a copy on a laptop can have. The GitHub App (Build it, private repositories) is
// registered in the browser, so it is offered only with prompts (or run npm run github:app -- dev). Slack needs a public
// address: --slack (or yes to the question) lets GitHub sign-in work on any cloudflared quick tunnel, and
// --public-url <https url> on an address of your own; then npm run dev:public runs PMA there and sets up the Slack app.
import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync, execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import {
  authPatch, githubAuthPatch, githubClientIdProblem, githubOAuthAppUrl, DEFAULT_PRIVILEGES_SQL, HAS_DEFAULT_PRIVILEGES_SQL, legacyKeys, mergeEnv, MIGRATION_HISTORY_SQL, migrationQuery,
  migrationsIn, parseEnv, passwordProblem, refFromUrl, type ApiKey, type AuthConfig,
} from "./lib/setup";
import { publicAuthPatch, publicUrlProblem } from "./lib/public";
import { registerGithubApp } from "./lib/github-app";
import { browserLogin, storedToken } from "./lib/supabase-login";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENV_FILE = path.join(ROOT, ".env.local");
const APP_URL = "http://localhost:3000";
const API = "https://api.supabase.com";
const TOKENS_PAGE = "https://supabase.com/dashboard/account/tokens";

type Project = { id: string; ref?: string; name: string; region?: string; status?: string; organization_slug?: string; organization_id?: string };
type Org = { id: string; slug?: string; name: string };

class SetupError extends Error {}

// ---------- arguments and prompts ----------

const argv = process.argv.slice(2);
const flag = (name: string) => argv.includes(`--${name}`);
const option = (name: string) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };
const YES = flag("yes");

const say = (s = "") => console.log(s);
const step = (n: number, title: string) => say(`\n\x1b[1m${n}. ${title}\x1b[0m`);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Asks one question. A secret answer isn't echoed. With --yes, a question that has a default takes it. */
async function ask(question: string, opts: { secret?: boolean; fallback?: string } = {}): Promise<string> {
  if (YES && opts.fallback !== undefined) return opts.fallback;
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: !!process.stdin.isTTY });
  let muted = false;
  const io = rl as unknown as { _writeToOutput: (s: string) => void };
  io._writeToOutput = (s: string) => {
    if (!muted) process.stdout.write(s);
    else if (/[\r\n]/.test(s)) process.stdout.write("\n");
  };
  const answer = new Promise<string>((resolve) => rl.question(question, (a) => { rl.close(); resolve(a.trim()); }));
  muted = !!opts.secret;
  const a = await answer;
  return a || opts.fallback || "";
}

const yes = (a: string) => /^y(es)?$/i.test(a);

// ---------- the Supabase Management API ----------

function api(token: string) {
  return async function call<T>(method: string, route: string, body?: unknown): Promise<T> {
    const res = await fetch(`${API}${route}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    if (res.status === 401) throw new SetupError(`Supabase didn't accept the sign-in. Run setup again to sign in, or make a token at ${TOKENS_PAGE}.`);
    if (!res.ok) {
      let msg = text;
      try { msg = (JSON.parse(text) as { message?: string }).message ?? text; } catch { /* plain text */ }
      throw new SetupError(`Supabase answered ${res.status} to ${method} ${route.split("?")[0]}: ${msg.slice(0, 400)}`);
    }
    return (text ? JSON.parse(text) : undefined) as T;
  };
}

/** Whether Supabase takes this token (a saved sign-in can have expired or been revoked). */
async function tokenWorks(token: string): Promise<boolean> {
  const res = await fetch(`${API}/v1/projects`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
  return !!res?.ok;
}

/**
 * The token for this run: SUPABASE_ACCESS_TOKEN; else a Supabase CLI sign-in already on this computer; else a browser
 * sign-in now (supabase login, through npx); else, where that can't be read back, a pasted token as before.
 */
async function supabaseToken(): Promise<string> {
  const env = process.env.SUPABASE_ACCESS_TOKEN?.trim();
  if (env) return env;
  const saved = storedToken();
  if (saved && (await tokenWorks(saved))) { say("  Using your Supabase sign-in from this computer."); return saved; }
  const interactive = !!process.stdin.isTTY && !YES;
  if (interactive) {
    say("Setup signs in to your Supabase account (free; make one at supabase.com if you haven't) to make the project.");
    if (yes(await ask("Sign in to Supabase in your browser now? [Y/n] ", { fallback: "y" }))) {
      say("  Supabase's sign-in opens in your browser. Approve it there, then type the short code it shows here.\n");
      if (browserLogin()) {
        const token = storedToken();
        if (token && (await tokenWorks(token))) { say("\n  Signed in."); return token; }
        say("\n  Signed in, but setup can't read the sign-in on this computer. Paste a token instead:");
      } else {
        say("\n  The browser sign-in didn't finish. Paste a token instead:");
      }
    }
  }
  say(`Make an access token at ${TOKENS_PAGE} (Generate new token), and paste it here.`);
  say("Setup uses it for this run only and doesn't save it.");
  return ask("Access token: ", { secret: true });
}

// ---------- the steps ----------

async function chooseProject(call: ReturnType<typeof api>, current: string | null): Promise<string> {
  const projects = await call<Project[]>("GET", "/v1/projects");
  const refOf = (p: Project) => p.ref ?? p.id;
  let choice = option("project");
  if (!choice) {
    if (projects.length) {
      say("Your Supabase projects:");
      projects.forEach((p, i) => say(`  ${i + 1}) ${p.name} (${refOf(p)}, ${p.region ?? "?"}${p.status && p.status !== "ACTIVE_HEALTHY" ? `, ${p.status.toLowerCase()}` : ""})`));
    }
    say("  n) Make a new free project");
    const fallback = current && projects.some((p) => refOf(p) === current) ? String(projects.findIndex((p) => refOf(p) === current) + 1) : "n";
    const a = await ask(`Which one? [${fallback}] `, { fallback });
    choice = /^\d+$/.test(a) ? refOf(projects[Number(a) - 1] ?? ({} as Project)) : a.toLowerCase();
    if (!choice) throw new SetupError("That isn't one of the choices.");
  }
  if (choice === "n" || choice === "new") return createProject(call);
  if (!projects.some((p) => refOf(p) === choice)) throw new SetupError(`Your account has no project ${choice}.`);
  return choice;
}

async function createProject(call: ReturnType<typeof api>): Promise<string> {
  const orgs = await call<Org[]>("GET", "/v1/organizations");
  if (!orgs.length) throw new SetupError("Your Supabase account has no organization yet. Make one at supabase.com/dashboard, then run setup again.");
  let org = orgs.find((o) => o.slug === option("org") || o.id === option("org")) ?? (orgs.length === 1 ? orgs[0] : undefined);
  if (!org) {
    say("Your organizations:");
    orgs.forEach((o, i) => say(`  ${i + 1}) ${o.name}`));
    org = orgs[Number(await ask("Which one should own the new project? [1] ", { fallback: "1" })) - 1];
    if (!org) throw new SetupError("That isn't one of the choices.");
  }
  const region = option("region");
  const group = region ? null : (await ask("Nearest region: americas, emea or apac? [americas] ", { fallback: "americas" })).toLowerCase();
  if (group && !["americas", "emea", "apac"].includes(group)) throw new SetupError("Pick americas, emea or apac.");
  const name = option("name") ?? "pma";
  say(`Making a free project called "${name}" in ${org.name}...`);
  let made: Project;
  try {
    made = await call<Project>("POST", "/v1/projects", {
      name,
      organization_slug: org.slug ?? org.id,
      // Setup talks to the database through the Management API, so nobody needs this password. Reset it in the dashboard
      // (Project Settings > Database) if you ever want to connect with psql.
      db_pass: randomBytes(24).toString("base64url"),
      region_selection: region ? { type: "specific", code: region } : { type: "smartGroup", code: group },
      data_api_revoke_default_privileges: false,
    });
  } catch (e) {
    const msg = (e as Error).message;
    if (/limit|maximum|free/i.test(msg)) throw new SetupError(`${msg}\nFree plans allow two active projects. Pause one at supabase.com/dashboard, or run setup again and pick an existing one.`);
    throw e;
  }
  return made.ref ?? made.id;
}

async function waitUntilReady(call: ReturnType<typeof api>, ref: string): Promise<void> {
  for (let i = 0; ; i++) {
    const p = await call<Project>("GET", `/v1/projects/${ref}`);
    if (p.status === "ACTIVE_HEALTHY") return;
    if (p.status === "INACTIVE" && i === 0) {
      if (!yes(await ask("That project is paused. Restore it? [Y/n] ", { fallback: "y" }))) throw new SetupError("Setup needs the project running.");
      await call("POST", `/v1/projects/${ref}/restore`);
    }
    if (i >= 90) throw new SetupError(`The project is still ${p.status?.toLowerCase()} after 7 minutes. Run setup again in a little while.`);
    if (i % 6 === 0) say(`  The project is starting (${(p.status ?? "unknown").toLowerCase().replace(/_/g, " ")}). This takes a minute or two...`);
    await sleep(5000);
  }
}

async function applyMigrations(sql: (q: string) => Promise<unknown[]>): Promise<void> {
  const dir = path.join(ROOT, "supabase", "migrations");
  const all = migrationsIn(readdirSync(dir));
  // A brand-new project's database can take a little longer than its API to accept queries.
  let history: { version: string }[] = [];
  for (let i = 0; ; i++) {
    try { history = (await sql(MIGRATION_HISTORY_SQL)) as { version: string }[]; break; } catch (e) {
      if (i >= 12) throw e;
      await sleep(5000);
    }
  }
  const applied = new Set(history.map((r) => r.version));
  const todo = all.filter((m) => !applied.has(m.version));
  if (!todo.length) { say(`  All ${all.length} migrations are already applied.`); return; }
  if (!applied.size) {
    const [row] = (await sql(HAS_DEFAULT_PRIVILEGES_SQL)) as { ok: boolean }[];
    if (!row?.ok) { say("  Your organization turned off Supabase's default data API privileges; putting them back for this project."); await sql(DEFAULT_PRIVILEGES_SQL); }
  }
  for (const m of todo) {
    process.stdout.write(`  ${m.file} `);
    try { await sql(migrationQuery(m, readFileSync(path.join(dir, m.file), "utf8"))); } catch (e) { say(""); throw e; }
    say("\x1b[32mok\x1b[0m");
  }
  await sql("notify pgrst, 'reload schema';");
  const [check] = (await sql("select has_table_privilege('authenticated', 'public.issues', 'select') as ok;")) as { ok: boolean }[];
  if (!check?.ok) throw new SetupError("The migrations ran, but signed-in people can't read the issues table. Check the project's data API settings (Project Settings > Data API).");
}

function gitEmail(): string {
  try { return execFileSync("git", ["config", "user.email"], { encoding: "utf8" }).trim(); } catch { return ""; }
}

async function askPassword(): Promise<string> {
  const given = process.env.PMA_SETUP_PASSWORD;
  if (given !== undefined) {
    const problem = passwordProblem(given);
    if (problem) throw new SetupError(`PMA_SETUP_PASSWORD: ${problem}`);
    return given;
  }
  for (;;) {
    const p = await ask("Choose a password (8 characters or more): ", { secret: true });
    const problem = passwordProblem(p);
    if (problem) { say(problem); continue; }
    if ((await ask("Type it again: ", { secret: true })) === p) return p;
    say("Those didn't match. Once more.");
  }
}

// ---------- GitHub sign-in ----------

/**
 * Turns on "Continue with GitHub". It needs a GitHub OAuth App on the owner's own GitHub account (free; GitHub has no
 * API to make one), so this opens GitHub's form already filled in and takes the Client ID and a client secret back.
 * Supabase keeps the secret; nothing is written to .env.local.
 */
async function setUpGitHub(call: ReturnType<typeof api>, ref: string, on: boolean): Promise<boolean> {
  let id = process.env.PMA_GITHUB_CLIENT_ID?.trim() ?? "";
  let secret = process.env.PMA_GITHUB_CLIENT_SECRET?.trim() ?? "";
  if (!id || !secret) {
    if (!process.stdin.isTTY || YES) {
      // Asked for by name with nothing to set it up from: say what's missing rather than pointing back at this command.
      if (flag("github")) {
        say(`  ${on ? "GitHub sign-in stays as it is" : "GitHub sign-in is still off"}: without prompts, --github reads PMA_GITHUB_CLIENT_ID and PMA_GITHUB_CLIENT_SECRET, and ${!id && !secret ? "neither is" : !id ? "PMA_GITHUB_CLIENT_ID isn't" : "PMA_GITHUB_CLIENT_SECRET isn't"} set.`);
        say(`  Make the OAuth App with this form, filled in for this copy: ${githubOAuthAppUrl(ref, APP_URL)}`);
        return on;
      }
      say(on ? "  GitHub sign-in is already on." : "  Skipped. Email and password sign-in works without it; run npm run setup -- --github later.");
      return on;
    }
    const question = on ? "GitHub sign-in is already on. Set it up again with a new OAuth App? [y/N] " : "Set up \"Continue with GitHub\" now? It takes a minute. [y/N] ";
    if (!flag("github") && !yes(await ask(question, { fallback: "n" }))) {
      say(on ? "  Kept as it is." : "  Skipped. Email and password sign-in works without it; run npm run setup -- --github later.");
      return on;
    }
    const url = githubOAuthAppUrl(ref, APP_URL);
    say("  1. Open this link (signed in to GitHub). The form is filled in for this copy; click Register application:");
    say(`\n     ${url}\n`);
    if (process.platform === "darwin") spawnSync("open", [url]);
    say("  2. Copy the Client ID, then click Generate a new client secret and copy that too.");
    for (;;) {
      id = await ask("  Client ID: ");
      const problem = githubClientIdProblem(id);
      if (!problem) break;
      say(`  ${problem}`);
    }
    secret = await ask("  Client secret: ", { secret: true });
    if (!secret) { say("  No secret, so GitHub sign-in stays off."); return on; }
  } else {
    const problem = githubClientIdProblem(id);
    if (problem) throw new SetupError(`PMA_GITHUB_CLIENT_ID: ${problem}`);
  }
  await call("PATCH", `/v1/projects/${ref}/config/auth`, githubAuthPatch(id, secret));
  say("  GitHub sign-in is on. Supabase keeps the secret.");
  return true;
}

// ---------- optional connections ----------

/**
 * The GitHub App: what Build it commits with and how PMA reads a private repository. It is registered on the owner's
 * own GitHub account in the browser (two clicks), so it is offered only with prompts. Its keys go to .env.local.
 */
async function setUpGitHubApp(existing: Record<string, string>): Promise<boolean> {
  if (existing.GITHUB_APP_ID) { say(`  The GitHub App is set up (${existing.GITHUB_APP_SLUG || existing.GITHUB_APP_ID}).`); return true; }
  if (!process.stdin.isTTY || YES) { say("  GitHub App: skipped. Register it later with npm run github:app -- dev."); return false; }
  say("  The GitHub App lets PMA read private repositories and open pull requests with Build it. Public repositories");
  say("  work without it.");
  if (!yes(await ask("  Register it now? It takes a minute in the browser. [y/N] ", { fallback: "n" }))) {
    say("  Skipped. Register it later with npm run github:app -- dev.");
    return false;
  }
  const who = (process.env.USER || "you").replace(/[^A-Za-z0-9-]/g, "").slice(0, 20) || "you";
  const name = (await ask(`  App name (unique across GitHub) [PMA local ${who}]: `, { fallback: `PMA local ${who}` })).slice(0, 34);
  try {
    const app = await registerGithubApp({
      appUrl: APP_URL, name, webhook: false,
      onReady: (page) => {
        say(`  Opening ${page}: sign in to GitHub if asked, check the name, then click Create GitHub App.`);
        say("  (If the name is taken, change it on GitHub's page.) Waiting for GitHub...");
        if (process.platform === "darwin") spawnSync("open", [page]);
      },
    });
    writeFileSync(ENV_FILE, mergeEnv(readFileSync(ENV_FILE, "utf8"), app.env), { mode: 0o600 });
    say(`  Registered ${app.slug} and wrote its keys to .env.local. In PMA, connect a repository and choose it.`);
    return true;
  } catch (e) {
    say(`  ${(e as Error).message} Register it later with npm run github:app -- dev.`);
    return false;
  }
}

/**
 * Slack: it calls PMA, so PMA needs a public https address, which npm run dev:public gives it. Setup's part is the
 * sign-in list: GitHub sign-in returns to <address>/auth/callback, which Supabase allows only when listed. Email sign-in
 * works anywhere.
 */
async function setUpSlack(call: ReturnType<typeof api>, ref: string): Promise<boolean> {
  const url = option("public-url")?.replace(/\/+$/, "");
  if (url) { const problem = publicUrlProblem(url); if (problem) throw new SetupError(`--public-url: ${problem}`); }
  let want = flag("slack") || !!url;
  if (!want && process.stdin.isTTY && !YES) {
    say("  Slack files feedback from a channel and posts a card for each issue. Slack has to reach PMA, so on this");
    say("  machine PMA runs behind a free tunnel: npm run dev:public, in place of npm run dev.");
    want = yes(await ask("  Will you connect Slack on this machine? [y/N] ", { fallback: "n" }));
  }
  if (!want) { say("  Slack: skipped. Everything else works on localhost; see Slack on your own machine in docs/local-setup.md to add it later."); return false; }
  const patch = publicAuthPatch(await call<AuthConfig>("GET", `/v1/projects/${ref}/config/auth`), url);
  if (patch) await call("PATCH", `/v1/projects/${ref}/config/auth`, patch);
  say(`  Sign-in works on ${url ?? "the tunnel's address"} too. Start PMA with npm run dev:public${url ? ` -- --url ${url}` : ""}: it opens the tunnel`);
  say("  and walks you through the Slack app the first time.");
  return true;
}

// ---------- main ----------

async function main() {
  const existingText = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, "utf8") : "";
  const existing = parseEnv(existingText);

  say("\x1b[1mPMA setup\x1b[0m");
  say("This connects your copy of PMA to a free Supabase project (the database and sign-in), then makes your login and");
  say("loads the Pacely demo. It takes about three minutes.");

  step(1, "Sign in to Supabase");
  const token = await supabaseToken();
  if (!token) throw new SetupError("Setup needs to sign in to Supabase.");
  const call = api(token);

  step(2, "Your Supabase project");
  const ref = await chooseProject(call, refFromUrl(existing.NEXT_PUBLIC_SUPABASE_URL));
  const prod = existing.PMA_PROD_SUPABASE_REF || process.env.PMA_PROD_SUPABASE_REF;
  if (prod && ref === prod && process.env.PMA_ALLOW_PROD !== "1") {
    throw new SetupError(`${ref} is your production project (PMA_PROD_SUPABASE_REF). Setup refuses it unless PMA_ALLOW_PROD=1.`);
  }
  await waitUntilReady(call, ref);
  say(`  Using ${ref}.`);
  const sql = (query: string) => call<unknown[]>("POST", `/v1/projects/${ref}/database/query`, { query });

  step(3, "The database");
  await applyMigrations(sql);

  step(4, "Sign-in settings");
  const current = await call<AuthConfig>("GET", `/v1/projects/${ref}/config/auth`);
  const patch = authPatch(current, APP_URL);
  await call("PATCH", `/v1/projects/${ref}/config/auth`, patch);
  say(`  Email sign-in and the public demo's guest sign-in are on${"site_url" in patch ? `, and the site address is ${APP_URL}` : ""}.`);
  const github = await setUpGitHub(call, ref, !!current.external_github_enabled);

  step(5, ".env.local");
  const keys = legacyKeys(await call<ApiKey[]>("GET", `/v1/projects/${ref}/api-keys?reveal=true`));
  const values: Record<string, string> = {
    NEXT_PUBLIC_SUPABASE_URL: `https://${ref}.supabase.co`,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: keys.anon,
    SUPABASE_SERVICE_ROLE_KEY: keys.service,
    PMA_DEV_SUPABASE_REF: ref,
    PMA_PASSWORD_SIGN_IN: "1",
  };
  if (!existing.APP_URL) values.APP_URL = APP_URL;
  if (!existing.DRAFT_BACKEND) values.DRAFT_BACKEND = "mock";
  // The scheduled jobs (which the dev server runs itself, src/lib/localJobs.ts) and Build it's hand-offs check it.
  if (!existing.CRON_SECRET) values.CRON_SECRET = randomBytes(24).toString("hex");
  if (!existing.ANTHROPIC_API_KEY && process.stdin.isTTY && !YES) {
    say("Optional: a Claude API key (console.anthropic.com) lets the demo draw mock-ups. Press Enter to skip; you can add");
    say("one later, and your own company's key goes in PMA itself.");
    const claude = await ask("Claude API key: ", { secret: true, fallback: "" });
    if (claude) values.ANTHROPIC_API_KEY = claude;
  }
  const changed = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"].some((k) => existing[k] && existing[k] !== values[k]);
  if (changed) { copyFileSync(ENV_FILE, `${ENV_FILE}.backup`); say("  Your previous .env.local is saved as .env.local.backup."); }
  const base = existingText || readFileSync(path.join(ROOT, ".env.example"), "utf8");
  writeFileSync(ENV_FILE, mergeEnv(base, values), { mode: 0o600 });
  Object.assign(process.env, values);
  say(`  Wrote .env.local (${Object.keys(values).length} values; it's in .gitignore).`);

  // Loaded only now: the database client reads the keys just written.
  const { serviceDb } = await import("../src/lib/db/server");
  const { ensureDemoApp, ensureDemoOrg, findUserId, makeDemoOwner } = await import("./lib/demo-app");
  const db = serviceDb();

  step(6, "Your login");
  const fallbackEmail = gitEmail();
  const email = (option("email") ?? (await ask(`Email${fallbackEmail ? ` [${fallbackEmail}]` : ""}: `, { fallback: fallbackEmail }))).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new SetupError("That doesn't look like an email address.");
  const password = await askPassword();
  const made = await db.auth.admin.createUser({ email, password, email_confirm: true });
  let userId = made.data.user?.id ?? null;
  if (made.error?.code === "email_exists") {
    userId = await findUserId(db, email);
    if (!userId) throw new SetupError(`${email} has an account that couldn't be found.`);
    const upd = await db.auth.admin.updateUserById(userId, { password, email_confirm: true });
    if (upd.error) throw new SetupError(`Couldn't set the password: ${upd.error.message}`);
    say(`  ${email} already had an account; its password is now the one you typed.`);
  } else if (made.error || !userId) {
    throw new SetupError(`Couldn't make the login: ${made.error?.message ?? "no user came back"}`);
  } else {
    say(`  Made ${email}.`);
  }
  await makeDemoOwner(db, userId);
  say("  It owns the demo company and is this copy's admin.");

  step(7, "The Pacely demo");
  const appId = await ensureDemoApp(db, await ensureDemoOrg(db));
  const { count } = await db.from("issues").select("id", { count: "exact", head: true }).eq("project_id", appId);
  const reload = !count || flag("reload-demo") || yes(await ask(`The demo already has ${count} issues. Reload it from scratch? [y/N] `, { fallback: "n" }));
  if (reload) {
    const seed = spawnSync(process.execPath, ["--import", "tsx", path.join("scripts", "seed-snapshot.ts")], { cwd: ROOT, stdio: "inherit", env: process.env });
    if (seed.status !== 0) throw new SetupError("Loading the demo failed (above). Run npm run seed:snapshot to try again.");
  } else {
    say("  Kept as it is.");
  }

  step(8, "Optional connections");
  await setUpGitHubApp(parseEnv(readFileSync(ENV_FILE, "utf8")));
  const slack = await setUpSlack(call, ref);

  say("\n\x1b[1mDone.\x1b[0m Start PMA:");
  say("\n  npm run dev\n");
  if (slack) say(`For Slack, start it with npm run dev:public instead.\n`);
  say(`Then open ${APP_URL} and sign in with ${email} and your password${github ? " (or with GitHub)" : ""}. The Pacely demo is at ${APP_URL}/demo/pacely,`);
  say(`and the app name at the top of the sidebar has "Set up your own company". Step by step: docs/getting-started.md.`);
}

main().catch((e) => {
  console.error(`\n\x1b[31m${e instanceof SetupError ? e.message : (e as Error)?.stack ?? e}\x1b[0m`);
  process.exit(1);
});
