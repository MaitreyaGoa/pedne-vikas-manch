// Checks who may do what, against a real local Postgres. The database named in DATABASE_URL is emptied first.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
process.env.PORT ||= '8199';
const base = `http://localhost:${process.env.PORT}`;
{ if (!/test/.test(new URL(process.env.DATABASE_URL).pathname)) throw new Error('Use a database with "test" in its name.'); const c = new pg.Client(process.env.DATABASE_URL); await c.connect(); await c.query('drop table if exists regs, members, items, photos, staff, tries'); await c.end(); }
const dev = await import('./dev.mjs');
after(() => dev.close());

const person = () => { let cookie = ''; const keep = r => { for (const c of r.headers.getSetCookie()) cookie = c.split(';')[0]; return r; };
  return {
    get: async p => { const r = keep(await fetch(base + '/api/' + p, { headers: { cookie }, redirect: 'manual' })); return { status: r.status, headers: r.headers, ...(await r.json().catch(() => ({}))) }; },
    post: async (p, body = {}, origin = base) => { const r = keep(await fetch(base + '/api/' + p, { method: 'POST', headers: { cookie, origin, 'content-type': 'application/json' }, body: JSON.stringify(body) })); return { status: r.status, ...(await r.json()) }; },
    get cookie() { return cookie; }, set cookie(v) { cookie = v; } }; };
const member = async n => { const p = person(); await p.get(`auth/dev?email=${n}@example.com`); return p; };
const day = n => new Date(Date.now() + 330 * 60000 + n * 86400000).toISOString().slice(0, 10);
const match = (more = {}) => ({ kind: 'event', fields: { name: 'Football', cat: 'youth-sports', date: day(5), place: 'Pernem ground', open: true, ...more } });
const who = { name: 'Test', phone: '98000 00000', village: 'Korgao', adult: true };
const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200)]).toString('base64');
let admin, visitor;

