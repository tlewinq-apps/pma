-- The public demo. Anyone may look around the demo company's Celeste app without signing in: /auth/demo gives the
-- visitor an anonymous Supabase session and makes it a `viewer` of the demo company (src/lib/demo/publicDemo.ts), so
-- the demo's pages read through the same RLS as a member's. A viewer changes nothing. The proxy refuses an anonymous
-- session's writes (src/lib/auth.ts); this file is the second lock, for anyone who calls the database directly with
-- their anonymous token.

-- 1. The viewer role. Only /auth/demo grants it (with the service role), and only to anonymous sessions.
alter table public.org_members drop constraint org_members_role_check;
alter table public.org_members add constraint org_members_role_check check (role in ('owner', 'admin', 'member', 'viewer'));

-- 2. Whether this request comes from an anonymous session. Supabase Auth puts is_anonymous in every user's token.
create or replace function public.is_anonymous() returns boolean
language sql stable set search_path = '' as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
$$;

-- 3. No anonymous writes on any table RLS guards. A restrictive policy is ANDed with every permissive one, so a
-- member_all policy can no longer let a viewer insert, update or delete. Tables added later are still covered by 4.
do $$
declare t text;
begin
  for t in
    select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
  loop
    execute format('create policy no_anonymous_insert on public.%I as restrictive for insert to authenticated with check ((select public.is_anonymous()) is false)', t);
    execute format('create policy no_anonymous_update on public.%I as restrictive for update to authenticated using ((select public.is_anonymous()) is false) with check ((select public.is_anonymous()) is false)', t);
    execute format('create policy no_anonymous_delete on public.%I as restrictive for delete to authenticated using ((select public.is_anonymous()) is false)', t);
  end loop;
end $$;

-- 4. Before PostgREST runs anything: an anonymous session may only read tables. Every write and every function call
-- (/rpc/*, GraphQL included) is refused, so no security definer function can be reached from a demo token. No demo
-- page calls a function as the visitor. Undo with:
--   alter role authenticator reset pgrst.db_pre_request; notify pgrst, 'reload config';
create or replace function public.pma_pre_request() returns void
language plpgsql stable set search_path = '' as $$
begin
  if public.is_anonymous() and (
       coalesce(current_setting('request.method', true), '') not in ('GET', 'HEAD')
    or coalesce(current_setting('request.path', true), '') like '/rpc/%'
  ) then
    raise exception 'This is the public demo, so nothing here can be changed. Sign in with GitHub to try PMA on your own app.'
      using errcode = '42501';
  end if;
end $$;
grant execute on function public.pma_pre_request() to anon, authenticated, service_role;
alter role authenticator set pgrst.db_pre_request = 'public.pma_pre_request';
notify pgrst, 'reload config';

-- 5. Viewers are visitors, not people in the company: they are left out of member lists, email lookups, Slack and
-- alert recipients, and the admin counts. Same names and signatures as before, so callers and grants are unchanged.
create or replace function public.org_member_list(p_org uuid)
returns table (user_id uuid, email text, role text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select m.user_id, u.email::text, m.role, m.created_at
    from public.org_members m
    join auth.users u on u.id = m.user_id
   where m.org_id = p_org and m.role <> 'viewer' and public.is_org_member(p_org)
   order by case m.role when 'owner' then 0 when 'admin' then 1 else 2 end, lower(u.email::text)
$$;

create or replace function public.project_member_emails(p_project uuid) returns table (user_id uuid, email text)
language sql stable security definer set search_path = '' as $$
  select m.user_id, u.email::text
    from public.projects pr
    join public.org_members m on m.org_id = pr.org_id
    join auth.users u on u.id = m.user_id
   where pr.id = p_project and m.role <> 'viewer' and public.is_member(p_project)
$$;

create or replace function public.service_member_emails(p_project uuid)
returns table (user_id uuid, email text)
language sql stable security definer set search_path = ''
as $$
  select m.user_id, u.email::text
    from public.projects pr
    join public.org_members m on m.org_id = pr.org_id
    join auth.users u on u.id = m.user_id
   where pr.id = p_project and m.role <> 'viewer'
$$;

create or replace function public.member_by_email(p_project uuid, p_email text)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select m.user_id
    from public.projects pr
    join public.org_members m on m.org_id = pr.org_id
    join auth.users u on u.id = m.user_id
   where pr.id = p_project and m.role <> 'viewer' and lower(u.email) = lower(p_email)
   limit 1
$$;

create or replace function public.admin_company_summaries()
returns table (name text, slug text, created_at timestamptz, members int, apps int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'forbidden'; end if;
  return query
    select o.name, o.slug::text, o.created_at,
           (select count(*)::int from public.org_members om where om.org_id = o.id and om.role <> 'viewer'),
           (select count(*)::int from public.projects pr where pr.org_id = o.id)
      from public.organizations o
     where o.deleted_at is null
     order by o.created_at desc;
end $$;
