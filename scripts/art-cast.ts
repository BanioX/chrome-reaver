/**
 * Contact sheets of the cast atlas (enemies, tear sequence, boss, icons, mock room). Called by scripts/art-sheets.ts;
 * draws from the packed pages exactly like the renderer would (frame rect + anchor, weapons at the grip).
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { encodePng } from './png';
import { Img, rgba } from '../src/art/voxel';
import { bakeCast, packCast, type CastManifest, type PackedCast } from '../src/art/cast';
import { USE } from '../src/art/anims';

type Cell = (dst: Img, x: number, y: number) => void;
const BG = 0x15181d, GRID = 0x1d2128;

export interface Cast { packed: PackedCast; m: CastManifest; }
let cached: Cast | null = null;
export function cast(): Cast {
  if (!cached) { const { entries, manifest } = bakeCast(); cached = { packed: packCast(entries), m: manifest }; }
  return cached;
}

/** Blit frame `name` with its anchor at (x, y); `dim` darkens (0..1), `scale` integer upscale. */
export function blit(dst: Img, name: string, x: number, y: number, dim = 0, scale = 1): void {
  const { packed } = cast();
  const f = packed.frames[name];
  if (!f) throw new Error('missing frame ' + name);
  const pg = packed.pages[f.p];
  for (let yy = 0; yy < f.h * scale; yy++) for (let xx = 0; xx < f.w * scale; xx++) {
    let c = pg.px[(f.y + ((yy / scale) | 0)) * pg.w + f.x + ((xx / scale) | 0)];
    if (!(c >>> 24)) continue;
    if (dim) { const k = 1 - dim; c = ((c & 0xff000000) | ((((c >>> 16) & 255) * k) << 16) | ((((c >>> 8) & 255) * k) << 8) | ((c & 255) * k)) >>> 0; }
    dst.set(Math.round(x - f.ax * scale) + xx, Math.round(y - f.ay * scale) + yy, c);
  }
}

/** Enemy frame with its weapon (behind or in front), like the renderer. */
export function enemy(dst: Img, kind: string, v: number, mask: number, anim: string, f: number, d: number, x: number, y: number): void {
  const { m } = cast();
  const name = `e/${kind}/${v}/${mask}/${anim}/${f}/${d}`;
  const data = m.data[name];
  const vr = m.enemies[kind].variants[v];
  const wpn = (behind: number) => {
    if (!data?.grip || !data.use || !vr.weapon) return;
    const mi = data.use & USE.melee ? 0 : 1;
    const g = data.grip.slice(mi * 5, mi * 5 + 5);
    if (g[4] !== behind) return;
    blit(dst, `w/${vr.weapon}/${vr.maker}/${g[2]}/${g[3]}`, x + g[0], y + g[1]);
  };
  wpn(1); blit(dst, name, x, y); wpn(0);
}

export function sheet(out: string, name: string, rows: Cell[][], scale = 2, cw = 56, ch = 72, gy = 60): void {
  const cols = Math.max(...rows.map((r) => r.length));
  const img = new Img(cols * cw, rows.length * ch);
  img.px.fill(rgba(BG));
  rows.forEach((row, ri) => row.forEach((cell, ci) => {
    for (let x = 0; x < cw; x++) img.set(ci * cw + x, ri * ch, rgba(GRID));
    for (let y = 0; y < ch; y++) img.set(ci * cw, ri * ch + y, rgba(GRID));
    cell(img, ci * cw + cw / 2, ri * ch + gy);
  }));
  const o = new Img(img.w * scale, img.h * scale);
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) o.px[y * o.w + x] = img.px[((y / scale) | 0) * img.w + ((x / scale) | 0)];
  writeFileSync(join(out, name + '.png'), encodePng(o.w, o.h, new Uint8Array(o.px.buffer)));
  console.log('wrote', name, o.w + 'x' + o.h);
}

const D8 = [0, 1, 2, 3, 4, 5, 6, 7];

/** Boss frame with its parts (torn parts left out), like the renderer. */
export function boss(dst: Img, state: string, f: number, d: number, x: number, y: number, torn: string[] = []): void {
  const { m } = cast();
  const name = `b/mahlwerk/${state}/${f}/${d}`;
  const parts = m.data[name].parts!;
  const pass = (behind: number) => { for (const [p, v] of Object.entries(parts)) if (v[2] === behind && !torn.includes(p)) blit(dst, `b/mahlwerk/${p}/${state}/${f}/${d}`, x + v[0], y + v[1]); };
  pass(1); blit(dst, name, x, y); pass(0);
}

