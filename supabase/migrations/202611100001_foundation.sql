-- Foundation only. Apply to a dedicated staging Supabase project before integration.
create extension if not exists pgcrypto;
create type public.app_role as enum ('owner','editor','publisher','sales','coordinator','field','finance','customer');
create table public.profiles (id uuid primary key references auth.users(id), display_name text not null, role public.app_role not null default 'customer');
create function public.has_role(allowed public.app_role[]) returns boolean language sql stable security definer set search_path = public as $$ select exists(select 1 from public.profiles where id=auth.uid() and role=any(allowed)) $$;
create table public.packages(id uuid primary key default gen_random_uuid(),slug text unique not null,title text not null,region text not null, state text not null default 'draft' check(state in ('draft','review','published','archived')),price_minor bigint check(price_minor>=0),currency text not null default 'INR' check(currency ~ '^[A-Z]{3}$'));
create table public.enquiries(id uuid primary key default gen_random_uuid(),request_key uuid unique not null,customer_id uuid references auth.users(id),name text not null,email text not null,phone text,interest text not null,message text not null,channel text not null default 'website',customer_timezone text not null default 'Asia/Kolkata',owner_id uuid not null references public.profiles(id),next_action text not null,status text not null default 'new' check(status in ('new','contacted','quoted','won','closed')),created_at timestamptz not null default now());
create table public.departures(id uuid primary key default gen_random_uuid(),package_id uuid not null references public.packages(id),coordinator_id uuid references public.profiles(id),starts_at timestamptz not null,capacity integer not null check(capacity>0),verified_supply boolean not null default false);
create table public.quotes(id uuid primary key default gen_random_uuid(),enquiry_id uuid not null references public.enquiries(id),version integer not null check(version>0),value_minor bigint not null check(value_minor>=0),currency text not null default 'INR',expires_at timestamptz not null,accepted_at timestamptz,unique(enquiry_id,version));
create table public.bookings(id uuid primary key default gen_random_uuid(),quote_id uuid unique not null references public.quotes(id),customer_id uuid not null references auth.users(id),departure_id uuid not null references public.departures(id),seats integer not null check(seats>0),status text not null check(status in ('hold','confirmed','cancelled')),hold_expires_at timestamptz,created_at timestamptz not null default now(),check(status<>'hold' or hold_expires_at is not null));
create table public.event_projects(id uuid primary key default gen_random_uuid(),quote_id uuid unique references public.quotes(id),name text not null,owner_id uuid not null references public.profiles(id),customer_id uuid references auth.users(id),starts_at timestamptz,approved_scope text,budget_minor bigint check(budget_minor>=0),currency text not null default 'INR');
create table public.project_assignments(project_id uuid references public.event_projects(id),staff_id uuid references public.profiles(id),primary key(project_id,staff_id));
create table public.financial_entries(id uuid primary key default gen_random_uuid(),booking_id uuid references public.bookings(id),project_id uuid references public.event_projects(id),kind text not null check(kind in ('collection','refund','supplier_commitment','cost','settlement','adjustment')),amount_minor bigint not null,currency text not null check(currency ~ '^[A-Z]{3}$'),requested_by uuid not null references public.profiles(id),approved_by uuid references public.profiles(id),provider_event_id text unique,created_at timestamptz not null default now(),check(kind not in ('refund','adjustment') or (approved_by is not null and approved_by<>requested_by)));
create table public.audit_log(id bigint generated always as identity primary key,actor_id uuid references auth.users(id),action text not null,record_id uuid not null,created_at timestamptz not null default now());
-- Capacity check serializes all booking changes for the same departure.
create function public.guard_capacity() returns trigger language plpgsql security definer set search_path=public as $$
declare max_seats integer; used_seats bigint;
begin
 if tg_op='UPDATE' and new.departure_id<>old.departure_id then raise exception 'Move bookings through cancellation and a new reservation'; end if;
 select capacity into max_seats from public.departures where id=new.departure_id for update;
 if new.status='confirmed' or (new.status='hold' and new.hold_expires_at>now()) then
 select coalesce(sum(seats),0) into used_seats from public.bookings where departure_id=new.departure_id and id<>new.id and (status='confirmed' or (status='hold' and hold_expires_at>now()));
 if used_seats+new.seats>max_seats then raise exception 'Insufficient departure capacity'; end if;
 end if;
 return new;
end $$;
create trigger booking_capacity before insert or update on public.bookings for each row execute function public.guard_capacity();
-- Explicit grants and RLS: no public customer writes, no browser service credential.
alter table public.profiles enable row level security;
alter table public.packages enable row level security;
alter table public.enquiries enable row level security;
alter table public.departures enable row level security;
alter table public.quotes enable row level security;
alter table public.bookings enable row level security;
alter table public.event_projects enable row level security;
alter table public.project_assignments enable row level security;
alter table public.financial_entries enable row level security;
alter table public.audit_log enable row level security;
create policy own_profile on public.profiles for select to authenticated using(id=auth.uid() or public.has_role(array['owner']::public.app_role[]));
create policy public_packages on public.packages for select using(state='published' or public.has_role(array['owner','editor','publisher']::public.app_role[]));
create policy assigned_enquiries on public.enquiries for select to authenticated using(owner_id=auth.uid() or customer_id=auth.uid() or public.has_role(array['owner']::public.app_role[]));
create policy assigned_departures on public.departures for select to authenticated using(coordinator_id=auth.uid() or public.has_role(array['owner']::public.app_role[]));
create policy own_quotes on public.quotes for select to authenticated using(exists(select 1 from public.enquiries e where e.id=enquiry_id));
create policy own_bookings on public.bookings for select to authenticated using(customer_id=auth.uid() or public.has_role(array['owner']::public.app_role[]) or exists(select 1 from public.departures d where d.id=departure_id and d.coordinator_id=auth.uid()));
create policy own_assignments on public.project_assignments for select to authenticated using(staff_id=auth.uid() or public.has_role(array['owner']::public.app_role[]));
create policy assigned_projects on public.event_projects for select to authenticated using(owner_id=auth.uid() or customer_id=auth.uid() or public.has_role(array['owner']::public.app_role[]) or exists(select 1 from public.project_assignments a where a.project_id=id and a.staff_id=auth.uid()));
create policy finance_read on public.financial_entries for select to authenticated using(public.has_role(array['owner','finance']::public.app_role[]));
create policy audit_owner_read on public.audit_log for select to authenticated using(public.has_role(array['owner']::public.app_role[]));
-- All mutations intentionally denied to browser roles pending audited server workflows.
