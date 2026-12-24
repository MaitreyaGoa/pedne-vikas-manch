// The one server function. vercel.json sends every /api/ address here. It handles cookies and Google sign-in;
// the rules are in server/core.js.
import { handle, memberFor } from '../server/core.js';
import { database, neonSend } from '../server/db.js';

const DAYS = 60, STAFF_DAYS = 7, USER = 'pv_user', STATE = 'pv_state';
const enc = new TextEncoder();
const b64u = buf => Buffer.from(buf).toString('base64url');
const cookie = (n, v, age) => `${n}=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const readCookie = (req, n) => ((req.headers.get('cookie') || '').match(new RegExp(`(?:^|; )${n}=([^;]+)`)) || [])[1];
const json = (o, status = 200, headers = {}) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers } });
const go = (to, cookies = []) => { const h = new Headers({ Location: to, 'Cache-Control': 'no-store' }); cookies.forEach(c => h.append('Set-Cookie', c)); return new Response(null, { status: 303, headers: h }); };
const same = (a, b) => { if (!a || !b || a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };

async function hmac(msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(process.env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
async function sessionCookie(s) {
  if (!s) return cookie(USER, '', 0);
  const age = (s.staff ? STAFF_DAYS : DAYS) * 86400, p = b64u(JSON.stringify(s)) + '.' + (Math.floor(Date.now() / 1000) + age);
  return cookie(USER, p + '.' + await hmac(p), age);
}
async function readSession(req) {
  const [s, exp, sig] = (readCookie(req, USER) || '').split('.');
  if (!sig || !(Number(exp) > Date.now() / 1000) || !same(sig, await hmac(s + '.' + exp))) return null;
  try { return JSON.parse(Buffer.from(s, 'base64url').toString()); } catch { return null; }
}

let db;
const env = {
  db: q => (db ||= database(globalThis.pvSend || (x => neonSend(process.env.DATABASE_URL, x))))(q),
  admin: {
    name: (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase(), first: process.env.ADMIN_FIRST_PASSWORD || '',
    emails: (process.env.ADMIN_EMAILS || '').toLowerCase().split(/[,\s]+/).filter(x => x.includes('@')),
  },
  today: () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10),
};

/* After Google: an admin's address opens the admin screens, anyone else gets a member account. */
async function signIn(email, name, to, cookies = []) {
  if (env.admin.emails.includes(email.toLowerCase())) return go('/admin.html', [...cookies, await sessionCookie({ staff: email.toLowerCase() })]);
  return go('/#' + (to || 'me'), [...cookies, await sessionCookie({ member: await memberFor(env, email, name) })]);
}
async function google(req, url, step) {
  const id = process.env.GOOGLE_CLIENT_ID, secret = process.env.GOOGLE_CLIENT_SECRET, back = url.origin + '/api/auth/callback';
  if (step === 'dev' && process.env.DEV_LOGIN === '1' && !process.env.VERCEL) { const m = url.searchParams.get('email'); return signIn(m, m.split('@')[0], url.searchParams.get('to')); }
  if (!id || !secret) return go('/?problem=google#me');
  if (step === 'google') {
    const to = (url.searchParams.get('to') || '').replace(/[^a-z0-9-]/gi, '').slice(0, 60), state = b64u(crypto.getRandomValues(new Uint8Array(18))) + '.' + to;
    return go('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: id, redirect_uri: back, response_type: 'code', scope: 'openid email profile', state, prompt: 'select_account' }), [cookie(STATE, state, 600)]);
  }
  if (step !== 'callback') return json({ error: 'Not found.' }, 404);
  const clear = cookie(STATE, '', 0), code = url.searchParams.get('code'), state = readCookie(req, STATE);
  if (!code || !same(url.searchParams.get('state'), state)) return go('/?problem=google#me', [clear]);
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ code, client_id: id, client_secret: secret, redirect_uri: back, grant_type: 'authorization_code' }) });
  const tok = await r.json().catch(() => ({}));
  let c = {}; try { c = JSON.parse(Buffer.from(tok.id_token.split('.')[1], 'base64url').toString()); } catch { /* handled just below */ }
  // The token came straight from Google over TLS using our secret, so its contents can be read directly.
  if (!/^(https:\/\/)?accounts\.google\.com$/.test(c.iss) || c.aud !== id || !(c.exp > Date.now() / 1000) || !c.email || c.email_verified !== true) return go('/?problem=google#me', [clear]);
  return signIn(c.email, c.name, state.split('.')[1], [clear]);
}

async function run(req) {
  const url = new URL(req.url), path = (url.searchParams.get('p') ?? url.pathname.replace(/^\/api\/?/, '')).replace(/\/$/, '');
  // Behind Vercel the public address is in these headers.
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host'); if (host) url.host = host;
  if (req.headers.get('x-forwarded-proto')) url.protocol = req.headers.get('x-forwarded-proto').split(',')[0] + ':';
  if (!process.env.SESSION_SECRET || !(process.env.DATABASE_URL || globalThis.pvSend)) return json({ error: 'The website is not set up yet.' }, 503);
  try {
    if (path.startsWith('auth/')) return await google(req, url, path.slice(5));
    let body;
    if (req.method === 'POST') {
      // Only our own pages may send changes.
      if (req.headers.get('origin') !== url.origin || !(req.headers.get('content-type') || '').startsWith('application/json')) return json({ error: 'Refused.' }, 403);
      if (path === 'signout') return json({}, 200, { 'Set-Cookie': await sessionCookie(null) });
      body = await req.json().catch(() => ({}));
    }
    const ip = (req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for') || '').split(',')[0].trim().slice(0, 45);
    const r = await handle(env, { method: req.method, path, query: Object.fromEntries(url.searchParams), body, session: await readSession(req), ip });
    if (r.data.file) return new Response(Buffer.from(r.data.file.body, 'base64'), { headers: { 'Content-Type': r.data.file.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'CDN-Cache-Control': 'max-age=31536000' } });
    const { session, ...data } = r.data, headers = {};
    if (session !== undefined) headers['Set-Cookie'] = await sessionCookie(session);
    // Visitors share one copy of the public list for two minutes, which keeps the database quiet.
    if (path === 'public' && r.status === 200 && !url.searchParams.has('fresh')) { headers['Cache-Control'] = 'public, max-age=0, must-revalidate'; headers['CDN-Cache-Control'] = 'max-age=120, stale-while-revalidate=60'; }
    return json(data, r.status, headers);
  } catch (e) { console.error(e); return json({ error: 'Something went wrong. Please try again.' }, 500); }
}
export const GET = run, POST = run;
