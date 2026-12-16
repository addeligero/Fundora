-- Run once in the SQL Editor of a new Supabase project.
-- All currency amounts are integer Philippine centavos (100 = PHP 1.00).
begin;

create schema fundora_private;
revoke all on schema fundora_private from public, anon, authenticated;
grant usage on schema fundora_private to authenticated, service_role;

create table fundora_private.administrators (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create function fundora_private.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from fundora_private.administrators where user_id = (select auth.uid())
  );
$$;

create function fundora_private.today()
returns date
language sql stable set search_path = ''
as $$
  select (current_timestamp at time zone 'Asia/Manila')::date;
$$;

create table public.collectors (
  id text primary key default ('C-' || upper(gen_random_uuid()::text)),
  user_id uuid unique references auth.users(id) on delete set null,
  name text not null check (btrim(name) <> '')
);

create table public.borrowers (
  id text primary key default ('B-' || upper(gen_random_uuid()::text)),
  user_id uuid references auth.users(id) on delete set null,
  name text not null check (btrim(name) <> ''),
  phone text not null check (btrim(phone) <> ''),
  email text not null default '',
  address text not null check (btrim(address) <> ''),
  gcash_number text not null default '',
  principal bigint not null check (principal between 1 and 9007199254740991),
  disbursed_on date not null,
  schedule text not null check (schedule in ('daily', 'weekly', 'monthly')),
  months integer not null check (months between 1 and 60),
  collector_id text not null references public.collectors(id),
  agreement text not null default ''
);

create table public.installments (
  id text primary key,
  borrower_id text not null references public.borrowers(id),
  period integer not null check (period > 0),
  due date not null,
  principal bigint not null check (principal >= 0),
  interest bigint not null check (interest >= 0),
  amount bigint generated always as (principal + interest) stored,
  paid bigint not null default 0 check (paid between 0 and principal + interest),
  remaining bigint generated always as (principal + interest - paid) stored,
  balance bigint not null check (balance >= 0),
  unique (borrower_id, period),
  unique (borrower_id, id)
);

create table fundora_private.gcash_references (
  reference text primary key check (reference ~ '^[A-Z0-9-]{6,40}$')
);

create table public.payments (
  id text primary key default ('RC-' || upper(gen_random_uuid()::text)),
  borrower_id text not null,
  installment_id text not null,
  amount bigint not null check (amount > 0),
  date date not null,
  method text not null check (method in ('cash', 'gcash')),
  reference text unique references fundora_private.gcash_references(reference),
  recorded_by text not null,
  recorded_by_user uuid references auth.users(id) on delete set null,
  foreign key (borrower_id, installment_id) references public.installments(borrower_id, id),
  check ((method = 'gcash') = (reference is not null))
);

create table public.payment_reports (
  id uuid primary key default gen_random_uuid(),
  borrower_id text not null,
  installment_id text not null,
  amount bigint not null check (amount > 0),
  reference text not null check (reference ~ '^[A-Z0-9-]{6,40}$'),
  submitted date not null default fundora_private.today(),
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Rejected')),
  approved_amount bigint,
  note text,
  payment_id text unique references public.payments(id),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  foreign key (borrower_id, installment_id) references public.installments(borrower_id, id),
  check (
    (status = 'Pending' and approved_amount is null and note is null and payment_id is null
      and reviewed_at is null)
    or (status = 'Approved' and approved_amount is not null and approved_amount between 1 and amount
      and note is null and payment_id is not null and reviewed_at is not null)
    or (status = 'Rejected' and approved_amount is null and note is not null and btrim(note) <> ''
      and payment_id is null and reviewed_at is not null)
  )
);

create table public.investors (
  id text primary key default gen_random_uuid()::text,
  name text not null check (btrim(name) <> ''),
  amount bigint not null check (amount between 1 and 9007199254740991),
  share numeric not null check (share between 0 and 5),
  joined date not null default fundora_private.today(),
  active boolean not null default true
);

