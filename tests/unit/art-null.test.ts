import { describe, expect, it } from 'vitest';
import { bakeSet, setsFor, CORE_ANIMS } from '../../src/art/bake';
import { ART_RES } from '../../src/art/hires';
import { LookAtlas } from '../../src/art/atlas';
import { STARTER_LOOK, SAMPLE_LOOKS, part, makerLook } from '../../src/art/looks';
import { MELEE_SETS } from '../../src/art/anims';
import { piece } from '../../src/art/parts/registry';
import { withRes } from '../../src/art/hires';
import { NULL_RES } from '../../src/art/nullres';
import { MAKERS } from '../../src/art/parts/style';
import { col } from '../../src/art/voxel';

// Teil 1.2 (E-071): Null wird in Fassung D2 gebacken, alles andere bleibt bei k = 1 (Gegner folgen in Teil 1.3).
describe('Null in Fassung D2', () => {
  it('backt Null-Saetze in doppelter Aufloesung und laesst die Einstellung danach unveraendert', () => {
    const s = bakeSet(STARTER_LOOK, 'lower');
    expect(s.res).toBe(2);
    expect(ART_RES.k).toBe(1);
    expect(ART_RES.tag).toBe('');
    // die Huefte liegt rund doppelt so hoch wie in Fassung A (dort rund 13 Bildpunkte)
    expect(-s.frames['idle/0/0'].waist![1]).toBeGreaterThan(22);
    expect(ART_RES.round).toBeUndefined();
    expect(ART_RES.recipe).toBeUndefined();
  });

  it('Spar-Hebel: der Haltungssatz traegt nur Stand und Lauf, der zweite Satz die Aktionen', () => {
    const core = bakeSet(STARTER_LOOK, 'melee:1h'), act = bakeSet(STARTER_LOOK, 'melee:1h+');
    expect(Object.keys(core.anims).sort()).toEqual([...CORE_ANIMS].sort());
    expect(Object.keys(act.anims).sort()).toEqual(Object.keys(MELEE_SETS['1h']).filter((a) => !CORE_ANIMS.includes(a)).sort());
    const order = setsFor(STARTER_LOOK);
    expect(order.indexOf('ranged:gun1h')).toBeLessThan(order.indexOf('melee:1h+'));
  });

  it('wechselt das Aussehen, sobald Stand und Lauf beider Haltungen stehen; die Aktionen kommen danach', async () => {
    const atlas = new LookAtlas({ worker: null, budgetMs: 200 });
    atlas.request(STARTER_LOOK);
    while (atlas.baking) await new Promise((r) => setTimeout(r, 2));
    const swap = { ...STARTER_LOOK, parts: { ...STARTER_LOOK.parts, head: part('shade_head', 'ferrox') } };
    atlas.request(swap);
    while (atlas.current!.look !== swap) await new Promise((r) => setTimeout(r, 2));
    const cur = atlas.current!;
    expect(cur.sets.melee && cur.sets.ranged).toBeTruthy();
    // right after the switch the action sets are still the previous look's (or already the new ones)
    expect(cur.sets.meleeAct).toBeDefined();
    while (atlas.baking) await new Promise((r) => setTimeout(r, 2));
    const done = atlas.current!;
    expect(done.sets.meleeAct!.key).toContain('#melee:1h+');
    expect(done.sets.meleeAct!.key).toBe(bakeSet(swap, 'melee:1h+').key);
  }, 30000);

  it('Nulls Eisen ist dunkel und ohne Rostkoernung, das Eisen der Gegner bleibt', () => {
    const style = { maker: 'ferrox', rarity: 'normal' as const };
    const enemy = piece('shade_torso', 'torso', { ...style, hostile: true });
    expect([...enemy.vox.data].some((v) => v === col(MAKERS.ferrox.base))).toBe(true);
    withRes(NULL_RES, () => {
      const t = piece('shade_torso', 'torso', style);
      const cols = new Set([...t.vox.data].filter(Boolean));
      expect(cols.has(col(MAKERS.ferrox.base))).toBe(false);
      // a worn surface had dozens of rust shades; now only the palette colours remain
      expect(cols.size).toBeLessThan(16);
    });
  });

  it('jede Waffe in der Hand hat eine Faust um den Griff (Klinge, Hammer, Pulsgewehr)', () => {
    withRes(NULL_RES, () => {
      for (const m of ['blade', 'hammer', 'pulse']) {
        const p = piece(m, 'weapon', { maker: 'ferrox', rarity: 'normal' });
        const g = p.sockets.grip;
        // voxels all around the grip: a closed fist
        const k = ART_RES.k;
        for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) expect(p.vox.get(Math.round(g[0] + dx * 0.8 * k), Math.round(g[1]), Math.round(g[2] + dz * 0.8 * k)), `${m} ${dx},${dz}`).not.toBe(0);
      }
    });
  });

  it('die Puppe im Hangar ist feiner gebacken als die Figur im Spiel', async () => {
    const { dollImage, clearDoll } = await import('../../src/art/doll');
    clearDoll();
    const d = dollImage(makerLook('nivex', 'blade', 'pulse'), 4);
    expect(d.res).toBeGreaterThan(2);
    const s = bakeSet(SAMPLE_LOOKS.nivex, 'melee:1h');
    expect(d.img.h).toBeGreaterThan(s.frames['idle/0/4'].h * 1.6);
    expect(ART_RES.k).toBe(1);
  });
});
