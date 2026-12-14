import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

/** Art signature: hash of every source in src/art (keys the persisted runtime atlas in IndexedDB). */
function artSig(): string {
  const h = createHash('sha1');
  for (const f of (readdirSync('src/art', { recursive: true }) as string[]).filter((f) => f.endsWith('.ts')).sort()) h.update(f).update(readFileSync(join('src/art', f)));
  return h.digest('hex').slice(0, 12);
}

/** Writes dist/precache.json: every file in dist/assets (the service worker caches them all, incl. the bake worker). */
function precacheList(): Plugin {
  let outDir = 'dist';
  return {
    name: 'precache-list',
    apply: 'build',
    configResolved(c) { outDir = c.build.outDir; },
    closeBundle() {
      const root = join(outDir, 'assets');
      const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
      const files = walk(root).filter((f) => !f.endsWith('.map')).map((f) => './' + relative(outDir, f).split('\\').join('/')).sort();
      writeFileSync(join(outDir, 'precache.json'), JSON.stringify(files));
    },
  };
}

export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(pkg.version), __ART_SIG__: JSON.stringify(artSig()) },
  server: { port: 5177 },
  preview: { port: 4177 },
  plugins: [precacheList()],
  worker: { format: 'es' },
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2500,
    rollupOptions: { output: { manualChunks: { phaser: ['phaser'] } } },
  },
});
