import { requireApp } from "@/lib/db/app";
import { userDb } from "@/lib/db/server";
import { AddFeedback } from "@/components/sources/AddFeedback";
import { ReceivedList, type ReceivedRow } from "@/components/sources/ReceivedList";
import { loadOutcomes } from "@/lib/sources/outcomes";
import { PageTransition } from "@/components/app/PageTransition";
import { profileOf } from "@/lib/product/profile";
import { appHref } from "@/lib/links";
import { NO_COMPANY_KEY } from "@/lib/llm/client";
import { setupProgress } from "@/lib/product/setupProgress";
import { SAMPLE_FEEDBACK } from "@/lib/product/firstRun";
import { ClaudeNotice } from "@/components/onboarding/ClaudeNotice";

export default async function AddFeedbackPage(props: PageProps<"/[org]/[app]/feedback">) {
  const { org, app } = await props.params;
  const { project, base, role } = await requireApp(org, app);
  const sp = await props.searchParams;
  const filter = { status: typeof sp.status === "string" ? sp.status : undefined, kind: typeof sp.kind === "string" ? sp.kind : undefined };
  const db = await userDb();
  const { data } = await db.from("sources").select("id,raw_text,author,channel,kind,status,occurred_at,demo,error,metadata").eq("project_id", project.id).order("occurred_at", { ascending: false }).limit(100);
  const rows = (data ?? []) as ReceivedRow[];
  const [outcomes, progress] = await Promise.all([loadOutcomes(db, rows.map((r) => r.id)), setupProgress(project)]);
  // Without the company's key nothing gets read: say so above the form, with what's waiting for it.
  const waiting = rows.filter((r) => r.status === "failed" && r.error === NO_COMPANY_KEY).length;
  const noKey = progress && !progress.claude;
  // The first-run Desk's "Try a sample" opens this page with the sample in the paste box.
  const sample = sp.sample === "1" && project.kind !== "demo" ? SAMPLE_FEEDBACK : null;
  return (
    <PageTransition><div className="mx-auto max-w-4xl space-y-8 p-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold">Add feedback</h1>
        <p className="text-sm text-muted-foreground">Anything you add is split into single pieces of feedback, scored, and filed under an issue. Slack, the in-app widget and the API add theirs here on their own.</p>
      </header>
      {noKey && <ClaudeNotice href={appHref(base, "/welcome?step=claude")} canEdit={role === "owner" || role === "admin"} waiting={waiting} />}
      {sample && <p className="text-sm text-muted-foreground">A made-up support call is ready below. Press <span className="font-medium text-foreground">Add feedback</span>{noKey ? " and it waits for your Claude key, then becomes issues on your Desk" : " and watch it become issues on your Desk in a minute or two"}; dismiss them whenever you like.</p>}
      <AddFeedback demo={project.kind === "demo"} audienceOne={profileOf(project).audience_one} sample={sample} />
      <ReceivedList rows={rows} outcomes={outcomes} filter={filter} base={base} />
    </div></PageTransition>
  );
}
