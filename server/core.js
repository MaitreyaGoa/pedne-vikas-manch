// The rules of the website: who may do what, and how things are saved. api/index.js connects it to Vercel and Google.
//   env.db(queries)     runs a list of [sql, values] as one transaction and returns the rows of each
//   env.admin           { name, first, emails }: the admin's username and first password, and Google addresses that are admins too
//   env.today()         today's date in Goa, as YYYY-MM-DD
// A session is { member } for a visitor, or for an admin { staff, pv } (password) or { staff } with an email address (Google).
import { CATS, MOVED } from '../content.js';

export const GALLERY_LIMIT = 40;
const PHOTO_BYTES = 1_500_000;
class Refuse extends Error { constructor(status, msg, data) { super(msg); this.status = status; this.data = data; } }
const clip = (v, n) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, n);
const code = n => { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; return [...crypto.getRandomValues(new Uint8Array(n))].map(x => a[x % a.length]).join(''); };
const hex = buf => [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hash(password, salt) {
  const enc = new TextEncoder(), k = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 210000 }, k, 256));
}
const same = (a, b) => { a = String(a); b = String(b); let r = a.length ^ b.length; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return r === 0; };

/* What each kind of thing is made of. Admin forms and checks both follow this list. */
const catIds = CATS.map(c => c.id), PAGES = ['youth', 'women'];
const text = n => v => clip(v, n), flag = v => v === true;
const date = v => /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)) ? v : '', time = v => /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : '';
const link = v => { try { const u = new URL(clip(v, 500)); return ['https:', 'http:'].includes(u.protocol) ? u.href : ''; } catch { return ''; } };
const photo = v => /^\/api\/photo\/[a-z0-9]{16}$/.test(v) || /^assets\/events\/[a-z0-9-]+\.jpg$/.test(v) ? v : '';
const number = v => { v = Math.floor(Number(v)); return v > 0 && v < 100000 ? v : 0; };
const cat = v => catIds.includes(v) ? v : '', list = ok => v => [...new Set(Array.isArray(v) ? v : [])].filter(x => ok.includes(x));
const at = v => /^\d{1,3}% \d{1,3}%$/.test(v) ? v : '50% 50%';
const KINDS = {
  event: { fields: { name: text(100), cat, date, time, until: date, place: text(120), about: text(1500), photo, at, open: flag, places: number, team: flag, close: date, cancelled: flag, hidden: flag }, need: { name: 'Write the name of the event.', cat: 'Choose a category.', date: 'Choose the date.', place: 'Write the place.' } },
  programme: { fields: { name: text(100), cat, about: text(300), when: text(100), where: text(120), contact: text(100), link, linkText: text(40), order: number }, need: { name: 'Write the name of the programme.', cat: 'Choose a category.' } },
  photo: { fields: { name: text(100), about: text(160), photo, at, show: list([...PAGES, ...catIds]), top: list(['home', ...PAGES]), order: number }, need: { name: 'Write a title for the photo.', photo: 'Choose a photo.' } },
  scheme: { fields: { name: text(100), who: text(100), about: text(600), office: text(120), link, icon: v => /^[a-z0-9-]{1,30}$/.test(v) ? v : 'file-text', home: flag, order: number }, need: { name: 'Write the name of the scheme.', about: 'Write what the scheme gives.', link: 'Add the official web address, starting with https://' } },
  notice: { fields: { name: text(80), about: text(200), photo, at, link, linkText: text(30), until: date }, need: { name: 'Write a heading.' } },
};

const row = r => { const d = { id: r.id, rev: Number(r.rev), ...JSON.parse(r.data) }, [from, to] = MOVED[d.id] || [];
  if (from && d.link === from) d.link = to; return d; };
