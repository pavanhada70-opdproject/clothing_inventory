-- Old udhaar: credit a customer already owed before the shop started using this software (no bill for it).
-- Run once in the Supabase SQL editor of project "clothing-inventory". Safe to run again.
create table if not exists public.udhaar_old (
  id bigint generated always as identity primary key,
  customer_id bigint not null references public.customers(id),
  amount numeric(10,2) not null check (amount > 0),
  given_on date not null default current_date,
  note text,
  by_email text default lower(auth.jwt()->>'email'),
  created_at timestamptz not null default now()
);
create index if not exists udhaar_old_customer_idx on public.udhaar_old(customer_id);

alter table public.udhaar_old enable row level security;
-- Staff can see and add old udhaar; only the owner can delete a wrong entry.
drop policy if exists udhaar_old_select on public.udhaar_old;
drop policy if exists udhaar_old_insert on public.udhaar_old;
drop policy if exists udhaar_old_delete on public.udhaar_old;
create policy udhaar_old_select on public.udhaar_old for select to authenticated using ((select public.is_staff()));
create policy udhaar_old_insert on public.udhaar_old for insert to authenticated with check ((select public.is_staff()));
create policy udhaar_old_delete on public.udhaar_old for delete to authenticated using ((select public.is_owner()));

-- Balances now count old udhaar too (same columns as before)
create or replace view public.customer_balances with (security_invoker = true) as
select c.id, c.name, c.phone,
  coalesce((select sum(s.udhaar) from public.sales s where s.customer_id = c.id), 0)
    + coalesce((select sum(o.amount) from public.udhaar_old o where o.customer_id = c.id), 0) as udhaar_given,
  coalesce((select sum(p.amount) from public.udhaar_payments p where p.customer_id = c.id), 0) as udhaar_paid,
  (select count(*) from public.sales s where s.customer_id = c.id) as bills,
  (select max(s.created_at) from public.sales s where s.customer_id = c.id) as last_visit
from public.customers c;

-- Check: should list the new table
select table_name from information_schema.tables where table_schema = 'public' and table_name = 'udhaar_old';
