// A stand-in for the game's server, for tests with several browser windows that run the real supabase-js library: Realtime
// channels (presence and broadcast) and the room functions, answered by rpc(name, args). Nothing leaves this machine.
const bytes = s => new TextEncoder().encode(s), text = b => new TextDecoder().decode(b);
export function relay(rpc) {
  const socks = new Set(), R = { calls: [], cut: new Set() };
  const say = (s, m) => { try { s.ws.send(JSON.stringify(m)); } catch { /* closed */ } };
  const members = topic => [...socks].filter(s => s.ch.has(topic));
  const state = topic => { const o = {}; for (const s of members(topic)) { const c = s.ch.get(topic); if (c.meta) o[c.key] = { metas: [{ phx_ref: 'r' + c.ref, ...c.meta }] }; } return o; };
  const leave = (s, topic) => { const c = s.ch.get(topic); if (!c) return; s.ch.delete(topic); if (c.meta) for (const o of members(topic)) say(o, [null, null, topic, 'presence_diff', { joins: {}, leaves: { [c.key]: { metas: [{ phx_ref: 'r' + c.ref, ...c.meta }] } } }]); };
  let n = 0;
  R.attach = async page => {
    const me = { ws: null, ch: new Map(), page };
    await page.routeWebSocket(/supabase\.co\/realtime/, ws => {
      const s = { ws, ch: new Map(), page }; socks.add(s); ws.onClose(() => { for (const t of [...s.ch.keys()]) leave(s, t); socks.delete(s); });
      ws.onMessage(raw => {
        if (typeof raw !== 'string') {   // a broadcast, packed by the library
          const b = new Uint8Array(raw), [kind, jl, rl, tl, el, ml] = b; if (kind !== 3) return; let at = 7; const cut = l => text(b.subarray(at, at += l));
          cut(jl); cut(rl); const topic = cut(tl), event = cut(el); cut(ml); const payload = JSON.parse(text(b.subarray(at)));
          for (const o of members(topic)) if (o !== s) say(o, [null, null, topic, 'broadcast', { type: 'broadcast', event, payload }]);
          return;
        }
        const [join, ref, topic, event, p] = JSON.parse(raw), ok = (r = {}) => say(s, [join, ref, topic, 'phx_reply', { status: 'ok', response: r }]);
        if (event === 'phx_join') { s.ch.set(topic, { key: p.config.presence.key, meta: null, ref: ++n }); ok({ postgres_changes: [] }); say(s, [join, null, topic, 'presence_state', state(topic)]); }
        else if (event === 'phx_leave') { leave(s, topic); ok(); }
        else if (event === 'presence') { const c = s.ch.get(topic); if (!c) return; const old = c.meta && { metas: [{ phx_ref: 'r' + c.ref, ...c.meta }] }; if (p.event === 'track') { c.meta = p.payload; c.ref = ++n; } else c.meta = null; ok();
          for (const o of members(topic)) say(o, [null, null, topic, 'presence_diff', { joins: c.meta ? { [c.key]: { metas: [{ phx_ref: 'r' + c.ref, ...c.meta }] } } : {}, leaves: old ? { [c.key]: old } : {} }]); }
        else if (event === 'broadcast') { for (const o of members(topic)) if (o !== s) say(o, [null, null, topic, 'broadcast', p]); ok(); }
        else ok();
      });
    });
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    await page.route(/supabase\.co\/(rest|auth)\//, async route => {
      const q = route.request(), m = /\/rpc\/(\w+)/.exec(q.url()); if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      if (m && /^tt_room_/.test(m[1])) { const args = q.postDataJSON() || {}; R.calls.push([m[1], args]); const out = await rpc(m[1], args);
        return out === undefined ? route.fulfill({ status: 404, headers: cors, json: { code: 'PGRST202', message: 'no function' } }) : route.fulfill({ status: 200, headers: cors, json: out }); }
      if (/auth\/v1\/settings/.test(q.url())) return route.fulfill({ status: 200, headers: cors, json: { external: { google: false } } });
      return route.fulfill({ status: 404, headers: cors, json: { code: '42P01', message: 'not here' } });
    });
    return me;
  };
  return R;
}