before(async () => {
  admin = person(); visitor = person();
  await visitor.get('public');
  assert.equal((await admin.post('login', { name: 'admin', password: 'first-password' })).status, 200);
  assert.equal((await admin.get('manage')).status, 403, 'nothing until the first password is replaced');
  assert.equal((await admin.post('password', { next: 'first-password' })).status, 400);
  assert.equal((await admin.post('password', { next: 'admin-own-password' })).status, 200);
});
test('the first password stops working', async () => assert.equal((await person().post('login', { name: 'admin', password: 'first-password' })).status, 401));
test('starting content is there, and visitors see no private fields', async () => {
  const r = await visitor.get('public');
  assert.equal(r.status, 200); assert.equal(r.schemes.length, 7); assert.equal(r.photos.length, 12); assert.ok(r.programmes.length > 70); assert.equal(r.events.length, 0);
  assert.match(r.headers.get('cdn-cache-control'), /max-age=120/);
});
test('visitors and members cannot manage anything', async () => {
  for (const p of [visitor, await member('plain')]) {
    for (const g of ['manage', 'regs?event=x']) assert.equal((await p.get(g)).status, 401);
    for (const x of ['save', 'remove', 'photo', 'unregister', 'password']) assert.equal((await p.post(x, match())).status, 401, x);
  }
});
test('the admin manages every section, and an admin Google address does too', async () => {
  for (const cat of ['youth-education', 'youth-sports', 'women-skills']) assert.equal((await admin.post('save', match({ cat }))).status, 200);
  const g = await member('office'); assert.equal((await g.get('me')).who, 'admin'); assert.equal((await g.post('save', match())).status, 200);
  assert.equal((await g.post('password', { next: 'something-long' })).status, 400);
});
test('changes from another website are refused', async () => assert.equal((await admin.post('save', match(), 'https://evil.example')).status, 403));
test('a changed cookie is refused', async () => {
  const p = person(), [v, exp] = admin.cookie.split('=')[1].split('.'); p.cookie = `pv_user=${v}.${exp}.${'A'.repeat(43)}`; assert.equal((await p.get('manage')).status, 401);
});
test('bad values are cleaned', async () => {
  const r = await admin.post('save', { kind: 'notice', fields: { name: 'Hi', link: 'javascript:alert(1)', photo: 'https://evil.example/x.jpg' } });
  assert.equal(r.item.link, ''); assert.equal(r.item.photo, '');
  assert.equal((await admin.post('save', match({ date: '2026-13-45' }))).status, 400);
  assert.equal((await admin.post('save', match({ until: day(1) }))).status, 400);
});
test('two people editing the same thing do not overwrite each other', async () => {
  const { item } = await admin.post('save', match());
  assert.equal((await admin.post('save', { kind: 'event', id: item.id, rev: 1, fields: { name: 'A' } })).status, 200);
  assert.equal((await admin.post('save', { kind: 'event', id: item.id, rev: 1, fields: { name: 'B' } })).status, 409);
});
test('registering, changing and cancelling', async () => {
  const { item } = await admin.post('save', match({ team: true })), m = await member('reg');
  assert.equal((await visitor.post('register', { event: item.id, ...who })).status, 401);
  assert.equal((await m.post('register', { event: item.id, ...who })).status, 400, 'team name is needed');
  assert.equal((await m.post('register', { event: item.id, ...who, team: 'A', phone: '12' })).status, 400);
  assert.equal((await m.post('register', { event: item.id, ...who, team: 'A', adult: false })).status, 400, 'guardian is needed');
  assert.equal((await m.post('register', { event: item.id, ...who, team: 'A' })).status, 200);
  assert.equal((await m.post('register', { event: item.id, ...who, team: 'B' })).status, 200);
  const l = (await admin.get('regs?event=' + item.id)).regs; assert.equal(l.length, 1); assert.equal(l[0].team, 'B');
  const me = await m.get('me'); assert.equal(me.regs[item.id].team, 'B'); assert.equal(me.phone, '9800000000');
  assert.deepEqual((await (await member('other')).get('me')).regs, {});
  await m.post('cancel', { event: item.id }); assert.equal((await admin.get('regs?event=' + item.id)).regs.length, 0);
});
test('an event is never overfilled, even when many press at once', async () => {
  const { item } = await admin.post('save', match({ places: 3 })), many = await Promise.all([...Array(10).keys()].map(i => member('m' + i)));
  const r = await Promise.all(many.map(m => m.post('register', { event: item.id, ...who })));
  assert.equal(r.filter(x => x.status === 200).length, 3); assert.equal(r.filter(x => x.status === 409).length, 7);
  const e = (await visitor.get('public?fresh=1')).events.find(x => x.id === item.id); assert.equal(e.left, 0); assert.equal(e.shut, 'All places are taken.');
  const kept = many[r.findIndex(x => x.status === 200)]; assert.equal((await kept.post('register', { event: item.id, ...who, village: 'Mandrem' })).status, 200, 'someone inside can still edit');
});
test('closed, cancelled, hidden and past events take nobody', async () => {
  const m = await member('late');
  for (const x of [{ open: false }, { cancelled: true }, { hidden: true }, { date: day(-3) }, { close: day(-1) }]) {
    const { item } = await admin.post('save', match(x)); assert.ok([400, 404].includes((await m.post('register', { event: item.id, ...who })).status), JSON.stringify(x));
    if (x.hidden || x.date) assert.ok(!(await visitor.get('public?fresh=1')).events.some(e => e.id === item.id));
  }
});
test('photos: only real pictures, cleared when replaced, gallery limited', async () => {
  assert.equal((await admin.post('photo', { data: Buffer.from('<svg onload=alert(1)>').toString('base64') })).status, 400);
  const up = await admin.post('photo', { data: jpg }); assert.equal(up.status, 200);
  const { item } = await admin.post('save', { kind: 'photo', fields: { name: 'P', photo: up.photo, show: ['youth'] } });
  const f = await fetch(base + up.photo); assert.equal(f.headers.get('content-type'), 'image/jpeg'); assert.match(f.headers.get('cache-control'), /immutable/);
  await admin.post('remove', { kind: 'photo', id: item.id }); assert.equal((await fetch(base + up.photo)).status, 404);
  let last; for (let i = 0; i < 29; i++) last = await admin.post('save', { kind: 'photo', fields: { name: 'P' + i, photo: 'assets/events/volleyball.jpg', show: ['youth'] } });
  assert.equal(last.status, 400); assert.match(last.error, /full/);
});
test('a scheme saved with an official page that moved shows the new page, other links stay', async () => {
  const c = new pg.Client(process.env.DATABASE_URL); await c.connect();
  await c.query(`update items set data = data || '{"link":"https://dwcd.goa.gov.in/"}' where kind = 'scheme' and id in ('griha-aadhar', 'pm-vishwakarma')`); await c.end();
  const link = Object.fromEntries((await visitor.get('public')).schemes.map(s => [s.id, s.link]));
  assert.equal(link['griha-aadhar'], 'https://www.myscheme.gov.in/schemes/gas');
  assert.equal(link['pm-vishwakarma'], 'https://dwcd.goa.gov.in/');
});

