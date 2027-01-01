-- Launch hardening migration (2027-01-01).
-- Run once in the Supabase SQL Editor AFTER wallet.sql, season.sql, economy.sql, and wallet_prices.sql.
-- Safe to re-run (idempotent).
--
-- Fixes:
-- 1) Adds 'bsrv' (Table Survival) to tt_earn_rule and shares the 200/day arcade cap with 'surv' and 'blitz'.
-- 2) Rejects null / non-positive amounts and unknown reasons cleanly before touching the ledger.
-- 3) Enforces one-time per-account deduplication on 'mastery' (when p_ref = 'm:<id>:<lv>') and 'scen'
--    (first clear 's:<id>' once per account, daily 'daily:<YYYY-MM-DD>' once per day).
-- 4) Explicitly removes any legacy 'endgame' fallback reason if ever inserted.
--
-- NOTE FOR PAID MONETIZATION LAUNCH:
-- Before selling real-money Ping/gems or Mystery Boxes, separate paid currency into its own
-- server-only ledger table verified via payment webhooks (Stripe / Toss / PortOne), never via
-- client-called tt_wallet_earn.

insert into public.tt_earn_rule(reason, per_call, per_day, calls_per_day) values
  ('bsrv',  200, 200, 20),
  ('surv',  100, 200, 30),
  ('blitz', 120, 200, 30)
on conflict (reason) do update set
  per_call = excluded.per_call,
  per_day = excluded.per_day,
  calls_per_day = excluded.calls_per_day;

delete from public.tt_earn_rule where reason = 'endgame';

create or replace function public.tt_wallet_earn(p_reason text, p_amt integer, p_ref text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  w public.tt_wallet;
  r public.tt_earn_rule;
  d0 timestamptz;
  n_today integer;
  sum_today integer;
  got integer;
  m text[];
  s integer;
  t integer;
  sr public.tt_season_rank;
  amt_max integer := coalesce(p_amt, 0);
begin
  w := _tt_wallet_lock(auth.uid());
  if amt_max <= 0 then
    return _tt_out(w, false, 'amount', 0);
  end if;

  select * into r from tt_earn_rule where reason = p_reason;
  if not found then
    return _tt_out(w, false, 'reason', 0);
  end if;

  d0 := (_tt_day()::timestamp at time zone 'Asia/Seoul');

  if p_reason in ('pass', 'rank') then
    m := regexp_match(coalesce(p_ref, ''), case when p_reason = 'pass' then '^s([0-9]{1,4}):p([0-9]{1,2})$' else '^s([0-9]{1,4}):r([0-6])$' end);
    if m is null then return _tt_out(w, false, 'ref', 0); end if;
    s := m[1]::integer; t := m[2]::integer;
    if s not in (_tt_season(), _tt_season() - 1) then return _tt_out(w, false, 'season', 0); end if;
    if exists (
      select 1 from tt_ledger
      where user_id = w.user_id
        and kind = 'earn:' || p_reason
        and ref = 's' || s || ':' || case when p_reason = 'pass' then 'p' else 'r' end || t
    ) then
      return _tt_out(w, false, 'claimed', 0);
    end if;
    p_ref := 's' || s || ':' || case when p_reason = 'pass' then 'p' else 'r' end || t;
    if p_reason = 'pass' then
      if t < 1 or t > 30 or t % 3 = 0 then return _tt_out(w, false, 'ref', 0); end if;
      amt_max := case when t % 5 = 0 then 200 else 100 end;
    else
      select * into sr from tt_season_rank where user_id = w.user_id and season = s;
      if not found or sr.games < 10 or sr.peak < (array[0,900,1100,1300,1500,1700,1900])[t + 1] then
        return _tt_out(w, false, 'tier', 0);
      end if;
      amt_max := (array[100,200,300,400,600,800,1000])[t + 1];
    end if;
  elsif p_reason = 'first' then
    if coalesce(p_ref, '') !~ '^[a-z0-9]{1,16}:(c|h|s[246])$' then return _tt_out(w, false, 'ref', 0); end if;
    if exists (select 1 from tt_ledger where user_id = w.user_id and kind = 'earn:first' and ref = p_ref) then
      return _tt_out(w, false, 'claimed', 0);
    end if;
  elsif p_reason = 'mastery' then
    if p_ref is not null and p_ref <> '' then
      if p_ref !~ '^m:[A-Za-z0-9._ -]{1,56}:(1|2|3)$' then return _tt_out(w, false, 'ref', 0); end if;
      if exists (select 1 from tt_ledger where user_id = w.user_id and kind = 'earn:mastery' and ref = left(p_ref, 64)) then
        return _tt_out(w, false, 'claimed', 0);
      end if;
    end if;
  elsif p_reason = 'scen' then
    if p_ref is not null and p_ref <> '' then
      if p_ref ~ '^daily:[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
        if exists (select 1 from tt_ledger where user_id = w.user_id and kind = 'earn:scen' and ref = left(p_ref, 64)) then
          return _tt_out(w, false, 'claimed', 0);
        end if;
      elsif p_ref ~ '^s:[A-Za-z0-9._-]{1,56}$' then
        if exists (select 1 from tt_ledger where user_id = w.user_id and kind = 'earn:scen' and ref = left(p_ref, 64)) then
          return _tt_out(w, false, 'claimed', 0);
        end if;
      else
        return _tt_out(w, false, 'ref', 0);
      end if;
    end if;
  end if;

  select count(*), coalesce(sum(amt), 0) into n_today, sum_today
    from tt_ledger
    where user_id = w.user_id and at >= d0
      and kind = any(
        case
          when p_reason in ('surv', 'blitz', 'bsrv') then array['earn:surv', 'earn:blitz', 'earn:bsrv']
          else array['earn:' || p_reason]
        end
      );

  if n_today >= r.calls_per_day then return _tt_out(w, false, 'limit', 0); end if;
  got := greatest(0, least(amt_max, r.per_call, r.per_day - sum_today));
  if got <= 0 then return _tt_out(w, false, 'limit', 0); end if;

  update tt_wallet set bal = bal + got, updated_at = now() where user_id = w.user_id returning * into w;
  insert into tt_ledger(user_id, kind, ref, amt, bal) values (w.user_id, 'earn:' || p_reason, left(p_ref, 64), got, w.bal);
  return _tt_out(w, true, null, got);
end $$;

revoke all on function public.tt_wallet_earn(text, integer, text) from public, anon;
grant execute on function public.tt_wallet_earn(text, integer, text) to authenticated;

-- Optional client error logging table (uncomment before enabling production error ingestion):
-- create table if not exists public.tt_client_errors (
--   id bigserial primary key,
--   at timestamptz not null default now(),
--   ver text,
--   kind text,
--   msg text,
--   ua text
-- );
-- alter table public.tt_client_errors enable row level security;
