-- Anonymous daily counts (1.5.0). Run once in Supabase: SQL Editor > New query > paste > Run.
-- The game sends only the names of counters, never an id. Nobody can read the table through the public API.
create table if not exists public.tt_stat_day(
  day date not null,
  k text not null,
  n bigint not null default 0,
  primary key(day, k));
alter table public.tt_stat_day enable row level security;
revoke all on public.tt_stat_day from anon, authenticated;

create or replace function public.tt_stat(k text[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(array_length(k, 1), 0) > 20 then return; end if;
  insert into public.tt_stat_day as t(day, k, n)
    select (now() at time zone 'Asia/Seoul')::date, x, count(*)
    from unnest(tt_stat.k) x
    where x in ('open', 'new', 'd1', 'd7', 'match', 'daily', 'share', 'ad')
    group by x order by x
  on conflict on constraint tt_stat_day_pkey do update set n = t.n + excluded.n;
end $$;
revoke all on function public.tt_stat(text[]) from public;
grant execute on function public.tt_stat(text[]) to anon, authenticated;

-- To see the numbers: active users, new users, share of yesterday's new users who came back, matches per user
-- select d.day,
--   sum(n) filter (where k = 'open') as active, sum(n) filter (where k = 'new') as new_users,
--   round(100.0 * sum(n) filter (where k = 'd1') /
--     nullif((select n from public.tt_stat_day p where p.day = d.day - 1 and p.k = 'new'), 0), 1) as day1_return_pct,
--   round(1.0 * sum(n) filter (where k = 'match') / nullif(sum(n) filter (where k = 'open'), 0), 1) as matches_per_user,
--   sum(n) filter (where k = 'daily') as challenges, sum(n) filter (where k = 'share') as shares
-- from public.tt_stat_day d group by d.day order by d.day desc limit 60;
