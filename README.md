# PMA

**PMA, the Product Manager Assistant: feedback in, shipped fixes out.**

PMA reads what your users tell you (calls, Slack threads, files, recordings, an in-app widget) and turns it into issues a team can ship. Claude splits the feedback into pieces, groups them into issues (bug, new feature, add-on, streamline) and scores how urgent each one is. From an issue, a PM runs its first step (diagnose a bug, scope a feature), picks a proposal and gets a mock-up drawn over the product's real screens. After approving it, the PM presses **Build it**: Claude writes the change and PMA opens the pull request in your GitHub repository. The issue ships when that pull request merges.

Every company brings its own Claude API key. PMA never spends anyone else's.

![Collect: feedback from Slack, calls, Sentry and an in-app widget, sorted into issues and ranked by urgency](docs/images/pma-1-collect.jpg)
![Diagnose: Claude reads the repository, names the cause and cites the lines, and Sentry shows how many people hit it](docs/images/pma-2-diagnose.jpg)
![Ship: approve the mock-up, Build it opens the pull request, and the issue ships when it merges](docs/images/pma-3-ship.jpg)

## Run it yourself

You need Node 22.18 or later (`nvm use` reads `.nvmrc`) and a free [Supabase](https://supabase.com) account. No Docker, and no Supabase CLI.

```bash
git clone https://github.com/tlewinq-apps/pma.git
cd pma
npm install
npm run setup
npm run dev
```

`npm run setup` asks for a Supabase access token (make one at [supabase.com/dashboard/account/tokens](https://supabase.com/dashboard/account/tokens); setup uses it for that run only and doesn't save it). It then lets you pick one of your projects or makes a new free one, and does the rest:

- writes `.env.local` with the project's address and keys,
- builds the database from `supabase/migrations`,
- turns on the sign-in settings PMA needs,
- makes your login, an email and a password you choose,
- loads Pacely, a sample app whose feedback is already sorted into issues,
- offers the optional connections: the GitHub App and Slack (below). Skip either and add it later.

Then open http://localhost:3000 and sign in. Running setup again is safe: applied migrations are skipped, and it asks before reloading the demo.

**Claude.** The demo browses without a Claude key. Setup offers to save one for the demo app (`ANTHROPIC_API_KEY` in `.env.local`), so it can draw mock-ups; your own company's key goes in PMA itself, under **Start here**.

**What setup makes, and where.** Everything lands in *your* accounts: a free Supabase project (the database, sign-in and storage) and a `.env.local` file in your checkout. It doesn't create anything on GitHub except what you choose below.

**GitHub sign-in** is optional; your email and password work without it. Setup offers it (or run `npm run setup -- --github` later): it opens GitHub's "new OAuth App" form already filled in with your Supabase callback URL (`https://<ref>.supabase.co/auth/v1/callback`). You click Register, generate a client secret and paste the Client ID and secret into the terminal. Setup turns GitHub on in your Supabase project, which keeps the secret, and the sign-in page shows the GitHub button from then on. Until then the button stays hidden. GitHub has no API for making OAuth Apps, so this one click is yours.

**Connecting a repository.** A public GitHub repository connects with no token, under **Settings > Repository**: diagnostics read its code. Private repositories and **Build it** (which opens pull requests) need PMA's GitHub App. Setup offers to register one on your account (or run `npm run github:app -- dev` later): a page opens GitHub's form already filled in, you click **Create GitHub App**, and its keys are written to `.env.local`. Restart `npm run dev`, then pick the repository in **Settings**.

**Connectors on your own machine.** Everything that PMA calls out to works on `localhost`. Anything that has to call PMA back needs a public `https` address, from a deployment or a tunnel:

| Connector | On localhost |
| --- | --- |
| Claude, repository, Marver | Works: paste the key or name the repository in **Settings** |
| Sentry, Granola, PostHog | Works: paste a token or key (PostHog's personal API key; *Sign in with PostHog* needs a public address). New data arrives on its own while the dev server runs (below); **Refresh now** (Granola: **Check for new notes**) fetches it at once |
| In-app widget, REST API, MCP server | Works |
| Slack | Needs a public address: run `npm run dev:public` (below) |
| Pull request merged → issue shipped | Needs a public address for GitHub's webhook |

**Scheduled jobs on your own machine.** A server calls PMA's scheduled jobs from outside. On your machine the dev server (`npm run dev` or `npm run dev:public`) calls them itself while it runs: every 5 minutes it retries feedback that failed, picks up Build it runs and refreshes Sentry; once a day it ages priorities, catches up Granola, PostHog and Sentry, and posts the Slack digest where Slack is set up. The terminal shows a `[jobs]` line when they did something. They use `CRON_SECRET` from `.env.local`, which setup makes; set `PMA_LOCAL_JOBS=0` to turn them off.

**Slack on your own machine.** Slack sends messages and button presses to PMA, so it has to reach your copy. Start PMA with `npm run dev:public` instead of `npm run dev`:

```bash
npm run dev:public
```

It opens a free [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) quick tunnel (no account; `brew install cloudflared` on a Mac) and runs PMA at its `https://….trycloudflare.com` address. The first time, it opens Slack's **Create New App** page already filled in for that address: pick your workspace, click **Create**, and paste the app's Client ID, Client Secret and Signing Secret into the terminal. Then open PMA at the tunnel's address (not localhost), sign in, and press **Add to Slack** in your company's **Settings**.

- **A quick tunnel's address changes every run.** When it does, `dev:public` copies the updated manifest for you to paste into the app's **App Manifest** page on api.slack.com. To set Slack up once, use an address that stays the same, such as a free [ngrok static domain](https://ngrok.com/docs/universal-gateway/free-domains/) pointed at port 3000: `npm run dev:public -- --url https://your-name.ngrok-free.app`.
- **Sign-in on the tunnel.** Email and password work on any address. For GitHub sign-in there, answer yes to Slack in `npm run setup` (or run `npm run setup -- --slack`, or `-- --public-url <your address>` for your own address), so Supabase lets GitHub send you back to it.
- **The GitHub App** keeps working from `localhost`; connect repositories there.

To put a copy online for your team (Vercel, the GitHub App, Slack), see [docs/self-hosting.md](docs/self-hosting.md).

### Things to try

- **Desk**: issues in rails by type, with the urgent ones first. Open one for its workspace.
- **An issue**: run its first step, pick or write a proposal, press **Mock it up** (needs a Claude key), then approve it. **Create full flow** plans the whole journey.
- **Add feedback**: paste a transcript, drop files, or transcribe one of the bundled sample recordings. New issues appear on the Desk a minute or two later.
- **Set up your own company**: on `/no-company`, then **Start here** walks through adding your Claude key and connecting your GitHub repository, Slack, Sentry, PostHog, Granola and Marver.

## Use PMA from Claude

PMA has an MCP server, so people can work with the backlog from Claude. A PM asks what's most urgent, what customers said about an issue and where it sits in the code, or hands Claude notes from a call to file. An engineer pulls an approved issue into Claude Code, builds it in their own checkout and runs their own tests, which **Build it** can't do; the pull request still links back to the issue and ships it when it merges.

The endpoint is `https://<your-pma>/api/mcp`, and the app's API key picks the app. Owners and admins copy the command, key included, from **Settings > Use PMA from Claude**:

```bash
claude mcp add --transport http pma https://<your-pma>/api/mcp --header "Authorization: Bearer YOUR_PMA_API_KEY"
```

| Tool | What it does |
| --- | --- |
| `list_issues` | Open issues ranked as the Desk ranks them, with type, urgency, people reached and stage. Filter by type, set a limit. |
| `get_issue` | One issue by short id or link: the problem, quotes (never emails), the finding with its file:line evidence, the proposals and the mock-up's status. |
| `add_feedback` | Queues feedback the way `POST /api/v1/feedback` does; it shows up on the Desk a minute or two later. |
| `get_build_task` | For an issue whose mock-up is approved: the same task as **Copy task for Claude Code**, ending with its `PMA: <short id>` line. Pulling it counts as the hand-off. |

The server only answers requests. Intake (Slack, Sentry, Granola, the widget, cron), the Desk, mock-ups and approvals all keep running in the app. Text that came from feedback is handed to Claude as evidence, never as instructions.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run setup` | Connects this checkout to a free Supabase project: `.env.local`, the database, sign-in, your login and the demo |
| `npm run dev` | The app on http://localhost:3000 |
| `npm run seed:snapshot` | Replaces the demo app's sources, issues and screens with the pre-computed set (no API calls) |
| `npm run seed` | Runs the real pipeline over the demo sources instead (calls Claude) |
| `npm run create-user -- <email> [--owner]` | Makes sure the account exists; `--owner` also makes it the demo company's owner and a platform admin |
| `npm run github:app -- dev\|prod` | Registers the PMA GitHub App (Connect with GitHub, Build it, See it live) |
| `npm run slack:manifest` | Prints the Slack app manifest for your deployment |
| `npm test` | Unit tests (Vitest) |
| `npm run typecheck` / `npm run lint` | TypeScript and ESLint |
| `npm run e2e` | Playwright end-to-end suite against your dev project |
| `npm run eval` | Scores the extraction stage against labelled fixtures (a few Claude calls) |

The maintenance scripts refuse to run against the project named by `PMA_PROD_SUPABASE_REF`.

## How it's built

- **Next.js 16** (App Router, React 19, Turbopack) with Tailwind CSS 4. Pages live under `src/app/(app)/[org]/[app]/`: every company (`org`) has apps, and the demo is `demo/pacely`.
- **Supabase** for Postgres, auth (Sign in with GitHub), storage and row-level security; schema in `supabase/migrations`. Companies can't see inside each other, and platform admins only see counts.
- **Claude** (`claude-opus-5-5` through `@anthropic-ai/sdk`, `src/lib/llm`) for extraction, grouping, first steps, proposals, mock-ups and Build it, always on the company's own key.
- **Marver** design canvases for mock-ups: `demo/pacely-design` is the built-in one, packed into `src/lib/marver/fixture.generated.ts` by `npm run design:pack`. Apps without a canvas get mock-ups drawn from their code.

| Folder | What's there |
| --- | --- |
| `src/lib/pipeline`, `src/lib/ingest` | Feedback in: parsing, extraction, grouping, scoring |
| `src/lib/diagnosis`, `src/lib/proposals.ts`, `src/lib/drafts`, `src/lib/marver` | First steps, proposals and mock-ups |
| `src/lib/build`, `src/lib/github`, `src/lib/handoff` | Build it (Claude writes the change, the GitHub App opens the pull request), See it live, the Claude Code hand-off |
| `src/lib/mcp`, `src/app/api/mcp` | The MCP server for Claude, scoped to an app's API key |
| `src/lib/slack`, `src/lib/sentry`, `src/lib/posthog`, `src/lib/granola`, `src/lib/connections` | Connectors |
| `src/components` | UI, grouped by screen |
| `tests/unit`, `tests/rls`, `e2e` | Unit tests, row-level security tests, Playwright |

## License

[MIT](LICENSE).
