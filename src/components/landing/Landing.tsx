import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, GitPullRequest, Plus, Sparkles } from "lucide-react";
import { BrandMark } from "@/components/app/BrandMark";
import { GitHubMark } from "@/components/app/GitHubMark";
import { CopyCommand } from "./CopyCommand";

// The public front door at "/" (src/app/(app)/page.tsx): what PMA does, the live demo, and the code. Built from the
// app's own materials (grained cream ground, white paper, Fraunces over Manrope, one blue) so the page, the launch
// post and the product read as one thing. Every claim on it is a plain fact about the product: no invented users,
// logos or numbers. Everything is static; the only script is the Copy button.

export const REPO_URL = "https://github.com/tlewinq-apps/pma";
const DEMO = "/explore";

const btnBlue =
  "inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#3a6ae0] to-[#2350bd] px-6 font-medium text-white shadow-[0_10px_30px_-10px_rgb(39_83_190/0.8),inset_0_1px_0_rgb(255_255_255/0.25)] ring-1 ring-[#1d45a8] transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_16px_36px_-12px_rgb(39_83_190/0.9),inset_0_1px_0_rgb(255_255_255/0.25)] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2f5fd0] focus-visible:outline-none";
const btnPaper =
  "inline-flex items-center justify-center gap-2 rounded-full bg-white/90 px-6 font-medium text-foreground shadow-paper ring-1 ring-black/10 transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-white focus-visible:ring-2 focus-visible:ring-[#2f5fd0] focus-visible:outline-none";

const LOOP = ["Feedback", "Issue", "Diagnosis", "Proposal", "Mock-up", "Pull request", "Shipped"];
const WORKS_WITH = ["GitHub", "Slack", "Sentry", "PostHog", "Granola", "Marver", "Claude"];

const FACTS = [
  { big: "7", small: "connectors, each optional" },
  { big: "1", small: "command to run it yourself" },
  { big: "0", small: "shared AI keys: each company brings its own" },
  { big: "MIT", small: "licensed, code on GitHub" },
];

// The demo's own words about its training days bug (scripts/demo/snapshot.ts), so the page and the demo tell one story.
const SOURCES = [
  { channel: "Support call", who: "Maya Patel", quote: "I moved my race date to March, and when I saved it my training days went back to every day of the week." },
  { channel: "In-app widget", who: "runner-4410", quote: "I moved my race to April and now my plan has me running every single day. I only run three days a week!" },
  { channel: "App Store review", who: "Jo K.", quote: "Every time I change my race date it wipes the days I picked and I have to set them all again." },
];

const CONNECTORS = [
  { name: "GitHub", line: "Sign in, connect a repository, and let Build it open the pull request. A merge ships the issue." },
  { name: "Slack", line: "Feedback from your channels comes in; issue cards with their buttons go out." },
  { name: "Sentry", line: "Unresolved errors and user feedback. How many people hit an error counts toward urgency." },
  { name: "PostHog", line: "How many people reach the screen an issue is on." },
  { name: "Granola", line: "Meeting notes arrive as feedback, quote by quote." },
  { name: "Marver", line: "Your design canvas: mock-ups are drawn over the real frames, and whole flows too." },
  { name: "Claude", line: "An MCP server: ask about the backlog from Claude, or build an approved issue in Claude Code." },
];

const SETUP = ["git clone https://github.com/tlewinq-apps/pma.git", "cd pma", "npm install", "npm run setup", "npm run dev"];

