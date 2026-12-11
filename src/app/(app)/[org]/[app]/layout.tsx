import { Sidebar } from "@/components/app/Sidebar";
import { Tour } from "@/components/app/Tour";
import { GlareTracker } from "@/components/app/GlareTracker";
import { AppProvider, type AppValue } from "@/components/app/AppContext";
import { RememberApp } from "@/components/app/RememberApp";
import { LAST_APP_COOKIE, myApps, requireApp } from "@/lib/db/app";
import { appBase } from "@/lib/links";
import { onlyDemo } from "@/lib/demo/publicDemo";
import { slackInviteFor } from "@/lib/slack/ownership";
import { profileOf } from "@/lib/product/profile";
import { DemoBanner } from "@/components/app/DemoBanner";
import { setupProgress } from "@/lib/product/setupProgress";

// The frame: the sidebar sits on the grained stone ground and the page is one raised sheet beside it. The sheet is the
// scroll container, so its rounded edge stays put while the page scrolls. Nothing here may take a transform or filter:
// that would re-anchor the Tour's fixed outline.
export default async function AppLayout(props: LayoutProps<"/[org]/[app]">) {
  const { org, app } = await props.params;
  const ctx = await requireApp(org, app); // a 404 for anyone outside the company
  // Only what client components need. ctx.project holds the API key, the widget key and the Slack webhook.
  const value: AppValue = { orgSlug: ctx.org.slug, appSlug: ctx.project.slug, appId: ctx.project.id, base: ctx.base, role: ctx.role };
  // SLACK_INVITE_URL is the deployment's own workspace (the demo's). An app on a company's own workspace gets no Join
  // Slack link and no tour step for it (the Tour skips that step without an invite).
  const [invite, progress, mine] = await Promise.all([slackInviteFor(ctx.project.id), setupProgress({ ...ctx.project, org_id: ctx.org.id }), myApps()]);
  // The apps this person can open, for the sidebar's switcher (shown with two or more). Someone whose only company is
  // the demo (your login on your own copy) is offered to set up their own from there.
  const apps = mine.map((a) => ({ href: appBase(a.org.slug, a.app.slug), app: a.app.name, company: a.org.name, current: a.app.id === ctx.project.id }));
  const offerOwn = ctx.role !== "viewer" && onlyDemo(mine);
  // The sidebar's Start here shows how far setup is (owners and admins, who can do it), and steps aside once it's done.
  const canEdit = ctx.role === "owner" || ctx.role === "admin";
  const setup = progress ? { done: progress.done, total: progress.total, complete: progress.complete, ring: canEdit } : null;
  // PMA's own feedback widget, reporting to whichever app PMA_FEEDBACK_WIDGET_KEY belongs to. Never the open
  // app's widget key: that would file PMA's feedback inside a customer's app.
  const widgetKey = process.env.PMA_FEEDBACK_WIDGET_KEY;
  // The tour says who gives this app feedback in its own words ("members" in the demo).
  const profile = profileOf(ctx.project);
  return (
    <AppProvider value={value}>
      <div className="ground flex h-dvh overflow-hidden">
        <Sidebar email={ctx.email} slackInvite={invite} setup={setup} apps={apps} offerOwn={offerOwn} />
        <main id="sheet" className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto bg-background shadow-sheet md:my-2 md:mr-2 md:rounded-2xl">{ctx.role === "viewer" && <DemoBanner />}{props.children}</main>
        {/* A demo visitor is anonymous: no email for Slack to know, so no Join Slack step. */}
        <Tour hasInvite={!!invite && ctx.role !== "viewer"} email={ctx.email || null} audience={{ one: profile.audience_one, many: profile.audience }} demo={ctx.role === "viewer"} />
        <GlareTracker />
        <RememberApp name={LAST_APP_COOKIE} value={`${ctx.org.slug}/${ctx.project.slug}`} />
        {widgetKey && <script src="/widget.js" data-project={widgetKey} async />}
      </div>
    </AppProvider>
  );
}
