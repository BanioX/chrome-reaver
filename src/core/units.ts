/**
 * Feste Einheiten (Zielbild R13, Teil 3.1a E-081, 3.1b E-082): die Naht zwischen der Tabelle src/data/units.ts und
 * dem Gegenstand. Rein, nur zur Bau- und Ereigniszeit (nie im Welt-Schritt).
 *
 * - unitSeed(): Einheit -> Gegenstand (uid fehlt noch): id der Einheit, Grundform, Platz, Hersteller, Fähigkeiten.
 * - unitOf(): die Einheit eines Gegenstands (Werte, Effekt, Stärke liest man immer dort).
 * - pickUnit(): welche Einheit ein Fund ist (getragen: genau die des Gegners; sonst aus der Tragetabelle der Zone).
 * - scrapSurplus(): die Grenze der Sammlung (Waffen 2, sonst 1 Stück je Einheit); der Rest wird Schrott.
 */
import type { Rng } from './rng';
import type { EquipSlot, Item, ItemSeed, ItemSpec, LootCtx, SaveDataV2 } from './types';
import { findBase } from '../data/bases';
import { UNITS, UNIT_SCRAP, findUnit, unitCap, wornUnit, type UnitDef } from '../data/units';
import { zoneDef } from '../data/zones';

/** Der Gegenstand einer Einheit (ohne uid) */
export function unitSeed(u: UnitDef): ItemSeed {
  const base = findBase(u.base);
  if (!base) throw new Error('unit without base: ' + u.id);
  const seed: ItemSeed = { unit: u.id, base: base.id, slot: base.slot, maker: u.maker };
  if (base.sig) seed.abilities = base.sig.abilities.slice();
  else if (u.abilities?.length) seed.abilities = u.abilities.slice();
  return seed;
}
/** Gegenstand einer Einheit per id (Tests, Start-Bau); wirft bei unbekannter id */
export function unitItem(id: string): ItemSeed {
  const u = findUnit(id);
  if (!u) throw new Error('unknown unit: ' + id);
  return unitSeed(u);
}
/** Die Einheit eines Gegenstands (undefined, wenn die id unbekannt ist) */
export const unitOf = (it: Pick<Item, 'unit'>): UnitDef | undefined => findUnit(it.unit);
/** Ein Gegenstand ist die Signatur eines Bosses (Glanz, eigene Inszenierung, mehr Schrott) */
export const isSig = (it: Pick<Item, 'base'>): boolean => !!findBase(it.base)?.sig;

/** Einheiten, die als Fund ohne Träger kommen können (Kiste, Boss-Beute, Raum-Belohnung), gewichtet nach der Zone */
function dropPool(zone: string, slot?: string): [UnitDef, number][] {
  const wear = zoneDef(zone).wear;
  const out: [UnitDef, number][] = [];
  for (const u of UNITS) {
    if (!u.drop) continue;
    const b = findBase(u.base);
    if (!b || (slot && b.slot !== slot)) continue;
    const n = UNITS.filter((x) => x.drop && x.base === u.base).length;
    out.push([u, (wear[u.base] ?? 1) / n]);
  }
  return out;
}
/**
 * Die Einheit eines Funds: Grundform gegeben = die Einheit, die der Träger hat (Leitsatz); sonst aus der Tragetabelle
 * der Zone, eingeschränkt auf den Platz, wenn einer gegeben ist.
 */
export function pickUnit(spec: ItemSpec, ctx: LootCtx, rng: Rng): UnitDef {
  if (spec.base) {
    const u = wornUnit(spec.base, spec.maker ?? '');
    if (u) return u;
  }
  let pool = dropPool(ctx.zone, spec.slot);
  if (!pool.length) pool = dropPool(ctx.zone);
  return rng.weighted(pool);
}

/** Uids, die in irgendeinem Bau ausgerüstet sind */
export function equipped(s: SaveDataV2): Set<number> {
  const out = new Set<number>();
  for (const b of s.builds) for (const k in b.equip) { const u = b.equip[k as EquipSlot]; if (u) out.add(u); }
  return out;
}
/** Schrott für ein Stück über der Grenze */
export const surplusScrap = (it: Pick<Item, 'base'>): number => (isSig(it) ? UNIT_SCRAP.signature : UNIT_SCRAP.unit);
/**
 * Die Grenze der Sammlung (R13): je Einheit höchstens unitCap Stück. Ausgerüstete bleiben immer (auch über der
 * Grenze, dann zählen sie zuerst), sonst die ältesten. Der Rest wird Schrott. Ändert `s` an Ort und Stelle und gibt
 * die Zahl der verschrotteten Stücke und den Schrott zurück.
 */
export function scrapSurplusInto(s: SaveDataV2): { n: number; scrap: number } {
  const eq = equipped(s);
  const byUnit = new Map<string, Item[]>();
  for (const it of s.stash) {
    const key = it.unit;
    let l = byUnit.get(key);
    if (!l) byUnit.set(key, (l = []));
    l.push(it);
  }
  const drop = new Set<number>();
  let scrap = 0;
  for (const list of byUnit.values()) {
    const cap = unitCap(list[0].slot);
    list.sort((a, b) => Number(eq.has(b.uid)) - Number(eq.has(a.uid)) || a.uid - b.uid);
    for (let i = 0; i < list.length; i++) {
      if (i < cap || eq.has(list[i].uid)) continue;
      drop.add(list[i].uid);
      scrap += surplusScrap(list[i]);
    }
  }
  if (drop.size) {
    s.stash = s.stash.filter((i) => !drop.has(i.uid));
    if (s.run) s.run.bag = s.run.bag.filter((u) => !drop.has(u));
    s.scrap += scrap;
  }
  return { n: drop.size, scrap };
}
/** Wie scrapSurplusInto, rein (neuer Spielstand) */
export function scrapSurplus(save: SaveDataV2): SaveDataV2 {
  const s = structuredClone(save);
  scrapSurplusInto(s);
  return s;
}
/** Wie viele Stück dieser Einheit schon in der Sammlung liegen */
export const ownedOf = (s: SaveDataV2, unit: string): number => s.stash.filter((i) => i.unit === unit).length;
/** Läge dieser Fund über der Grenze der Sammlung (würde am Ende des Einsatzes Schrott)? */
export const wouldScrap = (s: SaveDataV2, it: Pick<Item, 'unit' | 'slot'>): boolean => ownedOf(s, it.unit) >= unitCap(it.slot);
