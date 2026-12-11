import Link from "next/link";
import { redirect } from "next/navigation";
import { lastAppHref, myApps, requireUser } from "@/lib/db/app";
import { onlyDemo } from "@/lib/demo/publicDemo";
import { liveClaimFor } from "@/lib/db/invites";
import { BrandMark } from "@/components/app/BrandMark";
import { SignOutButton } from "@/components/app/SignOutButton";
import { StageLights, stagePrimary } from "@/components/onboarding/SetupWizard";
import { CompanySetup } from "./CompanySetup";
import { createCompanyOpen } from "./actions";

/**
 * Where a signed-in person with no company lands. If they do have an app after all (an invite was accepted), they go
 * there instead. If they opened a company invite and asked for a sign-in link but haven't created the company yet (a
 * live claim for their address), they're offered to finish setting it up, without the link. Anyone else sets up their
 * own company here, in Start here's full-window style (a screen for the company's name, one for its first app): sign-up
 * is open, and a company set up this way runs on its own Claude key.
 */
export default async function NoCompany() {
  const { email } = await requireUser();
  // Someone with a company of their own goes to it. Someone whose only company is the demo (your login on a copy
  // you set up yourself) sets up their own here, and keeps the demo.
  const apps = await myApps();
  const beside = onlyDemo(apps);
  const home = beside ? null : await lastAppHref();
  if (home) redirect(home);
  const claim = await liveClaimFor(email);
  return (
    <main className="setup-stage-page">
      <StageLights />
      <header className="mx-auto flex h-16 max-w-6xl items-center gap-2.5 px-5 sm:px-8">
        <BrandMark className="size-7" />
        <span className="font-heading text-lg font-semibold">PMA</span>
        <span className="ml-auto"><SignOutButton /></span>
      </header>
      <div className="mx-auto max-w-3xl px-5 pt-[11vh] pb-24 sm:px-8">
        {claim ? (
          <div className="stagger">
            <p className="text-sm text-muted-foreground">Your company</p>
            <h1 className="mt-5 font-heading text-[2.6rem] leading-[1.05] font-semibold text-balance sm:text-6xl">Finish setting up your company</h1>
            <p className="mt-6 max-w-[52ch] text-lg text-foreground/80 sm:text-xl">You have an invite to set up your company on PMA. Name it and its first app, and you&apos;re in.</p>
            <div className="mt-12"><Link href="/invite/continue" className={stagePrimary}>Finish setting up</Link></div>
          </div>
        ) : (
          <>
            <CompanySetup action={createCompanyOpen} />
            <p className="mt-16 text-sm text-muted-foreground">{beside
              ? <>The Pacely demo stays where it is: <Link href="/demo/pacely" className="underline underline-offset-4 hover:text-foreground">open the demo</Link>. Switch between them from the sidebar.</>
              : "Joining a teammate's company instead? Open the invite link they sent you."}</p>
          </>
        )}
      </div>
    </main>
  );
}
