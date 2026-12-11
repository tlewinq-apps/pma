import Link from "next/link";
import { ArrowRight, ClipboardPaste, Plug, Sparkles, Loader2 } from "lucide-react";
import { RefreshWhileWorking } from "@/components/sources/RefreshWhileWorking";
import { ClaudeNotice } from "./ClaudeNotice";
import { ProgressRing } from "./ProgressRing";
import type { SetupProgress } from "@/lib/product/setupProgress";

/** A headline that rises in a word at a time, as Start here's do. */
function Rising({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <h1 aria-label={text} className="font-heading text-4xl leading-[1.05] font-semibold tracking-[-0.015em] text-balance sm:text-5xl">
      {words.map((w, i) => (
        <span key={i} aria-hidden><span className="setup-word" style={{ animationDelay: `${80 + i * 60}ms` }}>{w}</span>{i < words.length - 1 ? " " : ""}</span>
      ))}
    </h1>
  );
}

const WAYS = [
  { path: "/feedback?sample=1", icon: Sparkles, title: "Try a sample", body: "A made-up support call, ready to add. Watch it become issues here in a minute or two.", primary: true },
  { path: "/feedback", icon: ClipboardPaste, title: "Paste a real conversation", body: "A call transcript, a Slack thread, an email or a note. Files and recordings work too." },
  { path: "/welcome?step=tools", icon: Plug, title: "Connect where it lives", body: "Slack, Sentry, PostHog, Granola or the in-app widget send feedback in on their own." },
] as const;

/** What a filled Desk holds, drawn as an example so a new company knows what's coming. Not real data: it says so. */
const EXAMPLE = [
  { type: "Bug", title: "A new email address isn't used for notifications", people: 3, urgency: 8 },
  { type: "Bug", title: "Search misses names typed in lowercase", people: 2, urgency: 6 },
  { type: "New feature", title: "Export history to a spreadsheet", people: 1, urgency: 4 },
];

/**
 * The Desk of an app with no issues yet: instead of an empty rail, one screen in Start here's style that says how the
 * Desk fills up and offers three ways in (a sample, a real conversation, a connected tool), an example of what lands
 * here, and how far setup is. While its first feedback is being read it says so and refreshes until issues arrive.
 */
export function FirstRunDesk({ appName, base, progress, reading, waiting, canEdit }: {
  appName: string; base: string; progress: SetupProgress; reading: number; waiting: number; canEdit: boolean;
}) {
  const href = (p: string) => `${base}${p}`;
  const noKey = !progress.claude;
  return (
    <div className="relative isolate min-h-full overflow-hidden">
      <div aria-hidden className="setup-light setup-light-a in-sheet" />
      <div aria-hidden className="setup-light setup-light-b in-sheet" />
      <div className="mx-auto max-w-4xl space-y-10 px-6 pt-[7vh] pb-16">
        {noKey && <ClaudeNotice href={href("/welcome?step=claude")} canEdit={canEdit} waiting={waiting} />}

        {reading > 0 && !noKey ? (
          <section className="space-y-5">
            <RefreshWhileWorking active />
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 aria-hidden className="size-4 animate-spin text-brand" />Desk · {appName}</p>
            <Rising text="PMA is reading your first feedback" />
            <p className="rise-in max-w-[56ch] text-lg text-foreground/80" style={{ animationDelay: "240ms" }}>
              It splits each conversation into single pieces, files them under issues and ranks them. They appear here in a minute or two; this page updates on its own.
            </p>
          </section>
        ) : (
          <section className="space-y-5">
            <p className="text-sm text-muted-foreground">Desk · {appName}</p>
            <Rising text="Your Desk fills up as feedback arrives" />
            <p className="rise-in max-w-[56ch] text-lg text-foreground/80" style={{ animationDelay: "240ms" }}>
              Everything people tell you about {appName} becomes issues here: bugs, new features, add-ons and things to streamline, the most urgent first. Start with one conversation.
            </p>
          </section>
        )}

        {reading === 0 && (
          <div className="stagger grid gap-3 sm:grid-cols-3">
            {WAYS.map(({ path, icon: Icon, title, body: said, ...w }) => {
              // Without a key nothing is read yet, so the sample can't promise "a minute or two".
              const body = noKey && path.includes("sample") ? "A made-up support call, ready to add. It becomes issues here once your Claude key is in." : said;
              return (
              <Link key={path} href={href(path)} className={`press group flex flex-col gap-3 rounded-2xl p-5 outline-none transition-[translate,box-shadow] duration-300 ease-smooth hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring/60 ${"primary" in w ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" : "bg-card shadow-paper"}`}>
                <span aria-hidden className={`grid size-9 place-items-center rounded-lg ${"primary" in w ? "bg-white/15" : "bg-muted text-brand"}`}><Icon className="size-4" /></span>
                <span className="font-heading text-lg font-semibold">{title}</span>
                <span className={`text-sm ${"primary" in w ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{body}</span>
                <ArrowRight aria-hidden className="mt-auto size-4 transition-transform duration-300 ease-smooth group-hover:translate-x-1" />
              </Link>
              );
            })}
          </div>
        )}

        <section aria-labelledby="example-title" className="space-y-3">
          <h2 id="example-title" className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Example: what lands here</h2>
          <ul className="space-y-2" aria-label="Example issues, not your data">
            {EXAMPLE.map((e, i) => (
              <li key={e.title} className="rise-in flex items-center gap-3 rounded-xl border border-dashed border-foreground/15 bg-card/60 px-4 py-3 text-sm" style={{ animationDelay: `${400 + i * 90}ms` }}>
                <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">{e.type}</span>
                <span className="min-w-0 flex-1 truncate font-medium text-foreground/80">{e.title}</span>
                <span className="hidden text-xs text-muted-foreground sm:inline">{e.people} {e.people === 1 ? "person" : "people"}</span>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">{e.urgency}/10</span>
              </li>
            ))}
          </ul>
        </section>

        {!progress.complete && canEdit && (
          <Link href={href("/welcome")} className="press group flex items-center gap-4 rounded-2xl bg-card px-5 py-4 shadow-paper outline-none focus-visible:ring-2 focus-visible:ring-ring/60">
            <ProgressRing done={progress.done} total={progress.total} className="size-10" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">Finish setting up {appName}</span>
              <span className="block text-sm text-muted-foreground">{progress.done} of {progress.total} steps done. Pick up where you left off.</span>
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-medium text-brand">Continue<ArrowRight aria-hidden className="size-4 transition-transform duration-300 ease-smooth group-hover:translate-x-0.5" /></span>
          </Link>
        )}
      </div>
    </div>
  );
}
