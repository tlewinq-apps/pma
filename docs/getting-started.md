# Getting started: PMA on your own computer, step by step

This guide takes you from nothing to your own copy of PMA, with your own company, your repository and your Claude key. It takes about 15 minutes. Everything it makes is free and lives in your own accounts.

Just want to see PMA first? The [live demo](https://pma-assistant.vercel.app/explore) needs no sign-up.

## What you need

- A Mac, Linux or Windows computer, with [git](https://git-scm.com/downloads).
- **Node.js 22.18 or later.** Check with `node -v`. If it's older or missing, install the current version from [nodejs.org](https://nodejs.org) (or run `nvm install 22` if you use nvm).
- **A free [Supabase](https://supabase.com) account.** Supabase holds PMA's database, sign-in and file storage. The free plan allows two projects; PMA needs one.
- **A Claude API key**, for your own company's feedback. Make one at [console.anthropic.com](https://console.anthropic.com) under **API keys** (API usage is billed by Anthropic; set a spend limit on the workspace if you like). You can start without one and add it later.
- **Optional: a GitHub account**, to connect a repository and let PMA open pull requests.

## 1. Get the code

```bash
git clone https://github.com/tlewinq-apps/pma.git
cd pma
npm install
```

`npm install` takes a minute or two.

## 2. Run setup

```bash
npm run setup
```

Setup asks a few questions in the terminal. First it signs you in to Supabase: press Enter, your browser opens Supabase's sign-in, click **Authorize**, and type the short code the page shows back into the terminal. If you've used Supabase's own tools on this computer before, it skips this and says so.

Here is what each question means:

| Question | What to answer |
| --- | --- |
| **Sign in to Supabase in your browser now?** | Press Enter (yes). Approve in the browser, then type the code it shows. |
| **Which one?** (your Supabase projects) | `n` to make a new free project (recommended), or the number of an empty project of yours. |
| **Which organization / Nearest region** | Only for a new project. Press Enter for the defaults, or pick the region closest to you. |
| **Claude API key** (optional) | Press Enter to skip. A key here only lets the Pacely demo draw mock-ups; your own company's key goes in PMA later. |
| **Email** and **password** | The login you'll use for your copy of PMA. Any email works; nothing is sent to it. |
| **Set up "Continue with GitHub"?** | `n` for now. Email and password work. |
| **Register the GitHub App?** | `y` if you'll connect a private repository or want **Build it** to open pull requests. A page opens on GitHub; click **Create GitHub App**. Otherwise `n`. |
| **Will you connect Slack on this machine?** | `n`. Slack is only available on the live site (see step 6). |

Setup then builds the database, loads Pacely (a sample app with feedback already sorted) and writes everything into a file called `.env.local` in this folder. It ends with **Done**.

Running setup again later is safe: it skips what's already done.

## 3. Start PMA

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with the email and password from step 2. Keep the terminal open while you use PMA: closing it stops PMA.

You land on **Pacely's Desk**: feedback from a running app's users, already sorted into issues. Open an issue to see its diagnosis, proposals and mock-up. Nothing you do here touches your own data.

## 4. Set up your own company

1. In the sidebar, click the app name at the top (**Pacely · PMA Demo**), then **Set up your own company**.
2. Type your company's name and press Enter, then your first app's name and press Enter.
3. **Start here** opens, one step per screen:
   - **Repository:** with the GitHub App from step 2, pick your app's repository from the list. Without it, use **connect a public repository by name** on that screen. A private repository needs the GitHub App (run `npm run github:app -- dev` now, then restart `npm run dev`).
   - **Claude key:** paste your key from [console.anthropic.com](https://console.anthropic.com). PMA checks it, then uses it for everything your company does.
   - **Product:** PMA drafts a short description of your app from its code. Check it and save.
   - **Your tools:** pick what else your team uses (PostHog, Granola, Marver; Slack only on the live site). Each one you pick gets its own screen next; skip any of them.
   - **Sentry (required):** connect your Sentry project with a personal token (in Sentry: **User settings > Personal Tokens**, with the org:read, project:read and event:read scopes). PMA links crashes to issues and counts how many people each one hit. Setup isn't finished until it's connected; a free Sentry account is enough.
   - **Feedback:** add your first piece of feedback.
   - **Team:** invite teammates, if you like.

Switch between Pacely and your own app any time from the app name at the top of the sidebar.

## 5. Add your first feedback

On your Desk, press **Try a sample** to add a made-up support call, or **Paste a real conversation** (a call transcript, a Slack thread, an email). Within a minute or two PMA splits it into single pieces of feedback and files them as issues on your Desk, the most urgent first.

From an issue: run its first step (for a bug, Claude finds the cause in your code), pick a proposal, press **Mock it up**, approve it, and press **Build it** to have PMA open the pull request.

## 6. Connect your tools

| Tool | How |
| --- | --- |
| **Sentry** (required) | Paste an auth token on its screen in Start here (or **Settings**). Works on your own computer. |
| **PostHog, Granola, Marver** | Optional. Paste a token or key on their screen in Start here (or **Settings**). They work on your own computer. |
| **The in-app widget and the API** | **Settings** shows a one-line script and an API key. |
| **Claude and Claude Code (MCP)** | **Settings > Use PMA from Claude** gives a command to copy. |
| **Slack** | **Only available on the live site, [pma-assistant.vercel.app](https://pma-assistant.vercel.app).** Slack sends messages to PMA over the internet and can't reach your computer, so skip it on your own copy. Advanced: to use it anyway, your computer needs a public address. Install [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) (`brew install cloudflared` on a Mac), then start PMA with `npm run dev:public` instead of `npm run dev` and follow what it prints. Details in [local-setup.md](local-setup.md#slack-on-your-own-machine). |

## If something goes wrong

- **The browser sign-in doesn't work** (or setup says it can't read it on this computer, as on Windows): setup asks for an access token instead. Sign in at supabase.com, open [Account > Access Tokens](https://supabase.com/dashboard/account/tokens), click **Generate new token**, and paste it. It doesn't show as you paste; that's normal. Setup uses it for that run only.
- **`npm run setup` says Node is too old:** install Node 22.18 or later (see *What you need*), then run `npm install` again.
- **Port 3000 is in use:** another app is using it. Stop that app and run `npm run dev` again: PMA's sign-in is set up for `localhost:3000`.
- **Feedback stays waiting:** your company needs its Claude key. The Desk shows a line saying so, with an **Add key** button; feedback added before the key is read once it's in.
- **No "Continue with GitHub" button on the sign-in page:** that's expected until you run `npm run setup -- --github`. Email and password always work.
- **A private repository doesn't show up:** register the GitHub App (`npm run github:app -- dev`), restart `npm run dev`, and install the app on that repository when GitHub asks.

## Next

- [local-setup.md](local-setup.md): everything setup does, background jobs, and Slack on your computer in detail.
- [self-hosting.md](self-hosting.md): put PMA online for your team (Vercel, the GitHub App, Slack).
