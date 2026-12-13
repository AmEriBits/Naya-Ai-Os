alter table public.orders
  add column if not exists payment_method text
  check (payment_method in (
    'goshop_pay_now',
    'goshop_flex_month_end',
    'goshop_group_buying'
  ));

create or replace function public.select_order_payment_method(
  p_order_id uuid,
  p_method text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_household_id uuid;
  v_order_status text;
begin
  if auth.uid() is null then
    raise exception 'Sign in is required';
  end if;
  if p_method not in (
    'goshop_pay_now',
    'goshop_flex_month_end',
    'goshop_group_buying'
  ) then
    raise exception 'Choose an available GoShop payment method';
  end if;

  select household_id, status
    into v_household_id, v_order_status
    from public.orders
    where order_id = p_order_id
    for update;

  if not found then
    raise exception 'Order not found';
  end if;
  if not public.current_user_is_member(v_household_id) then
    raise exception 'Household access required';
  end if;
  if v_order_status <> 'awaiting_payment' then
    raise exception 'This order is no longer choosing a payment method';
  end if;

  update public.orders
    set payment_method = p_method
    where order_id = p_order_id;
end;
$$;

revoke all on function public.select_order_payment_method(uuid, text) from public;
grant execute on function public.select_order_payment_method(uuid, text) to authenticated;

create or replace function public.record_new_order_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.order_events(order_id, event_type, actor_user_id, note)
  values (
    new.order_id,
    'order_accepted',
    new.accepted_by_user_id,
    'Quote accepted; choose a payment method to continue'
  );
  return new;
end;
$$;

update public.order_events
set note = 'Quote accepted; choose a payment method to continue'
where event_type = 'order_accepted'
  and note = 'Quote accepted; awaiting payment confirmation';
