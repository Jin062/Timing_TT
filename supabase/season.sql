-- Season pass and ranked rewards, and the tour bonus once a day per cup (1.4.279).
-- Run once in the Supabase SQL Editor, after wallet.sql. Safe to run again.
-- Seasons are 42 days from 2026-12-21, Korea time: the same numbers are in public/index.html (SS_DAY0, SS_LEN, ssPing, RS_T).

create or replace function public._tt_season() returns integer language sql stable as
$$ select greatest(0, public._tt_day() - date '2026-12-21') / 42 + 1 $$;

-- ---------- the best rating of each season ----------
create table if not exists public.tt_season_rank (
  user_id uuid not null references auth.users(id) on delete cascade,
  season  integer not null,
  peak    integer not null,
  games   integer not null default 0,
  primary key (user_id, season)
);
alter table public.tt_season_rank enable row level security;
drop policy if exists "read own" on public.tt_season_rank;
create policy "read own" on public.tt_season_rank for select using (auth.uid() = user_id);
revoke insert, update, delete on public.tt_season_rank from anon, authenticated;
grant select on public.tt_season_rank to authenticated;

-- counts a ranked game whenever the ranked functions raise tt_ratings.games. It must never stop a rating from being saved.
create or replace function public._tt_season_note() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin
    if new.games > old.games then
      insert into tt_season_rank(user_id, season, peak, games) values (new.user_id, _tt_season(), round(new.rating), new.games - old.games)
      on conflict (user_id, season) do update
        set peak = greatest(tt_season_rank.peak, excluded.peak), games = tt_season_rank.games + excluded.games;
    end if;
  exception when others then raise warning 'season note: %', sqlerrm;
  end;
  return new;
end $$;
drop trigger if exists tt_season_note on public.tt_ratings;
create trigger tt_season_note after update on public.tt_ratings for each row execute function public._tt_season_note();
revoke all on function public._tt_season_note() from public, anon, authenticated;

-- ---------- what the rewards pay ----------
insert into public.tt_earn_rule(reason, per_call, per_day, calls_per_day) values
  ('pass',  200, 4800, 40),    -- season pass: 100 or 200 a tier, 2,400 a season
  ('rank', 1000, 6800, 14)     -- ranked rewards: 3,400 a season for a grandmaster
on conflict (reason) do update set per_call = excluded.per_call, per_day = excluded.per_day, calls_per_day = excluded.calls_per_day;

-- as in wallet.sql, plus: a season reward is paid once per account (ref s<season>:p<tier> or s<season>:r<rating tier>, this
-- season or the last one) and its amount is decided here; a tour champion bonus (ref '<cup> champ') once a day per cup
create or replace function public.tt_wallet_earn(p_reason text, p_amt integer, p_ref text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare w public.tt_wallet; r public.tt_earn_rule; d0 timestamptz; n_today integer; sum_today integer; got integer;
        m text[]; s integer; t integer; sr public.tt_season_rank; amt_max integer := coalesce(p_amt, 0);
begin
  w := _tt_wallet_lock(auth.uid());
  select * into r from tt_earn_rule where reason = p_reason;
  if not found then return _tt_out(w, false, 'reason', 0); end if;
  d0 := (_tt_day()::timestamp at time zone 'Asia/Seoul');
  if p_reason in ('pass', 'rank') then
    m := regexp_match(coalesce(p_ref, ''), case when p_reason = 'pass' then '^s([0-9]{1,4}):p([0-9]{1,2})$' else '^s([0-9]{1,4}):r([0-6])$' end);
    if m is null then return _tt_out(w, false, 'ref', 0); end if;
    s := m[1]::integer; t := m[2]::integer;
    if s not in (_tt_season(), _tt_season() - 1) then return _tt_out(w, false, 'season', 0); end if;
    if exists (select 1 from tt_ledger where user_id = w.user_id and kind = 'earn:' || p_reason and ref = 's' || s || ':' || case when p_reason = 'pass' then 'p' else 'r' end || t)
      then return _tt_out(w, false, 'claimed', 0); end if;
    p_ref := 's' || s || ':' || case when p_reason = 'pass' then 'p' else 'r' end || t;
    if p_reason = 'pass' then
      if t < 1 or t > 30 or t % 3 = 0 then return _tt_out(w, false, 'ref', 0); end if;
      amt_max := case when t % 5 = 0 then 200 else 100 end;
    else
      select * into sr from tt_season_rank where user_id = w.user_id and season = s;
      if not found or sr.games < 10 or sr.peak < (array[0,900,1100,1300,1500,1700,1900])[t + 1] then return _tt_out(w, false, 'tier', 0); end if;
      amt_max := (array[100,200,300,400,600,800,1000])[t + 1];
    end if;
  elsif p_reason = 'tour' and p_ref like '% champ' then
    if exists (select 1 from tt_ledger where user_id = w.user_id and kind = 'earn:tour' and ref = left(p_ref, 64) and at >= d0)
      then return _tt_out(w, false, 'limit', 0); end if;
  end if;
  select count(*), coalesce(sum(amt), 0) into n_today, sum_today
    from tt_ledger where user_id = w.user_id and kind = 'earn:' || p_reason and at >= d0;
  if n_today >= r.calls_per_day then return _tt_out(w, false, 'limit', 0); end if;
  got := greatest(0, least(amt_max, r.per_call, r.per_day - sum_today));
  if got <= 0 then return _tt_out(w, false, 'limit', 0); end if;
  update tt_wallet set bal = bal + got, updated_at = now() where user_id = w.user_id returning * into w;
  insert into tt_ledger(user_id, kind, ref, amt, bal) values (w.user_id, 'earn:' || p_reason, left(p_ref, 64), got, w.bal);
  return _tt_out(w, true, null, got);
end $$;
revoke all on function public.tt_wallet_earn(text, integer, text) from public, anon;
grant execute on function public.tt_wallet_earn(text, integer, text) to authenticated;
