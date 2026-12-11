# Running PMA on your own machine

The [README](../README.md) has the five commands. This page is everything around them: what setup does, Claude, GitHub, the connectors, background jobs and Slack. To put a copy online for a team, see [self-hosting.md](self-hosting.md).

## What `npm run setup` does

`npm run setup` signs you in to Supabase first. It uses a sign-in from Supabase's own CLI if this computer has one; otherwise it runs `supabase login` (through npx, nothing to install), which opens your browser, and reads the sign-in back from the system's password store. Where it can't (Windows, or a locked keyring) it asks for an access token from [supabase.com/dashboard/account/tokens](https://supabase.com/dashboard/account/tokens) instead. `SUPABASE_ACCESS_TOKEN` skips all of this. The token is used for that run only; setup doesn't write it into the project. It then lets you pick one of your projects or makes a new free one, and does the rest:

- writes `.env.local` with the project's address and keys,
- builds the database from `supabase/migrations`,
- turns on the sign-in settings PMA needs,
- makes your login, an email and a password you choose,
- loads Pacely, a sample app whose feedback is already sorted into issues,
- offers the optional connections: the GitHub App and Slack (below). Skip either and add it later.

Then open http://localhost:3000 and sign in. Running setup again is safe: applied migrations are skipped, and it asks before reloading the demo.

## Claude

The demo browses without a Claude key. Setup offers to save one for the demo app (`ANTHROPIC_API_KEY` in `.env.local`), so it can draw mock-ups; your own company's key goes in PMA itself, under **Start here**.

## What setup makes, and where

Everything lands in *your* accounts: a free Supabase project (the database, sign-in and storage) and a `.env.local` file in your checkout. It doesn't create anything on GitHub except what you choose below.

## GitHub sign-in

GitHub sign-in is optional; your email and password work without it. Setup offers it (or run `npm run setup -- --github` later): it opens GitHub's "new OAuth App" form already filled in with your Supabase callback URL (`https://<ref>.supabase.co/auth/v1/callback`). You click Register, generate a client secret and paste the Client ID and secret into the terminal. Setup turns GitHub on in your Supabase project, which keeps the secret, and the sign-in page shows the GitHub button from then on. Until then the button stays hidden. GitHub has no API for making OAuth Apps, so this one click is yours.

## Connecting a repository

A public GitHub repository connects with no token, under **Settings > Repository**: diagnostics read its code. Private repositories and **Build it** (which opens pull requests) need PMA's GitHub App. Setup offers to register one on your account (or run `npm run github:app -- dev` later): a page opens GitHub's form already filled in, you click **Create GitHub App**, and its keys are written to `.env.local`. Restart `npm run dev`, then pick the repository in **Settings**.

## Connectors on your own machine

Everything that PMA calls out to works on `localhost`. Anything that has to call PMA back needs a public `https` address, from a deployment or a tunnel:

| Connector | On localhost |
| --- | --- |
| Claude, repository, Marver | Works: paste the key or name the repository in **Settings** |
| Sentry, Granola, PostHog | Works: paste a token or key (PostHog's personal API key; *Sign in with PostHog* needs a public address). New data arrives on its own while the dev server runs (below); **Refresh now** (Granola: **Check for new notes**) fetches it at once |
| In-app widget, REST API, MCP server | Works |
| Slack | Needs a public address: run `npm run dev:public` (below) |
| Pull request merged → issue shipped | Needs a public address for GitHub's webhook |

## Scheduled jobs

A server calls PMA's scheduled jobs from outside. On your machine the dev server (`npm run dev` or `npm run dev:public`) calls them itself while it runs: every 5 minutes it retries feedback that failed, picks up Build it runs and refreshes Sentry; once a day it ages priorities, catches up Granola, PostHog and Sentry, and posts the Slack digest where Slack is set up. The terminal shows a `[jobs]` line when they did something. They use `CRON_SECRET` from `.env.local`, which setup makes; set `PMA_LOCAL_JOBS=0` to turn them off.

## Slack on your own machine

Slack sends messages and button presses to PMA, so it has to reach your copy. Start PMA with `npm run dev:public` instead of `npm run dev`:

```bash
npm run dev:public
```

It opens a free [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) quick tunnel (no account; `brew install cloudflared` on a Mac) and runs PMA at its `https://….trycloudflare.com` address. The first time, it opens Slack's **Create New App** page already filled in for that address: pick your workspace, click **Create**, and paste the app's Client ID, Client Secret and Signing Secret into the terminal. Then open PMA at the tunnel's address (not localhost), sign in, and press **Add to Slack** in your company's **Settings**.

- **A quick tunnel's address changes every run.** When it does, `dev:public` copies the updated manifest for you to paste into the app's **App Manifest** page on api.slack.com. To set Slack up once, use an address that stays the same, such as a free [ngrok static domain](https://ngrok.com/docs/universal-gateway/free-domains/) pointed at port 3000: `npm run dev:public -- --url https://your-name.ngrok-free.app`.
- **Sign-in on the tunnel.** Email and password work on any address. For GitHub sign-in there, answer yes to Slack in `npm run setup` (or run `npm run setup -- --slack`, or `-- --public-url <your address>` for your own address), so Supabase lets GitHub send you back to it.
- **The GitHub App** keeps working from `localhost`; connect repositories there.

## Things to try

- **Desk**: issues in rails by type, with the urgent ones first. Open one for its workspace.
- **An issue**: run its first step, pick or write a proposal, press **Mock it up** (needs a Claude key), then approve it. **Create full flow** plans the whole journey.
- **Add feedback**: paste a transcript, drop files, or transcribe one of the bundled sample recordings. New issues appear on the Desk a minute or two later.
- **Set up your own company**: sign up with a new account, name your company and app, and **Start here** walks through your Claude key, your GitHub repository and the tools your team uses.
