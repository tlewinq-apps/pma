import { describe, expect, it } from "vitest";
import { authPatch, githubAuthPatch, githubClientIdProblem, githubOAuthAppUrl, legacyKeys, mergeEnv, migrationQuery, migrationsIn, parseEnv, passwordProblem, refFromUrl } from "../../scripts/lib/setup";

describe("npm run setup's .env.local", () => {
  it("rewrites the keys it sets in place and keeps comments, order and every other line", () => {
    const before = "# Supabase\nNEXT_PUBLIC_SUPABASE_URL=\nSLACK_BOT_TOKEN=xoxb-keep\n\n# Claude\nANTHROPIC_API_KEY=\n";
    const after = mergeEnv(before, { NEXT_PUBLIC_SUPABASE_URL: "https://abcdefghijklmnopqrst.supabase.co", ANTHROPIC_API_KEY: "sk-ant-x" });
    expect(after).toBe("# Supabase\nNEXT_PUBLIC_SUPABASE_URL=https://abcdefghijklmnopqrst.supabase.co\nSLACK_BOT_TOKEN=xoxb-keep\n\n# Claude\nANTHROPIC_API_KEY=sk-ant-x\n");
  });

  it("adds the keys the file lacks at the end, once", () => {
    const after = mergeEnv("A=1\n\n", { PMA_PASSWORD_SIGN_IN: "1", A: "2" });
    expect(after).toBe("A=2\n\n# Added by npm run setup\nPMA_PASSWORD_SIGN_IN=1\n");
    expect(parseEnv(after)).toEqual({ A: "2", PMA_PASSWORD_SIGN_IN: "1" });
  });

  it("leaves a commented-out key alone and refuses a value with a line break", () => {
    expect(mergeEnv("# A=old\n", { A: "new" })).toBe("# A=old\n\n# Added by npm run setup\nA=new\n");
    expect(() => mergeEnv("", { A: "x\nB=evil" })).toThrow(/line break/);
  });

  it("reads quoted and unquoted values", () => {
    expect(parseEnv(`A="x y"\nB='z'\n  C = 3 \n# D=4\nnot a line`)).toEqual({ A: "x y", B: "z", C: "3" });
  });
});

describe("npm run setup's migrations", () => {
  it("applies supabase/migrations in version order and skips other files", () => {
    const got = migrationsIn(["0010_b.sql", "README.md", "0002_a.sql", "0100_c.sql", "x_0003.sql"]);
    expect(got.map((m) => m.version)).toEqual(["0002", "0010", "0100"]);
  });

  it("records each migration in the Supabase CLI's history, in the same request as the migration", () => {
    const q = migrationQuery({ version: "0045", name: "public_demo", file: "0045_public_demo.sql" }, "create table t();");
    expect(q.startsWith("create table t();")).toBe(true);
    expect(q).toContain("values ('0045', 'public_demo', '{}') on conflict (version) do nothing");
    expect(() => migrationQuery({ version: "1'; drop", name: "x", file: "f" }, "")).toThrow();
  });
});

describe("npm run setup's auth settings", () => {
  it("turns on email and the public demo's anonymous sign-ins, and adds the local callback once", () => {
    const p = authPatch({ site_url: "http://localhost:3000", uri_allow_list: "http://localhost:3000/auth/callback" }, "http://localhost:3000");
    expect(p).toMatchObject({ external_email_enabled: true, external_anonymous_users_enabled: true, site_url: "http://localhost:3000" });
    expect(p.uri_allow_list).toBe("http://localhost:3000/auth/callback");
  });

  it("never moves a live site's Site URL to localhost", () => {
    const p = authPatch({ site_url: "https://pma.example.com", uri_allow_list: "https://pma.example.com/auth/callback" }, "http://localhost:3000");
    expect(p).not.toHaveProperty("site_url");
    expect(p.uri_allow_list).toBe("https://pma.example.com/auth/callback,http://localhost:3000/auth/callback");
    expect(authPatch({ site_url: "" }, "http://localhost:3000")).toHaveProperty("site_url", "http://localhost:3000");
  });
});

describe("npm run setup's inputs", () => {
  it("finds the project ref only in a real Supabase project URL", () => {
    expect(refFromUrl("https://onlebbeqhhnxfmleroiz.supabase.co")).toBe("onlebbeqhhnxfmleroiz");
    expect(refFromUrl("https://onlebbeqhhnxfmleroiz.supabase.co.evil.com")).toBeNull();
    expect(refFromUrl(undefined)).toBeNull();
  });

  it("uses the legacy anon and service_role keys, and says how to turn them on when they're missing", () => {
    expect(legacyKeys([{ name: "anon", type: "legacy", api_key: "a" }, { name: "service_role", type: "legacy", api_key: "s" }, { name: "default", type: "secret", api_key: "x" }])).toEqual({ anon: "a", service: "s" });
    expect(() => legacyKeys([{ name: "default", type: "publishable", api_key: "p" }])).toThrow(/Legacy API keys/);
  });

  it("asks for a password of 8 characters or more", () => {
    expect(passwordProblem("short")).toMatch(/8/);
    expect(passwordProblem(" padded-password")).toMatch(/space/);
    expect(passwordProblem("long enough")).toBeNull();
  });
});

describe("GitHub sign-in", () => {
  it("fills GitHub's OAuth App form with Supabase's callback for this project", () => {
    const u = new URL(githubOAuthAppUrl("abcdefghijklmnopqrst", "http://localhost:3000"));
    expect(u.origin + u.pathname).toBe("https://github.com/settings/applications/new");
    expect(u.searchParams.get("oauth_application[callback_url]")).toBe("https://abcdefghijklmnopqrst.supabase.co/auth/v1/callback");
    expect(u.searchParams.get("oauth_application[url]")).toBe("http://localhost:3000");
  });
  it("takes OAuth App client ids and refuses GitHub App ones", () => {
    expect(githubClientIdProblem("Ov23liAbCdEfGhIjKlMn")).toBeNull();
    expect(githubClientIdProblem("0123456789abcdef0123")).toBeNull();
    expect(githubClientIdProblem("Iv23liAbCdEfGhIjKlMn")).toMatch(/GitHub App/);
    expect(githubClientIdProblem("nope")).toMatch(/Client ID/);
  });
  it("turns the provider on with the id and secret", () => {
    expect(githubAuthPatch("Ov23x", "s")).toEqual({ external_github_enabled: true, external_github_client_id: "Ov23x", external_github_secret: "s" });
  });
});
