/**
 * Shared item presentation for the DOM screens (offer card, compare card, result): name of the unit, its tag
 * (kind and maker, the signature with crown and colour), effect lines, icon from the cast atlas (ground form, read through Phaser's texture manager as a data URL, cached),
 * signed stat deltas, the power change in percent.
 */
import type Phaser from 'phaser';
import type { ItemSeed, StatId } from '../core/types';
import type { ItemCompare, StatDelta } from '../core/power';
import type { WeaponLine } from '../core/fieldswap';
import { statDef } from '../data/stats';
import { findUnit } from '../data/units';
import { findBase } from '../data/bases';
import { findAbility } from '../data/abilities';
import { ABILITY_KINDS } from '../core/types/mods';
import { RARITY } from '../art/palette';
import { CAST, groundFrame } from '../render/cast';
import { h } from './dom';
import { t } from '../i18n';

/** Display name of an item: the name of its fixed unit */
export const itemName = (it: { unit: string }): string => t('u.' + it.unit);
/** Glow of an item for CSS and icons: the signature shines, every other unit is plain chrome ('normal') */
export const glowOf = (it: { base: string }): 'signature' | 'normal' => (findBase(it.base)?.sig ? 'signature' : 'normal');
/**
 * Tag of a fixed unit (R13): a signature keeps its glow tag (crown + name, in its colour: shape for colour-blind
 * players, A§10); every other unit shows its kind and maker ("Klinge · Ferrox").
 */
export function unitTag(it: { maker: string; base: string; slot: string }): HTMLElement {
  if (glowOf(it) === 'signature') return h('span.rtag', { 'data-r': 'signature' }, h('i', RARITY.signature.shape), t('rar.signature'));
  const kind = it.slot === 'melee' || it.slot === 'ranged' ? t('w.' + it.base) : t('slot.' + it.slot);
  return h('span.rtag.unit', { 'data-r': 'normal' }, kind + ' · ' + t('mk.' + it.maker));
}
/** The fixed number effect of a unit as text: "+9 % Haltungsschaden" */
export function effectText(it: Pick<ItemSeed, 'unit'>): string {
  const u = findUnit(it.unit);
  const out: string[] = [];
  for (const k in u?.bonus ?? {}) {
    const v = u!.bonus[k as StatId] ?? 0;
    out.push(deltaStr(k as StatId, 0, v) + ' ' + t('stat.' + k));
  }
  return out.join(' · ');
}
/** ABILITY_KINDS index of an ability (its glyph) */
export const compiledKind = (id: string): number => ABILITY_KINDS.indexOf(findAbility(id)?.kind as (typeof ABILITY_KINDS)[number]);
/** Effect line of a unit card (null when it has none) */
export function effectLine(it: Pick<ItemSeed, 'unit'>): HTMLElement | null {
  const tx = effectText(it);
  return tx ? h('p.cc-fx', h('small.dim', t('card.effect') + ' '), tx) : null;
}
/** The acting effect of a unit (its name and what it does; Teil 3.1b), null when it has none */
export function fxLine(text: string | null, glow: string): HTMLElement | null {
  return text ? h('p.cc-legend', { 'data-r': glow }, text) : null;
}
/** «wird Schrott»: this find goes over the collection cap and becomes scrap after the mission (R13) */
export function scrapLine(scrap: boolean): HTMLElement | null {
  return scrap ? h('p.cc-scrap', t('card.scrap')) : null;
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
  const box = h('span.icon', { 'data-r': glowOf(it), style: `width:${size}px;height:${size}px` });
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
/** Stat rows with green / red arrows (compare card) */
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
export const fmtDmg = (v: number): string => (v < 10 ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v)));
