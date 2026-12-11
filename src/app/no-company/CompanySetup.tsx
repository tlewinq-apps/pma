"use client";
// Setting up a company with no invite, as two screens in Start here's style: the company's name, then the first app
// you collect feedback for. Each name brings its short name for links, which follows the name until edited. Both
// screens are one form: the first screen's fields stay in it while the second shows, and Create sends them together.
// A problem with a field sends you back to that field's screen.
import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { slugify } from "@/lib/links";
import type { CreateField, CreateResult } from "@/lib/companyForm";
import { stagePrimary } from "@/components/onboarding/SetupWizard";

function useNamePair() {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [edited, setEdited] = useState(false);
  return {
    name, slug,
    onName: (v: string) => { setName(v); if (!edited) setSlug(slugify(v)); },
    onSlug: (v: string) => { setSlug(v); setEdited(true); },
  };
}

const SCREENS = [
  { title: "What's your company called?", lead: "Your team works in it together. You can add more apps to it later.", name: "orgName", slug: "orgSlug", placeholder: "Acme" },
  { title: "And the first app you collect feedback for?", lead: "PMA sorts what people say about it. Its repository and your Claude key come next.", name: "appName", slug: "appSlug", placeholder: "Web app" },
] as const;

const screenOf = (field: CreateField | undefined) => (field === "appName" || field === "appSlug" ? 1 : 0);

function Words({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <h1 aria-label={text} className="font-heading text-[2.6rem] leading-[1.05] font-semibold tracking-[-0.015em] text-balance sm:text-6xl">
      {words.map((w, i) => (
        <span key={i} aria-hidden><span className="setup-word" style={{ animationDelay: `${80 + i * 70}ms` }}>{w}</span>{i < words.length - 1 ? " " : ""}</span>
      ))}
    </h1>
  );
}

export function CompanySetup({ action }: { action: (form: FormData) => Promise<CreateResult> }) {
  const pairs = [useNamePair(), useNamePair()];
  const [screen, setScreen] = useState(0);
  const [state, submit, pending] = useActionState<CreateResult, FormData>(async (_prev, form) => {
    const result = await action(form);
    // A refused field opens its own screen.
    if (result?.field) setScreen(screenOf(result.field));
    return result;
  }, null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); }, [screen]);

  const s = SCREENS[screen], pair = pairs[screen];
  const base = screen === 0 ? "" : `/${pairs[0].slug || "company"}`;
  const ready = pair.name.trim().length > 0 && pair.slug.length > 0;
  const shownError = state?.error && screenOf(state.field) === screen ? state.error : null;

  return (
    <form action={submit} onSubmit={(e) => { if (screen === 0) { e.preventDefault(); if (ready) setScreen(1); } }}>
      <p className="text-sm text-muted-foreground"><span className="font-mono tabular-nums text-foreground">0{screen + 1}</span> / 02 · Your company</p>
      <div key={screen} className="mt-5">
        <Words text={s.title} />
        <p className="rise-in mt-6 max-w-[52ch] text-lg text-foreground/80 sm:text-xl" style={{ animationDelay: "260ms" }}>{s.lead}</p>
        <div className="rise-in mt-10" style={{ animationDelay: "360ms" }}>
          <label htmlFor="company-name" className="sr-only">{screen === 0 ? "Company name" : "App name"}</label>
          <input
            ref={input} id="company-name" required maxLength={80} value={pair.name} placeholder={s.placeholder} autoComplete="off"
            aria-invalid={state?.field === s.name || undefined} onChange={(e) => pair.onName(e.target.value)}
            className="w-full border-0 border-b-2 border-[rgb(38_43_51/0.15)] bg-transparent pb-3 font-heading text-3xl font-semibold outline-none transition-colors placeholder:text-foreground/25 focus:border-primary sm:text-4xl"
          />
          <p className="mt-4 flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
            <label htmlFor="company-slug">In links:</label>
            <span className="font-mono">{base}/</span>
            <input
              id="company-slug" required maxLength={40} value={pair.slug} placeholder={slugify(s.placeholder)}
              aria-invalid={state?.field === s.slug || undefined} onChange={(e) => pair.onSlug(e.target.value)}
              className="min-w-0 rounded-md bg-muted px-2 py-0.5 font-mono text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              style={{ width: `${Math.max(6, pair.slug.length + 2)}ch` }}
            />
            <span className="ml-1 text-xs">lowercase letters, numbers and dashes</span>
          </p>
          {shownError && <p role="alert" className="mt-4 text-sm text-destructive">{shownError}</p>}
        </div>
      </div>

      {/* Both screens' values go with the form, whichever screen is showing. */}
      {SCREENS.map((x, i) => (
        <span key={x.name} hidden>
          <input type="hidden" name={x.name} value={pairs[i].name} />
          <input type="hidden" name={x.slug} value={pairs[i].slug} />
        </span>
      ))}

      <div className="mt-14 flex items-center justify-between gap-3">
        {screen === 1 ? (
          <button type="button" onClick={() => setScreen(0)} className="inline-flex h-12 items-center gap-1.5 rounded-lg px-1 text-base text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60">
            <ArrowLeft aria-hidden className="size-4" />Back
          </button>
        ) : <span />}
        <button type="submit" disabled={!ready || pending} className={`${stagePrimary} disabled:opacity-50`}>
          {pending ? <><Loader2 aria-hidden className="size-4 animate-spin" />Creating…</> : screen === 0 ? <>Continue<ArrowRight aria-hidden className="size-4" /></> : <>Create company<ArrowRight aria-hidden className="size-4" /></>}
        </button>
      </div>
    </form>
  );
}
