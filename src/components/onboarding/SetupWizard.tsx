"use client";
// Start here takes the whole window, one step per screen. The stage: PMA's mark, where you are ("03 / 08") and Finish
// later across the top, a hairline that fills as you go, and drifting light behind. Each step: a large headline that
// rises in a word at a time, a sentence, the one thing to do, and Back and Continue. When the step's connector is
// plugged in (the page refreshes with it done, or an OAuth hand-off comes back with ok), its tick draws itself and
// Continue lights up. Back and Continue are links tagged nav-back and nav-forward, so the screen moves the way you go.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, FileText, GitBranch, Hash, KeyRound, MessageSquareText, Activity, Bug, NotebookPen, PenTool, Sparkles, Users, Flag, LayoutGrid } from "lucide-react";
import { BrandMark } from "@/components/app/BrandMark";
import { neighbours, type SetupStep, type SetupStepKey } from "@/lib/product/onboarding";

const ICONS: Record<SetupStepKey, React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>> = {
  intro: Sparkles, claude: KeyRound, github: GitBranch, product: FileText, tools: LayoutGrid, slack: Hash, sentry: Bug, posthog: Activity,
  granola: NotebookPen, marver: PenTool, feedback: MessageSquareText, team: Users, done: Flag,
};

export const stagePrimary = "inline-flex h-12 items-center gap-2 btn-ink sheen px-6 text-base font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring/60";
const quiet = "inline-flex h-12 items-center gap-2 btn-paper px-5 text-base font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring/60";

const stepHref = (path: string, key: SetupStepKey) => `${path}?step=${key}`;
const two = (n: number) => String(n).padStart(2, "0");

/** The drifting light and grain behind a setup screen. */
export function StageLights() {
  return (
    <>
      <span aria-hidden className="setup-light setup-light-a" />
      <span aria-hidden className="setup-light setup-light-b" />
    </>
  );
}

/**
 * The whole window for Start here: over the app's sidebar, with its own scrolling. Across the top, PMA's mark, the
 * step count, Finish later (back to the app) and a hairline that fills up to the step you're on; each step's own
 * label is on the hairline for screen readers and as a tooltip.
 */
