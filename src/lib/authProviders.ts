import "server-only";

/**
 * Whether this copy's Supabase project has GitHub sign-in on, from Supabase Auth's public settings (the same answer
 * the GitHub button would get). A copy run locally has it off until its owner registers a GitHub OAuth App
 * (npm run setup offers it), and a GitHub button that can only fail is worse than none. Checked at most every five
 * minutes. If Supabase can't be asked, it says yes, so a slow moment never hides sign-in on the live site.
 */
export async function githubSignInEnabled(): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return true;
  try {
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key }, next: { revalidate: 300 }, signal: AbortSignal.timeout(3000) });
    if (!res.ok) return true;
    const body = (await res.json()) as { external?: { github?: boolean } };
    return body.external?.github !== false;
  } catch {
    return true;
  }
}
