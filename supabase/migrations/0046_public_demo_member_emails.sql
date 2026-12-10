-- The Desk and the issue page look up member emails as the reader (project_member_emails), to name who owns an issue.
-- A public demo visitor reads those pages too, so the lookup must answer them, but never with an email: it returns no
-- rows to an anonymous session, and it is the one function the pre-request check (0045) lets a visitor call.

create or replace function public.project_member_emails(p_project uuid) returns table (user_id uuid, email text)
language sql stable security definer set search_path = '' as $$
  select m.user_id, u.email::text
    from public.projects pr
    join public.org_members m on m.org_id = pr.org_id
    join auth.users u on u.id = m.user_id
   where pr.id = p_project and m.role <> 'viewer' and public.is_member(p_project)
     and (select public.is_anonymous()) is false
$$;

create or replace function public.pma_pre_request() returns void
language plpgsql stable set search_path = '' as $$
declare
  v_path text := coalesce(current_setting('request.path', true), '');
begin
  if public.is_anonymous() and v_path <> '/rpc/project_member_emails' and (
       coalesce(current_setting('request.method', true), '') not in ('GET', 'HEAD')
    or v_path like '/rpc/%'
  ) then
    raise exception 'This is the public demo, so nothing here can be changed. Sign in with GitHub to try PMA on your own app.'
      using errcode = '42501';
  end if;
end $$;
notify pgrst, 'reload config';
