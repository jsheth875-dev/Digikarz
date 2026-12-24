-- DigiKarz database for Neon (Postgres 16): website, admin portal and partner portal.
-- Run in Neon Console -> SQL Editor -> paste everything -> Run. Safe to run again.
-- Then add your first admin with the line at the very bottom of this file.

create extension if not exists pgcrypto;

-- Keep the old (December 14) leads table, if present, under a new name.
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'leads')
     and not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'leads' and column_name = 'ref') then
    drop view if exists public.leads_today;
    drop view if exists public.leads_to_call;
    alter table public.leads rename to leads_v1;
  end if;
end $$;

-- Every table has an "extra" jsonb column: any field the website sends that has no column of its own is kept there.

create table if not exists team (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  name          text not null,
  email         text not null unique,
  phone         text,
  role          text not null default 'agent' check (role in ('admin','manager','agent','partner')),
  active        boolean not null default true,
  partner_id    uuid,
  password_hash text,
  reset_hash    text,
  reset_expires timestamptz,
  last_login_at timestamptz,
  extra         jsonb not null default '{}'
);

create table if not exists partners (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  name          text not null,
  firm_name     text,
  kind          text default 'connector',
  mobile        text,
  email         text,
  city          text,
  pan           text,
  gstin         text,
  bank_name     text,
  bank_account  text,
  ifsc          text,
  payout_pct    numeric default 0,
  status        text default 'pending',
  notes         text,
  extra         jsonb not null default '{}'
);

create table if not exists leads (
  id                uuid primary key default gen_random_uuid(),
  ref               text not null unique,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  product           text not null default 'other',
  source            text,
  name              text,
  mobile            text,
  email             text,
  city              text,
  pincode           text,
  emp_type          text,
  employer          text,
  business_name     text,
  income            numeric,
  amount            numeric,
  purpose           text,
  message           text,
  card_id           text,
  card_name         text,
  status            text not null default 'new',
  assigned_to       uuid,
  follow_up         text,
  lender            text,
  sanctioned_amount numeric,
  disbursed_amount  numeric,
  disbursed_on      date,
  partner_id        uuid,
  consent_comms     boolean not null default false,
  closed_at         timestamptz,
  mobile_verified   boolean not null default false,
  sliq_req_id       text,
  sliq_status       text,
  utm               jsonb,
  page              text,
  ip                text,
  user_agent        text,
  erased_at         timestamptz,
  extra             jsonb not null default '{}'
);
create index if not exists leads_created_idx on leads (created_at desc);
create index if not exists leads_mobile_idx on leads (mobile, created_at desc);
create index if not exists leads_ip_idx on leads (ip, created_at desc);
create index if not exists leads_partner_idx on leads (partner_id);

create table if not exists lead_activity (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  lead_id    uuid references leads(id) on delete cascade,
  kind       text,
  text       text,
  actor      text,
  extra      jsonb not null default '{}'
);
create index if not exists lead_activity_lead_idx on lead_activity (lead_id, created_at desc);

create table if not exists lead_documents (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  lead_id       uuid references leads(id) on delete cascade,
  doc_type      text,
  file_name     text,
  storage_path  text,
  mime          text,
  size_bytes    bigint,
  uploaded_via  text,
  uploaded_by   text,
  status        text not null default 'uploaded',
  reject_reason text,
  reviewed_by   text,
  reviewed_at   timestamptz,
  extra         jsonb not null default '{}'
);
create index if not exists lead_documents_lead_idx on lead_documents (lead_id);

-- File contents for documents (stored in pieces of up to 3 MB).
create table if not exists stored_files (
  path       text primary key,
  created_at timestamptz not null default now(),
  mime       text,
  size_bytes bigint,
  parts      int not null default 0,
  complete   boolean not null default false
);
create table if not exists stored_file_parts (
  path  text references stored_files(path) on delete cascade,
  part  int not null,
  data  bytea not null,
  primary key (path, part)
);

create table if not exists upload_links (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  lead_id    uuid references leads(id) on delete cascade,
  token      text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_by text,
  used_count int not null default 0,
  extra      jsonb not null default '{}'
);

create table if not exists tasks (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  title       text not null,
  notes       text,
  assigned_to uuid,
  lead_id     uuid references leads(id) on delete set null,
  due_at      timestamptz,
  priority    text default 'normal',
  status      text not null default 'open',
  done_at     timestamptz,
  done_by     text,
  created_by  uuid,
  extra       jsonb not null default '{}'
);

create table if not exists app_settings (
  key        text primary key,
  value      jsonb,
  updated_at timestamptz not null default now(),
  extra      jsonb not null default '{}'
);

create table if not exists product_settings (
  id         text primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  extra      jsonb not null default '{}'
);

create table if not exists notifications (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id    uuid,             -- empty = for all admins and managers
  kind       text,
  title      text,
  body       text,
  lead_id    uuid references leads(id) on delete cascade,
  read_at    timestamptz,
  extra      jsonb not null default '{}'
);

create table if not exists outbound_messages (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  lead_id    uuid references leads(id) on delete cascade,
  event      text,
  to_mobile  text,
  to_email   text,
  body       text,
  status     text not null default 'pending',
  channel    text,
  sent_at    timestamptz,
  sent_by    text,
  error      text,
  extra      jsonb not null default '{}'
);

create table if not exists lenders (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name       text not null unique,
  kind       text default 'bank',
  active     boolean not null default true,
  extra      jsonb not null default '{}'
);

