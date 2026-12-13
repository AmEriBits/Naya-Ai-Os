-- Lifecycle/audit support for real verification, credit, checkout and settlement operations.

create unique index merchant_branches_active_name_key on public.merchant_branches(agent_id, lower(name)) where is_active;

create table public.verification_case_events (
  verification_case_event_id uuid primary key default gen_random_uuid(),
  kyc_submission_id uuid references public.kyc_submissions(kyc_submission_id) on delete cascade,
  employment_verification_id uuid references public.employment_verifications(employment_verification_id) on delete cascade,
  previous_status text,
  new_status text not null,
  actor_user_id uuid references public.profiles(user_id),
  provider text,
  provider_reference text,
  note text,
  occurred_at timestamptz not null default now(),
  check (num_nonnulls(kyc_submission_id, employment_verification_id) = 1)
);
create index verification_case_events_kyc_idx on public.verification_case_events(kyc_submission_id, occurred_at desc) where kyc_submission_id is not null;
create index verification_case_events_employment_idx on public.verification_case_events(employment_verification_id, occurred_at desc) where employment_verification_id is not null;

create or replace function public.record_verification_case_event()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'kyc_submissions' then
    insert into public.verification_case_events(kyc_submission_id, previous_status, new_status, actor_user_id, provider, provider_reference, note)
    values (new.kyc_submission_id, case when tg_op = 'INSERT' then null else old.status end, new.status, public.current_profile_id(), new.provider, new.provider_reference, new.review_note);
  else
    insert into public.verification_case_events(employment_verification_id, previous_status, new_status, actor_user_id, provider, provider_reference, note)
    values (new.employment_verification_id, case when tg_op = 'INSERT' then null else old.status end, new.status, public.current_profile_id(), new.provider, new.provider_reference, new.review_note);
  end if;
  return new;
end;
$$;
create trigger kyc_case_event after insert or update of status on public.kyc_submissions for each row execute function public.record_verification_case_event();
create trigger employment_case_event after insert or update of status on public.employment_verifications for each row execute function public.record_verification_case_event();

create table public.verification_provider_checks (
  verification_provider_check_id uuid primary key default gen_random_uuid(),
  kyc_submission_id uuid references public.kyc_submissions(kyc_submission_id) on delete cascade,
  employment_verification_id uuid references public.employment_verifications(employment_verification_id) on delete cascade,
  provider text not null,
  check_type text not null,
  provider_reference text,
  status text not null check (status in ('pending','verified','rejected','needs_more_information','unavailable')),
  result_summary jsonb not null default '{}'::jsonb,
  checked_at timestamptz not null default now(),
  check (num_nonnulls(kyc_submission_id, employment_verification_id) = 1)
);
create index verification_provider_checks_kyc_idx on public.verification_provider_checks(kyc_submission_id, checked_at desc) where kyc_submission_id is not null;
create index verification_provider_checks_employment_idx on public.verification_provider_checks(employment_verification_id, checked_at desc) where employment_verification_id is not null;

create table public.credit_eligibility_decisions (
  credit_eligibility_decision_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  decision text not null check (decision in ('eligible','review_required','verification_required','not_eligible')),
  factors jsonb not null default '{}'::jsonb,
  policy_version text not null,
  source text not null default 'goshop_v1_precheck',
  decided_at timestamptz not null default now(),
  expires_at timestamptz
);
create index credit_eligibility_user_idx on public.credit_eligibility_decisions(user_id, decided_at desc);

create table public.credit_application_events (
  credit_application_event_id uuid primary key default gen_random_uuid(),
  credit_application_id uuid not null references public.credit_applications(credit_application_id) on delete cascade,
  previous_status text,
  new_status text not null,
  actor_user_id uuid references public.profiles(user_id),
  reason text,
  credit_limit numeric(18,2),
  occurred_at timestamptz not null default now()
);
alter table public.credit_applications add column decision_credit_limit numeric(18,2) check (decision_credit_limit is null or decision_credit_limit >= 1000);
alter table public.credit_accounts add column source_application_id uuid references public.credit_applications(credit_application_id);
create index credit_application_events_application_idx on public.credit_application_events(credit_application_id, occurred_at desc);

