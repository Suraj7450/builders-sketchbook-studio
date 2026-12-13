'use strict';
// Local full-stack development server mirroring Vercel's static public/ + /api/* serverless functions.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

// Load .env.local or .env without logging secret values
for (const file of ['.env.local', '.env']) {
 const p = path.join(__dirname, file);
 if (!fs.existsSync(p)) continue;
 for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
  if (!m) continue;
  let val = m[2];
  if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
  if (!process.env[m[1]]) process.env[m[1]] = val;
 }
}

const PORT = Number(process.env.PORT || 3000);
if (!process.env.SKETCHBOOK_PUBLIC_ORIGIN) process.env.SKETCHBOOK_PUBLIC_ORIGIN = `http://localhost:${PORT}`;

const MIME = {
 '.html': 'text/html; charset=utf-8',
 '.mjs': 'application/javascript; charset=utf-8',
 '.js': 'application/javascript; charset=utf-8',
 '.css': 'text/css; charset=utf-8',
 '.json': 'application/json; charset=utf-8',
 '.png': 'image/png',
 '.jpg': 'image/jpeg',
 '.jpeg': 'image/jpeg',
 '.webp': 'image/webp',
 '.svg': 'image/svg+xml'
};

const apiRoutes = {
 '/api/account': require('./api/account'),
 '/api/keys': require('./api/keys'),
 '/api/concept': require('./api/concept'),
 '/api/game-updates': require('./api/game-updates')
};

const server = http.createServer(async (req, res) => {
 const u = new URL(req.url, `http://localhost:${PORT}`);
 const handler = apiRoutes[u.pathname];
 if (handler) {
  const chunks = [];
  let size = 0;
  req.on('data', c => { size += c.length; if (size <= 5 * 1024 * 1024) chunks.push(c); });
  req.on('end', async () => {
   req.body = Buffer.concat(chunks).toString('utf8');
   const origEnd = res.end.bind(res);
   res.end = (data, ...rest) => {
    if (res.statusCode >= 400 && typeof data === 'string' && data.startsWith('{')) {
     try { console.warn(`[API ${res.statusCode}] ${u.pathname}:`, JSON.parse(data).error || ''); } catch {}
    }
    return origEnd(data, ...rest);
   };
   try { await handler(req, res); } catch (e) { console.error('[API 500]', u.pathname, e?.message); res.statusCode = 500; res.end('Internal error'); }
  });
  return;
 }

 let rel = u.pathname === '/' ? '/index.html' : decodeURIComponent(u.pathname);
 const safePath = path.normalize(path.join(__dirname, 'public', rel));
 if (!safePath.startsWith(path.join(__dirname, 'public'))) { res.statusCode = 403; return res.end('Forbidden'); }
 fs.readFile(safePath, (err, data) => {
  if (err) { res.statusCode = 404; return res.end('Not found'); }
  res.setHeader('Content-Type', MIME[path.extname(safePath).toLowerCase()] || 'application/octet-stream');
  res.end(data);
 });
});

server.listen(PORT, '127.0.0.1', () => {
 console.log(`Builder's Sketchbook 2.0 local server running at http://localhost:${PORT}`);
});
