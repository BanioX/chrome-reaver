/**
 * URL switches of the game (lead note H1): the query string (?play&seed=3) and, for hosts that pass only a plain hash,
 * the names #play, #bot, #stress, #stress-low, #stress-medium, #stress-high. The query wins where both say something.
 * The host reserves other hash names (settings, sidebar, comment-* ...): they are ignored here. Pure, no DOM.
 */
export type QualityName = 'low' | 'medium' | 'high';

export interface Switches {
  play: boolean; bot: boolean; stress: boolean; safe: boolean;
  /** forced render quality (?q= or #stress-<q>) */
  q: QualityName | null;
  seed: number | null; slot: number | null; room: string | null;
  /** ?hands=blade,blade: weapon base ids of the right and left hand ('fist' = empty hand), Zielbild R1 */
  hands: string[] | null;
}

const QS: readonly string[] = ['low', 'medium', 'high'];
const isQ = (s: string | null | undefined): s is QualityName => !!s && QS.includes(s);
/** hash names this game understands (everything else is the host's) */
const HASH = /^(play|bot|stress)(?:-(low|medium|high))?$/;

/** Switches from a query string ('?a&b=1' or 'a&b=1') and a hash ('#name' or 'name') */
export function parseSwitches(search: string, hash: string): Switches {
  const p = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const name = (hash.startsWith('#') ? hash.slice(1) : hash).trim().toLowerCase();
  const m = HASH.exec(name);
  // a quality suffix only belongs to the stress name
  const hk = m && (!m[2] || m[1] === 'stress') ? m[1] : null, hq = m && m[1] === 'stress' && isQ(m[2]) ? m[2] : null;
  const num = (k: string): number | null => { const v = p.get(k); if (v === null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
  const qq = p.get('q');
  return {
    play: p.has('play') || hk === 'play',
    bot: p.has('bot') || hk === 'bot',
    stress: p.has('stress') || hk === 'stress',
    safe: p.has('safe'),
    q: isQ(qq) ? qq : hq,
    seed: num('seed'), slot: num('slot'), room: p.get('room'),
    hands: p.get('hands') ? p.get('hands')!.split(',').map((x) => x.trim()).slice(0, 2) : null,
  };
}

let cached: Switches | null = null;
/** the switches of this page (read once; tests and hosts without a location get none) */
export function switches(): Switches {
  if (!cached) {
    try { cached = parseSwitches(location.search, location.hash); } catch { cached = parseSwitches('', ''); }
  }
  return cached;
}
