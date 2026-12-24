/**
 * Builds the website (11 December design + admin + partner portal) into dist/index.html, one file.
 *   site/app.jsx     the app (React and other libraries are bundled inside it)
 *   site/backend.js  talks to /api (Vercel functions) instead of Supabase
 *   site/app.css     styles
 *   site/index.html  page shell (fonts, title, theme colour)
 * Run: npm run build      (Vercel runs this on every deploy)
 */
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync, copyFileSync, existsSync, readdirSync } from 'node:fs';

const r = await build({
  entryPoints: ['site/app.jsx'],
  bundle: true,
  format: 'esm',
  minify: true,
  write: false,
  jsx: 'transform',
  jsxFactory: '__h',
  jsxFragment: 'i.Fragment',
  target: 'es2020',
  legalComments: 'none',
  logLevel: 'warning',
});
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
// site/native.js: native features when the site runs inside the DigiKarz mobile app (does nothing in a browser)
const nat = await build({ entryPoints: ['site/native.js'], bundle: true, format: 'esm', minify: true, write: false, target: 'es2020', legalComments: 'none', logLevel: 'warning' });
const natJs = nat.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = readFileSync('site/app.css', 'utf8').replace(/<\/style/gi, '<\\/style');
const shell = readFileSync('site/index.html', 'utf8');
const marker = '<!-- build: css and app are put here by scripts/build-site.mjs -->';
if (!shell.includes(marker)) throw new Error('site/index.html is missing the build marker');
const html = shell.replace(marker, () => `<script type="module">${js}</script>\n  <script type="module">${natJs}</script>\n  <style>${css}</style>`);

mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
// anything in site/public (logos, robots.txt...) is copied as-is
if (existsSync('site/public')) for (const f of readdirSync('site/public')) copyFileSync(`site/public/${f}`, `dist/${f}`);
console.log(`dist/index.html  ${(html.length / 1024 / 1024).toFixed(2)} MB`);
