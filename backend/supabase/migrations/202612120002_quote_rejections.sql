alter table public.quotes
  add column if not exists rejection_reason text;

create or replace function public.reject_quote(p_quote_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_quote public.quotes%rowtype;
  v_request public.shopping_requests%rowtype;
  v_vendor_user_id uuid;
  v_reason text := trim(coalesce(p_reason, ''));
begin
  if auth.uid() is null then
    raise exception 'Sign in is required';
  end if;
  if length(v_reason) < 2 or length(v_reason) > 240 then
    raise exception 'Choose a reason between 2 and 240 characters';
  end if;

  select * into v_quote
    from public.quotes
    where quote_id = p_quote_id
    for update;
  if not found or v_quote.status <> 'submitted' then
    raise exception 'This quote is no longer available';
  end if;

  select * into v_request
    from public.shopping_requests
    where request_id = v_quote.request_id
    for update;
  if not public.current_user_is_member(v_request.household_id) then
    raise exception 'Household access required';
  end if;
  if v_request.status not in ('published', 'quoted') then
    raise exception 'This request already has an outcome';
  end if;

  update public.quotes
    set status = 'rejected', rejection_reason = v_reason
    where quote_id = p_quote_id;

  select user_id into v_vendor_user_id
    from public.agent_profiles
    where agent_id = v_quote.agent_id;

  insert into public.notifications(user_id, event_type, payload)
    values (
      v_vendor_user_id,
      'quote_rejected',
      jsonb_build_object(
        'quote_id', p_quote_id,
        'request_id', v_request.request_id,
        'reason', v_reason
      )
    );

  if v_request.status = 'quoted' and not exists (
    select 1 from public.quotes
    where request_id = v_request.request_id
      and status = 'submitted'
      and expires_at > now()
  ) then
    update public.shopping_requests
      set status = 'published', updated_at = now()
      where request_id = v_request.request_id;
  end if;
end;
$$;

revoke all on function public.reject_quote(uuid, text) from public;
grant execute on function public.reject_quote(uuid, text) to authenticated;
