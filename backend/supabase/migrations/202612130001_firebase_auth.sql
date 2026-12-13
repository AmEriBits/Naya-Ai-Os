-- Firebase Auth identities map to GoShop's stable internal profile UUIDs.
-- Supabase Auth may continue to be used by existing operational accounts.
alter table public.profiles
  add column if not exists firebase_uid text,
  add column if not exists email text;

create unique index if not exists profiles_firebase_uid_key
  on public.profiles(firebase_uid)
  where firebase_uid is not null;

update public.profiles p
set email = u.email
from auth.users u
where p.user_id = u.id and p.email is null;

do $$
declare
  constraint_row record;
begin
  for constraint_row in
    select conname
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and confrelid = 'auth.users'::regclass
  loop
    execute format(
      'alter table public.profiles drop constraint %I',
      constraint_row.conname
    );
  end loop;
end;
$$;

create or replace function public.current_profile_id()
returns uuid
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  v_issuer text := auth.jwt()->>'iss';
  v_subject text := auth.jwt()->>'sub';
  v_profile_id uuid;
begin
  if v_issuer = 'https://securetoken.google.com/goshop-dev-1234' then
    select user_id into v_profile_id
    from public.profiles
    where firebase_uid = v_subject;
    return v_profile_id;
  end if;

  return auth.uid();
end;
$$;

create or replace function public.ensure_firebase_profile(p_full_name text default null)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_claims jsonb := auth.jwt();
  v_uid text := auth.jwt()->>'sub';
  v_email text := nullif(lower(trim(auth.jwt()->>'email')), '');
  v_verified boolean := coalesce((auth.jwt()->>'email_verified')::boolean, false);
  v_profile_id uuid;
  v_matches integer;
begin
  if auth.jwt()->>'iss' <> 'https://securetoken.google.com/goshop-dev-1234'
    or auth.jwt()->>'aud' <> 'goshop-dev-1234'
    or auth.jwt()->>'role' <> 'authenticated'
    or v_uid is null then
    raise exception 'A valid GoShop Firebase account is required';
  end if;

  select user_id into v_profile_id
  from public.profiles
  where firebase_uid = v_uid;

  if v_profile_id is null and v_verified and v_email is not null then
    select count(*), (array_agg(user_id))[1]
      into v_matches, v_profile_id
    from public.profiles
    where firebase_uid is null and lower(email) = v_email;

    if v_matches = 1 then
      update public.profiles
      set firebase_uid = v_uid,
          email = v_email,
          full_name = coalesce(nullif(trim(p_full_name), ''), full_name)
      where user_id = v_profile_id;
    else
      v_profile_id := null;
    end if;
  end if;

  if v_profile_id is null then
    insert into public.profiles(user_id, firebase_uid, email, full_name)
    values (
      gen_random_uuid(),
      v_uid,
      v_email,
      nullif(trim(p_full_name), '')
    )
    on conflict (firebase_uid) where firebase_uid is not null
    do update set
      email = excluded.email,
      full_name = coalesce(excluded.full_name, public.profiles.full_name)
    returning user_id into v_profile_id;
  end if;

  return v_profile_id;
end;
$$;

revoke all on function public.current_profile_id() from public;
grant execute on function public.current_profile_id() to authenticated;
revoke all on function public.ensure_firebase_profile(text) from public;
grant execute on function public.ensure_firebase_profile(text) to authenticated;

-- Keep existing membership and workflow checks intact while changing only
-- their identity source from Supabase's UUID claim to the GoShop profile map.
do $$
declare
  function_row record;
begin
  for function_row in
    select p.oid, pg_get_functiondef(p.oid) as definition
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prokind = 'f'
      and p.proname not in ('current_profile_id', 'ensure_firebase_profile')
      and position('auth.uid()' in pg_get_functiondef(p.oid)) > 0
  loop
    execute replace(
      function_row.definition,
      'auth.uid()',
      'public.current_profile_id()'
    );
  end loop;
end;
$$;

do $$
declare
  policy_row record;
  role_list text;
  statement text;
begin
  for policy_row in
    select *
    from pg_policies
    where schemaname = 'public'
      and (
        coalesce(qual, '') like '%auth.uid()%'
        or coalesce(with_check, '') like '%auth.uid()%'
      )
  loop
    select string_agg(
      case when role_name = 'public' then 'PUBLIC' else quote_ident(role_name) end,
      ', '
    ) into role_list
    from unnest(policy_row.roles) as role_name;

    execute format(
      'drop policy %I on %I.%I',
      policy_row.policyname,
      policy_row.schemaname,
      policy_row.tablename
    );

    statement := format(
      'create policy %I on %I.%I as %s for %s to %s',
      policy_row.policyname,
      policy_row.schemaname,
      policy_row.tablename,
      lower(policy_row.permissive),
      policy_row.cmd,
      coalesce(role_list, 'PUBLIC')
    );
    if policy_row.qual is not null then
      statement := statement || format(
        ' using (%s)',
        replace(policy_row.qual, 'auth.uid()', 'public.current_profile_id()')
      );
    end if;
    if policy_row.with_check is not null then
      statement := statement || format(
        ' with check (%s)',
        replace(policy_row.with_check, 'auth.uid()', 'public.current_profile_id()')
      );
    end if;
    execute statement;
  end loop;
end;
$$;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles(user_id, full_name, phone, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.phone,
    new.email
  )
  on conflict (user_id) do update set email = excluded.email;
  return new;
end;
$$;
