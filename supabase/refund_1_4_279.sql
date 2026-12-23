-- 1.4.279 lowered the price of the national uniforms (4,800 -> 2,500) and the epic ones (3,600 -> 3,500).
-- Pays back what each signed-in player paid above the new price, once. Run after wallet_prices.sql. Safe to run again.
with paid as (
  select l.user_id, sum(-l.amt - p.price)::integer as back
  from public.tt_ledger l join public.tt_price p on l.ref = p.id || ' x1'
  where l.kind = 'buy' and p.id like 'acc:kit:%' and -l.amt > p.price
    and not exists (select 1 from public.tt_ledger d where d.user_id = l.user_id and d.kind = 'refund:1.4.279')
  group by l.user_id
), upd as (
  update public.tt_wallet w set bal = w.bal + paid.back, updated_at = now() from paid where w.user_id = paid.user_id
  returning w.user_id, paid.back, w.bal
)
insert into public.tt_ledger(user_id, kind, ref, amt, bal) select user_id, 'refund:1.4.279', 'uniform prices', back, bal from upd;