const photoId = p => (/^\/api\/photo\/([a-z0-9]{16})$/.exec(p || '') || [])[1];
const usable = (e, today) => !e.hidden && (e.until || e.date) >= today;
/* Why someone cannot register for an event, or nothing if they can. */
const shut = (e, taken, today) => e.cancelled ? 'This event is cancelled.' : !e.open ? 'Registration is not open for this event.'
  : (e.close || e.date) < today || (e.until || e.date) < today ? 'Registration is closed.' : e.places && taken >= e.places ? 'All places are taken.' : '';

async function whoIs(env, s) {
  if (s?.member) { const [[m]] = await env.db([['select id, email, name, phone, village from members where id = $1', [s.member]]]); return m ? { member: m } : null; }
  if (s?.staff && env.admin.emails.includes(s.staff)) return { admin: true, name: s.staff, google: true };
  if (!s?.staff || s.staff !== env.admin.name) return null;
  const [[own]] = await env.db([['select at from staff where name = $1', [s.staff]]]);
  if (own ? own.at !== s.pv : s.pv !== '0') return null; // the password was changed since
  return { admin: true, name: s.staff, mustSet: !own };
}

/* Called once Google has confirmed the email address. */
export async function memberFor(env, email, name) {
  const [, [m]] = await env.db([
    ['insert into members (id, email, name) values ($1, $2, $3) on conflict (email) do nothing', [code(16), email.toLowerCase(), clip(name, 80) || 'Member']],
    ['select id from members where email = $1', [email.toLowerCase()]]]);
  return m.id;
}

export async function handle(env, { method, path, query = {}, body = {}, session, ip = '' }) {
  try {
    const [head, arg] = path.split('/'), name = `${method} ${head}`, route = Object.hasOwn(routes, name) && routes[name];
    if (!route) throw new Refuse(404, 'Not found.');
    const [level, run] = route, me = level === 'open' ? null : await whoIs(env, session);
    if (level === 'member' && !me?.member) throw new Refuse(401, 'Please sign in first.');
    if (['admin', 'admin-new'].includes(level) && !me?.admin) throw new Refuse(401, 'Please sign in.');
    if (level === 'admin' && me.mustSet) throw new Refuse(403, 'Choose your own password first.');
    return { status: 200, data: await run({ env, me, query, body: body && typeof body === 'object' ? body : {}, ip, arg }) };
  } catch (e) {
    if (e instanceof Refuse) return { status: e.status, data: { error: e.message, ...e.data } };
    throw e;
  }
}

const TRIES = 5, ALL_TRIES = 60;
const itemOf = async (env, kind, id) => { const [[r]] = await env.db([['select id, data, rev from items where kind = $1 and id = $2', [kind, String(id)]]]); return r && row(r); };
/* What people can put their name down for: an event, or a programme they are interested in. */
const joinable = async (env, id) => { const e = await itemOf(env, 'event', id); if (e) return e; const p = await itemOf(env, 'programme', id); return p && { ...p, programme: true }; };
const dropPhoto = (env, p) => photoId(p) ? env.db([[`delete from photos where id = $1 and not exists (select 1 from items where data->>'photo' = $2)`, [photoId(p), p]]]) : null;

