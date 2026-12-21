/**
 * Backzeit und Grösse der Gegner-Sätze zur Laufzeit (E-083): je Typ und Ausführung die Sätze live, end und wpn,
 * ganz und mit jedem einzelnen abgerissenen Teil. `npx tsx scripts/bench-foe.ts [kind]`
 */
import { bakeFoe, type FoeReq } from '../src/art/foebake';
import { HUMANOIDS } from '../src/art/cast/enemies';

const only = process.argv[2];
let totMs = 0, totMiB = 0;
for (const k of Object.values(HUMANOIDS)) {
  if (only && k.id !== only) continue;
  for (const v of k.variants) {
    for (const [part, bits] of [["live", 0], ["end", 0], ["live", 2], ["end", 1], ["end", 6]] as [FoeReq['part'], number][]) {
      const t = performance.now();
      const s = bakeFoe({ kind: k.id, variant: v.id, bits, part });
      const ms = performance.now() - t;
      const mib = s.pages.reduce((a, p) => a + p.w * p.h * 4, 0) / 2 ** 20;
      totMs += ms; totMiB += mib;
      console.log(`${k.id}/${v.id} ${part} bits ${bits}: ${Object.keys(s.frames).length} Bilder, ${ms.toFixed(0)} ms, ${s.pages.length} Seiten ${s.pages.map((p) => p.w + 'x' + p.h).join(' ')}, ${mib.toFixed(2)} MiB`);
    }
  }
}
console.log(`gesamt ${totMs.toFixed(0)} ms, ${totMiB.toFixed(1)} MiB`);