const FAQ = [
  { q: "Is it free?", a: "The code is open source under the MIT license, and the hosted site costs nothing to use. The AI work runs on your own Claude API key, so Anthropic bills you directly for what you use, and only you." },
  { q: "Does it change my code on its own?", a: "No. PMA opens a pull request only after you approve a mock-up and press Build it, and nothing ships until you merge that pull request yourself." },
  { q: "Where does my data live?", a: "On the hosted site, in PMA's database, where each company sees only its own apps and feedback. Run it yourself and everything stays in your own Supabase project." },
  { q: "Which AI does it use?", a: "Claude, through the API key you add. Claude splits and sorts feedback, finds causes in your repository, writes proposals, draws mock-ups and writes the change." },
  { q: "Can I run it on my own machine?", a: "Yes. With Node and a free Supabase account, npm run setup makes the database, your login and the demo in about three minutes. No Docker." },
  { q: "What can I do in the demo?", a: "Take the guided tour on Pacely, a sample running app: run an issue's first step, get proposals, draw a mock-up and approve it. Every button plays out in your browser, so nothing is saved and a refresh starts over. Connecting your tools and opening pull requests need your own app." },
];

function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <p className={`inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-[11.5px] tracking-[0.18em] uppercase ring-1 ${light ? "bg-white/5 text-[#a9c0ff] ring-white/15" : "bg-primary/[0.07] text-primary ring-primary/15"}`}>
      {children}
    </p>
  );
}

function Point({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span aria-hidden className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
        <Check className="size-3.5" strokeWidth={3} />
      </span>
      <p className="text-[15px] leading-relaxed text-muted-foreground">
        <span className="font-semibold text-foreground">{title}</span> {children}
      </p>
    </li>
  );
}

