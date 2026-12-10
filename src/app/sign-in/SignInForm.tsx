import Link from "next/link";
import { BrandMark } from "@/components/app/BrandMark";
import { GitHubSignIn } from "@/components/app/GitHubSignIn";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Why the last sign-in didn't work, from ?error (the auth callback's, or the password form's). */
const ERRORS: Record<string, string> = {
  link: "That sign-in didn't finish. Try again.",
  password: "That email and password don't match. Run npm run setup again to choose a new password.",
};

/**
 * Signs people in with GitHub, and makes the account on the first visit: anyone may sign up, and someone in no company
 * sets one up on /no-company. A copy run locally after `npm run setup` (`password`) also takes the email and password
 * setup made, so it works without a GitHub OAuth App; `github` is off until one is registered, and then its button is
 * hidden. `next` is the page to come back to, already checked by the page.
 */
export function SignInForm({ error, next, password = false, github = true }: { error: string | null; next: string | null; password?: boolean; github?: boolean }) {
  const err = error ? ERRORS[error] ?? null : null;
  return (
    <main className="ground grid min-h-dvh place-items-center px-4">
      <div className="rise-in w-full max-w-sm space-y-4 rounded-2xl bg-card p-8 shadow-pop">
        <BrandMark className="size-10" />
        <h1 className="text-3xl font-semibold">PMA</h1>
        {password ? (
          <>
            <p className="text-sm text-muted-foreground">Sign in with the email and password you chose in npm run setup.</p>
            <form action="/auth/password" method="post" className="space-y-3">
              {next && <input type="hidden" name="next" value={next} />}
              <label className="block space-y-1.5 text-sm font-medium">
                <span>Email</span>
                <Input name="email" type="email" autoComplete="username" required maxLength={254} />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                <span>Password</span>
                <Input name="password" type="password" autoComplete="current-password" required />
              </label>
              <button type="submit" className={`${buttonVariants()} w-full`}>Sign in</button>
            </form>
            {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
            {github ? (
              <>
                <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden>
                  <span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" />
                </div>
                <GitHubSignIn next={next} quiet />
              </>
            ) : (
              <p className="text-xs text-muted-foreground">To sign in with GitHub too, run npm run setup -- --github.</p>
            )}
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">The Product Manager Assistant: feedback in, shipped fixes out. Sign in or create your account with GitHub.</p>
            {github ? <GitHubSignIn next={next} /> : <p className="text-sm text-destructive">GitHub sign-in isn&apos;t set up on this copy yet. Its owner can run npm run setup -- --github.</p>}
            <Link href="/explore" className={`${buttonVariants({ variant: "outline" })} w-full`}>Explore the demo first</Link>
            {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
          </>
        )}
      </div>
    </main>
  );
}
