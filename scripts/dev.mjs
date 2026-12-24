// Runs the website and its server on this computer against a local Postgres: DATABASE_URL=postgres://… npm run dev
// Sign in as a member at /api/auth/dev?email=someone@example.com, or at /admin.html as admin with "first-password".
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
const root = path.resolve(import.meta.dirname, '..'), port = Number(process.env.PORT || 8123);
Object.assign(process.env, { DEV_LOGIN: '1', SESSION_SECRET: 'dev', ADMIN_FIRST_PASSWORD: 'first-password', ADMIN_EMAILS: 'office@example.com' });
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, types: { getTypeParser: () => v => v } });
globalThis.pvSend = async queries => {
  const c = await pool.connect();
  try { await c.query('begin'); const out = []; for (const [q, v] of queries) out.push((await c.query(q, v)).rows); await c.query('commit'); return out; }
  catch (e) { await c.query('rollback'); throw e; } finally { c.release(); }
};
const api = await import('../api/index.js');
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
export const server = http.createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const url = new URL(req.url, `http://localhost:${port}`);
  if (url.pathname.startsWith('/api/')) {
    const out = await api[req.method === 'POST' ? 'POST' : 'GET'](new Request(url, { method: req.method, headers: req.headers, body: req.method === 'POST' ? Buffer.concat(chunks) : undefined }));
    const h = Object.fromEntries([...out.headers].filter(([k]) => k !== 'set-cookie')), c = out.headers.getSetCookie(); if (c.length) h['set-cookie'] = c.map(x => x.replace(' Secure;', ''));
    res.writeHead(out.status, h); return res.end(Buffer.from(await out.arrayBuffer()));
  }
  const f = path.join(root, path.normalize(url.pathname === '/' ? '/index.html' : url.pathname));
  if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': type[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
}).listen(port, () => console.log(`http://localhost:${port}`));
export const close = () => { server.close(); server.closeAllConnections(); return pool.end(); };
