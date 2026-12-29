-- Takes the friendly room list out again (rooms.sql). Rooms open at that moment close; the game goes back to codes and invite links
-- by itself. Accounts, ratings and wallets are not touched.
drop function if exists public.tt_room_open(text, integer, text, boolean, integer, integer), public.tt_room_beat(uuid, text, boolean, integer, integer),
  public.tt_room_close(uuid, text), public.tt_room_list(), public.tt_room_enter(uuid, text, text, text);
drop function if exists public._tt_room_live(public.tt_rooms), public._tt_room_ip();
drop table if exists public.tt_room_miss, public.tt_rooms;
notify pgrst, 'reload schema';
