// npm run github:app -- dev|prod [--org <github org>] [--url <app url>] [--name <app name>]
//
// Registers the PMA GitHub App (scripts/lib/github-app.ts). dev writes its keys to .env.local (npm run setup offers the
// same); prod adds them to Vercel Production with `vercel env add`. Nothing secret is printed.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { registerGithubApp } from "./lib/github-app";
import { mergeEnv } from "./lib/setup";

const args = process.argv.slice(2);
const target = args[0];
const opt = (name: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
if (target !== "dev" && target !== "prod") {
  console.error("Usage: npm run github:app -- dev|prod [--org <github org>] [--url <app url>] [--name <app name>]");
  process.exit(1);
}
const prod = target === "prod";
const appUrl = opt("url") ?? (prod ? process.env.APP_URL ?? "" : "http://localhost:3000");
if (prod && !appUrl.startsWith("https://")) { console.error("The production app needs an https URL: pass --url or set APP_URL."); process.exit(1); }
const name = opt("name") ?? (prod ? "PMA" : "PMA Dev");
const org = opt("org");

function addToVercel(vars: Record<string, string>) {
  for (const [k, v] of Object.entries(vars)) {
    const add = () => spawnSync("vercel", ["env", "add", k, "production"], { input: v, encoding: "utf8" });
    let r = add();
    if (r.status !== 0 && /already exists/i.test(`${r.stdout}${r.stderr}`)) {
      spawnSync("vercel", ["env", "rm", k, "production", "--yes"], { encoding: "utf8" });
      r = add();
    }
    console.log(r.status === 0 ? `  ${k}: added to Vercel Production` : `  ${k}: FAILED to add (run vercel env add ${k} production yourself)`);
  }
}

registerGithubApp({
  appUrl, name, org, webhook: prod,
  onReady: (page) => {
    console.log(`Open ${page} to register "${name}" for ${appUrl}${org ? ` under ${org}` : " on your own account"}.`);
    console.log("Check the name on GitHub, then click Create GitHub App.");
  },
}).then((app) => {
  console.log(`\nRegistered ${app.slug} (app id ${app.id}): ${app.url}`);
  if (prod) addToVercel(app.env);
  else {
    const file = ".env.local";
    writeFileSync(file, mergeEnv(existsSync(file) ? readFileSync(file, "utf8") : "", app.env), { mode: 0o600 });
    console.log(`  Wrote ${Object.keys(app.env).join(", ")} to .env.local`);
  }
  console.log("Restart the dev server (or redeploy production) so the app picks them up.");
}).catch((e: Error) => {
  console.error(e.message);
  process.exit(1);
});