/** A browser window around a screenshot, the way the launch slides frame the app. */
function Window({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-2xl bg-[#f3f0e9] shadow-[0_40px_80px_-30px_rgb(20_30_60/0.45),0_0_0_1px_rgb(0_0_0/0.06)] ${className}`}>
      <div className="flex items-center gap-2 border-b border-black/5 px-4 py-2.5">
        <span aria-hidden className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-[#ec6a5e]/80" />
          <span className="size-2.5 rounded-full bg-[#f4bf4f]/80" />
          <span className="size-2.5 rounded-full bg-[#61c554]/80" />
        </span>
        <span className="mx-auto flex min-w-0 items-center gap-1.5 truncate rounded-md bg-black/[0.04] px-3 py-0.5 text-[12px] text-muted-foreground">
          <BrandMark className="size-3 shrink-0" />
          <span className="truncate">{title}</span>
        </span>
        <span aria-hidden className="w-[42px]" />
      </div>
      {children}
    </div>
  );
}

/** A label pinned to a spot on a screenshot (`top` as a share of its height), with a dot on the spot. */
function Pin({ top, tone, side, children }: { top: string; tone: "bad" | "good"; side: "left" | "right"; children: ReactNode }) {
  const colors = tone === "bad" ? "bg-[#b8382a] text-white shadow-[0_8px_20px_-8px_rgb(184_56_42/0.8)]" : "bg-[#2a7046] text-white shadow-[0_8px_20px_-8px_rgb(42_112_70/0.8)]";
  return (
    <span className={`absolute z-10 flex items-center gap-1.5 ${side === "left" ? "-left-3 md:-left-6" : "-right-3 md:-right-6"}`} style={{ top, transform: "translateY(-50%)" }}>
      <span className={`rounded-full px-2 py-0.5 text-[10px] leading-tight font-semibold whitespace-nowrap sm:px-2.5 sm:py-1 sm:text-[12px] ${colors}`}>{children}</span>
    </span>
  );
}

export function Landing() {
  return (
    <div className="ground min-h-dvh overflow-x-clip">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-3 focus:py-2 focus:shadow-pop">
        Skip to content
      </a>

      {/* Floating pill nav */}
      <header className="sticky top-3 z-40 px-3">
        <nav aria-label="Main" className="mx-auto flex h-14 max-w-5xl items-center gap-5 rounded-full bg-[#fbf9f4]/75 pr-2 pl-4 shadow-[0_8px_30px_-12px_rgb(20_30_60/0.25)] ring-1 ring-black/[0.07] backdrop-blur-xl">
          <Link href="/" className="flex items-center gap-2 rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <BrandMark className="size-7" />
            <span className="font-heading text-lg font-semibold tracking-tight">PMA</span>
          </Link>
          <div className="hidden items-center gap-5 text-sm text-muted-foreground md:flex">
            <a href="#how" className="transition-colors hover:text-foreground">How it works</a>
            <a href="#connectors" className="transition-colors hover:text-foreground">Connectors</a>
            <a href="#run" className="transition-colors hover:text-foreground">Run it yourself</a>
            <a href="#faq" className="transition-colors hover:text-foreground">FAQ</a>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <Link href="/sign-in" className="hidden rounded-full px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground sm:block">
              Sign in
            </Link>
            <a href={REPO_URL} className="inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-medium ring-1 ring-black/10 transition-colors hover:bg-white">
              <GitHubMark className="size-4" />
              <span className="hidden sm:inline">GitHub</span>
              <span className="sr-only sm:hidden">PMA on GitHub</span>
            </a>
            <Link href={DEMO} className={`${btnBlue} h-10 px-4 text-sm`}>
              Try the demo
            </Link>
          </div>
        </nav>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="relative px-5 pt-16 pb-10 md:pt-24">
          <div aria-hidden className="land-glow pointer-events-none absolute inset-x-0 top-0 -z-0 h-[720px]" />
          <div className="land-stagger relative mx-auto flex max-w-4xl flex-col items-center text-center">
            <a href={REPO_URL} className="group inline-flex items-center gap-2 rounded-full bg-white/80 py-1 pr-3 pl-1 text-[13px] shadow-paper ring-1 ring-black/[0.08] transition-colors hover:bg-white">
              <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold tracking-wide text-primary-foreground uppercase">New</span>
              <span className="text-muted-foreground">Now open source under MIT</span>
              <ArrowRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
            </a>
            <h1 className="mt-7 text-[clamp(2.9rem,8vw,6rem)] leading-[0.95] font-semibold tracking-[-0.02em]">
              Feedback in.
              <br />
              <span className="land-ink">Shipped fixes out.</span>
            </h1>
            <p className="mt-7 max-w-2xl text-lg leading-relaxed text-muted-foreground md:text-xl">
              PMA is an open-source AI product manager. It reads every support call, Slack thread and Sentry report,
              ranks what hurts most, finds the cause in your code, mocks up the fix on your real screens and opens the
              pull request.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link href={DEMO} className={`${btnBlue} h-12 text-[15px]`}>
                Try the live demo <ArrowRight className="size-4" aria-hidden />
              </Link>
              <a href={REPO_URL} className={`${btnPaper} h-12 text-[15px]`}>
                <GitHubMark className="size-[18px]" /> Star on GitHub
              </a>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">No sign-up for the demo. Bring your own Claude key when you&apos;re ready.</p>
          </div>

          {/* Product shot */}
          <div className="land-rise relative mx-auto mt-16 max-w-6xl md:mt-20">
            <div className="land-tilt">
              <Window title="pma-assistant.vercel.app/demo/pacely">
                <Image src="/landing/pacely-desk.jpg" alt="PMA's Desk for Pacely, a sample running app: runner feedback in rails by type, the two urgent bugs first, each scored 9 out of 10 with its next step" width={1600} height={966} priority sizes="(min-width: 1152px) 1152px, 100vw" className="h-auto w-full" />
              </Window>
            </div>
            <figure className="land-float absolute -bottom-8 -left-2 hidden w-[min(340px,36%)] rounded-2xl bg-card p-4 text-left shadow-pop ring-1 ring-black/5 md:block lg:-left-10">
              <figcaption className="font-mono text-[10.5px] tracking-[0.16em] text-muted-foreground uppercase">Sentry user feedback</figcaption>
              <blockquote className="mt-1.5 font-heading text-[17px] leading-snug font-semibold">
                &ldquo;Restore purchase just spins, and then nothing happens.&rdquo;
              </blockquote>
              <p className="mt-2 text-[13px] text-muted-foreground">
                Noah K. <span aria-hidden>&rarr;</span> <span className="text-primary">Restore purchase does nothing</span>
              </p>
            </figure>
            <div className="land-float-slow absolute top-[18%] -right-2 hidden items-center gap-2.5 rounded-2xl bg-card px-4 py-3 shadow-pop ring-1 ring-black/5 md:flex lg:-right-10">
              <span className="grid size-8 place-items-center rounded-full bg-[#8250df] text-white"><GitPullRequest className="size-4" aria-hidden /></span>
              <span className="text-left text-[13px] leading-tight">
                <span className="block font-semibold">Pull request merged</span>
                <span className="text-muted-foreground">Issue marked shipped</span>
              </span>
            </div>
          </div>
        </section>

        {/* Works with */}
        <section aria-label="Works with" className="mx-auto max-w-5xl px-5 pt-16 pb-6 text-center">
          <p className="font-mono text-[11.5px] tracking-[0.2em] text-muted-foreground uppercase">Works with the tools you already use</p>
          <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-9 gap-y-3">
            {WORKS_WITH.map((n) => (
              <li key={n} className="font-heading text-[22px] font-semibold tracking-tight text-foreground/45">{n}</li>
            ))}
          </ul>
        </section>

        {/* Facts */}
        <section aria-label="PMA at a glance" className="mx-auto max-w-5xl px-5 py-10">
          <dl className="grid grid-cols-2 overflow-hidden rounded-3xl bg-white/70 shadow-paper ring-1 ring-black/[0.06] md:grid-cols-4">
            {FACTS.map((f, i) => (
              <div key={f.small} className={`px-6 py-7 ${i % 2 === 1 ? "border-l border-black/[0.06]" : ""} ${i >= 2 ? "border-t border-black/[0.06] md:border-t-0" : ""} ${i === 2 ? "md:border-l" : ""}`}>
                <dt className="sr-only">{f.small}</dt>
                <dd>
                  <span className="block font-heading text-[40px] leading-none font-semibold text-primary">{f.big}</span>
                  <span className="mt-2 block text-sm leading-snug text-muted-foreground">{f.small}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* The loop, on dark */}
        <section id="how" aria-labelledby="loop-title" className="scroll-mt-24 px-3 py-10">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[32px] bg-[#121729] px-6 py-16 text-white md:px-14">
            <div aria-hidden className="pointer-events-none absolute -top-32 left-1/2 size-[560px] -translate-x-1/2 rounded-full bg-[#2f5fd0]/30 blur-[120px]" />
            <div className="relative text-center">
              <Eyebrow light>How it works</Eyebrow>
              <h2 id="loop-title" className="mx-auto mt-5 max-w-3xl text-[clamp(2rem,4.4vw,3.4rem)] leading-[1.05] font-semibold text-white">
                One issue, from the first complaint to the merged fix.
              </h2>
              <ol className="mt-10 flex flex-wrap items-center justify-center gap-x-2 gap-y-3">
                {LOOP.map((step, i) => (
                  <li key={step} className="flex items-center gap-2">
                    <span
                      className={`land-loop rounded-full px-4 py-2 text-[15px] ${i === LOOP.length - 1 ? "bg-[#3a6ae0] font-medium text-white" : "bg-white/[0.07] text-white/85 ring-1 ring-white/10"}`}
                      style={{ "--i": i } as CSSProperties}
                    >
                      {step}
                    </span>
                    {i < LOOP.length - 1 && <ArrowRight aria-hidden className="size-4 text-white/30" />}
                  </li>
                ))}
              </ol>
              <div className="mx-auto mt-14 grid max-w-4xl gap-4 text-left md:grid-cols-3">
                {[
                  ["01", "Collect", "Feedback from every channel, split into single pieces and filed under ranked issues."],
                  ["02", "Diagnose", "Claude reads your repository, names the cause and cites the lines."],
                  ["03", "Ship", "Approve a mock-up on your real screens; Build it opens the pull request."],
                ].map(([n, t, d]) => (
                  <div key={n} className="rounded-2xl bg-white/[0.05] p-5 ring-1 ring-white/10">
                    <p className="font-mono text-xs text-[#a9c0ff]">{n}</p>
                    <p className="mt-2 font-heading text-xl font-semibold">{t}</p>
                    <p className="mt-1.5 text-[14.5px] leading-relaxed text-white/65">{d}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 01 Collect */}
        <section aria-labelledby="collect-title" className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-24 md:grid-cols-[1fr_1.1fr] md:gap-16">
          <div className="land-reveal">
            <Eyebrow>01 Collect</Eyebrow>
            <h2 id="collect-title" className="mt-5 text-[clamp(2.1rem,4.2vw,3.25rem)] leading-[1.04] font-semibold">
              Every piece of feedback, <span className="text-primary">sorted and ranked.</span>
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
              Paste a transcript, drop in recordings and files, or let Slack, Sentry, Granola and the widget send it.
              Claude splits it into single pieces and files each one under an issue: a bug, a new feature, an add-on,
              or something to streamline.
            </p>
            <ul className="mt-8 space-y-4">
              <Point title="Most urgent first.">Scored 1 to 10 on how badly it hurts and how many people it reaches.</Point>
              <Point title="Every voice kept.">Three people on three channels become one issue, with each quote and who said it.</Point>
              <Point title="One next step.">Every issue says what to do next, so nothing stalls.</Point>
            </ul>
          </div>
          <div className="land-reveal relative" role="group" aria-label="Three reports from three channels becoming one issue">
            <div className="space-y-3">
              {SOURCES.map((s, i) => (
                <figure key={s.channel} className="surface p-4" style={{ marginLeft: `${i * 6}%`, marginRight: `${(2 - i) * 6}%` }}>
                  <figcaption className="flex items-center justify-between gap-3 text-[12px]">
                    <span className="font-mono tracking-[0.12em] text-muted-foreground uppercase">{s.channel}</span>
                    <span className="text-muted-foreground">{s.who}</span>
                  </figcaption>
                  <blockquote className="mt-1.5 text-[15px] leading-snug">&ldquo;{s.quote}&rdquo;</blockquote>
                </figure>
              ))}
            </div>
            <div aria-hidden className="mx-auto my-3 flex w-fit flex-col items-center text-primary">
              <span className="h-7 w-px bg-gradient-to-b from-transparent to-primary/70" />
              <ArrowRight className="size-4 rotate-90" />
            </div>
            <article className="relative overflow-hidden rounded-2xl bg-card p-5 pl-6 shadow-lift">
              <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-[var(--type-bug)]" />
              <span aria-hidden className="absolute inset-0 bg-gradient-to-br from-[#fdf0ea] to-transparent opacity-70" />
              <div className="relative">
                <h3 className="font-heading text-[22px] leading-tight font-semibold">Changing the race date resets training days</h3>
                <p className="mt-1 text-sm"><span className="text-[var(--type-bug)]">Bug</span> <span className="text-muted-foreground">Progress › Your plan</span></p>
                <p className="mt-4 inline-flex items-center gap-2 rounded-lg bg-muted px-3 py-1.5 text-sm">
                  <span aria-hidden className="size-2 rounded-full bg-[var(--stage-review)]" />
                  Needs diagnosis <span className="text-muted-foreground">Next: Run diagnostics</span>
                </p>
                <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                  <span className="text-muted-foreground">3 runners</span>
                  <span className="text-[var(--type-bug)]">Blocker</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fbe4dc] px-2.5 py-0.5 ring-1 ring-[#b8382a]/20">
                    <span aria-hidden className="size-2 rounded-full bg-[#c2412f]" />
                    <span className="font-semibold text-[#9a2f22]">9</span><span className="text-[#9a2f22]/70">/10</span>
                    <span className="sr-only">urgency</span>
                  </span>
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* 02 Diagnose */}
        <section aria-labelledby="diagnose-title" className="border-y border-black/5 bg-[#f6f3ec]/70">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-24 md:grid-cols-[1.1fr_1fr] md:gap-16">
            <div className="land-reveal relative order-2 md:order-1">
              <div className="relative max-h-[560px] overflow-hidden rounded-2xl bg-card shadow-pop [mask-image:linear-gradient(to_bottom,black_78%,transparent)]">
                <Image src="/landing/pacely-cause.jpg" alt="What the first step found on the training days bug: its evidence and the logging it added, then the proposal written from it, Keep every field when saving" width={1242} height={1036} sizes="(min-width: 768px) 560px, 100vw" className="h-auto w-full" />
              </div>
              <div className="land-float absolute -bottom-6 -left-3 w-[min(340px,66%)] overflow-hidden rounded-2xl bg-[#f9f7f2] p-4 shadow-pop ring-1 ring-black/5 md:-left-8">
                <Image src="/landing/pacely-quote.jpg" alt="Maya Patel's own words from the support call, kept on the issue: her training days went back to every day of the week" width={888} height={330} sizes="330px" className="h-auto w-full" />
              </div>
            </div>
            <div className="land-reveal order-1 md:order-2">
              <Eyebrow>02 Diagnose</Eyebrow>
              <h2 id="diagnose-title" className="mt-5 text-[clamp(2.1rem,4.2vw,3.25rem)] leading-[1.04] font-semibold">
                The cause, found <span className="text-primary">in your code.</span>
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
                Every issue starts with one first step: diagnose a bug, scope a feature. For a bug, Claude reads your
                repository, names the cause and cites the lines, before anyone writes a fix.
              </p>
              <ul className="mt-8 space-y-4">
                <Point title="Evidence, not guesses.">Each finding points at a file and a line you can open.</Point>
                <Point title="Who it reaches.">Sentry and PostHog say how many people hit it, and urgency follows.</Point>
                <Point title="Proposals next.">Two or three ways to fix it, written from what the run found.</Point>
              </ul>
            </div>
          </div>
        </section>

        {/* 03 Ship */}
        <section aria-labelledby="ship-title" className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-24 md:grid-cols-[1fr_1.15fr] md:gap-16">
          <div className="land-reveal">
            <Eyebrow>03 Ship</Eyebrow>
            <h2 id="ship-title" className="mt-5 text-[clamp(2.1rem,4.2vw,3.25rem)] leading-[1.04] font-semibold">
              Approve the mock-up. <span className="text-primary">Get a pull request.</span>
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
              Pick a proposal and PMA draws it over your real screens, today&apos;s next to the fix, with every change
              outlined in blue. Approve it and press Build it: Claude commits the change to a branch and opens the pull
              request in your repository.
            </p>
            <ul className="mt-8 space-y-4">
              <Point title="See the fix before it exists.">On the frames from your design canvas, or drawn from your code.</Point>
              <Point title="Build it.">The change, on a branch, with a pull request that explains what changed and why.</Point>
              <Point title="Merge, and it ships.">PMA marks the issue done and drafts a note for the people who asked.</Point>
            </ul>
          </div>
          <div className="land-reveal relative">
            <div className="grid grid-cols-2 gap-5 md:gap-8">
              <figure>
                <figcaption className="mb-3 flex items-center gap-2 text-sm font-medium">
                  <span aria-hidden className="size-2 rounded-full bg-[#b8382a]" /> Today
                </figcaption>
                <div className="relative">
                  <div className="overflow-hidden rounded-[22px] bg-[#fff7f2] shadow-lift ring-1 ring-black/10 [mask-image:linear-gradient(to_bottom,black_82%,transparent)]">
                    <Image src="/landing/pacely-fix-before.png" alt="Today's Edit plan screen after moving the race date to April 5: all seven training days are on, though the runner had picked Tuesday, Thursday and Sunday" width={780} height={1200} sizes="(min-width: 768px) 290px, 45vw" className="h-auto w-full" />
                  </div>
                  <Pin top="59%" tone="bad" side="left">Every day switched on</Pin>
                </div>
                <p className="mt-3 text-[13px] leading-snug text-muted-foreground">Move the race date and the plan quietly schedules a run every day.</p>
              </figure>
              <figure>
                <figcaption className="mb-3 flex items-center gap-2 text-sm font-medium">
                  <span aria-hidden className="size-2 rounded-full bg-[var(--stage-ready)]" /> With the fix
                </figcaption>
                <div className="relative">
                  <div className="overflow-hidden rounded-[22px] bg-[#fff7f2] shadow-lift ring-2 ring-[var(--stage-ready)] [mask-image:linear-gradient(to_bottom,black_90%,transparent)]">
                    <Image src="/landing/pacely-fix-after.png" alt="The fixed screen: the race date moves to April 5, the training days stay Tuesday, Thursday and Sunday, and a note confirms what changed" width={780} height={1200} sizes="(min-width: 768px) 290px, 45vw" className="h-auto w-full" />
                  </div>
                  <Pin top="59%" tone="good" side="right">Days kept</Pin>
                  <Pin top="84%" tone="good" side="right">Confirms what changed</Pin>
                </div>
                <p className="mt-3 text-[13px] leading-snug text-muted-foreground">Every field keeps its value, and runners see exactly what was saved.</p>
              </figure>
            </div>
            <div className="land-float relative mt-6 ml-auto w-[88%] overflow-hidden rounded-2xl shadow-pop ring-1 ring-black/10">
              <Image src="/landing/pacely-review.jpg" alt="The mock-up in PMA: today's Your plan screen beside the proposed one with each change outlined, what changed in one line, and Approve and ship" width={1242} height={1240} sizes="(min-width: 768px) 560px, 90vw" className="h-auto w-full" />
            </div>
          </div>
        </section>

        {/* Connectors */}
        <section id="connectors" aria-labelledby="connectors-title" className="scroll-mt-24 border-y border-black/5 bg-[#f6f3ec]/70">
          <div className="mx-auto max-w-6xl px-5 py-24">
            <div className="land-reveal mx-auto max-w-2xl text-center">
              <Eyebrow>Connectors</Eyebrow>
              <h2 id="connectors-title" className="mt-5 text-[clamp(2rem,3.8vw,2.9rem)] leading-[1.06] font-semibold">
                Plugs into your stack <span className="text-primary">in minutes.</span>
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-muted-foreground">Each one is optional, and each company connects its own accounts.</p>
            </div>
            <ul className="land-reveal mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {CONNECTORS.map((c) => (
                <li key={c.name} className="surface lift p-5">
                  <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-[#3a6ae0] to-[#1f449f] font-heading text-lg font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25)]">
                    {c.name === "GitHub" ? <GitHubMark className="size-5" /> : c.name[0]}
                  </span>
                  <p className="mt-4 font-heading text-xl font-semibold">{c.name}</p>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{c.line}</p>
                </li>
              ))}
              <li className="flex flex-col justify-center rounded-[var(--radius-xl)] border border-dashed border-black/15 p-5">
                <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-black/[0.04] text-muted-foreground"><Plus className="size-5" /></span>
                <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">Plus paste, files and recordings, and a one-line widget for your own app.</p>
              </li>
            </ul>
          </div>
        </section>

        {/* Two ways in */}
        <section id="run" aria-labelledby="run-title" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-24">
          <div className="land-reveal mx-auto max-w-2xl text-center">
            <Eyebrow>Get started</Eyebrow>
            <h2 id="run-title" className="mt-5 text-[clamp(2rem,3.8vw,2.9rem)] leading-[1.06] font-semibold">
              Use it here, or <span className="text-primary">run it yourself.</span>
            </h2>
          </div>
          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            <div className="land-reveal surface flex flex-col p-7 md:p-8">
              <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary"><Sparkles className="size-3.5" aria-hidden /> Hosted</p>
              <h3 className="mt-3 font-heading text-2xl font-semibold">Here, in a minute</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                This site, with nothing to install. Each company sees only its own apps and feedback.
              </p>
              <ol className="mt-6 space-y-3">
                {["Sign in with GitHub.", "Set up your company and your app.", "Add your own Claude API key.", "Connect your repository, then Slack, Sentry and the rest, as you need them."].map((step, i) => (
                  <li key={step} className="flex gap-3 text-[15px] leading-snug">
                    <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-muted font-mono text-xs text-muted-foreground">{i + 1}</span>
                    <span className="pt-0.5">{step}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-auto flex flex-wrap gap-3 pt-8">
                <Link href="/sign-in" className={`${btnBlue} h-11 text-[15px]`}>
                  <GitHubMark className="size-[18px]" /> Sign in with GitHub
                </Link>
                <Link href={DEMO} className={`${btnPaper} h-11 text-[15px]`}>Look at the demo first</Link>
              </div>
            </div>
            <div className="land-reveal surface flex flex-col p-7 md:p-8">
              <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-black/[0.05] px-2.5 py-0.5 text-xs font-semibold text-muted-foreground"><GitHubMark className="size-3.5" /> Open source</p>
              <h3 className="mt-3 font-heading text-2xl font-semibold">On your own machine</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                You need Node 22 and a free Supabase account. Setup makes the project (or uses one of yours), builds
                the database, sets up sign-in, loads the Pacely demo and makes your login. No Docker.
              </p>
              <div className="mt-6">
                <CopyCommand lines={SETUP} />
              </div>
              <p className="mt-5 text-sm text-muted-foreground">
                Then open localhost:3000. Putting it online for a team (Vercel, the GitHub App, Slack) is in{" "}
                <a className="link text-foreground" href={`${REPO_URL}/blob/main/docs/self-hosting.md`}>the self-hosting guide</a>.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" aria-labelledby="faq-title" className="mx-auto max-w-3xl scroll-mt-24 px-5 pb-24">
          <div className="text-center">
            <Eyebrow>FAQ</Eyebrow>
            <h2 id="faq-title" className="mt-5 text-[clamp(2rem,3.8vw,2.6rem)] leading-[1.06] font-semibold">Questions, answered.</h2>
          </div>
          <div className="mt-10 divide-y divide-black/[0.07] overflow-hidden rounded-3xl bg-white/70 shadow-paper ring-1 ring-black/[0.06]">
            {FAQ.map((f) => (
              <details key={f.q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-heading text-lg font-semibold">
                  {f.q}
                  <Plus aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-45" />
                </summary>
                <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Closing */}
        <section className="mx-auto max-w-6xl px-5 pb-24">
          <div className="land-reveal relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#3a68d6] to-[#1b3f96] px-7 py-16 text-center text-white shadow-pop md:px-14">
            <span aria-hidden className="pointer-events-none absolute -top-24 -left-16 size-72 rounded-full bg-white/15 blur-3xl" />
            <span aria-hidden className="pointer-events-none absolute -right-10 -bottom-28 size-80 rounded-full bg-[#121729]/40 blur-3xl" />
            <h2 className="relative text-[clamp(2.2rem,4.6vw,3.6rem)] leading-tight font-semibold text-white">Stop sorting feedback.<br />Start shipping fixes.</h2>
            <p className="relative mx-auto mt-4 max-w-xl text-lg text-white/80">
              Pacely&apos;s feedback is already sorted, diagnosed and mocked up. Click around; nothing you do can break it.
            </p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-3">
              <Link href={DEMO} className="inline-flex h-12 items-center gap-2 rounded-full bg-[#fbf9f4] px-6 text-[15px] font-medium text-[#1f449f] shadow-lift transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none">
                Try the live demo <ArrowRight className="size-4" aria-hidden />
              </Link>
              <a href={REPO_URL} className="inline-flex h-12 items-center gap-2 rounded-full px-6 text-[15px] font-medium text-white ring-1 ring-white/35 transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none">
                <GitHubMark className="size-[18px]" /> Star on GitHub
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-black/5">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center">
          <span className="flex items-center gap-2">
            <BrandMark className="size-5" />
            <span>PMA is open source under the MIT license.</span>
          </span>
          <span className="flex gap-5 sm:ml-auto">
            <a href={REPO_URL} className="hover:text-foreground">GitHub</a>
            <Link href={DEMO} className="hover:text-foreground">Demo</Link>
            <Link href="/sign-in" className="hover:text-foreground">Sign in</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
