-- DigiKarz leads table for Neon (Postgres 16). Run once: Neon Console -> SQL Editor -> paste -> Run.
-- Safe to run again (uses "if not exists").

create table if not exists public.leads (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  product         text not null check (product in ('personal','business','securities','insurance','cards','contact')),
  name            text,
  mobile          text,
  email           text,
  pincode         text,
  amount          numeric,
  business_name   text,
  pledge_type     text,
  topic           text,
  message         text,
  consent_contact boolean not null default false,
  consent_share   boolean not null default false,
  status          text not null default 'new',   -- new | journey_starting | otp_sent | journey_started | partner_error | contacted | converted | rejected
  partner         text,                          -- e.g. 'sliq'
  partner_req_id  text,                          -- SLiQ req_id, used to match SLiQ reports and payouts
  partner_error   text,
  utm             jsonb,
  page            text,
  ip              text,
  user_agent      text
);

create index if not exists leads_mobile_created_idx on public.leads (mobile, created_at desc);
create index if not exists leads_ip_created_idx     on public.leads (ip, created_at desc);
create index if not exists leads_partner_req_idx   on public.leads (partner_req_id);
create index if not exists leads_created_idx       on public.leads (created_at desc);

-- Handy views for your team (Neon SQL Editor or any Postgres tool):
create or replace view leads_today as
  select created_at, product, name, mobile, email, amount, status, partner_req_id, utm->>'utm_source' as source
  from leads where created_at >= date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'
  order by created_at desc;

create or replace view leads_to_call as
  select created_at, product, name, mobile, email, amount, status
  from leads where status in ('new', 'partner_error', 'otp_sent') and product <> 'contact'
  order by created_at desc;

-- Added for OTP on our own Apply page (safe to run again).
alter table public.leads add column if not exists mobile_verified boolean not null default false;

create table if not exists public.otp_events (
  id         bigserial primary key,
  created_at timestamptz not null default now(),
  event      text not null,          -- send | verify_fail
  mobile     text,
  ip         text
);
create index if not exists otp_events_mobile_idx on public.otp_events (mobile, created_at desc);
create index if not exists otp_events_ip_idx     on public.otp_events (ip, created_at desc);
