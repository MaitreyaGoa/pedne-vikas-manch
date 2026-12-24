// Talks to Postgres. On Vercel it uses Neon's HTTP endpoint; every list of queries runs as one transaction.
// Rows come back as objects whose values are all text.
import { PHOTOS, PROGRAMMES, SCHEMES } from '../content.js';

const TABLES = [
  `create table if not exists items (kind text, id text, data jsonb not null, rev int not null default 1, made timestamptz not null default now(), primary key (kind, id))`,
  `create table if not exists photos (id text primary key, type text not null, body text not null, made timestamptz not null default now())`,
  `create table if not exists members (id text primary key, email text unique not null, name text not null, phone text not null default '', village text not null default '', made timestamptz not null default now())`,
  `create table if not exists regs (event text, member text references members (id) on delete cascade, data jsonb not null, made timestamptz not null default now(), primary key (event, member))`,
  `create table if not exists staff (name text primary key, salt text not null, hash text not null, at text not null)`,
  `create table if not exists tries (who text primary key, n int not null, t timestamptz not null default now())`,
];
const seeds = () => [['programme', PROGRAMMES], ['scheme', SCHEMES], ['photo', PHOTOS]].map(([kind, list]) => [
  `insert into items (kind, id, data) select $1, x->>'id', x - 'id' from jsonb_array_elements($2::jsonb) x on conflict do nothing`, [kind, JSON.stringify(list)]]);

export async function neonSend(url, queries) {
  const host = new URL(url).hostname.replace(/^[^.]+\./, 'api.');
  const r = await fetch(`https://${host}/sql`, { method: 'POST', headers: { 'Neon-Connection-String': url, 'Neon-Raw-Text-Output': 'true', 'Neon-Array-Mode': 'false' }, body: JSON.stringify({ queries: queries.map(([query, params = []]) => ({ query, params })) }) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(`Storage answered ${r.status} ${data.code || ''}`), { code: data.code });
  return data.results.map(x => x.rows);
}

export const database = send => async queries => {
  try { return await send(queries); } catch (e) {
    if (e.code !== '42P01') throw e; // the tables are made, and filled with the starting content, the first time they are needed
    await send([[`select pg_advisory_xact_lock(4021)`], ...TABLES.map(t => [t]), ...seeds()]).catch(err => { if (!['23505', '42P07'].includes(err.code)) throw err; });
    return send(queries);
  }
};
