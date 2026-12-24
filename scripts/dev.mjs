/**
 * Local test server: the built site (dist/) + the /api functions, like Vercel does.
 *   npm run build && node --env-file=.env.local scripts/dev.mjs      -> http://localhost:3000
 * .env.local needs at least DATABASE_URL (and SLIQ_* / SMTP_* to test those parts).
 */
import { createServer } from 'node:http';
import { readFileSync, existsSync, rmSync } from 'node:fs';
import { join, extname } from 'node:path';
import { build } from 'esbuild';
import { readdirSync } from 'node:fs';

const PORT = Number(process.env.PORT || 3000);
const out = '.dev-api';
rmSync(out, { recursive: true, force: true });
const entries = readdirSync('api').filter((f) => f.endsWith('.ts')).map((f) => `api/${f}`);
await build({ entryPoints: entries, outdir: out, bundle: true, platform: 'node', format: 'esm', packages: 'external', logLevel: 'warning' });
const handlers = {};
for (const f of entries) {
  const name = f.slice(4, -3);
  handlers[name] = await import(join(process.cwd(), out, `${name}.js`));
}

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  // same rewrites as vercel.json
  const wellKnown = { '/.well-known/assetlinks.json': 'assetlinks', '/.well-known/apple-app-site-association': 'aasa' }[url.pathname];
  if (wellKnown) { url.pathname = '/api/fn'; url.search = `?name=${wellKnown}`; }
  try {
    if (url.pathname.startsWith('/api/')) {
      const h = handlers[url.pathname.slice(5)];
      const fn = h && h[req.method];
      if (!fn) { res.writeHead(404).end('Not found'); return; }
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const headers = { ...req.headers, 'x-forwarded-for': req.socket.remoteAddress || '' };
      const request = new Request(url, { method: req.method, headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) });
      const r = await fn(request);
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(Buffer.from(await r.arrayBuffer()));
      return;
    }
    let file = join('dist', url.pathname);
    if (!existsSync(file) || url.pathname === '/' || !extname(file)) file = 'dist/index.html';
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  } catch (e) {
    console.error(e);
    res.writeHead(500).end('Server error');
  }
}).listen(PORT, () => console.log(`DigiKarz on http://localhost:${PORT}`));