test('people can say they are interested in a programme', async () => {
  const { item } = await admin.post('save', { kind: 'programme', fields: { name: 'Resume help', cat: 'youth-jobs' } }), m = await member('keen');
  assert.equal((await visitor.post('register', { event: item.id, ...who })).status, 401);
  assert.equal((await m.post('register', { event: 'nothing', ...who })).status, 404);
  assert.equal((await m.post('register', { event: item.id, ...who, phone: '1' })).status, 400);
  assert.equal((await m.post('register', { event: item.id, ...who })).status, 200);
  assert.equal((await m.post('register', { event: item.id, ...who, village: 'Mandrem' })).status, 200);
  assert.equal((await m.get('regs?event=' + item.id)).status, 401, 'members never see the list');
  assert.ok((await visitor.get('public?fresh=1')).programmes.every(p => !('taken' in p)));
  const l = (await admin.get('regs?event=' + item.id)).regs; assert.equal(l.length, 1); assert.equal(l[0].village, 'Mandrem');
  assert.equal((await admin.get('manage')).items.programme.find(p => p.id === item.id).taken, 1);
  await admin.post('remove', { kind: 'programme', id: item.id }); assert.deepEqual((await m.get('me')).regs, {});
});
test('deleting an account removes its registrations', async () => {
  const { item } = await admin.post('save', match()), m = await member('gone'); await m.post('register', { event: item.id, ...who });
  await m.post('forget'); assert.equal((await admin.get('regs?event=' + item.id)).regs.length, 0); assert.equal((await m.get('me')).who, null);
});
test('five wrong passwords, counting the one above, lock that person out for a while', async () => {
  const p = person(); for (let i = 0; i < 4; i++) assert.equal((await p.post('login', { name: 'admin', password: 'no' })).status, 401);
  assert.equal((await p.post('login', { name: 'admin', password: 'admin-own-password' })).status, 429);
});
test('a reset link works once, not when too old, and ends the lock', async () => {
  const { createHash } = await import('node:crypto'), c = new pg.Client(process.env.DATABASE_URL); await c.connect();
  const make = (key, ms) => c.query(`insert into staff (name, salt, hash, at) values ('#reset', '', $1, $2) on conflict (name) do update set hash = excluded.hash, at = excluded.at`, [createHash('sha256').update(key).digest('hex'), String(Date.now() + ms)]);
  const p = person(), next = 'brand-new-password';
  assert.equal((await p.post('reset', { key: '', next })).status, 400);
  await make('old-key', -1000); assert.equal((await p.post('reset', { key: 'old-key', next })).status, 400);
  await make('good-key', 60000);
  assert.equal((await p.post('reset', { key: 'bad-key', next })).status, 400);
  assert.equal((await p.post('reset', { key: 'good-key', next: 'short' })).status, 400);
  assert.equal((await p.post('reset', { key: 'good-key', next })).name, 'admin');
  assert.equal((await p.get('manage')).status, 200);
  assert.equal((await admin.get('manage')).status, 401, 'the old sign-in ends');
  assert.equal((await person().post('reset', { key: 'good-key', next })).status, 400);
  assert.equal((await person().post('login', { name: 'admin', password: next })).status, 200);
  await c.query(`delete from staff where name = 'admin'`); await make('k2', 60000);
  assert.equal((await person().post('reset', { key: 'k2', next })).status, 200, 'also before a first own password');
  await c.end();
});
