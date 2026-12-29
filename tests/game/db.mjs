// A throw-away PostgreSQL with supabase/rooms.sql in it, called the way the game's server calls it (as the role "anon").
// Returns null where PostgreSQL is not installed.
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync, readdirSync } from 'node:fs';
import { mkdtemp, rm, chown } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile), SQL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../supabase');
const lit = v => v == null ? 'null' : typeof v === 'number' || typeof v === 'boolean' ? String(v) : `'${String(v).replaceAll("'", "''")}'`;

export async function startDb() {
  const base = '/usr/lib/postgresql', v = existsSync(base) && readdirSync(base).sort((a, b) => b - a)[0]; if (!v || !existsSync(`${base}/${v}/bin/initdb`)) return null;
  const bin = `${base}/${v}/bin`, dir = await mkdtemp('/tmp/ttdb-'), data = dir + '/d';
  // PostgreSQL refuses to run as root: use the account its package made
  let who = {}; if (process.getuid() === 0) { const { stdout } = await run('id', ['-u', 'postgres']); who = { uid: +stdout, gid: +(await run('id', ['-g', 'postgres'])).stdout }; await chown(dir, who.uid, who.gid); }
  await run(bin + '/initdb', ['-D', data, '-U', 'postgres', '-A', 'trust', '--no-sync', '-E', 'UTF8', '--locale=C'], { ...who, cwd: dir });
  const server = spawn(bin + '/postgres', ['-D', data, '-k', dir, '-c', 'listen_addresses=', '-c', 'fsync=off'], { ...who, cwd: dir, stdio: 'ignore' });
  const psql = args => run(bin + '/psql', ['-h', dir, '-U', 'postgres', '-d', 'postgres', '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', ...args], { cwd: '/' }).then(r => r.stdout.trim());
  for (let i = 0; ; i++) { try { await psql(['-c', 'select 1']); break; } catch (e) { if (i > 100) throw e; await new Promise(r => setTimeout(r, 100)); } }
  const sql = q => psql(['-c', q]), file = f => psql(['-f', path.join(SQL, f)]);
  // what Supabase already has: its roles, the extensions schema, auth.uid() and the ratings table
  await sql(`create role anon nologin; create role authenticated nologin; create schema extensions; grant usage on schema extensions to anon, authenticated; create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$; grant usage on schema auth to anon, authenticated;
    create table public.tt_ratings(user_id uuid primary key, name text, rating numeric, games int, wins int, losses int);`);
  await file('rooms.sql');
  const rpc = async (name, args = {}, { ip = '1.2.3.4', user = '' } = {}) => {
    if (!/^tt_room_\w+$/.test(name)) throw new Error('unknown function ' + name);
    const a = Object.entries(args).map(([k, v]) => { if (!/^\w+$/.test(k)) throw new Error(k); return `${k} => ${lit(v)}`; }).join(', ');
    const out = await sql(`set role anon; set request.headers = ${lit(JSON.stringify({ 'cf-connecting-ip': ip }))}; set request.jwt.claim.sub = ${lit(user)}; select to_jsonb(public.${name}(${a}));`);
    return JSON.parse(out);
  };
  return { sql, file, rpc, close: async () => { const gone = new Promise(r => server.once('exit', r)); server.kill('SIGINT'); await gone; await rm(dir, { recursive: true, force: true }); } };
}
