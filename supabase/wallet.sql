-- Server wallet for Timing TT (1.4.275): Ping and owned gear live on the server for signed-in players.
-- The game can read its own wallet but never write it: every change goes through the functions below,
-- which check prices, balances and daily earning limits. Guests keep the old on-device wallet.
-- Run once in the Supabase SQL Editor of project ooekmmxsdmofkupmrgyr, then run wallet_prices.sql.
-- Safe to run again (everything is create-or-replace / if not exists).

-- ---------- tables ----------
create table if not exists public.tt_wallet (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  bal        integer not null default 300 check (bal >= 0),
  own        text[]  not null default '{}',
  imported   boolean not null default false,       -- the one-time import of a guest's progress has been used
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.tt_ledger (         -- every change, for support and cheat checks
  id      bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  at      timestamptz not null default now(),
  kind    text not null,                              -- earn:<reason> | spend:<reason> | buy | import | start
  ref     text,
  amt     integer not null,                           -- + earned, - spent
  bal     integer not null                            -- balance after
);
create index if not exists tt_ledger_user_at on public.tt_ledger(user_id, at desc);
create table if not exists public.tt_price (          -- the shop's price list (generated from the game)
  id        text primary key,
  kind      text not null check (kind in ('gear','rub','acc','tp')),
  price     integer not null check (price >= 0),
  free_tape boolean not null default false
);
create table if not exists public.tt_earn_rule (      -- what each kind of reward may pay
  reason        text primary key,
  per_call      integer not null,                     -- most one claim can pay
  per_day       integer not null,                     -- most per day (Korea time)
  calls_per_day integer not null                      -- most claims per day
);
insert into public.tt_earn_rule(reason, per_call, per_day, calls_per_day) values
  ('match',     2000, 8000, 60),   -- story / computer / online match pay (story first clear + stars at the last stage ~1,650)
  ('ad_double', 2000, 4000, 10),   -- watch an ad to double a match's pay
  ('level',     1300, 6000, 30),   -- level-up rewards (40 + 10*lv, +200 every 5th)
  ('goal',       220,  220,  4),   -- daily goals: 3 x 40 + 100 for all three
  ('login',      600,  600,  1),   -- daily login calendar (300 max, x2 with an ad)
  ('ad_free',     60,  180,  3),   -- free Ping for an ad, 3 a day
  ('surv',       100,  300, 30),   -- survival practice
  ('tour',      1060, 8000, 40)    -- tour round pay + champion bonus
on conflict (reason) do update set per_call = excluded.per_call, per_day = excluded.per_day, calls_per_day = excluded.calls_per_day;

-- ---------- row-level security: read your own rows, write nothing ----------
alter table public.tt_wallet    enable row level security;
alter table public.tt_ledger    enable row level security;
alter table public.tt_price     enable row level security;
alter table public.tt_earn_rule enable row level security;
drop policy if exists "read own" on public.tt_wallet;
create policy "read own" on public.tt_wallet for select using (auth.uid() = user_id);
drop policy if exists "read own" on public.tt_ledger;
create policy "read own" on public.tt_ledger for select using (auth.uid() = user_id);
drop policy if exists "read all" on public.tt_price;
create policy "read all" on public.tt_price for select using (true);
revoke insert, update, delete on public.tt_wallet, public.tt_ledger, public.tt_price, public.tt_earn_rule from anon, authenticated;
revoke all on public.tt_earn_rule from anon, authenticated;

-- ---------- helpers ----------
create or replace function public._tt_day() returns date language sql stable as
$$ select (now() at time zone 'Asia/Seoul')::date $$;

-- the caller's wallet row, locked for update; made on first use (300 Ping + the free gear)
create or replace function public._tt_wallet_lock(uid uuid) returns public.tt_wallet
language plpgsql security definer set search_path = public as $$
declare w public.tt_wallet;
begin
  if uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  select * into w from tt_wallet where user_id = uid for update;
  if not found then
    insert into tt_wallet(user_id, bal, own)
      values (uid, 300, coalesce((select array_agg(id order by id) from tt_price where price = 0 and kind in ('gear','rub')), '{}'))
      on conflict (user_id) do nothing;
    select * into w from tt_wallet where user_id = uid for update;
    insert into tt_ledger(user_id, kind, amt, bal) values (uid, 'start', w.bal, w.bal);
  end if;
  return w;
end $$;

create or replace function public._tt_out(w public.tt_wallet, ok boolean, err text, got integer)
returns jsonb language sql immutable as
$$ select jsonb_build_object('ok', ok, 'err', err, 'got', got, 'bal', w.bal, 'own', to_jsonb(w.own), 'imported', w.imported) $$;

-- ---------- what the game calls ----------
-- read (and make) my wallet
create or replace function public.tt_wallet_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare w public.tt_wallet;
begin
  w := _tt_wallet_lock(auth.uid());
  return _tt_out(w, true, null, 0);
end $$;

-- once per account: bring a guest's on-device progress in, capped (2,000 Ping, gear worth up to 3,000)
create or replace function public.tt_wallet_import(p_bal integer, p_own text[]) returns jsonb
language plpgsql security definer set search_path = public as $$
declare w public.tt_wallet; add_bal integer; budget integer := 3000; it record;
begin
  w := _tt_wallet_lock(auth.uid());
  if w.imported then return _tt_out(w, false, 'used', 0); end if;
  add_bal := greatest(0, least(coalesce(p_bal, 0), 2000) - w.bal);
  for it in select p.id, p.price from tt_price p
            where p.id = any(coalesce(p_own, '{}')) and p.kind in ('gear','rub','acc') and p.price > 0 and not (p.id = any(w.own))
            order by p.price loop
    exit when it.price > budget;
    budget := budget - it.price; w.own := array_append(w.own, it.id);
  end loop;
  update tt_wallet set bal = bal + add_bal, own = w.own, imported = true, updated_at = now()
    where user_id = w.user_id returning * into w;
  insert into tt_ledger(user_id, kind, ref, amt, bal) values (w.user_id, 'import', (3000 - budget)::text || ' gear', add_bal, w.bal);
  return _tt_out(w, true, null, add_bal);
end $$;

-- buy p_n of an item. p_price may claim this week's 30% deal; never below the deal price
create or replace function public.tt_wallet_buy(p_item text, p_n integer default 1, p_price integer default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare w public.tt_wallet; p public.tt_price; n integer; unit integer; cost integer;
begin
  w := _tt_wallet_lock(auth.uid());
  select * into p from tt_price where id = p_item;
  if not found then return _tt_out(w, false, 'item', 0); end if;
  n := case when p.kind in ('rub','tp') then greatest(1, least(coalesce(p_n, 1), 20)) else 1 end;
  if p.kind in ('gear','acc') and p_item = any(w.own) then return _tt_out(w, false, 'owned', 0); end if;
  unit := p.price;
  if p.kind <> 'tp' and p_price is not null and p_price < p.price and p_price >= round(p.price * 0.7 / 10) * 10 then unit := p_price; end if;
  cost := unit * n;
  if w.bal < cost then return _tt_out(w, false, 'funds', 0); end if;
  update tt_wallet set bal = bal - cost,
         own = case when p.kind <> 'tp' and not (p_item = any(own)) then array_append(own, p_item) else own end,
         updated_at = now()
    where user_id = w.user_id returning * into w;
  insert into tt_ledger(user_id, kind, ref, amt, bal) values (w.user_id, 'buy', p_item || ' x' || n, -cost, w.bal);
  return _tt_out(w, true, null, -cost);
end $$;

-- pay for something that is not an item (a tour retry, ...)
create or replace function public.tt_wallet_spend(p_reason text, p_amt integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare w public.tt_wallet;
begin
  w := _tt_wallet_lock(auth.uid());
  if coalesce(p_amt, 0) <= 0 or p_amt > 100000 then return _tt_out(w, false, 'amount', 0); end if;
  if w.bal < p_amt then return _tt_out(w, false, 'funds', 0); end if;
  update tt_wallet set bal = bal - p_amt, updated_at = now() where user_id = w.user_id returning * into w;
  insert into tt_ledger(user_id, kind, amt, bal) values (w.user_id, 'spend:' || left(coalesce(p_reason, '?'), 24), -p_amt, w.bal);
  return _tt_out(w, true, null, -p_amt);
end $$;

-- claim a reward; the server pays at most what the rule allows today
create or replace function public.tt_wallet_earn(p_reason text, p_amt integer, p_ref text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare w public.tt_wallet; r public.tt_earn_rule; d0 timestamptz; n_today integer; sum_today integer; got integer;
begin
  w := _tt_wallet_lock(auth.uid());
  select * into r from tt_earn_rule where reason = p_reason;
  if not found then return _tt_out(w, false, 'reason', 0); end if;
  d0 := (_tt_day()::timestamp at time zone 'Asia/Seoul');
  select count(*), coalesce(sum(amt), 0) into n_today, sum_today
    from tt_ledger where user_id = w.user_id and kind = 'earn:' || p_reason and at >= d0;
  if n_today >= r.calls_per_day then return _tt_out(w, false, 'limit', 0); end if;
  got := greatest(0, least(coalesce(p_amt, 0), r.per_call, r.per_day - sum_today));
  if got <= 0 then return _tt_out(w, false, 'limit', 0); end if;
  update tt_wallet set bal = bal + got, updated_at = now() where user_id = w.user_id returning * into w;
  insert into tt_ledger(user_id, kind, ref, amt, bal) values (w.user_id, 'earn:' || p_reason, left(p_ref, 64), got, w.bal);
  return _tt_out(w, true, null, got);
end $$;

revoke all on function public._tt_wallet_lock(uuid) from public, anon, authenticated;
revoke all on function public.tt_wallet_get(), public.tt_wallet_import(integer, text[]),
  public.tt_wallet_buy(text, integer, integer), public.tt_wallet_spend(text, integer),
  public.tt_wallet_earn(text, integer, text) from public, anon;
grant execute on function public.tt_wallet_get(), public.tt_wallet_import(integer, text[]),
  public.tt_wallet_buy(text, integer, integer), public.tt_wallet_spend(text, integer),
  public.tt_wallet_earn(text, integer, text) to authenticated;
