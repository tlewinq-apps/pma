"use client";
import { ViewTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, FolderKanban, Workflow, MessageSquarePlus, Settings, Compass, Hash, LogOut, ChevronsUpDown, Check, Plus } from "lucide-react";
import { initials } from "@/components/triage/format";
import { BrandMark } from "./BrandMark";
import { inAppPath } from "@/lib/links";
import { useApp } from "./AppContext";
import { useSignOut } from "./SignOutButton";
import { ProgressRing } from "@/components/onboarding/ProgressRing";

/** How far the app's setup is: null for the demo. `ring` is for those who can do the steps (owners and admins). */
export type SidebarSetup = { done: number; total: number; complete: boolean; ring: boolean } | null;
// In-app paths; each link is href(path), inside the open app.
const NAV = [
  { path: "/", label: "Desk", icon: LayoutGrid }, { path: "/work", label: "Work", icon: FolderKanban }, { path: "/flows", label: "Flows", icon: Workflow },
  { path: "/feedback", label: "Add feedback", icon: MessageSquarePlus }, { path: "/settings", label: "Settings", icon: Settings },
];
const item = (active: boolean) => `press group relative isolate flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/60 ${active ? "font-semibold text-foreground" : "text-muted-foreground hover:bg-white/45 hover:text-foreground"}`;
const icon = (active: boolean) => `size-4 shrink-0 transition-[color,translate] duration-300 ease-smooth ${active ? "text-brand" : "group-hover:translate-x-0.5"}`;

/** The one lit pill under the current section. It carries a view-transition name, so it glides to the next item. */
function Pill() {
  return (
    <ViewTransition name="nav-pill" share="glide" default="none">
      <span aria-hidden className="absolute inset-0 -z-10 rounded-lg bg-card shadow-[0_0_0_1px_rgb(46_43_43/0.06),0_1px_2px_rgb(46_43_43/0.06),0_4px_12px_-6px_rgb(46_43_43/0.18),inset_0_1px_0_#fff]" />
    </ViewTransition>
  );
}

/** An app this person can open, for the switcher. */
export type SidebarApp = { href: string; app: string; company: string; current: boolean };

/**
 * Which app you're in, under the mark: with two or more it opens a list to switch, and someone whose only company is
 * the demo gets "Set up your own company" there. One app and nothing to offer: no switcher at all.
 */
function AppSwitcher({ apps, offerOwn }: { apps: SidebarApp[]; offerOwn: boolean }) {
  const here = apps.find((a) => a.current);
  if (!here || (apps.length < 2 && !offerOwn)) return null;
  return (
    <details className="group/sw relative mb-5 hidden md:block">
      <summary className="press flex cursor-pointer list-none items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm outline-none hover:bg-white/45 focus-visible:ring-2 focus-visible:ring-ring/60 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{here.app}</span>
          <span className="block truncate text-xs text-muted-foreground">{here.company}</span>
        </span>
        <ChevronsUpDown aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
      </summary>
      <div className="absolute inset-x-0 top-full z-30 mt-1 space-y-0.5 rounded-xl bg-card p-1.5 shadow-lg ring-1 ring-foreground/10">
        {apps.map((a) => (
          <Link key={a.href} href={a.href} aria-current={a.current ? "page" : undefined} className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/60">
            <span className="min-w-0 flex-1"><span className="block truncate">{a.app}</span><span className="block truncate text-xs text-muted-foreground">{a.company}</span></span>
            {a.current && <Check aria-hidden className="size-3.5 text-brand" />}
          </Link>
        ))}
        {offerOwn && (
          <Link href="/no-company" className="flex items-center gap-2 rounded-lg border-t border-foreground/10 px-2.5 py-2 text-sm text-brand outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/60">
            <Plus aria-hidden className="size-3.5" />Set up your own company
          </Link>
        )}
      </div>
    </details>
  );
}

export function Sidebar({ email, slackInvite, setup = null, apps = [], offerOwn = false }: { email: string; slackInvite: string | null; setup?: SidebarSetup; apps?: SidebarApp[]; offerOwn?: boolean }) {
  const { base, href, role } = useApp();
  const path = inAppPath(usePathname(), base);
  const welcome = path.startsWith("/welcome");
  const { signOut, busy, err } = useSignOut();
  // Start here stays while setup is open (or for the demo's walk), and while you're on it; afterwards Settings links it.
  const showStart = !setup || !setup.complete || welcome;
  const ring = setup?.ring && !setup.complete;
  return (
    <aside className="flex h-dvh w-14 shrink-0 flex-col px-2 py-3 md:w-60 md:px-3 md:py-4">
      <div className="mb-7 flex items-center gap-3 px-1.5 md:px-2">
        <BrandMark className="size-8" />
        <div className="hidden font-heading text-[24px] font-semibold leading-none tracking-[-0.02em] md:block">PMA</div>
      </div>
      <AppSwitcher apps={apps} offerOwn={offerOwn} />
      <nav className="space-y-0.5">{NAV.filter(({ path: to }) => !(role === "viewer" && to === "/settings")).map(({ path: to, label, icon: Icon }) => {
        const active = to === "/" ? path === "/" || path.startsWith("/issues/") : path.startsWith(to);
        return (
          <Link key={to} href={href(to)} title={label} transitionTypes={["nav-section"]} aria-current={active ? "page" : undefined} className={item(active)}>
            {active && <Pill />}
            <Icon className={icon(active)} /><span className="sr-only md:not-sr-only">{label}</span>
          </Link>
        );
      })}</nav>
      <div className="mt-auto space-y-0.5">
        {showStart && (
          <Link href={href("/welcome")} title={ring ? `Start here: ${setup!.done} of ${setup!.total} done` : "Start here"} transitionTypes={["nav-section"]} aria-current={welcome ? "page" : undefined} className={item(welcome)}>
            {welcome && <Pill />}
            {ring ? <ProgressRing done={setup!.done} total={setup!.total} className="size-4" /> : <Compass className={icon(welcome)} />}
            <span className="sr-only md:not-sr-only">Start here</span>
            {ring && <span className="ml-auto hidden font-mono text-[11px] tabular-nums text-muted-foreground md:inline">{setup!.done}/{setup!.total}</span>}
          </Link>
        )}
        {slackInvite && <a href={slackInvite} target="_blank" rel="noreferrer" title="Join Slack" data-tour="join-slack-nav" className={item(false)}><Hash className={icon(false)} /><span className="sr-only md:not-sr-only">Join Slack</span></a>}
        {email && (
          <div title={email} className="mt-3 flex items-center gap-2.5 border-t border-foreground/10 px-1 pt-3 md:px-1.5">
            <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-card text-[10px] font-semibold text-foreground shadow-paper">{initials(email)}</span>
            <span className="hidden truncate text-xs text-muted-foreground md:block">{email}</span>
          </div>
        )}
        {/* Sign out from any page: ends this browser's session and lands on the sign-in page. */}
        <button type="button" onClick={signOut} disabled={busy} title="Sign out" className={`${item(false)} w-full disabled:opacity-60`}>
          <LogOut aria-hidden className={icon(false)} /><span className="sr-only md:not-sr-only">{busy ? "Signing out" : "Sign out"}</span>
        </button>
        {err && <p role="alert" className="sr-only px-2.5 text-xs text-destructive md:not-sr-only">{err}</p>}
      </div>
    </aside>
  );
}
