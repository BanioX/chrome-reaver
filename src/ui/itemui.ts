/**
 * Shared item presentation for the DOM screens (offer card, compare card, result, hangar): name, rarity by colour AND
 * shape, icon from the cast atlas (ground form, read through Phaser's texture manager as a data URL, cached),
 * signed stat deltas, the power change in percent.
 */
import type Phaser from 'phaser';
import type { ItemSeed, Rarity, StatId } from '../core/types';
import type { ItemCompare, StatDelta } from '../core/power';
import type { WeaponLine } from '../core/fieldswap';
import { statDef } from '../data/stats';
import { findProp } from '../data/props';
import { propValue } from '../core/items';
import { RARITY } from '../art/palette';
import { CAST, groundFrame } from '../render/cast';
import { h } from './dom';
import { t } from '../i18n';

/** Display name of an item: the name of its fixed unit (Teil 3.1a), else the base name */
export const itemName = (it: { base: string; unit?: string }): string => (it.unit ? t('u.' + it.unit) : t('w.' + it.base));
export const rarityCss = (r: Rarity): string => `var(--r-${r})`;
/** Rarity tag: shape sign + name, in the rarity colour (shape for colour-blind players, A§10) */
export function rarityTag(r: Rarity): HTMLElement {
  return h('span.rtag', { 'data-r': r }, h('i', RARITY[r]?.shape ?? ''), t('rar.' + r));
}
/**
 * Tag of a fixed unit (Teil 3.1a, R13): no rarity any more. A signature keeps its glow tag; every other unit shows
 * its slot and maker ("Klinge · Ferrox").
 */
export function unitTag(it: { rarity: Rarity; maker: string; base: string; slot: string }): HTMLElement {
  if (it.rarity === 'signature') return rarityTag('signature');
  const kind = it.slot === 'melee' || it.slot === 'ranged' ? t('w.' + it.base) : t('slot.' + it.slot);
  return h('span.rtag.unit', { 'data-r': 'normal' }, kind + ' · ' + t('mk.' + it.maker));
}
/** The fixed effect of a unit as text: "+9 % Haltungsschaden · +4 Panzer" (its fixed properties) */
export function effectText(it: Pick<ItemSeed, 'props' | 'gs'>): string {
  const out: string[] = [];
  for (const p of it.props ?? []) {
    const d = findProp(p.id);
    if (!d) continue;
    out.push(deltaStr(d.stat, 0, propValue(d, p.roll, it.gs)) + ' ' + t('stat.' + d.stat));
  }
  return out.join(' · ');
}
/** Effect line of a unit card (null when it has none) */
export function effectLine(it: Pick<ItemSeed, 'props' | 'gs'>): HTMLElement | null {
  const tx = effectText(it);
  return tx ? h('p.cc-fx', h('small.dim', t('card.effect') + ' '), tx) : null;
}

let tex: Phaser.Textures.TextureManager | null = null;
const urls = new Map<string, string>();
/** The texture manager the icons are read from (set once by the boot) */
export function setIconTextures(m: Phaser.Textures.TextureManager): void { tex = m; }
/** Data URL of a cast frame, or '' when the atlas is not there (tests without art) */
export function castUrl(frame: string | null): string {
  if (!frame || !tex) return '';
  let u = urls.get(frame);
  if (u === undefined) {
    try { u = tex.exists(CAST) && tex.get(CAST).has(frame) ? tex.getBase64(CAST, frame) : ''; } catch { u = ''; }
    urls.set(frame, u);
  }
  return u;
}
const groundKey = (it: { base: string; slot: string }): string => (it.slot === 'melee' || it.slot === 'ranged' ? it.base : it.slot);
/** Item icon: its ground form in a frame of the rarity colour */
export function itemIcon(it: ItemSeed, size = 40): HTMLElement {
  const u = castUrl(groundFrame(groundKey(it), it.maker, 1));
  const box = h('span.icon', { 'data-r': it.rarity, style: `width:${size}px;height:${size}px` });
  if (u) box.append(h('img', { src: u, alt: '', draggable: 'false' }));
  return box;
}
/** Icon of a room kind (door icon r/<kind>) */
export function roomIcon(kind: string, size = 16): HTMLElement {
  const u = castUrl('r/' + kind);
  return u ? h('img.ricon', { src: u, alt: '', style: `width:${size}px;height:${size}px` }) : h('span.ricon', { style: `width:${size}px;height:${size}px` });
}

