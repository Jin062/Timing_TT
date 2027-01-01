-- Anonymous funnel & runtime error telemetry (2027-01-01).
-- Run once in the Supabase SQL Editor. Safe to re-run (idempotent).
--
-- Privacy & security:
--   - No PII (no email, IP, name, or user_id stored). Uses a random per-tab session id only.
--   - RLS is enabled with NO SELECT policy for anon/authenticated: only you (dashboard / SQL Editor) can read rows.
--   - Strict allowlist on kind/name, payload size cap, and per-session flood limit protect your free-tier quota.

create table if not exists public.tt_diag_events (
  id bigserial primary key,
  at timestamptz not null default now(),
  sid text not null,
  kind text not null check (kind in ('ev', 'err')),
  name text not null,
  ver text,
  lang text,
  host text,
  ua_short text,
  meta jsonb not null default '{}'::jsonb
);

create index if not exists idx_tt_diag_at on public.tt_diag_events (at desc);
create index if not exists idx_tt_diag_kind_name_at on public.tt_diag_events (kind, name, at desc);
create index if not exists idx_tt_diag_sid_at on public.tt_diag_events (sid, at desc);

alter table public.tt_diag_events enable row level security;

revoke all on table public.tt_diag_events from public, anon, authenticated;

create or replace function public.tt_diag_log(
  p_sid text,
  p_kind text,
  p_name text,
  p_ver text default null,
  p_lang text default null,
  p_host text default null,
  p_ua text default null,
  p_meta jsonb default '{}'::jsonb
) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_sid text := left(coalesce(p_sid, ''), 32);
  v_kind text := coalesce(p_kind, '');
  v_name text := left(coalesce(p_name, ''), 48);
  v_meta jsonb := case when jsonb_typeof(p_meta) = 'object' then p_meta else '{}'::jsonb end;
  v_recent integer := 0;
begin
  if v_sid = '' or length(v_sid) < 8 then
    return false;
  end if;

  if v_kind = 'ev' then
    if v_name not in ('boot_ok', 'match_start', 'first_rally', 'match_end', 'shop_open', 'bs_open') then
      return false;
    end if;
  elsif v_kind = 'err' then
    if v_name not in ('error', 'rejection') then
      return false;
    end if;
  else
    return false;
  end if;

  if octet_length(v_meta::text) > 600 then
    v_meta := '{}'::jsonb;
  end if;

  select count(*) into v_recent
    from public.tt_diag_events
    where sid = v_sid and at >= now() - interval '10 minutes';

  if v_recent >= 60 then
    return false;
  end if;

  insert into public.tt_diag_events(sid, kind, name, ver, lang, host, ua_short, meta)
  values (
    v_sid,
    v_kind,
    v_name,
    left(coalesce(p_ver, ''), 24),
    left(coalesce(p_lang, ''), 8),
    left(coalesce(p_host, ''), 80),
    left(coalesce(p_ua, ''), 120),
    v_meta
  );

  return true;
end $$;

revoke all on function public.tt_diag_log(text, text, text, text, text, text, text, jsonb) from public;
grant execute on function public.tt_diag_log(text, text, text, text, text, text, text, jsonb) to anon, authenticated;

-- =========================================================================
-- Copy & run any query below in the Supabase SQL Editor to check live data:
--
-- 1) Last 7 days funnel (unique sessions per step):
-- select
--   date_trunc('day', at at time zone 'Asia/Seoul')::date as day,
--   count(distinct sid) filter (where kind='ev' and name='boot_ok')     as boot_ok,
--   count(distinct sid) filter (where kind='ev' and name='match_start') as match_start,
--   count(distinct sid) filter (where kind='ev' and name='first_rally') as first_rally,
--   count(distinct sid) filter (where kind='ev' and name='match_end')   as match_end,
--   count(distinct sid) filter (where kind='ev' and name='shop_open')   as shop_open,
--   count(distinct sid) filter (where kind='ev' and name='bs_open')     as bs_open
-- from public.tt_diag_events
-- where at >= now() - interval '7 days'
-- group by 1
-- order by 1 desc;
--
-- 2) Top runtime errors (last 7 days):
-- select
--   name,
--   meta->>'m' as msg,
--   count(*) as hits,
--   count(distinct sid) as sessions,
--   max(at) as last_seen
-- from public.tt_diag_events
-- where kind = 'err' and at >= now() - interval '7 days'
-- group by 1, 2
-- order by hits desc
-- limit 20;
--
-- 3) Mode & language mix of started matches (last 7 days):
-- select
--   coalesce(meta->>'mode', 'unknown') as mode,
--   coalesce(lang, 'unknown') as lang,
--   count(*) as matches
-- from public.tt_diag_events
-- where kind = 'ev' and name = 'match_start' and at >= now() - interval '7 days'
-- group by 1, 2
-- order by matches desc;
--
-- 4) Optional housekeeping (delete rows older than 30 days):
-- delete from public.tt_diag_events where at < now() - interval '30 days';
