-- Bus Operator Platform v2 — Supabase/Postgres schema
-- Run this once in Supabase SQL Editor. Then create Auth users and matching profile rows.
create extension if not exists pgcrypto;

create type public.staff_role as enum ('admin','controller','driver','inspector');
create type public.duty_status as enum ('planned','active','completed','cancelled');
create type public.ticket_status as enum ('issued','void','refunded');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  employee_number text not null unique,
  role public.staff_role not null default 'driver',
  depot text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.vehicles (
  id uuid primary key default gen_random_uuid(), fleet_number text not null unique, registration text not null,
  vehicle_type text, depot text, capacity integer, external_id text, active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.routes (
  id uuid primary key default gen_random_uuid(), route_number text not null, origin text, destination text, description text,
  external_id text, stops jsonb not null default '[]'::jsonb, active boolean not null default true,
  created_at timestamptz not null default now(), unique(route_number, description)
);
create table public.duties (
  id uuid primary key default gen_random_uuid(), duty_code text not null, service_date date not null,
  route_id uuid references public.routes(id), vehicle_id uuid references public.vehicles(id), driver_id uuid references public.profiles(id),
  start_time time, end_time time, actual_start timestamptz, actual_end timestamptz,
  status public.duty_status not null default 'planned', source text not null default 'internal', created_at timestamptz not null default now(),
  unique(duty_code, service_date)
);
create table public.fares (
  id uuid primary key default gen_random_uuid(), name text not null, price_pence integer not null check(price_pence >= 0),
  payment_methods text[] not null default array['cash','card'], active boolean not null default true, created_at timestamptz not null default now()
);
create table public.tickets (
  id uuid primary key default gen_random_uuid(), ticket_number text not null unique, duty_id uuid references public.duties(id),
  route_id uuid references public.routes(id), vehicle_id uuid references public.vehicles(id), driver_id uuid references public.profiles(id),
  fare_id uuid references public.fares(id), product_name text not null, amount_pence integer not null check(amount_pence >= 0),
  payment_method text not null, issued_at timestamptz not null default now(), boarding_stop text,
  latitude double precision, longitude double precision, status public.ticket_status not null default 'issued', validity_note text
);
create table public.vehicle_positions (
  id uuid primary key default gen_random_uuid(), duty_id uuid references public.duties(id), vehicle_id uuid references public.vehicles(id),
  driver_id uuid references public.profiles(id), latitude double precision not null, longitude double precision not null,
  accuracy double precision, speed double precision, heading double precision, recorded_at timestamptz not null default now()
);
create index vehicle_positions_vehicle_time_idx on public.vehicle_positions(vehicle_id, recorded_at desc);
create table public.messages (
  id uuid primary key default gen_random_uuid(), subject text not null, body text not null, audience text not null default 'all',
  priority text not null default 'normal', created_by uuid references public.profiles(id), created_at timestamptz not null default now()
);
create table public.message_receipts (
  id uuid primary key default gen_random_uuid(), message_id uuid references public.messages(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete cascade, acknowledged_at timestamptz not null default now(), unique(message_id, profile_id)
);
create table public.vehicle_checks (
  id uuid primary key default gen_random_uuid(), duty_id uuid references public.duties(id), vehicle_id uuid references public.vehicles(id),
  driver_id uuid references public.profiles(id), answers jsonb not null default '{}'::jsonb, notes text, submitted_at timestamptz not null default now()
);
create table public.defects (
  id uuid primary key default gen_random_uuid(), vehicle_id uuid references public.vehicles(id), duty_id uuid references public.duties(id),
  reported_by uuid references public.profiles(id), category text not null, severity text not null, description text not null,
  status text not null default 'open', created_at timestamptz not null default now(), resolved_at timestamptz
);
create table public.settings (id text primary key, value jsonb not null);
create table public.audit_log (
  id bigint generated always as identity primary key, actor_id uuid references public.profiles(id), action text not null,
  entity text not null, entity_id text, payload jsonb, created_at timestamptz not null default now()
);

create or replace function public.current_staff_role() returns public.staff_role language sql stable security definer set search_path=public as $$
  select role from public.profiles where id = auth.uid() and active = true
$$;
revoke all on function public.current_staff_role() from public;
grant execute on function public.current_staff_role() to authenticated;

alter table public.profiles enable row level security;
alter table public.vehicles enable row level security;
alter table public.routes enable row level security;
alter table public.duties enable row level security;
alter table public.fares enable row level security;
alter table public.tickets enable row level security;
alter table public.vehicle_positions enable row level security;
alter table public.messages enable row level security;
alter table public.message_receipts enable row level security;
alter table public.vehicle_checks enable row level security;
alter table public.defects enable row level security;
alter table public.settings enable row level security;
alter table public.audit_log enable row level security;

create policy profiles_read on public.profiles for select to authenticated using (id = auth.uid() or public.current_staff_role() in ('admin','controller'));
create policy profiles_admin_write on public.profiles for all to authenticated using (public.current_staff_role()='admin') with check (public.current_staff_role()='admin');
create policy common_reference_read_vehicles on public.vehicles for select to authenticated using (true);
create policy common_reference_read_routes on public.routes for select to authenticated using (true);
create policy common_reference_read_fares on public.fares for select to authenticated using (true);
create policy management_write_vehicles on public.vehicles for all to authenticated using (public.current_staff_role() in ('admin','controller')) with check (public.current_staff_role() in ('admin','controller'));
create policy management_write_routes on public.routes for all to authenticated using (public.current_staff_role() in ('admin','controller')) with check (public.current_staff_role() in ('admin','controller'));
create policy management_write_fares on public.fares for all to authenticated using (public.current_staff_role()='admin') with check (public.current_staff_role()='admin');
create policy duties_read on public.duties for select to authenticated using (driver_id=auth.uid() or public.current_staff_role() in ('admin','controller','inspector'));
create policy duties_management_insert on public.duties for insert to authenticated with check (public.current_staff_role() in ('admin','controller'));
create policy duties_update on public.duties for update to authenticated using (driver_id=auth.uid() or public.current_staff_role() in ('admin','controller')) with check (driver_id=auth.uid() or public.current_staff_role() in ('admin','controller'));
create policy duties_delete on public.duties for delete to authenticated using (public.current_staff_role() in ('admin','controller'));
create policy tickets_insert_driver on public.tickets for insert to authenticated with check (driver_id=auth.uid());
create policy tickets_read on public.tickets for select to authenticated using (driver_id=auth.uid() or public.current_staff_role() in ('admin','controller','inspector'));
create policy tickets_management_update on public.tickets for update to authenticated using (public.current_staff_role() in ('admin','controller')) with check (public.current_staff_role() in ('admin','controller'));
create policy positions_insert_driver on public.vehicle_positions for insert to authenticated with check (driver_id=auth.uid());
create policy positions_read_management on public.vehicle_positions for select to authenticated using (driver_id=auth.uid() or public.current_staff_role() in ('admin','controller','inspector'));
create policy messages_read on public.messages for select to authenticated using (audience='all' or audience=public.current_staff_role()::text or audience=public.current_staff_role()::text || 's' or public.current_staff_role() in ('admin','controller'));
create policy messages_write on public.messages for insert to authenticated with check (public.current_staff_role() in ('admin','controller'));
create policy receipts_own on public.message_receipts for all to authenticated using (profile_id=auth.uid()) with check (profile_id=auth.uid());
create policy checks_insert on public.vehicle_checks for insert to authenticated with check (driver_id=auth.uid());
create policy checks_read on public.vehicle_checks for select to authenticated using (driver_id=auth.uid() or public.current_staff_role() in ('admin','controller'));
create policy defects_insert on public.defects for insert to authenticated with check (reported_by=auth.uid());
create policy defects_read on public.defects for select to authenticated using (reported_by=auth.uid() or public.current_staff_role() in ('admin','controller'));
create policy defects_update on public.defects for update to authenticated using (public.current_staff_role() in ('admin','controller')) with check (public.current_staff_role() in ('admin','controller'));
create policy settings_read on public.settings for select to authenticated using (public.current_staff_role() in ('admin','controller'));
create policy settings_admin_write on public.settings for all to authenticated using (public.current_staff_role()='admin') with check (public.current_staff_role()='admin');
create policy audit_admin_read on public.audit_log for select to authenticated using (public.current_staff_role()='admin');

insert into public.settings(id,value) values
('position_interval_seconds','20'::jsonb),('retention_days','90'::jsonb),('printer_mode','"browser"'::jsonb),('ticket_footer','"Thank you for travelling with us."'::jsonb),('operational_mode','"training"'::jsonb),('authorisation_confirmed','false'::jsonb)
on conflict (id) do nothing;