create unique index payment_reports_one_pending
  on public.payment_reports(installment_id) where status = 'Pending';
create index payment_reports_borrower_idx on public.payment_reports(borrower_id);
create index payments_borrower_installment_idx on public.payments(borrower_id, installment_id);
create index borrowers_user_idx on public.borrowers(user_id);
create index borrowers_collector_idx on public.borrowers(collector_id);

create function fundora_private.prepare_borrower()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if not isfinite(new.disbursed_on) or new.disbursed_on > fundora_private.today() then
    raise exception 'Enter a valid disbursement date on or before today.';
  end if;
  new.name := btrim(new.name);
  if btrim(new.agreement) = '' then
    new.agreement := format(
      '%s agrees to repay PHP %s over %s months in %s installments. Interest is calculated at 10%% each month on the diminishing principal balance. Payments are due on the dates in the payment schedule. GCash payments are subject to verification.',
      new.name, to_char(new.principal::numeric / 100, 'FM999999999999990.00'),
      new.months, new.schedule
    );
  end if;
  return new;
end;
$$;

create function fundora_private.create_installments()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  frequency integer := case new.schedule when 'daily' then 30 when 'weekly' then 4 else 1 end;
  monthly_payment bigint := round(new.principal * 0.10 / (1 - power(1.10, -new.months)));
  principal_left bigint := new.principal;
  month_interest bigint;
  month_principal bigint;
  principal_through bigint;
  installment_period integer;
  due_date date;
begin
  for month_number in 1..new.months loop
    month_interest := round(principal_left * 0.10);
    month_principal := case when month_number = new.months then principal_left
      else least(principal_left, greatest(0, monthly_payment - month_interest)) end;

    for part in 1..frequency loop
      installment_period := (month_number - 1) * frequency + part;
      due_date := case new.schedule
        when 'monthly' then (new.disbursed_on + make_interval(months => installment_period))::date
        when 'weekly' then new.disbursed_on + 7 * installment_period
        else new.disbursed_on + installment_period
      end;
      principal_through := round(month_principal::numeric * part / frequency);
      insert into public.installments (id, borrower_id, period, due, principal, interest, balance)
      values (
        new.id || '-' || installment_period, new.id, installment_period, due_date,
        principal_through - round(month_principal::numeric * (part - 1) / frequency),
        round(month_interest::numeric * part / frequency)
          - round(month_interest::numeric * (part - 1) / frequency),
        principal_left - principal_through
      );
    end loop;
    principal_left := principal_left - month_principal;
  end loop;
  return new;
end;
$$;

create trigger prepare_borrower before insert on public.borrowers
  for each row execute function fundora_private.prepare_borrower();
create trigger create_installments after insert on public.borrowers
  for each row execute function fundora_private.create_installments();

create function fundora_private.post_payment(
  p_installment_id text, p_amount bigint, p_date date, p_method text,
  p_reference text, p_recorded_by text, p_report_id uuid
)
returns text
language plpgsql set search_path = ''
as $$
declare
  borrower_id text;
  receipt_id text := 'RC-' || upper(gen_random_uuid()::text);
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Enter a positive payment amount.';
  end if;

  update public.installments i
  set paid = i.paid + p_amount
  from public.borrowers b
  where i.id = p_installment_id and b.id = i.borrower_id
    and p_amount <= i.remaining
    and p_date between b.disbursed_on and fundora_private.today()
  returning i.borrower_id into borrower_id;
  if not found then
    raise exception 'Check the installment balance and payment date.';
  end if;

  if p_report_id is not null then
    receipt_id := 'GC-' || p_report_id::text;
  elsif p_method = 'gcash' then
    insert into fundora_private.gcash_references(reference) values (p_reference)
    on conflict do nothing;
    if not found then
      raise exception 'This GCash reference has already been submitted or recorded.';
    end if;
  end if;

  insert into public.payments
    (id, borrower_id, installment_id, amount, date, method, reference, recorded_by, recorded_by_user)
  values
    (receipt_id, borrower_id, p_installment_id, p_amount, p_date, p_method, p_reference,
     p_recorded_by, auth.uid());
  return receipt_id;