create or replace function public.record_credit_application_event()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.credit_application_events(credit_application_id, previous_status, new_status, actor_user_id, reason, credit_limit)
    values (new.credit_application_id, case when tg_op = 'INSERT' then null else old.status end, new.status, public.current_profile_id(), new.decision_reason, new.decision_credit_limit);
  end if;
  return new;
end;
$$;
create trigger credit_application_event after insert or update of status on public.credit_applications for each row execute function public.record_credit_application_event();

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
  update public.credit_applications set status = p_decision, decided_at = now(), decision_credit_limit = p_credit_limit where credit_application_id = p_application_id returning * into v_application;
  if p_decision = 'approved' then
    insert into public.credit_accounts(user_id, credit_limit, currency, status, approved_at)
    values (v_application.user_id, p_credit_limit, v_application.currency, 'active', now())
    on conflict (user_id) do update set credit_limit = excluded.credit_limit, currency = excluded.currency, status = 'active', approved_at = now(), source_application_id = v_application.credit_application_id;
  end if;
  return v_application;
end;
$$;

create table public.credit_account_ledger (
  credit_ledger_entry_id uuid primary key default gen_random_uuid(),
  credit_account_id uuid not null references public.credit_accounts(credit_account_id),
  loan_id uuid references public.loans(loan_id),
  repayment_id uuid references public.repayments(repayment_id),
  entry_type text not null check (entry_type in ('drawdown','repayment','adjustment','write_off','reversal')),
  amount numeric(18,2) not null check (amount > 0),
  balance_after numeric(18,2) not null check (balance_after >= 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  reference text,
  idempotency_key text not null unique,
  recorded_at timestamptz not null default now(),
  check (num_nonnulls(loan_id, repayment_id) <= 1)
);
create index credit_ledger_account_idx on public.credit_account_ledger(credit_account_id, recorded_at desc);

create table public.repayment_mandate_events (
  repayment_mandate_event_id uuid primary key default gen_random_uuid(),
  repayment_mandate_id uuid not null references public.repayment_mandates(repayment_mandate_id) on delete cascade,
  previous_status text,
  new_status text not null,
  provider_reference text,
  details jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);
create index repayment_mandate_events_idx on public.repayment_mandate_events(repayment_mandate_id, occurred_at desc);
create or replace function public.record_repayment_mandate_event()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.repayment_mandate_events(repayment_mandate_id, previous_status, new_status, provider_reference)
  values (new.repayment_mandate_id, case when tg_op = 'INSERT' then null else old.status end, new.status, new.provider_reference);
  return new;
end;
$$;
create trigger repayment_mandate_event after insert or update of status on public.repayment_mandates for each row execute function public.record_repayment_mandate_event();

create table public.repayment_transactions (
  repayment_transaction_id uuid primary key default gen_random_uuid(),
  repayment_id uuid not null references public.repayments(repayment_id),
  provider text not null,
  provider_reference text not null,
  amount numeric(18,2) not null check (amount > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  status text not null check (status in ('pending','succeeded','failed','reversed')),
  idempotency_key text not null unique,
  provider_event_id text unique,
  occurred_at timestamptz not null default now(),
  settled_at timestamptz
);
create index repayment_transactions_repayment_idx on public.repayment_transactions(repayment_id, occurred_at desc);
create unique index repayment_transactions_provider_ref_key on public.repayment_transactions(provider, provider_reference);

create table public.checkout_redemptions (
  checkout_redemption_id uuid primary key default gen_random_uuid(),
  checkout_authorisation_id uuid not null unique references public.checkout_authorisations(checkout_authorisation_id),
  order_id uuid not null references public.orders(order_id),
  household_id uuid not null references public.households(household_id),
  redeemed_by_user_id uuid not null references public.profiles(user_id),
  redeemed_at timestamptz not null default now(),
  merchant_reference text unique
);

create or replace function public.redeem_checkout_code(p_code_hash text)
returns public.checkout_authorisations language plpgsql security definer set search_path = public, auth as $$
declare
  v_row public.checkout_authorisations;
  v_loan uuid;
  v_account uuid;
  v_borrower uuid;
  v_repayment_days integer;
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
  insert into public.checkout_redemptions(checkout_authorisation_id, order_id, household_id, redeemed_by_user_id)
    values (v_row.checkout_authorisation_id, v_row.order_id, v_row.household_id, public.current_profile_id());
  if v_row.payment_method = 'goshop_flex' then
    select accepted_by_user_id into v_borrower from public.orders where order_id = v_row.order_id;
    update public.credit_accounts set outstanding_balance = outstanding_balance + v_row.amount
      where user_id = v_borrower and status = 'active' and credit_limit - outstanding_balance >= v_row.amount
      returning credit_account_id into v_account;
    if not found then raise exception 'Available GoShop Flex limit changed'; end if;
    select ca.repayment_period_days into v_repayment_days
      from public.credit_accounts c left join public.credit_applications ca on ca.credit_application_id = c.source_application_id
      where c.credit_account_id = v_account;
    v_repayment_days := coalesce(v_repayment_days, 30);
    insert into public.loans(credit_account_id, order_id, principal_amount, outstanding_amount, currency, due_at)
      values (v_account, v_row.order_id, v_row.amount, v_row.amount, v_row.currency, now() + make_interval(days => v_repayment_days)) returning loan_id into v_loan;
    insert into public.repayments(loan_id, amount, currency, due_at) values (v_loan, v_row.amount, v_row.currency, now() + make_interval(days => v_repayment_days));
    insert into public.credit_account_ledger(credit_account_id, loan_id, entry_type, amount, balance_after, currency, reference, idempotency_key)
      select v_account, v_loan, 'drawdown', v_row.amount, c.outstanding_balance, v_row.currency, v_row.order_id::text, 'loan:' || v_loan::text || ':drawdown'
      from public.credit_accounts c where c.credit_account_id = v_account;
    update public.orders set status = 'confirmed', payment_method = 'goshop_flex_month_end' where order_id = v_row.order_id and status = 'awaiting_payment';
    insert into public.order_events(order_id, event_type, actor_user_id, note) values (v_row.order_id, 'payment_funded', public.current_profile_id(), 'GoShop Flex cashier code redeemed');
  end if;
  return v_row;
end;
$$;

create or replace function public.record_verified_repayment(
  p_repayment_id uuid,
  p_amount numeric,
  p_currency text,
  p_provider text,
  p_provider_reference text,
  p_idempotency_key text
) returns public.repayment_transactions language plpgsql security definer set search_path = public as $$
declare
  v_repayment public.repayments;
  v_loan public.loans;
  v_account public.credit_accounts;
  v_tx public.repayment_transactions;
begin
  if auth.role() <> 'service_role' then raise exception 'Trusted payment service required'; end if;
  select * into v_tx from public.repayment_transactions where idempotency_key = p_idempotency_key;
  if found then return v_tx; end if;
  select * into v_repayment from public.repayments where repayment_id = p_repayment_id for update;
  if not found or v_repayment.status in ('succeeded','cancelled') then raise exception 'Repayment is not payable'; end if;
  if v_repayment.amount <> p_amount or v_repayment.currency <> p_currency then raise exception 'Repayment amount or currency mismatch'; end if;
  select * into v_loan from public.loans where loan_id = v_repayment.loan_id for update;
  select * into v_account from public.credit_accounts where credit_account_id = v_loan.credit_account_id for update;
  insert into public.repayment_transactions(repayment_id, provider, provider_reference, amount, currency, status, idempotency_key, settled_at)
    values (p_repayment_id, p_provider, p_provider_reference, p_amount, p_currency, 'succeeded', p_idempotency_key, now())
    on conflict (idempotency_key) do update set idempotency_key = excluded.idempotency_key returning * into v_tx;
  update public.repayments set status = 'succeeded', paid_at = now(), provider_reference = p_provider_reference where repayment_id = p_repayment_id;
  update public.loans set outstanding_amount = greatest(0, outstanding_amount - p_amount), status = case when outstanding_amount <= p_amount then 'paid' else status end where loan_id = v_loan.loan_id returning * into v_loan;
  update public.credit_accounts set outstanding_balance = greatest(0, outstanding_balance - p_amount) where credit_account_id = v_account.credit_account_id returning * into v_account;
  insert into public.credit_account_ledger(credit_account_id, repayment_id, entry_type, amount, balance_after, currency, reference, idempotency_key)
    values (v_account.credit_account_id, p_repayment_id, 'repayment', p_amount, v_account.outstanding_balance, p_currency, p_provider_reference, p_idempotency_key || ':ledger')
    on conflict (idempotency_key) do nothing;
  return v_tx;
end;
$$;
revoke all on function public.record_verified_repayment(uuid,numeric,text,text,text,text) from public, anon, authenticated;
grant execute on function public.record_verified_repayment(uuid,numeric,text,text,text,text) to service_role;

alter table public.paystack_webhook_events
  add column processing_status text not null default 'processed' check (processing_status in ('received','processed','ignored','failed')),
  add column attempt_count integer not null default 1 check (attempt_count > 0),
  add column processing_error text,
  add column payload_hash text;
create index paystack_webhook_events_reference_idx on public.paystack_webhook_events(provider_reference, received_at desc);

create table public.settlement_items (
  settlement_item_id uuid primary key default gen_random_uuid(),
  settlement_id uuid not null references public.settlements(settlement_id) on delete cascade,
  payout_id uuid not null references public.agent_payouts(payout_id),
  amount numeric(18,2) not null check (amount > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  created_at timestamptz not null default now(),
  unique (settlement_id, payout_id)
);
create index settlement_items_payout_idx on public.settlement_items(payout_id);

create table public.settlement_reconciliation_runs (
  reconciliation_run_id uuid primary key default gen_random_uuid(),
  provider text not null default 'paystack',
  period_start date not null,
  period_end date not null,
  status text not null default 'pending' check (status in ('pending','matched','differences_found','closed')),
  source_file_hash text,
  created_by_user_id uuid references public.profiles(user_id),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  check (period_end >= period_start)
);
create table public.settlement_reconciliation_items (
  reconciliation_item_id uuid primary key default gen_random_uuid(),
  reconciliation_run_id uuid not null references public.settlement_reconciliation_runs(reconciliation_run_id) on delete cascade,
  settlement_id uuid references public.settlements(settlement_id),
  provider_reference text,
  expected_amount numeric(18,2),
  actual_amount numeric(18,2),
  currency text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  status text not null check (status in ('matched','missing_from_provider','missing_from_goshop','amount_mismatch','currency_mismatch')),
  note text,
  created_at timestamptz not null default now(),
  check (num_nonnulls(expected_amount, actual_amount) >= 1)
);
create index settlement_reconciliation_items_run_idx on public.settlement_reconciliation_items(reconciliation_run_id, status);

alter table public.verification_case_events enable row level security;
alter table public.credit_eligibility_decisions enable row level security;
alter table public.credit_application_events enable row level security;
alter table public.credit_account_ledger enable row level security;
alter table public.repayment_mandate_events enable row level security;
alter table public.repayment_transactions enable row level security;
alter table public.checkout_redemptions enable row level security;
alter table public.settlement_items enable row level security;
alter table public.settlement_reconciliation_runs enable row level security;
alter table public.settlement_reconciliation_items enable row level security;
alter table public.verification_provider_checks enable row level security;

grant select on public.verification_case_events, public.verification_provider_checks, public.credit_eligibility_decisions, public.credit_application_events, public.credit_account_ledger, public.repayment_mandate_events, public.repayment_transactions, public.checkout_redemptions, public.settlement_items to authenticated;
grant all on public.verification_case_events, public.verification_provider_checks, public.credit_eligibility_decisions, public.credit_application_events, public.credit_account_ledger, public.repayment_mandate_events, public.repayment_transactions, public.checkout_redemptions, public.settlement_items, public.settlement_reconciliation_runs, public.settlement_reconciliation_items to service_role;
grant select, insert, update on public.merchant_branches to authenticated;
grant update on public.checkout_authorisations, public.repayment_mandates to authenticated;
grant select, insert, update on public.settlement_reconciliation_runs, public.settlement_reconciliation_items to authenticated;

create policy "Users read own verification history" on public.verification_case_events for select using (
  (kyc_submission_id is not null and exists (select 1 from public.kyc_submissions k where k.kyc_submission_id = verification_case_events.kyc_submission_id and k.user_id = public.current_profile_id()))
  or (employment_verification_id is not null and exists (select 1 from public.employment_verifications e where e.employment_verification_id = verification_case_events.employment_verification_id and e.user_id = public.current_profile_id()))
  or public.is_current_user_admin()
);
create policy "Users read own provider checks" on public.verification_provider_checks for select using (
  (kyc_submission_id is not null and exists (select 1 from public.kyc_submissions k where k.kyc_submission_id = verification_provider_checks.kyc_submission_id and k.user_id = public.current_profile_id()))
  or (employment_verification_id is not null and exists (select 1 from public.employment_verifications e where e.employment_verification_id = verification_provider_checks.employment_verification_id and e.user_id = public.current_profile_id()))
  or public.is_current_user_admin()
);
create policy "Users read own credit eligibility history" on public.credit_eligibility_decisions for select using (user_id = public.current_profile_id());
create policy "Users read own credit application history" on public.credit_application_events for select using (exists (select 1 from public.credit_applications a where a.credit_application_id = credit_application_events.credit_application_id and a.user_id = public.current_profile_id()) or public.is_current_user_admin());
create policy "Users read own credit ledger" on public.credit_account_ledger for select using (exists (select 1 from public.credit_accounts c where c.credit_account_id = credit_account_ledger.credit_account_id and c.user_id = public.current_profile_id()));
create policy "Users read own mandate history" on public.repayment_mandate_events for select using (exists (select 1 from public.repayment_mandates m where m.repayment_mandate_id = repayment_mandate_events.repayment_mandate_id and m.user_id = public.current_profile_id()));
create policy "Users read own repayment transactions" on public.repayment_transactions for select using (exists (select 1 from public.repayments r join public.loans l using (loan_id) join public.credit_accounts c using (credit_account_id) where r.repayment_id = repayment_transactions.repayment_id and c.user_id = public.current_profile_id()));
create policy "Household and vendor read checkout redemption" on public.checkout_redemptions for select using (
  public.current_user_is_member(household_id)
  or exists (select 1 from public.orders o join public.quotes q using (quote_id) join public.agent_profiles a using (agent_id) where o.order_id = checkout_redemptions.order_id and a.user_id = public.current_profile_id())
  or public.is_current_user_admin()
);
create policy "Parties read settlement items" on public.settlement_items for select using (
  exists (select 1 from public.settlements s where s.settlement_id = settlement_items.settlement_id and (s.agent_id in (select a.agent_id from public.agent_profiles a where a.user_id = public.current_profile_id()) or public.is_current_user_admin()))
);
create policy "Admins manage settlement reconciliation" on public.settlement_reconciliation_runs for all using (public.is_current_user_admin()) with check (public.is_current_user_admin());
create policy "Admins manage reconciliation items" on public.settlement_reconciliation_items for all using (public.is_current_user_admin()) with check (public.is_current_user_admin());
create policy "Vendors manage their branches" on public.merchant_branches for all using (exists (select 1 from public.agent_profiles a where a.agent_id = merchant_branches.agent_id and a.user_id = public.current_profile_id())) with check (exists (select 1 from public.agent_profiles a where a.agent_id = merchant_branches.agent_id and a.user_id = public.current_profile_id()));

create or replace function public.check_credit_eligibility()
returns public.credit_eligibility_decisions language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := public.current_profile_id();
  v_kyc boolean;
  v_employment boolean;
  v_account public.credit_accounts;
  v_decision text;
  v_row public.credit_eligibility_decisions;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  select exists (select 1 from public.kyc_submissions k where k.user_id = v_user and k.status = 'verified') into v_kyc;
  select exists (select 1 from public.employment_verifications e where e.user_id = v_user and e.status = 'verified') into v_employment;
  select * into v_account from public.credit_accounts c where c.user_id = v_user limit 1;
  if found and v_account.status = 'active' then v_decision := 'eligible';
  elsif v_kyc and v_employment then v_decision := 'review_required';
  else v_decision := 'verification_required'; end if;

  insert into public.credit_eligibility_decisions(user_id, decision, policy_version, expires_at, factors)
  values (v_user, v_decision, 'v1-manual-review', now() + interval '24 hours', jsonb_build_object(
    'identityVerified', v_kyc,
    'employmentVerified', v_employment,
    'creditAccountStatus', case when v_account.credit_account_id is null then 'not_open' else v_account.status end,
    'availableAmount', case when v_account.status = 'active' then greatest(0, v_account.credit_limit - v_account.outstanding_balance) else null end,
    'currency', case when v_account.credit_account_id is null then 'NGN' else v_account.currency end
  )) returning * into v_row;
  return v_row;
end;
$$;
revoke all on function public.check_credit_eligibility() from public;
grant execute on function public.check_credit_eligibility() to authenticated;
