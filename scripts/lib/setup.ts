// The parts of `npm run setup` (scripts/setup.ts) that decide things, kept apart from the prompts and network calls
// so they can be tested.

/** The values of a .env file's KEY=value lines; comments and blank lines are skipped, surrounding quotes dropped. */
export function parseEnv(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!m) continue;
    let v = m[2].trim();
    if (v.length >= 2 && ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")))) v = v.slice(1, -1);
    out[m[1]] = v;
  }
  return out;
}

/**
 * The .env text with each key set to its value: an existing KEY= line is rewritten in place (comments and order kept),
 * and keys the file lacks are added at the end. Values are written unquoted, so one with a newline is refused.
 */
export function mergeEnv(text: string, values: Record<string, string>): string {
  for (const [k, v] of Object.entries(values)) if (/[\r\n]/.test(v)) throw new Error(`${k} can't contain a line break`);
  const left = new Map(Object.entries(values));
  const lines = text.split(/\r?\n/).map((line) => {
    const m = /^(\s*)([A-Za-z_][A-Za-z0-9_]*)(\s*)=/.exec(line);
    if (!m || !left.has(m[2])) return line;
    const v = left.get(m[2])!;
    left.delete(m[2]);
    return `${m[2]}=${v}`;
  });
  while (lines.length && lines[lines.length - 1] === "") lines.pop();
  if (left.size) lines.push("", "# Added by npm run setup", ...[...left].map(([k, v]) => `${k}=${v}`));
  return lines.join("\n") + "\n";
}

export type Migration = { version: string; name: string; file: string };

/** supabase/migrations' files, in the order they apply: NNNN_name.sql, by version, as `supabase db push` reads them. */
export function migrationsIn(files: string[]): Migration[] {
  return files
    .map((file) => /^(\d+)_([a-z0-9_]+)\.sql$/.exec(file))
    .filter((m): m is RegExpExecArray => !!m)
    .map((m) => ({ version: m[1], name: m[2], file: m[0] }))
    .sort((a, b) => a.version.localeCompare(b.version, "en", { numeric: true }));
}

/**
 * One migration as a single query: the file, then its row in the history table the Supabase CLI keeps, so a later
 * `supabase db push` sees it as applied. Sent as one request, the statements run in one transaction: a migration that
 * fails leaves neither its changes nor its history row.
 */
export function migrationQuery(m: Migration, sql: string): string {
  if (!/^\d+$/.test(m.version) || !/^[a-z0-9_]+$/.test(m.name)) throw new Error(`unexpected migration name ${m.file}`);
  return `${sql}\n;\ninsert into supabase_migrations.schema_migrations (version, name, statements) values ('${m.version}', '${m.name}', '{}') on conflict (version) do nothing;`;
}

/** Makes the history table the Supabase CLI uses when the project has none yet, and lists what it holds. */
export const MIGRATION_HISTORY_SQL = `create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);
select version from supabase_migrations.schema_migrations;`;

/**
 * Supabase's usual default privileges for the data API, for a project whose organization switched them off: tables,
 * sequences and functions that postgres makes in public are usable by the API roles, and Row Level Security decides
 * what each person sees. The migrations rely on these defaults and revoke what must stay private, so they have to be in
 * place before the first migration runs, never granted afterwards (which would undo those revokes).
 */
export const DEFAULT_PRIVILEGES_SQL = `grant usage on schema public to anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant all on functions to anon, authenticated, service_role;`;

/** True when postgres's tables in public are granted to `authenticated` by default (what DEFAULT_PRIVILEGES_SQL sets). */
export const HAS_DEFAULT_PRIVILEGES_SQL = `select exists (
  select 1 from pg_default_acl d, aclexplode(d.defaclacl) a
  where d.defaclrole = 'postgres'::regrole and d.defaclnamespace = 'public'::regnamespace and d.defaclobjtype = 'r'
    and a.grantee = 'authenticated'::regrole and a.privilege_type = 'SELECT'
) as ok;`;

export type AuthConfig = { site_url?: string | null; uri_allow_list?: string | null; external_github_enabled?: boolean | null };

const isLocal = (url: string) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(url);

/**
 * The auth settings a local copy needs: email sign-in (setup makes a password login), anonymous sign-ins (the public
 * demo at /explore) and the local callback address for GitHub sign-in later. The Site URL changes only when it is empty
 * or already local, so pointing setup at a project that also serves a live site never sends its emails to localhost.
 */
export function authPatch(current: AuthConfig, appUrl: string): Record<string, unknown> {
  const site = (current.site_url ?? "").trim();
  const have = (current.uri_allow_list ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const want = [`${appUrl}/auth/callback`];
  const list = [...have, ...want.filter((u) => !have.includes(u))];
  return {
    external_email_enabled: true,
    external_anonymous_users_enabled: true,
    uri_allow_list: list.join(","),
    ...(!site || isLocal(site) ? { site_url: appUrl } : {}),
  };
}

/** The project ref in a Supabase URL (https://<ref>.supabase.co), or null. */
export function refFromUrl(url: string | undefined): string | null {
  const m = /^https:\/\/([a-z0-9]{20})\.supabase\.co\/?$/.exec((url ?? "").trim());
  return m ? m[1] : null;
}

export type ApiKey = { name?: string; type?: string; api_key?: string | null };

/** The project's legacy anon and service_role keys (the ones the app reads), from the Management API's key list. */
export function legacyKeys(keys: ApiKey[]): { anon: string; service: string } {
  const find = (name: string) => keys.find((k) => k.name === name && (!k.type || k.type === "legacy") && k.api_key)?.api_key;
  const anon = find("anon");
  const service = find("service_role");
  if (!anon || !service) {
    throw new Error("This project has no legacy anon and service_role keys. Turn them on under Project Settings > API Keys > Legacy API keys, then run setup again.");
  }
  return { anon, service };
}

/** Why a login password won't do, or null. */
export function passwordProblem(password: string): string | null {
  if (password.length < 8) return "Use at least 8 characters.";
  if (/^\s|\s$/.test(password)) return "The password can't start or end with a space.";
  return null;
}

/**
 * GitHub's "Register a new OAuth application" form, filled in for this copy. GitHub has no API for making OAuth Apps,
 * so the owner opens this, checks it and clicks Register. The callback is Supabase Auth's, since Supabase talks to GitHub.
 */
export function githubOAuthAppUrl(ref: string, appUrl: string, name = "PMA (local)"): string {
  const q = new URLSearchParams({
    "oauth_application[name]": name,
    "oauth_application[url]": appUrl,
    "oauth_application[callback_url]": `https://${ref}.supabase.co/auth/v1/callback`,
  });
  return `https://github.com/settings/applications/new?${q}`;
}

/** Why a GitHub OAuth App Client ID won't do, or null. OAuth App ids start Ov23 (older ones are 20 hex digits). */
export function githubClientIdProblem(id: string): string | null {
  if (/^Iv/.test(id)) return "That's a GitHub App's Client ID. Sign-in needs an OAuth App (the link above makes one).";
  if (!/^(Ov[0-9A-Za-z]{10,}|[0-9a-f]{20})$/.test(id)) return "That doesn't look like a Client ID. It's at the top of the OAuth App's page.";
  return null;
}

/** The auth settings that turn on GitHub sign-in. */
export function githubAuthPatch(clientId: string, secret: string): Record<string, unknown> {
  return { external_github_enabled: true, external_github_client_id: clientId, external_github_secret: secret };
}
