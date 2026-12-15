/**
 * Presentation numbers of combat feel (chain E): shake, zoom, colours of layers and teams, effect timings.
 * Game rules and balance live in src/data/balance.ts; nothing here changes the simulation.
 */
import { P } from '../art/palette';

/** Twist rule: legs turn around (backpedal) above this angle between aim and movement (radians) */
export const TWIST_LIMIT = (100 * Math.PI) / 180;

/** Layer colours (design 2.6 / 7): shield blue, armor orange-brown, structure white */
export const LAYER_COL = { shield: 0x3fa8ff, armor: 0xc0743a, structure: 0xf0f4ff } as const;
export const LAYER_CSS = { shield: '#6fc0ff', armor: '#e0965a', structure: '#f4f8fc' } as const;
/** Damage type tints of the numbers (DMG_TYPES order): energy, electric, kinetic, explosive, impact, thermal, corrosive */
export const TYPE_CSS = ['#8ff0ff', '#c8b8ff', '#dfe4ea', '#ffb36b', '#f0d0a0', '#ff8a5a', '#a8f070'] as const;

/** Own projectiles cyan/white, enemy projectiles furnace orange with a dark core */
export const OWN = { col: P.cyan, core: 0xffffff, charged: 0xe8ffff, reflect: 0x7ff0ff } as const;
export const FOE = { col: P.hostile, core: 0x3a1004, hot: P.molten } as const;

/** Screen shake (world px) by hit weight; scaled by the shake setting */
export const SHAKE = { light: 0.6, heavy: 2.2, crit: 1.4, stagger: 3, tear: 5, parry: 2.4, slam: 4, max: 9, decay: 18 } as const;

/** Render budgets (design 8) */
export const BUDGET = { projLights: 24, particlesTouch: 700, particlesDesktop: 1400, dmgTexts: 48 } as const;

/** Camera: look-ahead toward aim (px), zoom punches, finisher zoom */
export const CAMERA = { lead: 26, leadStick: 36, follow: 7, followFocus: 14, zoomFollow: 10, finisherZoom: 1.55, staggerZoom: 1.06, edge: 6, wallTop: 44 } as const;

/** Tear-off moment: spark shower count, spin of the torn part, part flight time */
export const TEAR = { sparks: 42, calmSparks: 12, spin: 16, life: 1.1, speed: 120 } as const;

/** Charge meter glow: full flash at most every (s) */
export const CHARGE_FX = { fullFlashGap: 0.6 } as const;

/** Afterimages during the perfect-dodge slow motion */
export const PERFECT_FX = { every: 0.05, life: 0.28, desat: 0.35 } as const;

/** Full-screen flashes: at most 3 per second (epilepsy safety, WCAG 2.3.1) */
export const FLASH_LIMIT = { perSecond: 3 } as const;

/** Boss on screen: art scale of the cast frames (about 1.5x a KILN unit), weak point colour, belt sparks per second */
export const BOSS_FX = { scale: 1.3, weak: 0xffd23a, lipSparks: 18 } as const;
/** share of the way from the player to the boss the camera looks (boss fights) */
export const BOSS_CAM = 0.33;
/** loose pickups: credits a gold chip, scrap steel shards with a rust flake */
export const PICKUP_LOOK = { gold: 0xffc83a, goldD: 0x9a6a12, steel: 0xb8c2d0, rust: 0xb0562a };

/** alpha factor of the staging pillar while it would cover the player (H7) */
export const STAGE_COVER_ALPHA = 0.25;

/**
 * true when a pillar of height h at the origin would be drawn over the player at screen offset (dx, dy):
 * the player stands behind the base (above it on screen, so the pillar sorts in front) within the pillar's
 * width and height, with a margin for the figure (about 24 px wide, 48 px tall).
 */
export function pillarCovers(dx: number, dy: number, h: number): boolean {
  return Math.abs(dx) < 26 && dy < 2 && dy > -h - 10;
}