export function castSheets(out: string, only: string[] | null): void {
  const want = (n: string) => !only || only.includes(n);
  const { m } = cast();
  const e = (kind: string, v: number, mask: number, a: string, f: number, d: number): Cell => (dst, x, y) => enemy(dst, kind, v, mask, a, f, d, x, y);
  if (want('h_enemies')) {
    // every humanoid variant: idle in 8 directions + windup and attack at dir 1
    const rows: Cell[][] = [];
    for (const [kind, k] of Object.entries(m.enemies)) for (const v of k.variants) {
      if (k.body === 'humanoid') rows.push([...D8.map((d) => e(kind, v.id, 0, 'idle', 0, d)), e(kind, v.id, 0, 'windup', 1, 1), e(kind, v.id, 0, 'attack', 1, 1), e(kind, v.id, 0, 'stagger', 0, 1)]);
      else rows.push([...[0, 2, 4, 6, 8, 10, 12, 14].map((d) => e(kind, 0, 0, 'idle', 0, d)), e(kind, 0, 0, 'windup', 1, 2), e(kind, 0, 0, 'attack', 0, 2), e(kind, 0, 0, 'stagger', 0, 2)]);
    }
    sheet(out, 'h_enemies', rows, 2, 48, 58, 48);
  }
  if (want('i_boss')) {
    const b = (st: string, f: number, d: number, torn: string[] = []): Cell => (dst, x, y) => boss(dst, st, f, d, x, y, torn);
    const rows: Cell[][] = [[0, 2, 4, 6, 8, 10, 12, 14].map((d) => b('idle', 0, d))];
    rows.push(Object.entries(m.boss.states).flatMap(([st, n]) => Array.from({ length: Math.min(n, 2) }, (_, f) => b(st, n > 2 ? f + 1 : f, 3))).slice(0, 8));
    rows.push(Object.entries(m.boss.states).flatMap(([st, n]) => Array.from({ length: Math.min(n, 2) }, (_, f) => b(st, n > 2 ? f + 1 : f, 3))).slice(8, 16));
    rows.push([b('idle', 0, 3, ['claw']), b('idle', 0, 3, ['hopper']), b('idle', 0, 11, ['hopper']), b('idle', 0, 3, ['fist']), b('idle', 0, 3, ['claw', 'hopper', 'fist']),
      (dst, x, y) => blit(dst, 'b/mahlwerk/wreck/0/3', x, y), ...['claw', 'hopper', 'fist'].map((p): Cell => (dst, x, y) => blit(dst, `b/mahlwerk/torn/${p}/1`, x, y - 20))]);
    sheet(out, 'i_boss', rows, 1, 150, 130, 105);
  }
  if (want('j_items')) {
    const rows: Cell[][] = [];
    const R = m.items.rarities;
    for (const mk of m.items.makers) rows.push(m.items.bases.map((b, i): Cell => (dst, x, y) => { blit(dst, `i/frame/${R[i % R.length]}`, x, y - 26); blit(dst, `i/${b}/${mk}`, x, y - 26); }));
    for (const mk of m.items.makers) rows.push(m.items.bases.map((b): Cell => (dst, x, y) => { blit(dst, `g/${b}/${mk}/1`, x - 8, y - 30); blit(dst, `g/${b}/${mk}/5`, x + 8, y - 14); }));
    rows.push(R.map((r): Cell => (dst, x, y) => { blit(dst, `i/frame/${r}`, x, y - 26); blit(dst, 'i/blade/nivex', x, y - 26); blit(dst, `m/${r}`, x, y + 6); }));
    sheet(out, 'j_items', rows, 2, 50, 60, 52);
  }
  if (want('h_tear')) {
    // tear sequence of every humanoid kind (ferrox and nivex): masks in idle, torn parts, wrecks
    const rows: Cell[][] = [];
    for (const [kind, k] of Object.entries(m.enemies)) if (k.body === 'humanoid') for (const v of k.variants.filter((x) => x.id === 0 || x.id === k.variants.length - 1)) {
      const masks = Object.keys(k.masks).map(Number);
      rows.push([
        ...masks.slice(0, -1).flatMap((mk) => [e(kind, v.id, mk, 'idle', 0, 1), e(kind, v.id, mk, 'stagger', 1, 1)]),
        e(kind, v.id, masks[masks.length - 1], 'death', 2, 1),
        ...k.tear.map((_t, i): Cell => (dst, x, y) => blit(dst, `e/${kind}/${v.id}/part/${i}/1`, x, y - 14)),
        ...masks.map((mk): Cell => (dst, x, y) => blit(dst, `e/${kind}/${v.id}/${mk}/wreck/0/1`, x, y)),
      ]);
    }
    rows.push([(dst, x, y) => { blit(dst, 'fx/elite_ring', x, y); blit(dst, 'fx/elite_glow', x, y - 14); enemy(dst, 'gunner', 1, 0, 'idle', 0, 1, x, y); }, (dst, x, y) => blit(dst, 'fx/weak', x, y - 20)]);
    sheet(out, 'h_tear', rows, 2, 44, 58, 48);
  }
  if (want('k_room')) {
    // mock room: floor, belts, walls with doors and the grinder, props, units and loot (renderer order: by ground y)
    const T = m.props.tile, W = 14, H = 9;
    sheet(out, 'k_room', [[(dst, x0, y0) => {
      const ox = x0 - (W * T) / 2, oy = y0 - H * T + 4;
      const mat = (tx: number, ty: number) => (ty === 0 ? 'hazard' : (tx + ty) % 7 === 0 ? 'grate' : tx < 3 ? 'sand' : tx > 11 ? 'slag' : ty % 4 === 2 ? 'concrete' : 'plate');
      for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) blit(dst, ty === 5 && tx >= 2 && tx <= 11 ? 'p/belt/1' : `p/floor/${mat(tx, ty)}/${(tx * 3 + ty) % 2}`, ox + tx * T, oy + ty * T);
      for (let tx = 3; tx <= 10; tx += 3) blit(dst, 'p/arrow/on', ox + tx * T + 16, oy + 5 * T + 16);
      blit(dst, 'p/presszone/0/0', ox + 12 * T, oy + 3 * T);
      const items: [number, number, () => void][] = [];
      const at = (gx: number, gy: number, f: (x: number, y: number) => void) => items.push([gy, gx, () => f(ox + gx, oy + gy)]);
      for (let tx = 0; tx < W; tx++) if (tx !== 3 && tx !== 10 && (tx < 5 || tx > 8)) at(tx * T + 16, 4, (x, y) => blit(dst, `p/wall/${tx % 4 === 0 ? 'pillar' : tx % 4 === 2 ? 'vent' : 'plate'}/0`, x, y));
      at(3 * T + 16, 6, (x, y) => { blit(dst, 'p/door/open/0', x, y); const d = m.data['p/door/open/0'].pt!.icon; blit(dst, 'r/elite', x + d[0], y + d[1]); });
      at(10 * T + 16, 6, (x, y) => { blit(dst, 'p/door/locked/0', x, y); const d = m.data['p/door/locked/0'].pt!.icon; blit(dst, 'r/cache', x + d[0], y + d[1]); });
      at(6 * T + 32, 8, (x, y) => blit(dst, 'p/grinder/1/0', x, y));
      at(12 * T, 3 * T + 12, (x, y) => blit(dst, 'p/press/mid/0', x, y));
      at(1 * T, 7 * T, (x, y) => blit(dst, 'p/scrap/0/1', x, y));
      at(13 * T, 7 * T + 10, (x, y) => blit(dst, 'p/scrap/2/0', x, y));
      at(1 * T + 10, 2 * T, (x, y) => blit(dst, 'p/cache/open/0', x, y));
      at(6 * T + 16, 2 * T + 30, (x, y) => boss(dst, 'idle', 0, 4, x, y));
      at(4 * T, 4 * T, (x, y) => enemy(dst, 'slasher', 1, 0, 'windup', 1, 1, x, y));
      at(9 * T, 4 * T + 6, (x, y) => enemy(dst, 'gunner', 2, 0, 'attack', 0, 3, x, y));
      at(5 * T, 7 * T, (x, y) => { blit(dst, 'fx/elite_ring', x, y); enemy(dst, 'shield_guard', 0, 1, 'idle', 0, 7, x, y); });
      at(8 * T, 7 * T + 8, (x, y) => enemy(dst, 'kamikaze', 1, 0, 'move', 1, 5, x, y));
      at(10 * T, 6 * T + 20, (x, y) => blit(dst, 'e/ram_drone/0/0/windup/0/10', x, y));
      at(11 * T, 2 * T + 20, (x, y) => blit(dst, 'e/repair_drone/0/0/windup/0/9', x, y));
      at(7 * T, 8 * T, (x, y) => blit(dst, 'e/slasher/2/1/wreck/0/3', x, y));
      at(3 * T, 6 * T + 24, (x, y) => { blit(dst, 'g/hammer/ferrox/2', x, y - 6); blit(dst, 'm/legendary', x, y - 18); });
      items.sort((a, b) => a[0] - b[0] || a[1] - b[1]).forEach((i) => i[2]());
    }]], 2, W * 32 + 8, H * 32 + 50, H * 32 + 40);
  }
  if (want('h_anims')) {
    const rows: Cell[][] = [];
    for (const [kind, v] of [['slasher', 1], ['gunner', 3], ['shield_guard', 0], ['kamikaze', 1]] as const) {
      const a = m.enemies[kind].masks[0];
      rows.push(Object.entries(a).filter(([n]) => n !== 'wreck').flatMap(([n, c]) => Array.from({ length: c }, (_, f) => e(kind, v, 0, n, f, 1))));
    }
    sheet(out, 'h_anims', rows, 2, 40, 58, 48);
  }
}
