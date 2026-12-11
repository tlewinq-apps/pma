import { redirect } from "next/navigation";
import { requireApp } from "@/lib/db/app";
import { appHref } from "@/lib/links";
import { listIssues } from "@/lib/queries/issues";
import { userDb } from "@/lib/db/server";
import { advanceDemoDrafts } from "@/lib/drafts/demoRepo";
import { Hub } from "@/components/triage/Hub";
import { PageTransition } from "@/components/app/PageTransition";
import { parseView, tourIssue } from "@/components/triage/views";
import { TourAutoStart } from "@/components/app/TourStart";
import { deskFeedbackFrom } from "@/lib/product/onboarding";
import { profileOf } from "@/lib/product/profile";
import { setupProgress } from "@/lib/product/setupProgress";
import { NO_COMPANY_KEY } from "@/lib/llm/client";
import { FirstRunDesk } from "@/components/onboarding/FirstRunDesk";

export default async function DeskPage(props: PageProps<"/[org]/[app]">) {
  const { org, app } = await props.params;
  const sp = await props.searchParams;
  const { project, base, email, role, org: company } = await requireApp(org, app);
  // Old deep links (Slack, PR bodies, source highlights) used /?issue=<id>; issues now have their own page.
  if (typeof sp.issue === "string") redirect(appHref(base, `/issues/${encodeURIComponent(sp.issue)}`));
  await advanceDemoDrafts({ projectId: project.id });
  const issues = await listIssues(project.id);
  const db = await userDb();
  // An app that has never had an issue (none open, shipped or dismissed) gets the first-run Desk instead of empty rails.
  if (!issues.length) {
    const [ever, progress] = await Promise.all([
      db.from("issues").select("id", { count: "exact", head: true }).eq("project_id", project.id),
      setupProgress({ ...project, org_id: company.id }),
    ]);
    if (progress && !ever.count) {
      const [reading, waiting] = await Promise.all([
        db.from("sources").select("id", { count: "exact", head: true }).eq("project_id", project.id).in("status", ["queued", "processing"]),
        db.from("sources").select("id", { count: "exact", head: true }).eq("project_id", project.id).eq("status", "failed").eq("error", NO_COMPANY_KEY),
      ]);
      return (
        <PageTransition><FirstRunDesk appName={project.name} base={base} progress={progress} reading={reading.count ?? 0}
          waiting={waiting.count ?? 0} canEdit={role === "owner" || role === "admin"} /></PageTransition>
      );
    }
  }
  const { count } = await db.from("feedback_units").select("id", { count: "exact", head: true }).eq("project_id", project.id).in("type", ["irrelevant", "question"]);
  // A public demo visitor gets the tour straight away, on the issue it suggests first.
  const tour = role === "viewer" ? tourIssue(issues) : null;
  return (
    <>{tour && <TourAutoStart id={tour.id} title={tour.title} type={tour.type} />}<PageTransition><Hub
      issues={issues} filteredCount={count ?? 0} meEmail={email || null}
      initialView={parseView(typeof sp.view === "string" ? sp.view : null)} focusId={typeof sp.focus === "string" ? sp.focus : null}
      feedbackFrom={deskFeedbackFrom(project)} profile={project.kind === "demo" ? null : profileOf(project)}
    /></PageTransition></>
  );
}
