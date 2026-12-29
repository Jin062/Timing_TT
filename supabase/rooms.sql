-- Friendly rooms: the list of open rooms and their passwords.
-- Run once in the Supabase SQL Editor. Safe to run again. To take it out again: rooms_rollback.sql.
-- It only adds two tables and a few functions of its own; nothing the live game uses is changed. Until it has been run the game
-- keeps working as before: rooms are found by code or invite link, without a list and without passwords.
--
-- How it keeps a password: only its bcrypt hash is stored, no one can read the tables from the game, and the list only says that a
-- room is locked. Both players meet on a Realtime channel. An open room's channel is named after its code (as in every version so
-- far); a locked room's channel has a long random name that this server tells only to someone who sent the right password.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.tt_rooms (
  id       uuid primary key default gen_random_uuid(),
  code     text not null unique,                      -- what players type, 5 characters
  chan     text not null,                             -- the channel the match runs on
  token    text not null,                             -- only the host has it: proves who may change or close the room
  pw       text,                                      -- bcrypt hash, null = open
  listed   boolean not null default true,             -- false: reachable by code only, never in the list
  host     text not null,
  note     smallint not null default 0,               -- which ready-made line the host picked (the game translates it)
  rating   integer,                                   -- from the server's own ratings, null for a guest
  bo       smallint not null default 1,
  tg       smallint not null default 11,
  busy     boolean not null default false,            -- an opponent is in
  hold_by  text, hold_to timestamptz,                 -- a seat kept for someone who is just coming in
  ip       text,
  made     timestamptz not null default now(),
  beat     timestamptz not null default now()         -- the host's game says "still here" every 20 s
);
create index if not exists tt_rooms_beat on public.tt_rooms(beat desc);
create table if not exists public.tt_room_miss (      -- wrong passwords, to slow down guessing
  room uuid not null references public.tt_rooms(id) on delete cascade,
  who  text not null,
  at   timestamptz not null default now()
);
create index if not exists tt_room_miss_room on public.tt_room_miss(room, at);
alter table public.tt_rooms enable row level security;       -- no policies: only the functions below can read or write
alter table public.tt_room_miss enable row level security;
revoke all on public.tt_rooms, public.tt_room_miss from public, anon, authenticated;

create or replace function public._tt_room_ip() returns text language plpgsql stable as $$
declare h jsonb;
begin
  h := nullif(current_setting('request.headers', true), '')::jsonb;
  return coalesce(h ->> 'cf-connecting-ip', trim(split_part(h ->> 'x-forwarded-for', ',', 1)), '');
exception when others then return '';
end $$;

-- a room is alive for 100 s after the host's last word (a browser tab in the background may only speak once a minute)
create or replace function public._tt_room_live(r public.tt_rooms) returns boolean language sql stable as
$$ select r.beat > now() - interval '100 seconds' $$;

-- ---------- the host opens a room ----------
create or replace function public.tt_room_open(p_name text, p_note integer default 0, p_pw text default null, p_listed boolean default true,
                                               p_bo integer default 1, p_tg integer default 11) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare r public.tt_rooms; who text := _tt_room_ip(); pass text := nullif(trim(coalesce(p_pw, '')), ''); c text; rt integer;
        abc constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
begin
  if length(pass) > 20 then return jsonb_build_object('ok', false, 'why', 'pw'); end if;
  delete from tt_rooms where beat < now() - interval '10 minutes';
  if who <> '' and (select count(*) from tt_rooms t where t.ip = who and _tt_room_live(t)) >= 10 then return jsonb_build_object('ok', false, 'why', 'many'); end if;
  begin
    select round(rating) into rt from tt_ratings where user_id = auth.uid() and games > 0;
  exception when others then rt := null;
  end;
  for i in 1..20 loop
    c := '';
    for k in 1..5 loop c := c || substr(abc, 1 + get_byte(gen_random_bytes(1), 0) % length(abc), 1); end loop;
    exit when not exists (select 1 from tt_rooms where code = c);
  end loop;
  insert into tt_rooms(code, chan, token, pw, listed, host, note, rating, bo, tg, ip)
  values (c, case when pass is null then c else 'x' || encode(gen_random_bytes(16), 'hex') end, encode(gen_random_bytes(16), 'hex'),
          case when pass is null then null else crypt(pass, gen_salt('bf', 8)) end, coalesce(p_listed, true),
          left(trim(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]<>]', '', 'g')), 20),
          case when p_note between 0 and 9 then p_note else 0 end, rt,
          case when p_bo in (1, 3, 5) then p_bo else 1 end, case when p_tg in (7, 11, 21) then p_tg else 11 end, who)
  returning * into r;
  return jsonb_build_object('ok', true, 'id', r.id, 'code', r.code, 'chan', r.chan, 'token', r.token);