end;
$$;

create function public.record_payment(
  p_installment_id text, p_amount bigint, p_date date, p_method text, p_reference text default null
)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  collector_id text;
  actor text;
  receipt_reference text;
begin
  if fundora_private.is_admin() then
    actor := 'Administrator';
  else
    select c.id into collector_id
    from public.installments i
    join public.borrowers b on b.id = i.borrower_id
    join public.collectors c on c.id = b.collector_id
    where i.id = p_installment_id and c.user_id = (select auth.uid())
    for share of b, c;
    if not found then
      raise exception 'You can only record payments on your assigned accounts.' using errcode = '42501';
    end if;
    actor := collector_id;
  end if;
  if p_method is null or p_method not in ('cash', 'gcash') then
    raise exception 'Select cash or GCash.';
  end if;
  if p_method = 'gcash' then
    receipt_reference := upper(btrim(p_reference));
    if receipt_reference is null or receipt_reference !~ '^[A-Z0-9-]{6,40}$' then
      raise exception 'Enter a valid GCash receipt reference.';
    end if;
  end if;
  return fundora_private.post_payment(
    p_installment_id, p_amount, p_date, p_method, receipt_reference, actor, null
  );
end;
$$;

create function public.submit_payment_report(p_installment_id text, p_amount bigint, p_reference text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  installment public.installments%rowtype;
  receipt_reference text := upper(btrim(p_reference));
  report_id uuid;
begin
  select i.* into installment
  from public.installments i
  join public.borrowers b on b.id = i.borrower_id
  where i.id = p_installment_id and b.user_id = (select auth.uid())
  for update of i for share of b;
  if not found then
    raise exception 'You can only report payments on your own installments.' using errcode = '42501';
  end if;
  if p_amount is null or p_amount <= 0 or p_amount > installment.remaining then
    raise exception 'Enter a positive amount up to the remaining installment balance.';
  end if;
  if receipt_reference is null or receipt_reference !~ '^[A-Z0-9-]{6,40}$' then
    raise exception 'Enter a valid GCash receipt reference.';
  end if;
  if exists (
    select 1 from public.payment_reports where installment_id = installment.id and status = 'Pending'
  ) then
    raise exception 'This installment already has a report awaiting review.';
  end if;
  insert into fundora_private.gcash_references(reference) values (receipt_reference)
  on conflict do nothing;
  if not found then
    raise exception 'This GCash reference has already been submitted or recorded.';
  end if;
  insert into public.payment_reports (borrower_id, installment_id, amount, reference)
  values (installment.borrower_id, installment.id, p_amount, receipt_reference)
  returning id into report_id;
  return report_id;
end;
$$;

create function public.review_payment_report(
  p_report_id uuid, p_approved_amount bigint default null, p_rejection_note text default null
)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  report public.payment_reports%rowtype;
  receipt_id text;
begin
  if not fundora_private.is_admin() then
    raise exception 'Only an administrator can review reports.' using errcode = '42501';
  end if;
  select * into report from public.payment_reports
  where id = p_report_id and status = 'Pending' for update;
  if not found then
    raise exception 'This report is missing or has already been reviewed.';
  end if;
  if (p_approved_amount is null) = (p_rejection_note is null) then
    raise exception 'Provide either an approved amount or a reason for declining the report.';
  end if;

  if p_rejection_note is not null then
    if btrim(p_rejection_note) = '' then
      raise exception 'Enter a reason for declining the report.';
    end if;
    update public.payment_reports
    set status = 'Rejected', note = btrim(p_rejection_note),
        reviewed_at = now(), reviewed_by = auth.uid()
    where id = report.id;
    delete from fundora_private.gcash_references where reference = report.reference;
    return null;
  end if;

  if p_approved_amount <= 0 or p_approved_amount > report.amount then
    raise exception 'The approved amount must be positive and cannot exceed the reported amount.';
  end if;
  receipt_id := fundora_private.post_payment(
    report.installment_id, p_approved_amount, report.submitted, 'gcash', report.reference,
    'Administrator', report.id
  );
  update public.payment_reports
  set status = 'Approved', approved_amount = p_approved_amount, payment_id = receipt_id,
      reviewed_at = now(), reviewed_by = auth.uid()
  where id = report.id;
  return receipt_id;
end;
$$;

alter table fundora_private.administrators enable row level security;
alter table fundora_private.gcash_references enable row level security;
alter table public.collectors enable row level security;
alter table public.borrowers enable row level security;
alter table public.installments enable row level security;
alter table public.payments enable row level security;
alter table public.payment_reports enable row level security;
alter table public.investors enable row level security;

create policy collectors_read on public.collectors for select to authenticated
  using ((select fundora_private.is_admin()) or user_id = (select auth.uid()));
create policy collectors_insert on public.collectors for insert to authenticated
  with check ((select fundora_private.is_admin()));

-- Borrowers see their own loans. Collectors see only loans assigned to them.
create policy borrowers_read on public.borrowers for select to authenticated
  using (
    (select fundora_private.is_admin()) or user_id = (select auth.uid()) or exists (
      select 1 from public.collectors c
      where c.id = borrowers.collector_id and c.user_id = (select auth.uid())
    )
  );
create policy borrowers_insert on public.borrowers for insert to authenticated
  with check ((select fundora_private.is_admin()));
create policy installments_read on public.installments for select to authenticated
  using (exists (select 1 from public.borrowers b where b.id = installments.borrower_id));
create policy payments_read on public.payments for select to authenticated
  using (exists (select 1 from public.borrowers b where b.id = payments.borrower_id));
create policy reports_read on public.payment_reports for select to authenticated
  using (
    (select fundora_private.is_admin()) or exists (
      select 1 from public.borrowers b
      where b.id = payment_reports.borrower_id and b.user_id = (select auth.uid())
    )
  );
create policy investors_read on public.investors for select to authenticated
  using ((select fundora_private.is_admin()));
create policy investors_insert on public.investors for insert to authenticated
  with check ((select fundora_private.is_admin()));
create policy investors_update on public.investors for update to authenticated
  using ((select fundora_private.is_admin()))
  with check ((select fundora_private.is_admin()));

revoke all on public.collectors, public.borrowers, public.installments, public.payments,
  public.payment_reports, public.investors from public, anon, authenticated;
grant select on public.collectors, public.borrowers, public.installments, public.payments,
  public.payment_reports, public.investors to authenticated;
grant select on public.collectors, public.borrowers, public.installments, public.payments,
  public.payment_reports, public.investors to service_role;
grant insert on public.collectors, public.borrowers, public.investors to service_role;
grant update (user_id, name) on public.collectors to service_role;
grant update (user_id, collector_id) on public.borrowers to service_role;
grant update on public.investors to service_role;
grant insert on public.collectors, public.borrowers, public.investors to authenticated;
grant update (share) on public.investors to authenticated;

revoke execute on all functions in schema fundora_private from public, anon, authenticated;
grant execute on function fundora_private.is_admin(), fundora_private.today()
  to authenticated, service_role;
revoke execute on function public.record_payment(text, bigint, date, text, text),
  public.submit_payment_report(text, bigint, text), public.review_payment_report(uuid, bigint, text)
  from public, anon, authenticated, service_role;
grant execute on function public.record_payment(text, bigint, date, text, text),
  public.submit_payment_report(text, bigint, text), public.review_payment_report(uuid, bigint, text)
  to authenticated;

commit;

-- To bootstrap the first administrator, create the user in Authentication > Users.
-- Paste the user's UUID below, uncomment the two lines, and run them separately.
-- insert into fundora_private.administrators (user_id)
-- values ('PASTE-AUTH-USER-UUID-HERE') on conflict do nothing;
