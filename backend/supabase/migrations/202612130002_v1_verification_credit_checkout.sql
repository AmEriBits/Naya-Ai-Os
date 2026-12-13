-- GoShop V1 verification, credit servicing, branches, checkout and settlement records.
-- Sensitive identity documents are intentionally stored by a verification provider;
-- this database keeps consent, masked identifiers and provider references only.

create table public.kyc_submissions (
  kyc_submission_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  id_type text not null check (id_type in ('nin','passport','drivers_license','voters_card')),
  masked_id text not null check (length(masked_id) between 3 and 32),
  provider text not null default 'manual_review',
  provider_reference text,
  consented_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','verified','rejected','needs_more_information')),
  review_note text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index kyc_submissions_user_idx on public.kyc_submissions(user_id, submitted_at desc);

create table public.employment_verifications (
  employment_verification_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  employment_type text not null check (employment_type in ('company','military','police','banker','other')),
  employer_name text not null check (length(trim(employer_name)) between 2 and 160),
  work_email text,
  employee_id_masked text,
  consented_at timestamptz not null,
  provider text not null default 'manual_review',
  provider_reference text,
  status text not null default 'pending' check (status in ('pending','verified','rejected','needs_more_information')),
  review_note text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index employment_verifications_user_idx on public.employment_verifications(user_id, submitted_at desc);

create table public.credit_applications (
  credit_application_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  employment_verification_id uuid references public.employment_verifications(employment_verification_id),
  requested_amount numeric(18,2) not null check (requested_amount between 1000 and 5000000),
  currency text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  repayment_period_days integer not null check (repayment_period_days between 7 and 90),
  status text not null default 'pending' check (status in ('pending','approved','rejected','withdrawn')),
  decision_reason text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index credit_applications_user_idx on public.credit_applications(user_id, created_at desc);

create table public.credit_accounts (
  credit_account_id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(user_id) on delete cascade,
  credit_limit numeric(18,2) not null default 0 check (credit_limit >= 0),
  outstanding_balance numeric(18,2) not null default 0 check (outstanding_balance >= 0),
  currency text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'pending' check (status in ('pending','active','suspended','closed')),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  check (outstanding_balance <= credit_limit)
);

create table public.loans (
  loan_id uuid primary key default gen_random_uuid(),
  credit_account_id uuid not null references public.credit_accounts(credit_account_id),
  credit_application_id uuid unique references public.credit_applications(credit_application_id),
  order_id uuid references public.orders(order_id),
  principal_amount numeric(18,2) not null check (principal_amount > 0),
  outstanding_amount numeric(18,2) not null check (outstanding_amount >= 0),
  currency text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'active' check (status in ('active','paid','overdue','written_off')),
  disbursed_at timestamptz not null default now(),
  due_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index loans_account_due_idx on public.loans(credit_account_id, due_at);

create table public.repayments (
  repayment_id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.loans(loan_id),
  amount numeric(18,2) not null check (amount > 0),
  currency text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'scheduled' check (status in ('scheduled','pending','succeeded','failed','cancelled')),
  due_at timestamptz not null,
  paid_at timestamptz,
  provider_reference text,
  created_at timestamptz not null default now()
);
create index repayments_loan_due_idx on public.repayments(loan_id, due_at);

create table public.repayment_mandates (
  repayment_mandate_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  provider text not null default 'paystack',
  provider_reference text,
  account_name text not null,
  account_number_masked text not null,
  bank_code text not null,
  consented_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','active','failed','revoked')),
  idempotency_key text not null,
  created_at timestamptz not null default now()
);
create unique index repayment_mandates_user_idempotency_key on public.repayment_mandates(user_id, idempotency_key);
create index repayment_mandates_user_idx on public.repayment_mandates(user_id, created_at desc);

create table public.merchant_branches (
  branch_id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agent_profiles(agent_id) on delete cascade,
  name text not null,
  address text not null,
  service_area text not null,
  latitude numeric(9,6),
  longitude numeric(9,6),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (latitude is null or latitude between -90 and 90),
  check (longitude is null or longitude between -180 and 180)
);
create index merchant_branches_agent_idx on public.merchant_branches(agent_id) where is_active;

create table public.checkout_authorisations (
  checkout_authorisation_id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(order_id),
  household_id uuid not null references public.households(household_id),
  payment_method text not null check (payment_method in ('paystack','goshop_flex','group_buy')),
  status text not null default 'pending' check (status in ('pending','authorised','paid','failed','expired','redeemed','cancelled')),
  amount numeric(18,2) not null check (amount > 0),
  currency text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  provider_reference text unique,
  authorization_url text,
  cashier_code_hash text unique,
  code_expires_at timestamptz,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  authorised_at timestamptz,
  unique (household_id, idempotency_key)
);
create index checkout_authorisations_order_idx on public.checkout_authorisations(order_id, created_at desc);

create table public.settlements (
  settlement_id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agent_profiles(agent_id),
  amount numeric(18,2) not null check (amount > 0),
  currency text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'pending' check (status in ('pending','processing','paid','failed','reversed')),
  provider text not null default 'paystack',
  provider_reference text unique,
  period_start date,
  period_end date,
  created_at timestamptz not null default now(),
  settled_at timestamptz
);
create index settlements_agent_idx on public.settlements(agent_id, created_at desc);

create table public.paystack_webhook_events (
  event_id uuid primary key default gen_random_uuid(),
  provider_event_id text not null unique,
  event_type text not null,
  provider_reference text,
  payload jsonb not null,
  processed_at timestamptz,
  received_at timestamptz not null default now()
);

alter table public.kyc_submissions enable row level security;
alter table public.employment_verifications enable row level security;
alter table public.credit_applications enable row level security;
alter table public.credit_accounts enable row level security;
alter table public.loans enable row level security;
alter table public.repayments enable row level security;
alter table public.repayment_mandates enable row level security;
alter table public.merchant_branches enable row level security;
alter table public.checkout_authorisations enable row level security;
alter table public.settlements enable row level security;
alter table public.paystack_webhook_events enable row level security;

grant select, insert on public.kyc_submissions, public.employment_verifications, public.credit_applications, public.credit_accounts, public.loans, public.repayments, public.repayment_mandates, public.merchant_branches, public.checkout_authorisations, public.settlements to authenticated;
grant update on public.kyc_submissions, public.employment_verifications to authenticated;
grant all on public.kyc_submissions, public.employment_verifications, public.credit_applications, public.credit_accounts, public.loans, public.repayments, public.repayment_mandates, public.merchant_branches, public.checkout_authorisations, public.settlements, public.paystack_webhook_events to service_role;

create policy "Users read own KYC submissions" on public.kyc_submissions for select using (user_id = public.current_profile_id());
create policy "Users submit own pending KYC" on public.kyc_submissions for insert with check (user_id = public.current_profile_id() and status = 'pending');
create policy "Users read own employment verifications" on public.employment_verifications for select using (user_id = public.current_profile_id());
create policy "Users submit own pending employment verification" on public.employment_verifications for insert with check (user_id = public.current_profile_id() and status = 'pending');
create policy "Users read own credit applications" on public.credit_applications for select using (user_id = public.current_profile_id());
create policy "Users submit own pending credit applications" on public.credit_applications for insert with check (
  user_id = public.current_profile_id() and status = 'pending'
  and exists (select 1 from public.kyc_submissions k where k.user_id = credit_applications.user_id and k.status = 'verified')
  and exists (select 1 from public.employment_verifications e where e.employment_verification_id = credit_applications.employment_verification_id and e.user_id = credit_applications.user_id and e.status = 'verified')
);
create policy "Users read own credit account" on public.credit_accounts for select using (user_id = public.current_profile_id());
create policy "Users read own loans" on public.loans for select using (credit_account_id in (select credit_account_id from public.credit_accounts where user_id = public.current_profile_id()));
create policy "Users read own repayments" on public.repayments for select using (loan_id in (select l.loan_id from public.loans l join public.credit_accounts c using (credit_account_id) where c.user_id = public.current_profile_id()));
create policy "Users read own repayment mandates" on public.repayment_mandates for select using (user_id = public.current_profile_id());
create policy "Users create own pending mandates" on public.repayment_mandates for insert with check (user_id = public.current_profile_id() and status = 'pending');
create policy "Public browse active branches of verified merchants" on public.merchant_branches for select using (is_active and exists (select 1 from public.agent_profiles a where a.agent_id = merchant_branches.agent_id and a.verification_status = 'verified' and a.available));
create policy "Households read checkout authorisations" on public.checkout_authorisations for select using (public.current_user_is_member(household_id));
create policy "Households create pending checkout authorisations" on public.checkout_authorisations for insert with check (public.current_user_is_member(household_id) and status = 'pending');
create policy "Vendor and admin read settlements" on public.settlements for select using (agent_id in (select a.agent_id from public.agent_profiles a where a.user_id = public.current_profile_id()) or public.is_current_user_admin());
create policy "Admins manage KYC reviews" on public.kyc_submissions for all using (public.is_current_user_admin()) with check (public.is_current_user_admin());
create policy "Admins manage employment reviews" on public.employment_verifications for all using (public.is_current_user_admin()) with check (public.is_current_user_admin());
create policy "Admins read credit applications" on public.credit_applications for select using (public.is_current_user_admin());

create or replace function public.authorise_order_checkout(
  p_order_id uuid,
  p_payment_method text,
  p_idempotency_key text,
  p_code_hash text default null
) returns public.checkout_authorisations
language plpgsql security definer set search_path = public, auth as $$
declare
  v_profile uuid := public.current_profile_id();
  v_order public.orders;
  v_row public.checkout_authorisations;
begin
  select o.* into v_order from public.orders o where o.order_id = p_order_id;
  if not found then raise exception 'Order not found'; end if;
  if not public.current_user_is_member(v_order.household_id) then raise exception 'Household access required'; end if;
  if v_order.status <> 'awaiting_payment' then raise exception 'Order is no longer awaiting checkout'; end if;
  if p_payment_method not in ('paystack','goshop_flex','group_buy') then raise exception 'Unsupported payment method'; end if;
  if p_payment_method = 'goshop_flex' and not exists (
    select 1 from public.credit_accounts c where c.user_id = v_profile and c.status = 'active' and c.credit_limit - c.outstanding_balance >= v_order.total_amount
  ) then raise exception 'An active GoShop Flex limit is required'; end if;
  insert into public.checkout_authorisations(order_id, household_id, payment_method, amount, currency, idempotency_key, cashier_code_hash, code_expires_at, status, authorised_at)
  values (p_order_id, v_order.household_id, p_payment_method, v_order.total_amount, v_order.currency, p_idempotency_key, p_code_hash,
    case when p_code_hash is not null then now() + interval '10 minutes' else null end,
    case when p_payment_method = 'goshop_flex' then 'authorised' else 'pending' end,
    case when p_payment_method = 'goshop_flex' then now() else null end)
  on conflict (household_id, idempotency_key) do update set
    cashier_code_hash = excluded.cashier_code_hash,
    code_expires_at = excluded.code_expires_at,
    status = excluded.status,
    authorised_at = excluded.authorised_at
    where public.checkout_authorisations.status in ('pending','authorised')
  returning * into v_row;
  if not found then raise exception 'Checkout request already completed or cancelled'; end if;
  return v_row;
end;
$$;

create or replace function public.redeem_checkout_code(p_code_hash text)
returns public.checkout_authorisations
language plpgsql security definer set search_path = public, auth as $$
declare
  v_row public.checkout_authorisations;
  v_loan uuid;
  v_borrower uuid;
begin
  select * into v_row from public.checkout_authorisations
  where cashier_code_hash = p_code_hash and status = 'authorised' and code_expires_at > now()
  for update;
  if not found then raise exception 'Cashier code is invalid or expired'; end if;
  if not public.is_current_user_admin() and not exists (
    select 1 from public.agent_profiles a join public.quotes q using (agent_id)
    where a.user_id = public.current_profile_id() and q.quote_id = (select quote_id from public.orders where order_id = v_row.order_id)
  ) then raise exception 'Merchant access required'; end if;
  update public.checkout_authorisations set status = 'redeemed' where checkout_authorisation_id = v_row.checkout_authorisation_id returning * into v_row;
  if v_row.payment_method = 'goshop_flex' then
    select accepted_by_user_id into v_borrower from public.orders where order_id = v_row.order_id;
    update public.credit_accounts
      set outstanding_balance = outstanding_balance + v_row.amount
      where user_id = v_borrower
        and status = 'active'
        and credit_limit - outstanding_balance >= v_row.amount;
    if not found then raise exception 'Available GoShop Flex limit changed'; end if;
    insert into public.loans(credit_account_id, order_id, principal_amount, outstanding_amount, currency, due_at)
      select credit_account_id, v_row.order_id, v_row.amount, v_row.amount, v_row.currency, now() + interval '30 days'
      from public.credit_accounts where user_id = v_borrower
      returning loan_id into v_loan;
    insert into public.repayments(loan_id, amount, currency, due_at)
      values (v_loan, v_row.amount, v_row.currency, now() + interval '30 days');
    update public.orders set status = 'confirmed', payment_method = 'goshop_flex_month_end' where order_id = v_row.order_id and status = 'awaiting_payment';
    insert into public.order_events(order_id, event_type, actor_user_id, note)
      values (v_row.order_id, 'payment_funded', public.current_profile_id(), 'GoShop Flex cashier code redeemed');
  end if;
  return v_row;
end;
$$;

create or replace function public.record_paystack_event(p_payload jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_ref text := p_payload #>> '{data,reference}';
  v_event text := p_payload->>'event';
  v_id text := coalesce(p_payload->>'id', md5(p_payload::text));
  v_auth public.checkout_authorisations;
begin
  insert into public.paystack_webhook_events(provider_event_id, event_type, provider_reference, payload, processed_at)
  values (v_id, v_event, v_ref, p_payload, now()) on conflict (provider_event_id) do nothing;
  if not found then return true; end if;
  if v_event = 'charge.success' and v_ref is not null then
    update public.checkout_authorisations set status = 'paid', authorised_at = coalesce(authorised_at, now())
      where provider_reference = v_ref and status in ('pending','authorised') returning * into v_auth;
    if found then
      update public.orders set status = 'confirmed', payment_method = 'goshop_pay_now' where order_id = v_auth.order_id and status = 'awaiting_payment';
      insert into public.order_events(order_id, event_type, note)
        values (v_auth.order_id, 'payment_funded', 'Paystack payment confirmed');
      insert into public.escrow_payments(order_id, provider, provider_reference, amount, currency, status, idempotency_key, funded_at)
      values (v_auth.order_id, 'paystack', v_ref, v_auth.amount, v_auth.currency, 'funded', 'paystack:' || v_ref, now())
      on conflict (provider, provider_reference) do update set status = 'funded', funded_at = coalesce(public.escrow_payments.funded_at, excluded.funded_at);
      insert into public.payment_transactions(escrow_payment_id, transaction_type, event_type, amount, currency, provider, provider_reference, idempotency_key, event_key)
      select escrow_payment_id, 'collection', 'succeeded', v_auth.amount, v_auth.currency, 'paystack', v_ref, 'paystack:' || v_ref, 'paystack:' || v_ref || ':charge.success'
      from public.escrow_payments where provider = 'paystack' and provider_reference = v_ref
      on conflict (event_key) do nothing;
    end if;
  elsif v_event = 'charge.failed' and v_ref is not null then
    update public.checkout_authorisations set status = 'failed' where provider_reference = v_ref and status = 'pending';
  end if;
  return true;
end;
$$;

create or replace function public.admin_decide_credit_application(p_application_id uuid, p_decision text, p_credit_limit numeric default null)
returns public.credit_applications language plpgsql security definer set search_path = public as $$
declare
  v_application public.credit_applications;
begin
  if not public.is_current_user_admin() then raise exception 'Admin access required'; end if;
  if p_decision not in ('approved','rejected') then raise exception 'Invalid credit decision'; end if;
  if p_decision = 'approved' and (p_credit_limit is null or p_credit_limit < 1000) then raise exception 'Approved applications require a credit limit'; end if;
  select * into v_application from public.credit_applications where credit_application_id = p_application_id for update;
  if not found or v_application.status <> 'pending' then raise exception 'Pending credit application not found'; end if;
  update public.credit_applications set status = p_decision, decided_at = now() where credit_application_id = p_application_id returning * into v_application;
  if p_decision = 'approved' then
    insert into public.credit_accounts(user_id, credit_limit, currency, status, approved_at)
    values (v_application.user_id, p_credit_limit, v_application.currency, 'active', now())
    on conflict (user_id) do update set credit_limit = excluded.credit_limit, currency = excluded.currency, status = 'active', approved_at = now();
  end if;
  return v_application;
end;
$$;

create or replace function public.household_dashboard_summary()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_user uuid := public.current_profile_id();
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  return jsonb_build_object(
    'openShoppingRequests', (
      select count(*) from public.shopping_requests r
      where r.household_id in (select hm.household_id from public.household_members hm where hm.user_id = v_user)
        and r.status in ('draft','published','quoted')
    ),
    'activeOrders', (
      select count(*) from public.orders o
      where o.household_id in (select hm.household_id from public.household_members hm where hm.user_id = v_user)
        and o.status not in ('completed','cancelled','resolved')
    ),
    'spendToDate', (
      select coalesce(sum(o.total_amount), 0) from public.orders o
      where o.household_id in (select hm.household_id from public.household_members hm where hm.user_id = v_user)
        and o.status not in ('awaiting_payment','cancelled')
    ),
    'currency', coalesce((
      select o.currency from public.orders o
      where o.household_id in (select hm.household_id from public.household_members hm where hm.user_id = v_user)
      order by o.created_at desc limit 1
    ), 'NGN'),
    'upcomingRepayments', (
      select coalesce(jsonb_agg(jsonb_build_object('repaymentId', r.repayment_id, 'loanId', r.loan_id, 'amount', r.amount, 'currency', r.currency, 'dueAt', r.due_at) order by r.due_at), '[]'::jsonb)
      from public.repayments r join public.loans l using (loan_id) join public.credit_accounts c using (credit_account_id)
      where c.user_id = v_user and r.status in ('scheduled','pending') and r.due_at >= now()
    ),
    'creditAccount', (
      select jsonb_build_object('status', c.status, 'creditLimit', c.credit_limit, 'outstandingBalance', c.outstanding_balance, 'availableAmount', c.credit_limit - c.outstanding_balance, 'currency', c.currency)
      from public.credit_accounts c where c.user_id = v_user limit 1
    )
  );
end;
$$;

revoke all on function public.authorise_order_checkout(uuid,text,text,text) from public;
grant execute on function public.authorise_order_checkout(uuid,text,text,text) to authenticated;
revoke all on function public.redeem_checkout_code(text) from public;
grant execute on function public.redeem_checkout_code(text) to authenticated;
revoke all on function public.record_paystack_event(jsonb) from public, anon, authenticated;
grant execute on function public.record_paystack_event(jsonb) to service_role;
revoke all on function public.admin_decide_credit_application(uuid,text,numeric) from public;
grant execute on function public.admin_decide_credit_application(uuid,text,numeric) to authenticated;
revoke all on function public.household_dashboard_summary() from public;
grant execute on function public.household_dashboard_summary() to authenticated;
