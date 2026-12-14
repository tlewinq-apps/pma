# PMA

[![CI](https://github.com/tlewinq-apps/pma/actions/workflows/ci.yml/badge.svg)](https://github.com/tlewinq-apps/pma/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**PMA, the Product Manager Assistant: feedback in, shipped fixes out.**

PMA is an open-source AI product manager. You give it what your users say, and it tells you what to fix first, shows you why it's broken, and opens the pull request that fixes it.

**[Try the live demo](https://pma-assistant.vercel.app/explore)** (no sign-up) · **[Use it hosted](https://pma-assistant.vercel.app)** · **[Run it yourself](#run-it-yourself)**

PMA reads what your users tell you (calls, Slack threads, Sentry reports, recordings, an in-app widget) and turns it into issues your team can ship:

1. **Collect.** Claude splits feedback into single pieces, files each under an issue (a bug, a new feature, an add-on, something to streamline) and ranks the issues by how badly they hurt and how many people they reach.
2. **Diagnose.** For a bug, Claude reads your repository, names the cause and cites the lines. Then it writes two or three ways to fix it.
3. **Ship.** Pick one and PMA draws the fix over your real screens. Approve it, press **Build it**, and PMA opens the pull request. The issue ships when it merges.

Every company brings its own Claude API key. PMA never spends anyone else's.

![Collect: feedback from Slack, calls, Sentry and an in-app widget, sorted into issues and ranked by urgency](docs/images/pma-1-collect.jpg)
![Diagnose: Claude reads the repository, names the cause and cites the lines, and Sentry shows how many people hit it](docs/images/pma-2-diagnose.jpg)
![Ship: approve the mock-up, Build it opens the pull request, and the issue ships when it merges](docs/images/pma-3-ship.jpg)

## Three ways to use it

| | What you get | What you need |
| --- | --- | --- |
| **[The demo](https://pma-assistant.vercel.app/explore)** | Pacely, a running app whose feedback is already sorted, diagnosed and mocked up. Click anything; nothing is saved. | Nothing |
| **[Hosted](https://pma-assistant.vercel.app)** | Your own company on this site. Setup takes about five minutes: your Claude key, your GitHub repository, then the tools you use, Slack included. | A GitHub account and a Claude API key |
| **[On your machine](#run-it-yourself)** | Your own copy, on your own free Supabase project, with the Pacely demo loaded. Everything except Slack ([why](#slack)). | Node 22 and a free Supabase account |

## Run it yourself

You need Node 22.18 or later (`nvm use` reads `.nvmrc`) and a free [Supabase](https://supabase.com) account. No Docker, and no Supabase CLI.

```bash
git clone https://github.com/tlewinq-apps/pma.git
cd pma
npm install
npm run setup
npm run dev
```

**New to this? Follow the [step-by-step guide](docs/getting-started.md)**: every question setup asks, and what to answer, in about 15 minutes.

`npm run setup` signs you in to Supabase in your browser (or asks for an access token where it can't), then picks one of your projects or makes a new free one. It writes `.env.local`, builds the database, makes your login and loads the Pacely demo. It also offers the optional connections (GitHub sign-in, the GitHub App, Slack); skip any of them and add them later. Running it again is safe.

Then open http://localhost:3000 and sign in. You start in the Pacely demo; the app name at the top of the sidebar has **Set up your own company**, which walks you through your repository, your Claude key and your tools.

### Slack

> [!NOTE]
> **Slack is only available on the live site, [pma-assistant.vercel.app](https://pma-assistant.vercel.app).** Slack has to send messages to PMA over the internet, and your own copy runs on your computer, where Slack can't reach it. Everything else works on your own copy. When setup asks about Slack, answer `n`.
>
> Advanced: to use Slack with your own copy anyway, you need your own Slack app and a public address for your computer. [local-setup.md](docs/local-setup.md#slack-on-your-own-machine) walks through it.

**More:** [the step-by-step guide](docs/getting-started.md) · [what setup does, connectors, background jobs and Slack on your machine](docs/local-setup.md) · [putting a copy online for your team](docs/self-hosting.md)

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