export function SetupStage({ steps, current, path, appName, exitHref, children }: { steps: SetupStep[]; current: SetupStepKey; path: string; appName: string; exitHref: string; children?: React.ReactNode }) {
  const { index } = neighbours(steps, current);
  const n = steps.length;
  const share = n > 1 ? index / (n - 1) : 1;
  return (
    <div className="setup-stage" role="region" aria-label={`Set up ${appName}`}>
      <StageLights />
      <header className="sticky top-0 z-10 bg-[color-mix(in_srgb,var(--background)_78%,transparent)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-5 sm:px-8">
          <span className="flex items-center gap-2.5">
            <BrandMark className="size-7" />
            <span className="font-heading text-lg font-semibold">PMA</span>
          </span>
          <span className="hidden text-sm text-muted-foreground sm:inline">Setting up {appName}</span>
          <span className="ml-auto font-mono text-sm tabular-nums text-muted-foreground" aria-label={`Step ${index + 1} of ${n}`}>
            <span className="text-foreground">{two(index + 1)}</span> / {two(n)}
          </span>
          {current !== "done" && (
            <Link href={exitHref} transitionTypes={["nav-section"]} className="rounded-lg px-2 py-1 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60">
              Finish later
            </Link>
          )}
        </div>
        <nav aria-label="Setup steps" className="relative h-[3px] bg-[rgb(38_43_51/0.07)]">
          <span aria-hidden className="setup-fill absolute inset-y-0 left-0 bg-primary" style={{ width: `${share * 100}%` }} />
          <ol className="absolute inset-0 flex">
            {steps.map((s, i) => (
              <li key={s.key} className="flex-1">
                <Link href={stepHref(path, s.key)} transitionTypes={[i < index ? "nav-back" : "nav-forward"]} className="sr-only" aria-current={s.key === current ? "step" : undefined}>
                  {s.label}{s.done ? ", done" : s.optional ? ", optional" : ""}{i === index ? ", current step" : ""}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </header>
      <main className="mx-auto max-w-3xl px-5 pt-[9vh] pb-24 sm:px-8">{children}</main>
    </div>
  );
}

/** A headline that rises in a word at a time; the words are one heading to assistive technology. */
function RisingTitle({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <h1 id="setup-step-title" aria-label={text} className="mt-5 font-heading text-[2.6rem] leading-[1.05] font-semibold tracking-[-0.015em] text-balance sm:text-6xl">
      {words.map((w, i) => (
        <span key={i} aria-hidden>
          <span className="setup-word" style={{ animationDelay: `${120 + i * 70}ms` }}>{w}</span>{i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </h1>
  );
}

export type StepFrameProps = {
  steps: SetupStep[]; current: SetupStepKey; path: string;
  title: string; lead: React.ReactNode; done: boolean;
  /** What's now true, said once it's done ("Connected to acme/web"). */
  doneText?: string | null;
  /** The page came back from an OAuth hand-off with this step's connector: play the tick on load. */
  celebrate?: boolean;
  /** Continue's words on this step ("Start setup" on the welcome). */
  nextLabel?: string;
  /** Where the last step leads instead of a next step. */
  finish?: { label: string; href: string };
  /** The step's body carries its own Back and Continue (Your tools: where Continue goes depends on what's picked). */
  ownFooter?: boolean;
  children?: React.ReactNode;
};

/** One step: where it sits, its headline and sentence, what's done, the one thing to do, and Back and Continue. */
export function StepFrame({ steps, current, path, title, lead, done, doneText, celebrate = false, nextLabel, finish, ownFooter = false, children }: StepFrameProps) {
  const { prev, next, index } = neighbours(steps, current);
  const step = steps[index];
  const Icon = ICONS[current];
  // A step that turns done while you're on it (a key saved, a repository picked, a tool connected) celebrates once.
  const was = useRef(done);
  const [burst, setBurst] = useState(celebrate && done);
  useEffect(() => {
    if (done && !was.current) setBurst(true);
    was.current = done;
  }, [done]);
  const informational = current === "intro" || current === "done";
  const ready = done || informational;
  const nextWords = nextLabel ?? (ready ? "Continue" : step.optional ? "Skip for now" : "Do this later");

  return (
    <section aria-labelledby="setup-step-title">
      <div className="stagger">
        <p className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="relative grid size-9 place-items-center rounded-xl bg-[linear-gradient(135deg,#4a7ae6,#2246a8)] text-[#fbf9f4] shadow-[0_8px_20px_-8px_rgb(34_70_168/0.6)]">
            <Icon aria-hidden className="size-[18px]" />
            {done && !informational && (
              <span className={`absolute -right-1.5 -bottom-1.5 grid size-[18px] place-items-center rounded-full bg-[var(--stage-ready)] text-white ring-2 ring-background ${burst ? "setup-pop" : ""}`}>
                <Check aria-hidden className="size-2.5" strokeWidth={3.5} />
              </span>
            )}
          </span>
          <span>Step {index + 1} of {steps.length} · {step.section}{step.optional ? " · Optional" : ""}</span>
        </p>
      </div>
      <RisingTitle key={title} text={title} />
      <div className="stagger">
        <div className="mt-6 max-w-[58ch] text-lg leading-relaxed text-foreground/80 sm:text-xl" style={{ animationDelay: "260ms" }}>{lead}</div>
        {done && doneText && <Plugged text={doneText} burst={burst} />}
        {children && <div className="mt-9 text-[15px] leading-relaxed text-foreground/85" style={{ animationDelay: "360ms" }}>{children}</div>}
      </div>

      {!ownFooter && <div className="mt-14 flex flex-wrap items-center justify-between gap-3">
        {prev ? (
          <Link href={stepHref(path, prev.key)} transitionTypes={["nav-back"]} className="inline-flex h-12 items-center gap-1.5 rounded-lg px-1 text-base text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60">
            <ArrowLeft aria-hidden className="size-4" />Back
          </Link>
        ) : <span />}
        {next ? (
          <Link href={stepHref(path, next.key)} transitionTypes={["nav-forward"]} className={`${ready ? stagePrimary : quiet} ${burst ? "setup-glow" : ""}`}>
            {nextWords}<ArrowRight aria-hidden className="size-4" />
          </Link>
        ) : finish ? (
          <Link href={finish.href} transitionTypes={["nav-section"]} className={stagePrimary}>{finish.label}<ArrowRight aria-hidden className="size-4" /></Link>
        ) : null}
      </div>}
    </section>
  );
}

const SPARKS = [0, 60, 120, 180, 240, 300];

/** What the step's connector did, with a tick that pops in, draws itself and rings out the first time. */
function Plugged({ text, burst }: { text: string; burst: boolean }) {
  return (
    <div role="status" className={`mt-7 inline-flex items-center gap-3 rounded-2xl px-5 py-3.5 text-base font-medium text-[var(--stage-ready)] ${burst ? "rise-in" : ""}`} style={{ background: "color-mix(in srgb, var(--stage-ready) 10%, transparent)" }}>
      <span className={`relative grid size-8 shrink-0 place-items-center rounded-full bg-[var(--stage-ready)] text-white ${burst ? "setup-pop" : ""}`}>
        {burst && <span aria-hidden className="setup-ring absolute inset-0 rounded-full bg-[var(--stage-ready)]" />}
        {burst && SPARKS.map((a) => (
          <span key={a} aria-hidden className="setup-spark absolute top-1/2 left-1/2 -mt-[3px] -ml-[3px] size-1.5 rounded-full" style={{ ["--a" as string]: `${a}deg`, background: a % 120 ? "var(--primary)" : "var(--stage-ready)" }} />
        ))}
        <svg viewBox="0 0 24 24" aria-hidden className="relative size-4">
          <path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className={burst ? "setup-draw" : ""} />
        </svg>
      </span>
      {text}
    </div>
  );
}
