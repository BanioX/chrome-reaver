// Packt dist/ in einen einzigen Cloudflare-Worker (ohne Assets-Upload).
// Nötig, wenn der Upload über die Assets-API nicht geht, z. B. hinter einem Proxy, der den Authorization-Header ersetzt.
// Aufruf: node scripts/cf-embed.mjs [zielordner] [quellordner] [worker-name]. Ausrollen: erst die Teil-Worker in s1, s2 ... (npx wrangler deploy je Ordner), zuletzt der Haupt-Worker im Zielordner.
// Jede Datei wird als Data-Modul (ArrayBuffer) eingebunden: kein Dekodieren pro Anfrage (Gratis-Plan: 10 ms Rechenzeit).
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, rmSync, copyFileSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';

const out = process.argv[2] ?? '.cf';
const src0 = process.argv[3] ?? 'dist';
const name = process.argv[4] ?? 'chrome-reaver';
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json',
};
rmSync(out, { recursive: true, force: true });
// Das Paket eines Workers darf gzip 10 MiB nicht ueberschreiten (E-074). Darum verteilt das Skript die Dateien nach
// gepackter Groesse: der Haupt-Worker (index.html, Skripte, kleine Bilder) bis BUDGET, der Rest auf Teil-Worker
// `<name>-s1`, `<name>-s2` ... (je hoechstens BUDGET). Der Haupt-Worker leitet deren Pfade per Service-Binding weiter.
const BUDGET = 6 * 1024 * 1024;
const files = [];
const walk = (d) => {
  for (const n of readdirSync(d).sort()) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (TYPES[extname(n)]) {
      const data = readFileSync(p);
      files.push({ p, path: '/' + relative(src0, p).split('\\').join('/'), ext: extname(n), data, gz: gzipSync(data, { level: 9 }).length });
    }
  }
};
walk(src0);
const must = (f) => f.path === '/index.html' || f.path === '/sw.js' || f.path.endsWith('.webmanifest');
const groups = [{ files: [], gz: 0 }];
const rest = [];
for (const f of [...files].sort((a, b) => a.gz - b.gz)) {
  if (must(f) || groups[0].gz + f.gz <= BUDGET) { groups[0].files.push(f); groups[0].gz += f.gz; } else rest.push(f);
}
for (const f of rest.sort((a, b) => b.gz - a.gz)) {
  let g = groups.slice(1).find((x) => x.gz + f.gz <= BUDGET);
  if (!g) { g = { files: [], gz: 0 }; groups.push(g); }
  g.files.push(f); g.gz += f.gz;
}
function build(dir, g, wname, remote, bindings) {
  mkdirSync(join(dir, 'f'), { recursive: true });
  const imports = [];
  const table = [];
  g.files.sort((a, b) => (a.path < b.path ? -1 : 1)).forEach((f, i) => {
    copyFileSync(f.p, join(dir, 'f', `${i}.bin`));
    imports.push(`import f${i} from './f/${i}.bin';`);
    const meta = {
      t: TYPES[f.ext],
      e: '"' + createHash('sha1').update(f.data).digest('hex').slice(0, 16) + '"',
      c: f.path.startsWith('/assets/') && /-[\w-]{8}\.(js|css)$/.test(f.path) ? 'public, max-age=31536000, immutable' : must(f) ? 'no-cache' : 'public, max-age=86400',
    };
    table.push(`  ${JSON.stringify(f.path)}: [f${i}, ${JSON.stringify(meta)}],`);
  });
  const code = `${imports.join('\n')}
const F = {
${table.join('\n')}
};
const R = ${JSON.stringify(remote)};
export default {
  async fetch(req, env) {
    let p = new URL(req.url).pathname;
    if (p.endsWith('/')) p += 'index.html';
    if (R[p]) return env[R[p]].fetch(req);
    let f = F[p];
    if (!f) {
      if (p.slice(p.lastIndexOf('/')).includes('.')) return new Response('Nicht gefunden', { status: 404 });
      f = F['/index.html'];
      if (!f) return new Response('Nicht gefunden', { status: 404 });
    }
    const [body, m] = f;
    const h = { 'content-type': m.t, 'cache-control': m.c, etag: m.e, 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex, nofollow' };
    if (req.headers.get('if-none-match') === m.e) return new Response(null, { status: 304, headers: h });
    return new Response(req.method === 'HEAD' ? null : body, { headers: h });
  },
};
`;
  writeFileSync(join(dir, 'worker.js'), code);
  const cfg = { name: wname, main: 'worker.js', compatibility_date: '2025-09-01', workers_dev: true };
  if (bindings.length) cfg.services = bindings;
  writeFileSync(join(dir, 'wrangler.jsonc'), JSON.stringify(cfg, null, 2));
}
const remote = {};
const bindings = [];
groups.slice(1).forEach((g, i) => {
  const sn = `${name}-s${i + 1}`;
  build(join(out, `s${i + 1}`), g, sn, {}, []);
  bindings.push({ binding: `S${i + 1}`, service: sn });
  for (const f of g.files) remote[f.path] = `S${i + 1}`;
});
build(out, groups[0], name, remote, bindings);
console.log(groups.map((g, i) => `${i === 0 ? 'Haupt' : 'Teil ' + i}: ${g.files.length} Dateien, gzip ${(g.gz / 1024).toFixed(0)} KiB`).join('; '));