end $$;

-- ---------- the host's game: still here, someone is in, the format changed ----------
create or replace function public.tt_room_beat(p_id uuid, p_token text, p_busy boolean, p_bo integer default null, p_tg integer default null) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  update tt_rooms set beat = now(), busy = coalesce(p_busy, busy), bo = case when p_bo in (1, 3, 5) then p_bo else bo end,
    tg = case when p_tg in (7, 11, 21) then p_tg else tg end
  where id = p_id and token = p_token;
  return found;
end $$;

create or replace function public.tt_room_close(p_id uuid, p_token text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  delete from tt_rooms where id = p_id and token = p_token;
  return found;
end $$;

-- ---------- the list: never a code, a channel or anything about the password but "locked" ----------
create or replace function public.tt_room_list() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'host', q.host, 'note', q.note, 'rating', q.rating, 'bo', q.bo, 'tg', q.tg,
                                               'locked', q.pw is not null, 'busy', q.busy) order by q.busy, q.made desc), '[]'::jsonb)
  from (select t.* from tt_rooms t where t.listed and _tt_room_live(t) order by t.busy, t.made desc limit 40) q
$$;

-- ---------- going in: by the list (p_id) or by a code. The password is checked here. ----------
-- By code a silent host is waited for longer: a phone stops the game's page while its owner is in a messenger sending the invite link.
create or replace function public.tt_room_enter(p_id uuid default null, p_code text default null, p_pw text default null, p_key text default '') returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare r public.tt_rooms; v_who text := coalesce(nullif(_tt_room_ip(), ''), left(coalesce(p_key, ''), 40)); me text := left(coalesce(p_key, ''), 40);
begin
  select * into r from tt_rooms t where (case when p_id is not null then t.id = p_id else t.code = lower(trim(coalesce(p_code, ''))) end) for update;
  if not found or r.beat < now() - (case when p_id is null then interval '10 minutes' else interval '100 seconds' end) then return jsonb_build_object('ok', false, 'why', 'none'); end if;
  if r.busy or (r.hold_to > now() and r.hold_by is distinct from me) then return jsonb_build_object('ok', false, 'why', 'full'); end if;
  if r.pw is not null then
    if nullif(trim(coalesce(p_pw, '')), '') is null then return jsonb_build_object('ok', false, 'why', 'pw'); end if;
    -- 6 wrong ones in a minute from one place, or 40 from everywhere, and nobody (from that place) is let in until the minute is over
    if (select count(*) from tt_room_miss m where m.room = r.id and m.who = v_who and m.at > now() - interval '1 minute') >= 6
       or (select count(*) from tt_room_miss m where m.room = r.id and m.at > now() - interval '1 minute') >= 40
      then return jsonb_build_object('ok', false, 'why', 'slow'); end if;
    if crypt(trim(p_pw), r.pw) <> r.pw then
      insert into tt_room_miss(room, who) values (r.id, v_who);
      return jsonb_build_object('ok', false, 'why', 'wrong');
    end if;
  end if;
  update tt_rooms set hold_by = me, hold_to = now() + interval '10 seconds' where id = r.id;
  return jsonb_build_object('ok', true, 'code', r.code, 'chan', r.chan, 'host', r.host, 'bo', r.bo, 'tg', r.tg, 'locked', r.pw is not null);
end $$;

revoke all on function public._tt_room_ip(), public._tt_room_live(public.tt_rooms), public.tt_room_open(text, integer, text, boolean, integer, integer),
  public.tt_room_beat(uuid, text, boolean, integer, integer), public.tt_room_close(uuid, text), public.tt_room_list(),
  public.tt_room_enter(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.tt_room_open(text, integer, text, boolean, integer, integer), public.tt_room_beat(uuid, text, boolean, integer, integer),
  public.tt_room_close(uuid, text), public.tt_room_list(), public.tt_room_enter(uuid, text, text, text) to anon, authenticated;
notify pgrst, 'reload schema';
