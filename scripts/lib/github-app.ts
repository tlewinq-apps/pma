// Registers a PMA GitHub App through GitHub's manifest flow, for `npm run github:app` and `npm run setup`. A page on
// localhost posts the manifest to GitHub; you check the name (GitHub app names are unique across GitHub) and click
// Create GitHub App. GitHub sends you back with a one-time code, which is swapped for the app's id, keys and secrets
// (POST /app-manifests/{code}/conversions). Nothing secret is printed; the caller decides where the values go.
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { githubAppManifest } from "../../src/lib/github/manifest";

export const REGISTER_PORT = 4791;

type Conversion = { id: number; slug: string; html_url: string; client_id: string; client_secret: string; webhook_secret: string | null; pem: string };
export type RegisteredApp = { slug: string; id: number; url: string; env: Record<string, string> };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** The keys as env lines: the PEM on one line with its newlines escaped (src/lib/github/app.ts unescapes them). */
function envOf(c: Conversion): Record<string, string> {
  return {
    GITHUB_APP_ID: String(c.id), GITHUB_APP_SLUG: c.slug, GITHUB_APP_CLIENT_ID: c.client_id, GITHUB_APP_CLIENT_SECRET: c.client_secret,
    GITHUB_APP_PRIVATE_KEY: c.pem.trim().replace(/\r?\n/g, "\\n"), ...(c.webhook_secret ? { GITHUB_APP_WEBHOOK_SECRET: c.webhook_secret } : {}),
  };
}

/**
 * Serves the registration page on localhost and resolves once GitHub sends the person back and the code is swapped.
 * onReady gets the page's address to open. The app has a webhook only when `webhook` is set: GitHub can't reach
 * localhost, and refuses a manifest that subscribes to events without one.
 */
export function registerGithubApp(o: { appUrl: string; name: string; org?: string; webhook: boolean; onReady: (pageUrl: string) => void }): Promise<RegisteredApp> {
  const state = randomBytes(16).toString("hex");
  const manifest = githubAppManifest({ appUrl: o.appUrl, name: o.name, redirectUrl: `http://localhost:${REGISTER_PORT}/done`, webhook: o.webhook });
  const createUrl = `https://github.com/${o.org ? `organizations/${encodeURIComponent(o.org)}/` : ""}settings/apps/new?state=${state}`;
  const page = `<!doctype html><meta charset="utf-8"><title>Register ${esc(o.name)}</title>
<body style="font-family:system-ui;margin:3rem"><p>Sending the ${esc(o.name)} manifest to GitHub…</p>
<form id="f" method="post" action="${esc(createUrl)}"><input type="hidden" name="manifest" value="${esc(JSON.stringify(manifest))}"><button>Continue to GitHub</button></form>
<script>document.getElementById("f").submit()</script></body>`;

  return new Promise((resolve, reject) => {
    const server = createServer(async (req, res) => {
      const url = new URL(req.url ?? "/", `http://localhost:${REGISTER_PORT}`);
      if (url.pathname === "/") { res.writeHead(200, { "content-type": "text/html" }).end(page); return; }
      if (url.pathname !== "/done") { res.writeHead(404).end(); return; }
      const code = url.searchParams.get("code");
      if (url.searchParams.get("state") !== state || !code) { res.writeHead(400).end("That didn't come from this registration. Run the command again."); return; }
      try {
        const r = await fetch(`https://api.github.com/app-manifests/${encodeURIComponent(code)}/conversions`, {
          method: "POST", headers: { accept: "application/vnd.github+json", "user-agent": "PMA", "x-github-api-version": "2022-11-28" },
        });
        if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
        const c = (await r.json()) as Conversion;
        res.writeHead(200, { "content-type": "text/html" }).end(`<p style="font-family:system-ui;margin:3rem">${esc(c.slug)} is registered. You can close this tab and go back to the terminal.</p>`);
        resolve({ slug: c.slug, id: c.id, url: c.html_url, env: envOf(c) });
      } catch (e) {
        res.writeHead(500).end("Swapping the code failed. See the terminal.");
        reject(new Error(`Swapping GitHub's code failed: ${(e as Error).message}`));
      } finally {
        server.close();
      }
    });
    server.on("error", (e: NodeJS.ErrnoException) => reject(e.code === "EADDRINUSE" ? new Error(`Port ${REGISTER_PORT} is busy: another registration is still open. Close it and try again.`) : e));
    server.listen(REGISTER_PORT, () => o.onReady(`http://localhost:${REGISTER_PORT}/`));
  });
}