/** A stat value change as text: '+12', '+8 %', '-0.3 s' */
export function deltaStr(stat: StatId, from: number, to: number): string {
  const d = statDef(stat), v = to - from, sg = v >= 0 ? '+' : '-', a = Math.abs(v);
  switch (d.fmt) {
    case 'int': return sg + Math.round(a);
    case 'pct': case 'mul': return sg + Math.round(a * 100) + ' %';
    case 'sec': return sg + a.toFixed(1) + ' s';
    case 'perSec': return sg + Math.round(a * 10) / 10 + '/s';
    case 'px': return sg + Math.round(a) + ' px';
  }
}
/** true when a formatted change reads as zero ('+0', '-0 %', '+0.0 s', '-0/s') */
export const zeroDelta = (s: string): boolean => /^[+-]0(\.0+)?(\s|\/|$)/.test(s);
/** Power change in percent of the current kit (kitPower score) */
export function powerPct(c: ItemCompare): number {
  return c.from.score > 0 ? Math.round((c.scoreDelta / c.from.score) * 100) : 0;
}
/** One-line summary of a comparison: power change and the count of better / worse stats */
export function deltaLine(pct: number, better: number, worse: number): HTMLElement {
  const cls = pct > 0 ? '.up' : pct < 0 ? '.down' : '.same';
  return h('span.dline',
    h('b' + cls, (pct > 0 ? '▲ +' : pct < 0 ? '▼ ' : '= ') + pct + ' % ' + t('card.power')),
    better ? h('span.up', ' ▲' + better) : null, worse ? h('span.down', ' ▼' + worse) : null);
}
/** Stat rows with green / red arrows (compare card, hangar) */
export function deltaRows(ds: readonly (StatDelta & { better: boolean })[], max = 99, weapon: readonly WeaponLine[] = []): HTMLElement {
  const box = h('div.deltas');
  // the weapon's own damage lines first (lead note H4)
  for (const w of weapon) {
    const v = w.to - w.from, sg = v >= 0 ? '+' : '-';
    box.append(h('div.drow.wl' + (w.better ? '.up' : '.down'), h('span', t('card.w.' + w.key)),
      h('b', (w.better ? '▲ ' : '▼ ') + fmtDmg(w.from) + ' → ' + fmtDmg(w.to) + ' (' + sg + fmtDmg(Math.abs(v)) + ')')));
  }
  // rows that round to zero ("-0 %") say nothing: drop them (lead note H3a)
  ds = ds.filter((d) => !zeroDelta(deltaStr(d.stat, d.from, d.to)));
  for (const d of ds.slice(0, max)) {
    box.append(h('div.drow' + (d.better ? '.up' : '.down'), h('span', t('stat.' + d.stat)), h('b', (d.better ? '▲ ' : '▼ ') + deltaStr(d.stat, d.from, d.to))));
  }
  if (ds.length === 0 && weapon.length === 0) box.append(h('div.drow.same', h('span', t('card.noChange'))));
  return box;
}
/** a damage number: one decimal below 10, whole above */
const fmtDmg = (v: number): string => (v < 10 ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v)));
/**
 * What makes a legendary or signature find better when it has no special text of its own (lead note H4): item
 * level, quality and number of properties against the equipped item; null when there is nothing to say.
 */
export function edgeLine(find: ItemSeed, eq: ItemSeed | null): HTMLElement | null {
  // Teil 3.1a: fixed units have no item level, quality or rolled properties to compare; the effect line says it
  if (find.unit) return null;
  if (find.rarity !== 'legendary' && find.rarity !== 'signature' && find.rarity !== 'ancient') return null;
  const parts: string[] = [];
  const np = (i: ItemSeed): number => i.props?.length ?? 0;
  if (!eq || find.gs > eq.gs) parts.push(t('card.gs', { n: find.gs }) + (eq ? ' (' + eq.gs + ')' : ''));
  if (!eq || find.quality > eq.quality) parts.push(t('card.quality', { n: find.quality }) + (eq ? ' (' + eq.quality + ')' : ''));
  if (!eq || np(find) > np(eq)) parts.push(t('card.props', { n: np(find) }) + (eq ? ' (' + np(eq) + ')' : ''));
  return parts.length ? h('p.cc-edge', '▲ ' + parts.join(' · ')) : null;
}