create table if not exists payout_rules (
  id          uuid primary key default gen_random_uuid(),
  lender_id   uuid not null,
  product     text not null,
  rate_pct    numeric default 0,
  flat_amount numeric default 0,
  updated_at  timestamptz not null default now(),
  extra       jsonb not null default '{}',
  unique (lender_id, product)
);

create table if not exists commissions (
  id                uuid primary key default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  lead_id           uuid unique references leads(id) on delete set null,
  partner_id        uuid,
  lender            text,
  lender_id         uuid,
  product           text,
  disbursed_amount  numeric,
  disbursed_on      date,
  rate_pct          numeric,
  flat_amount       numeric,
  commission_amount numeric,
  lender_status     text default 'pending',
  received_on       date,
  partner_amount    numeric,
  partner_status    text default 'pending',
  paid_on           date,
  received_amount   numeric,
  invoice_no        text,
  payout_ref        text,
  notes             text,
  extra             jsonb not null default '{}'
);
-- columns added after the first version (safe to run again)
alter table commissions add column if not exists received_amount numeric;
alter table commissions add column if not exists invoice_no text;
alter table commissions add column if not exists payout_ref text;
alter table commissions add column if not exists notes text;

create table if not exists grievances (
  id          uuid primary key default gen_random_uuid(),
  ticket      text not null unique,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  name        text,
  mobile      text,
  email       text,
  category    text,
  lead_ref    text,
  details     text,
  status      text not null default 'open',
  due_at      timestamptz,
  resolution  text,
  resolved_at timestamptz,
  assigned_to uuid,
  extra       jsonb not null default '{}'
);

create table if not exists data_requests (
  id         uuid primary key default gen_random_uuid(),
  ticket     text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name       text,
  mobile     text,
  email      text,
  kind       text,
  details    text,
  status     text not null default 'open',
  handled_by text,
  done_at    timestamptz,
  extra      jsonb not null default '{}'
);

create table if not exists consents (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  lead_id     uuid references leads(id) on delete set null,
  mobile      text,
  purpose     text,             -- contact / updates / data_sharing
  granted     boolean not null default true,
  notice      text,             -- what the customer was shown
  source      text,             -- website / partner / team
  recorded_by text,
  ip          text,
  extra       jsonb not null default '{}'
);
create index if not exists consents_mobile_idx on consents (mobile, created_at desc);
create index if not exists consents_lead_idx on consents (lead_id);

create table if not exists audit_log (
  id         bigserial primary key,
  at         timestamptz not null default now(),
  table_name text,
  row_id     text,
  action     text,              -- insert / update / delete
  actor      text,              -- email of the team member, or "website"
  changes    jsonb,             -- update: {field: {old, new}}; insert / delete: the row
  extra      jsonb not null default '{}'
);
create index if not exists audit_log_at_idx on audit_log (at desc);

-- OTP send / verify log (rate limiting)
create table if not exists otp_events (
  id         bigserial primary key,
  created_at timestamptz not null default now(),
  event      text not null,
  mobile     text,
  ip         text
);
create index if not exists otp_events_mobile_idx on otp_events (mobile, created_at desc);
create index if not exists otp_events_ip_idx on otp_events (ip, created_at desc);

-- Mobile app: phones that asked for notifications about an application (one row per phone and application)
create table if not exists app_devices (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  token       text not null,
  platform    text not null check (platform in ('android', 'ios')),
  lead_id     uuid not null references leads (id) on delete cascade,
  last_error  text,
  extra       jsonb not null default '{}'::jsonb,
  unique (token, lead_id)
);
create index if not exists app_devices_lead_idx on app_devices (lead_id);

-- Copy leads saved by the earlier version of the site (table leads_v1, if it exists) into the new leads table, once.
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'leads_v1') then
    execute $q$
      insert into leads (id, ref, created_at, updated_at, product, source, name, mobile, email, pincode, amount, business_name,
                         purpose, message, consent_comms, mobile_verified, sliq_req_id, sliq_status, utm, page, ip, user_agent, extra)
      select v.id, 'DK' || upper(substr(md5(v.id::text), 1, 6)), v.created_at, v.updated_at,
             case v.product when 'insurance' then 'securities' when 'cards' then 'card' when 'contact' then 'other'
                            when 'personal' then 'personal' when 'business' then 'business' when 'securities' then 'securities' else 'other' end,
             case when v.product = 'contact' then 'contact' else 'apply' end,
             v.name, v.mobile, v.email, v.pincode, v.amount, v.business_name,
             case when v.pledge_type is not null then 'Pledge: ' || v.pledge_type end,
             nullif(concat_ws(' ', case when v.topic is not null then '[' || v.topic || ']' end, v.message), ''),
             false, coalesce(v.mobile_verified, false), v.partner_req_id, v.status, v.utm, v.page, v.ip, v.user_agent,
             jsonb_build_object('old_status', v.status, 'partner_error', v.partner_error)
      from leads_v1 v
      where not exists (select 1 from leads l where l.id = v.id)
      on conflict do nothing
    $q$;
  end if;
end $$;

-- Views for quick checks in the SQL Editor
create or replace view leads_today as
  select created_at, ref, product, name, mobile, status, source, mobile_verified
  from leads where created_at >= date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'
  order by created_at desc;

-- FIRST ADMIN: change the name and email below, run this one line, then open
-- https://<your-site>/admin, click "Forgot password?" and set your password from the email.
-- insert into team (name, email, role) values ('Your Name', 'you@example.com', 'admin') on conflict (email) do nothing;
