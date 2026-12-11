"use client";
// "Your tools": the tools a team already uses, as tiles to pick. Each pick is kept in a cookie for this app at once,
// so the screens that follow (one per picked tool) are in the walk when Continue gets there. A connected tool stays
// on. Continue goes to the first picked tool's screen, or straight to the first feedback when nothing is picked.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Activity, ArrowLeft, ArrowRight, Bug, Check, Hash, NotebookPen, PenTool } from "lucide-react";
import { PICKABLE_TOOLS, pickedToolsCookie, REQUIRED_TOOLS, type PickableTool } from "@/lib/product/onboarding";
import { stagePrimary } from "./SetupWizard";

const TILES: Record<PickableTool, { name: string; what: string; icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }> }> = {
  slack: { name: "Slack", what: "Feedback from a channel; a card for every issue", icon: Hash },
  sentry: { name: "Sentry", what: "Crashes and what people send through it", icon: Bug },
  posthog: { name: "PostHog", what: "Errors and rage clicks, so urgency counts people", icon: Activity },
  granola: { name: "Granola", what: "Notes from customer calls", icon: NotebookPen },
  marver: { name: "Marver", what: "Your design canvas, for real-screen mock-ups", icon: PenTool },
};

/** The tiles, then Back and Continue: Continue's place and words depend on what's picked, so this screen has its own footer. */
export function ToolPicker({ appId, path, back, picked, connected }: { appId: string; path: string; back: string; picked: PickableTool[] | null; connected: Partial<Record<PickableTool, boolean>> }) {
  // A required tool (Sentry) is always on: every company connects it.
  const [chosen, setChosen] = useState<Set<PickableTool>>(() => new Set([...REQUIRED_TOOLS, ...(picked ?? []), ...PICKABLE_TOOLS.filter((t) => connected[t])]));
  const save = (next: Set<PickableTool>) => {
    document.cookie = `${pickedToolsCookie(appId)}=${PICKABLE_TOOLS.filter((t) => next.has(t)).join(",")}; path=/; max-age=31536000; samesite=lax`;
  };
  // Seeing the screen counts as a choice: Continue with nothing picked is "none of these", and the step is done.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => save(chosen), []);
  const toggle = (t: PickableTool) => {
    if (connected[t] || REQUIRED_TOOLS.includes(t)) return;
    const next = new Set(chosen);
    if (next.has(t)) next.delete(t); else next.add(t);
    setChosen(next);
    save(next);
  };
  // Continue goes to the first picked tool still to connect (or the first picked one), and counts only the ones to set up.
  const todo = PICKABLE_TOOLS.filter((t) => chosen.has(t) && !connected[t]);
  const first = todo[0] ?? PICKABLE_TOOLS.find((t) => chosen.has(t));
  const words = todo.length === 1 ? `Set up ${TILES[todo[0]].name}` : todo.length ? `Set up ${todo.length} tools` : first ? "Continue" : "None of these for now";
  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2">
        {PICKABLE_TOOLS.map((t, i) => {
          const tile = TILES[t], on = chosen.has(t), locked = !!connected[t], required = REQUIRED_TOOLS.includes(t);
          return (
            <li key={t} className="rise-in" style={{ animationDelay: `${380 + i * 70}ms` }}>
              <button
                type="button" aria-pressed={on} onClick={() => toggle(t)} disabled={locked || required}
                className={`setup-tile flex w-full items-start gap-4 rounded-2xl p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/60 ${
                  on ? "bg-card shadow-[0_0_0_2px_var(--primary),0_14px_30px_-18px_rgb(34_70_168/0.55)]" : "bg-card/70 shadow-[0_0_0_1px_var(--border)] hover:bg-card hover:shadow-[0_0_0_1px_rgb(38_43_51/0.2)]"
                } disabled:cursor-default`}
              >
                <span className={`grid size-10 shrink-0 place-items-center rounded-xl transition-colors ${on ? "bg-primary text-primary-foreground" : "bg-muted text-foreground/70"}`}>
                  <tile.icon aria-hidden className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2"><span className="font-heading text-lg font-semibold text-foreground">{tile.name}</span>{required && !locked && <span className="text-xs font-medium text-primary">Required</span>}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{tile.what}</span>
                </span>
                <span aria-hidden className={`mt-1 grid size-6 shrink-0 place-items-center rounded-full transition-all duration-300 ${on ? "scale-100 bg-primary text-primary-foreground" : "scale-90 shadow-[inset_0_0_0_1.5px_var(--border)]"}`}>
                  {on && <Check className="size-3.5" strokeWidth={3} />}
                </span>
                {locked && <span className="sr-only">Connected</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-14 flex flex-wrap items-center justify-between gap-3">
        <Link href={back} transitionTypes={["nav-back"]} className="inline-flex h-12 items-center gap-1.5 rounded-lg px-1 text-base text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60">
          <ArrowLeft aria-hidden className="size-4" />Back
        </Link>
        <Link href={`${path}?step=${first ?? "feedback"}`} transitionTypes={["nav-forward"]} onClick={() => save(chosen)} className={stagePrimary}>
        {words}<ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
    </>
  );
}
