import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { githubSignInEnabled } from "@/lib/authProviders";
import { safeNext } from "@/lib/links";
import { GitHubSignIn } from "./GitHubSignIn";

/**
 * The sign-in button for pages a signed-out visitor sees: GitHub's, or, on a copy without GitHub sign-in, a link to
 * the sign-in page (email and password there), coming back to `next` either way.
 */
export async function SignInButton({ next, label }: { next?: string | null; label?: string }) {
  if (await githubSignInEnabled()) return <GitHubSignIn next={next} label={label} />;
  const back = safeNext(next ?? null);
  return (
    <Link href={`/sign-in${back ? `?next=${encodeURIComponent(back)}` : ""}`} className={`${buttonVariants()} w-full`}>
      {label ?? "Sign in"}
    </Link>
  );
}