const routes = {
  /* ---------- everyone ---------- */
  'GET public': ['open', async ({ env }) => {
    const today = env.today(), [items, regs] = await env.db([['select kind, id, data, rev from items order by made desc, id'], ['select event, count(*) n from regs group by event']]);
    const taken = Object.fromEntries(regs.map(r => [r.event, Number(r.n)])), all = { event: [], programme: [], scheme: [], photo: [], notice: [] };
    for (const r of items) { const { rev, ...d } = row(r); all[r.kind]?.push(d); }
    const order = (a, b) => (a.order || 1e6) - (b.order || 1e6) || a.name.localeCompare(b.name);
    return {
      events: all.event.filter(e => usable(e, today)).sort((a, b) => (a.date + (a.time || '99')).localeCompare(b.date + (b.time || '99')))
        .map(({ hidden, ...e }) => ({ ...e, left: e.places ? Math.max(0, e.places - (taken[e.id] || 0)) : null, shut: shut(e, taken[e.id] || 0, today) })),
      programmes: all.programme.sort(order), schemes: all.scheme.sort(order), photos: all.photo.sort((a, b) => a.order - b.order), // new ones have no number and come first
      notices: all.notice.filter(n => !n.until || n.until >= today),
    };
  }],
  'GET photo': ['open', async ({ env, arg }) => {
    const [[p]] = await env.db([['select type, body from photos where id = $1', [String(arg)]]]);
    if (!p) throw new Refuse(404, 'Not found.');
    return { file: p };
  }],
  'GET me': ['any', async ({ env, me }) => {
    if (!me) return { who: null };
    if (me.admin) return { who: 'admin', name: me.name, google: !!me.google, mustSet: !!me.mustSet };
    const [regs] = await env.db([['select event, data from regs where member = $1', [me.member.id]]]);
    return { who: 'member', ...me.member, id: undefined, regs: Object.fromEntries(regs.map(r => [r.event, JSON.parse(r.data)])) };
  }],

  /* ---------- members ---------- */
  'POST register': ['member', async ({ env, me, body }) => {
    const e = await joinable(env, body.event), today = env.today();
    if (!e || !(e.programme || usable(e, today))) throw new Refuse(404, 'This is no longer listed.');
    const closed = !e.programme && shut({ ...e, places: 0 }, 0, today); if (closed) throw new Refuse(400, closed);
    const phoneOf = (v, what) => { v = clip(v, 20).replace(/[^\d+]/g, ''); if (!/^\+?\d{10,13}$/.test(v)) throw new Refuse(400, `Check the ${what}. It needs at least 10 digits.`); return v; };
    const name = clip(body.name, 80), village = clip(body.village, 60), phone = phoneOf(body.phone, 'mobile number');
    if (!name) throw new Refuse(400, 'Write your name.');
    if (!village) throw new Refuse(400, 'Write your village.');
    const d = { name, village, phone, adult: body.adult === true };
    if (e.team) { d.team = clip(body.team, 80); if (!d.team) throw new Refuse(400, 'Write the name of your team.'); }
    if (!d.adult) { d.guardian = clip(body.guardian, 80); if (!d.guardian) throw new Refuse(400, "Write a parent or guardian's name."); d.guardianPhone = phoneOf(body.guardianPhone, "parent or guardian's number"); }
    // The lock makes people who press at the same moment take turns, so an event is never overfilled.
    const [, saved] = await env.db([
      ['select pg_advisory_xact_lock(hashtext($1))', [e.id]],
      [`insert into regs (event, member, data) select $1, $2, $3::jsonb where $4::int = 0 or exists (select 1 from regs where event = $1 and member = $2)
        or (select count(*) from regs where event = $1) < $4::int on conflict (event, member) do update set data = excluded.data returning event`, [e.id, me.member.id, JSON.stringify(d), String(e.places || 0)]],
      ['update members set phone = $2, village = $3 where id = $1', [me.member.id, phone, village]]]);
    if (!saved.length) throw new Refuse(409, 'All places are taken.');
    return { reg: d };
  }],
  'POST cancel': ['member', async ({ env, me, body }) => { await env.db([['delete from regs where event = $1 and member = $2', [String(body.event), me.member.id]]]); return {}; }],
  'POST forget': ['member', async ({ env, me }) => { await env.db([['delete from members where id = $1', [me.member.id]]]); return { session: null }; }],

  /* ---------- the people who manage the website ---------- */
  'POST login': ['open', async ({ env, body, ip }) => {
    const name = clip(body.name, 60).toLowerCase(), password = String(body.password || '').slice(0, 200), wrong = 'That username and password do not match.';
    const known = name === env.admin.name, here = `${name}|${ip}`;
    const [, rows, [own]] = await env.db([[`delete from tries where t < now() - interval '15 minutes'`], ['select who, n from tries where who = any($1::text[])', [`{"${here.replace(/["\\]/g, '')}","${name.replace(/["\\]/g, '')}"}`]], ['select salt, hash, at from staff where name = $1', [name]]]);
    const n = Object.fromEntries(rows.map(r => [r.who, Number(r.n)]));
    if ((n[here] || 0) >= TRIES || (n[name] || 0) >= ALL_TRIES) throw new Refuse(429, 'Too many wrong tries. Wait 15 minutes and try again.');
    const hashed = await hash(password, own?.salt || 'x'), first = known && env.admin.first;
    if (!known || !(own ? same(hashed, own.hash) : first && same(password, first))) {
      await env.db([here, name].map(w => ['insert into tries (who, n) values ($1, 1) on conflict (who) do update set n = tries.n + 1', [w]]));
      throw new Refuse(401, wrong);
    }
    await env.db([['delete from tries where who = $1', [here]]]);
    return { session: { staff: name, pv: own ? own.at : '0' } };
  }],
  // A one-time link made in the database (see README) lets the admin choose a new password without the old one.
  'POST reset': ['open', async ({ env, body }) => {
    const next = String(body.next || ''), salt = code(24), at = String(Date.now());
    if (next.length < 10 || next.length > 200) throw new Refuse(400, 'Use at least 10 characters.');
    if (next === env.admin.first) throw new Refuse(400, 'Choose a password different from the first one.');
    const key = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(body.key || '').slice(0, 200))));
    const [[done]] = await env.db([
      [`with used as (delete from staff where name = '#reset' and hash = $1 and at::bigint > $5::bigint returning name)
        insert into staff (name, salt, hash, at) select $2, $3, $4, $5 from used on conflict (name) do update set salt = excluded.salt, hash = excluded.hash, at = excluded.at returning name`, [key, env.admin.name, salt, await hash(next, salt), at]]]);
    if (!done) throw new Refuse(400, 'This link was already used or is too old. Ask for a new one.');
    await env.db([[`delete from tries where who = $1 or starts_with(who, $1 || '|')`, [env.admin.name]]]);
    return { name: env.admin.name, session: { staff: env.admin.name, pv: at } };
  }],
  'POST password': ['admin-new', async ({ env, me, body }) => {
    if (me.google) throw new Refuse(400, 'You sign in with Google, so there is no password to change.');
    const next = String(body.next || ''), [[own]] = await env.db([['select salt, hash from staff where name = $1', [me.name]]]);
    if (own && !same(await hash(String(body.current || ''), own.salt), own.hash)) throw new Refuse(400, 'The current password is not right.');
    if (next.length < 10 || next.length > 200) throw new Refuse(400, 'Use at least 10 characters.');
    if (next === env.admin.first) throw new Refuse(400, 'Choose a password different from the first one.');
    const salt = code(24), at = String(Date.now());
    await env.db([['insert into staff (name, salt, hash, at) values ($1, $2, $3, $4) on conflict (name) do update set salt = excluded.salt, hash = excluded.hash, at = excluded.at', [me.name, salt, await hash(next, salt), at]]]);
    return { session: { staff: me.name, pv: at } };
  }],

  'GET manage': ['admin', async ({ env }) => {
    const [items, regs] = await env.db([['select kind, id, data, rev from items order by made desc, id'], ['select event, count(*) n from regs group by event']]);
    const taken = Object.fromEntries(regs.map(r => [r.event, Number(r.n)])), out = { event: [], programme: [], scheme: [], photo: [], notice: [] };
    for (const r of items) { const d = row(r); if (out[r.kind]) out[r.kind].push(['event', 'programme'].includes(r.kind) ? { ...d, taken: taken[d.id] || 0 } : d); }
    return { items: out, limit: GALLERY_LIMIT, today: env.today() };
  }],
  'POST save': ['admin', async ({ env, body }) => {
    const K = Object.hasOwn(KINDS, body.kind) && KINDS[body.kind]; if (!K) throw new Refuse(400, 'Unknown kind.');
    const old = body.id ? await itemOf(env, body.kind, body.id) : null, given = body.fields || {}, d = {};
    if (body.id && !old) throw new Refuse(404, 'This was already deleted.');
    if (old && old.rev !== body.rev) throw new Refuse(409, 'Someone else just changed this. Close it and open it again.');
    for (const [f, clean] of Object.entries(K.fields)) d[f] = clean(f in given ? given[f] : old?.[f]);
    for (const [f, msg] of Object.entries(K.need)) if (!d[f]) throw new Refuse(400, msg);
    if (d.until && d.date && d.until < d.date) throw new Refuse(400, 'The last day is before the first day.');
    if (body.kind === 'photo' && !d.show.length && !d.top.length) throw new Refuse(400, 'Choose at least one place to show the photo.');
    const id = old ? old.id : code(10), limit = !old && body.kind === 'photo' ? GALLERY_LIMIT : 1e6;
    const [, saved] = await env.db([
      ['select pg_advisory_xact_lock(4022)'],
      old ? ['update items set data = $3::jsonb, rev = rev + 1 where kind = $1 and id = $2 and rev = $4::int returning id, data, rev', [body.kind, id, JSON.stringify(d), String(old.rev)]]
        : ['insert into items (kind, id, data) select $1, $2, $3::jsonb where (select count(*) from items where kind = $1) < $4::int returning id, data, rev', [body.kind, id, JSON.stringify(d), String(limit)]]]);
    if (!saved.length) throw old ? new Refuse(409, 'Someone else just changed this. Close it and open it again.') : new Refuse(400, `The gallery is full at ${GALLERY_LIMIT} photos. Delete an old one first.`);
    if (old && old.photo !== d.photo) await dropPhoto(env, old.photo);
    return { item: row(saved[0]) };
  }],
  'POST remove': ['admin', async ({ env, body }) => {
    const old = Object.hasOwn(KINDS, body.kind) && await itemOf(env, body.kind, body.id);
    if (!old) return {};
    await env.db([['delete from items where kind = $1 and id = $2', [body.kind, old.id]], ...(['event', 'programme'].includes(body.kind) ? [['delete from regs where event = $1', [old.id]]] : [])]);
    await dropPhoto(env, old.photo);
    return {};
  }],
  'POST photo': ['admin', async ({ env, body }) => {
    const b = String(body.data || '');
    if (!b || b.length > PHOTO_BYTES * 4 / 3 + 8 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b)) throw new Refuse(400, 'This photo could not be read, or it is too large.');
    const start = atob(b.slice(0, 16)), type = start.startsWith('\xff\xd8\xff') ? 'image/jpeg' : start.startsWith('\x89PNG') ? 'image/png' : '';
    if (!type) throw new Refuse(400, 'Use a JPG or PNG photo.');
    const id = code(16);
    // Uploads that were never used are cleared after a day.
    await env.db([[`delete from photos p where made < now() - interval '1 day' and not exists (select 1 from items where data->>'photo' = '/api/photo/' || p.id)`], ['insert into photos (id, type, body) values ($1, $2, $3)', [id, type, b]]]);
    return { photo: '/api/photo/' + id };
  }],
  'GET regs': ['admin', async ({ env, query }) => {
    const e = await joinable(env, query.event); if (!e) throw new Refuse(404, 'This was deleted.');
    const [rows] = await env.db([[`select member, data, to_char(made at time zone 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI') made from regs where event = $1 order by regs.made`, [e.id]]]);
    return { regs: rows.map(r => ({ member: r.member, made: r.made, ...JSON.parse(r.data) })) };
  }],
  'POST unregister': ['admin', async ({ env, body }) => {
    await env.db([['delete from regs where event = $1 and member = $2', [String(body.event), String(body.member)]]]);
    return {};
  }],
};
