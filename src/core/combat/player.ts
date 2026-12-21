/**
 * The player in the world (design 2.1): reads ONLY the Kit. Two facings: `face` (legs, movement) and `aim` (upper
 * body); stance = whichever weapon was used last. One rule: TAP = fast move, HOLD = the big move of the situation.
 * - tap melee: chain 1-5; hold (>= HOLD_T) while the step started from neutral or chain step 1 runs: heavy
 *   (charge, release); hold while steps 3-5 run (press made during steps 2-4): launcher
 * - in the air: tap = air hits (up to MELEE_FEEL.airHits), hold or the next tap after the last air hit = slam
 * - separate launcher / slam intents
 * - priority on a melee PRESS: finisher > counter (after a perfect dodge) > chain
 * The gun (gun.ts) runs beside this state machine and never resets the chain.
 */
import type { World } from '../world';
import { hitCoverArc } from '../hazards';
import type { AttackStep, Kit } from '../types';
import { ACTOR_NONE, ACTOR_PLAYER, DMG_TYPES, FROM_IDX, HF, STATUS_IDS, TAGS, resetHit } from '../types';
import type { PState } from '../entities';
import { angDiff, clamp, dist2, wrap } from '../math';
import { movesOf } from '../../data/melee';
import { CHARGE_R4, COMBO_KEEP, GRAVITY, HOLD_T, JET, MELEE_FEEL, OUT_OF_DANGER_T, PARRY_POSTURE_MUL, POSTURE_DMG, STYLE } from '../../data/balance';
import { applyDamage, rankOf } from '../damage';
import { enemyAt } from '../actors';
import { meleeTarget } from './aim';
import { chargeHeavy, swingCharge, tickCharge } from './charge';
import { parry, parryable, reflectArc } from './counter';
import { startDash, updateDash } from './dodge';
import { finisherTarget, startFinisher, updateFinisher } from './finisher';
import { updateGun } from './gun';
import { stepTempo, takeNext, useHand } from './hands';
import { jetHold, kitJetKind, tickJet, updateJet } from './jet';
import { trig, T } from './triggers';
import { refreshStats } from '../effects';
import { playerSlow } from '../status';

const FROST_I = STATUS_IDS.indexOf('frost');

/**
 * Equip a kit (field swap, design 1.6): keeps the structure ratio, charge and cooldowns; recomputes the hot-path
 * tables. `fresh` = first kit of the world (full pools).
 */
export function setKit(w: World, kit: Kit, fresh = false): void {
  const p = w.player, s = kit.stats;
  const ratio = fresh || p.structureMax <= 0 ? 1 : p.structure / p.structureMax;
  p.kit = kit;
  p.stats = { ...s };
  p.structureMax = Math.max(1, s.structure);
  p.structure = Math.max(1, Math.round(p.structureMax * ratio));
  p.shieldMax = s.shield; p.armorMax = s.armor;
  if (fresh) { p.shield = p.shieldMax; p.armor = p.armorMax; p.dashCharges = s.dashCharges; p.jet = JET.fuel; }
  else { p.shield = Math.min(p.shield, p.shieldMax); p.armor = Math.min(p.armor, p.armorMax); p.dashCharges = Math.min(p.dashCharges, s.dashCharges); }
  for (let k = 0; k < DMG_TYPES.length; k++) { p.dmgTypeAdd[k] = s[`dmg_${DMG_TYPES[k]}`] ?? 0; p.resType[k] = s[`res_${DMG_TYPES[k]}`] ?? 0; }
  for (let k = 0; k < TAGS.length; k++) { p.tagAdd[k] = s[`tag_${TAGS[k]}_dmg`] ?? 0; p.tagCdr[k] = s[`tag_${TAGS[k]}_cdr`] ?? 0; }
  // effect runtime: counters and internal cooldowns of the new kit start fresh, active buffs stay
  for (const list of kit.effects) for (const e of list) { e.count = 0; e.icdUntil = 0; }
  refreshStats(w);
  for (let k = 0; k < STATUS_IDS.length; k++) p.vsState[k] = s[`dmgVs_${STATUS_IDS[k]}`] ?? 0;
  // hands (R1): keep the active hands when they still hold a melee weapon / gun, else the first one of the kit
  if (!kit.hands[p.mHand]?.melee) p.mHand = kit.hands[0].melee ? 0 : 1;
  p.mw = kit.hands[p.mHand].melee; p.pendHand = p.mHand;
  if (!kit.hands[p.gHand]?.gun) p.gHand = kit.hands[1].gun ? 1 : 0;
  p.gw = kit.hands[p.gHand].gun;
  p.stepK = (p.mw ? p.mw.speed : 1) / Math.max(0.5, s.attackSpeed);
  // jet kind from the back part (E-078; a torn-off back of an enemy goes first, see finisher.ts)
  p.jetKind = kitJetKind(kit.look?.parts.back?.maker);
}

function setState(w: World, s: PState): void { const p = w.player; p.state = s; p.st = 0; p.hitIdx = 0; }

export function updatePlayer(w: World, dt: number): void {
  const p = w.player, i = w.intent, b = w.buffer, now = w.real, s = p.stats;
  p.st += dt;
  // timers
  if (p.dashCharges < s.dashCharges) { p.dashRecharge += dt; if (p.dashRecharge >= s.dashCd) { p.dashRecharge = 0; p.dashCharges++; } }
  if (p.comboT > 0) { p.comboT -= dt; if (p.comboT <= 0) p.combo = 0; }
  p.style = Math.max(0, p.style - dt * (STYLE.decay + p.style * STYLE.decayK));
  p.rank = rankOf(p.style);
  if (p.overclock > 0) p.overclock -= dt;
  if (p.counter > 0) p.counter -= dt;
  if (p.threat > 0) p.threat -= dt;
  for (let k = 0; k < 4; k++) if (p.abCd[k] > 0) p.abCd[k] -= dt;
  tickCharge(w, dt);
  // pools: shield after shieldDelay, android repair out of danger
  if (p.state !== 'dead') {
    p.dmgT += dt;
    if (p.shield < p.shieldMax && p.dmgT >= s.shieldDelay) p.shield = Math.min(p.shieldMax, p.shield + s.shieldRegen * dt);
    if (s.repair > 0 && p.dmgT >= OUT_OF_DANGER_T && p.structure < p.structureMax) p.structure = Math.min(p.structureMax, p.structure + s.repair * dt);
  }
  if (i.attack) p.heavyHold += dt; else { p.heavyHold = 0; p.pressHeld = false; }
  // aim (upper body): pointer, stick, else movement
  const melee = p.state === 'attack' || p.state === 'heavy' || p.state === 'launcher' || p.state === 'airAttack' || p.state === 'slam';
  if (!melee || i.fire) {
    if (i.point) p.aim = Math.atan2(i.py - p.y, i.px - p.x);
    else if (i.ax || i.ay) p.aim = Math.atan2(i.ay, i.ax);
    else if (i.mx || i.my) p.aim = Math.atan2(i.my, i.mx);
  }
  // shot down or done in the air: the jets go out and Null drops
  if ((p.state === 'dead' || p.state === 'victory') && p.z > 0) { p.jetting = false; p.z = Math.max(0, p.z - 90 * dt); }
  if (p.state === 'dead' || p.state === 'victory') { p.vx *= 0.8; p.vy *= 0.8; return; }
  updateGun(w, dt);
  const st = p.state;
  const inAttack = st === 'attack' || st === 'heavy' || st === 'launcher' || st === 'slam' || st === 'airAttack' || st === 'skill' || st === 'heavyCharge';
  // hold dodge = jet flight (E-078): after the dodge of the same press, or alone without a dash charge
  if (tickJet(w, dt)) return;
  // dash cancels (almost) everything
  const canCancel = st === 'move' || st === 'air' || (inAttack && p.st > 0.04) || (st === 'hurt' && p.st > 0.12);
  if (canCancel && b.has('dash', now) && p.dashCharges > 0 && !(st === 'slam' && p.z > 0)) { b.take('dash', now); p.nextHand = -1; startDash(w); return; }
  // the pending hand (combat/hands.ts) takes over when no melee step runs
  if (st === 'move' || st === 'air' || st === 'jet' || st === 'dash' || st === 'hurt' || st === 'skill') useHand(w);
  const kit = p.mw;
  if (!kit) { if (st === 'move') { move(w, dt, 1); if (b.take('interact', now)) { const f = finisherTarget(w, 80); if (f) startFinisher(w, f); } } else if (st === 'dash') updateDash(w, dt, moveBy); else if (st === 'hurt') hurt(w, dt); else if (st === 'finisher') updateFinisher(w); else if (st === 'skill') skill(w, dt); else if (st === 'jet') updateJet(w, dt, () => false); else setState(w, 'move'); return; }
  const m = movesOf(kit.base), mv = kit.moves;
  switch (st) {
    case 'move': {
      move(w, dt, 1);
      if (p.chainGrace > 0) p.chainGrace -= dt; else p.chainIdx = -1;
      if (b.take('interact', now)) { const f = finisherTarget(w, 80); if (f) { startFinisher(w, f); return; } }
      if (b.take('launcher', now)) { startStep(w, 'launcher', m[mv.launcher]); return; }
      if (b.take('slam', now)) { startStep(w, 'slam', m[mv.slam]); return; }
      if (b.take('attack', now) || takeNext(w)) { meleePress(w, p.chainIdx + 1 > 4 ? 0 : p.chainIdx + 1); return; }
      // a held press that never started a step (e.g. pressed during a dash): hold = heavy
      if (i.attack && p.heavyHold >= HOLD_T && p.pressHeld) { setState(w, 'heavyCharge'); return; }
      break;
    }
    case 'attack': case 'heavy': case 'launcher': {
      stepAttack(w, dt);
      const step = p.step!, k = p.stepK;
      // HOLD: the press that started this step is still held
      if (st === 'attack' && p.pressHeld && p.heavyHold >= HOLD_T) {
        p.pressHeld = false;
        if (p.chainIdx <= 0) { setState(w, 'heavyCharge'); return; }
        if (p.chainIdx <= 3) { startStep(w, 'launcher', m[mv.launcher]); return; }
      }
      const ready = p.st >= step.dur * k * (step.chainAt ?? 0.5) && p.hitIdx >= step.hits.length;
      if (ready) {
        if (b.take('launcher', now)) { startStep(w, 'launcher', m[mv.launcher]); return; }
        if (b.take('slam', now)) { startStep(w, 'slam', m[mv.slam]); return; }
        if (st === 'launcher' && p.launched) { jump(w); return; }
        if (st !== 'launcher' && (b.take('attack', now) || takeNext(w))) {
          meleePress(w, st === 'attack' ? (p.chainIdx + 1) % 5 : 0);
          return;
        }
      }
      if (p.st >= step.dur * k) {
        if (st === 'launcher' && p.launched) { jump(w); return; }
        p.chainGrace = st === 'attack' && p.chainIdx < 4 ? MELEE_FEEL.chainGrace : 0;
        if (p.chainIdx >= 4 || st !== 'attack') p.chainIdx = -1;
        setState(w, 'move');
      }
      break;
    }
    case 'heavyCharge': {
      move(w, dt, 0.3);
      p.face = p.aim;
      if (!i.attack || p.st > MELEE_FEEL.heavyMaxT) {
        p.heavyK = clamp(p.st / MELEE_FEEL.heavyChargeT, 0, 1);
        p.heavyHold = 0; p.pressHeld = false;
        startStep(w, 'heavy', m[mv.heavy]);
        p.heavyCharged = chargeHeavy(w);
      }
      break;
    }
    case 'air': {
      p.vz -= GRAVITY * 0.75 * dt; p.z += p.vz * dt;
      move(w, dt, 0.6);
      if (airInput(w, m[mv.slam], m[mv.air[0]])) return;
      if (p.z <= 0) { p.z = 0; p.vz = 0; setState(w, 'move'); w.fx.emit('land', p.x, p.y); }
      break;
    }
    case 'airAttack': {
      // out of a jet flight the height holds while the dodge button stays held (E-078)
      const jetting = jetHold(w, dt);
      if (!jetting) { p.vz -= GRAVITY * 0.25 * dt; p.z = Math.max(0, p.z + p.vz * dt); }
      stepAttack(w, dt);
      const step = p.step!;
      if (p.pressHeld && p.heavyHold >= HOLD_T) { p.pressHeld = false; startSlam(w, m[mv.slam]); return; }
      if (p.st >= step.dur * p.stepK * (step.chainAt ?? 0.4) && p.hitIdx >= step.hits.length && airInput(w, m[mv.slam], m[mv.air[0]])) return;
      if (p.st >= step.dur * p.stepK) setState(w, jetting ? 'jet' : p.z > 0 ? 'air' : 'move');
      break;
    }
    case 'slam': {
      if (p.z > 0) {
        p.vz -= GRAVITY * 2 * dt; p.z += p.vz * dt;
        // carry caught enemies down
        const n = w.nearInto(p.x, p.y, 40, buf);
        for (let k = 0; k < n; k++) { const e = w.enemies[buf[k]]; if (e.z > 4 && !e.def.fly) { e.vz = Math.min(e.vz, -380); e.smashed = true; } }
        p.st = Math.min(p.st, p.step!.hits[0] * p.stepK - 0.001);
        if (p.z <= 0) { p.z = 0; p.vz = 0; w.addShake(4); w.fx.emit('quake', p.x, p.y, 0, 48); }
      } else stepAttack(w, dt);
      if (p.st >= p.step!.dur * p.stepK) setState(w, 'move');
      break;
    }
    case 'dash': updateDash(w, dt, moveBy); break;
    case 'jet': updateJet(w, dt, () => { p.airHits = 0; return airInput(w, m[mv.slam], m[mv.air[0]]); }); break;
    case 'skill': skill(w, dt); break;
    case 'hurt': hurt(w, dt); break;
    case 'finisher': updateFinisher(w); break;
    default: if (p.st > 2) setState(w, 'move'); break;
  }
}

/** Cast lock of an ability: movement casts move the player themselves; at the end back to move (or air) */
function skill(w: World, dt: number): void {
  const p = w.player;
  p.vx *= Math.pow(0.01, dt); p.vy *= Math.pow(0.01, dt);
  if (p.st >= p.lockT) { p.skillAnim = ''; setState(w, 'move'); }
}

function hurt(w: World, dt: number): void {
  const p = w.player;
  p.vx *= Math.pow(0.02, dt); p.vy *= Math.pow(0.02, dt);
  moveBy(w, p.vx * dt, p.vy * dt);
  if (p.z > 0) { p.vz -= GRAVITY * dt; p.z = Math.max(0, p.z + p.vz * dt); }
  if (p.st > 0.28) setState(w, 'move');
}

/** Air input: tap = next air hit, after the last air hit (or a slam intent) = slam */
function airInput(w: World, slam: AttackStep, air: AttackStep): boolean {
  const p = w.player, b = w.buffer, now = w.real;
  if (b.take('slam', now)) { startSlam(w, slam); return true; }
  if (w.intent.attack && p.pressHeld && p.heavyHold >= HOLD_T) { p.pressHeld = false; startSlam(w, slam); return true; }
  if (b.has('attack', now)) {
    b.take('attack', now);
    // the pressed hand (R3): its slam and air hit
    useHand(w);
    stepTempo(w);
    const mv = p.mw!.moves, ms = movesOf(p.mw!.base);
    slam = ms[mv.slam]; air = ms[mv.air[0]];
    if (p.airHits >= MELEE_FEEL.airHits) { startSlam(w, slam); return true; }
    p.airHits++;
    startStep(w, 'airAttack', air);
    p.pressHeld = w.intent.attack;
    p.vz = Math.max(p.vz, MELEE_FEEL.airLift);
    return true;
  }
  return false;
}
function startSlam(w: World, slam: AttackStep): void { startStep(w, 'slam', slam); w.player.vz = MELEE_FEEL.slamV; w.player.jetting = false; }

/** A melee press: finisher > counter > chain step `next` */
function meleePress(w: World, next: number): void {
  const p = w.player;
  const f = finisherTarget(w, 80);
  if (f) { startFinisher(w, f); return; }
  useHand(w);
  stepTempo(w);
  const kit = p.mw!;
  const m = movesOf(kit.base);
  p.chainIdx = next;
  startStep(w, 'attack', m[kit.moves.chain[next]]);
  p.pressHeld = w.intent.attack;
}

/** Walk with soft acceleration */
function move(w: World, dt: number, f: number): void {
  const p = w.player, i = w.intent;
  const sp = p.stats.speed * f * (p.stN[FROST_I] > 0 ? playerSlow(w) : 1);
  const tx = i.mx * sp, ty = i.my * sp;
  const acc = 1 - Math.exp(-dt * (Math.hypot(i.mx, i.my) > 0.1 ? 18 : 14));
  p.vx += (tx - p.vx) * acc; p.vy += (ty - p.vy) * acc;
  moveBy(w, p.vx * dt, p.vy * dt);
  if (Math.hypot(i.mx, i.my) > 0.15) p.face = Math.atan2(i.my, i.mx);
}
const out2 = [0, 0];
export function moveBy(w: World, dx: number, dy: number): void {
  const p = w.player;
  // sub-steps so fast dashes do not tunnel through walls
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
  for (let k = 0; k < n; k++) {
    p.x += dx / n; p.y += dy / n;
    if (w.level.collide(p.x, p.y, p.r, out2)) { p.x = out2[0]; p.y = out2[1]; }
  }
}

function startStep(w: World, s: PState, step: AttackStep): void {
  const p = w.player;
  setState(w, s);
  p.step = step;
  p.swing++;
  p.swingGain = 0; p.swingReflect = 0;
  p.heavyCharged = false;
  p.stance = 0;
  p.launched = false;
  // aim assist, counter after a perfect dodge
  let tgt = meleeTarget(w, Math.max(80, step.range * 2.4));
  const ce = p.counter > 0 ? enemyAt(w, p.counterRef) : null;
  if (ce) tgt = ce.ref;
  const e = enemyAt(w, tgt);
  if (e) {
    p.face = Math.atan2(e.y - p.y, e.x - p.x);
    p.targetRef = e.ref;
    if (ce === e) {
      // counter: dash to the attacker
      const d = Math.sqrt(dist2(p.x, p.y, e.x, e.y));
      const go = Math.max(0, d - e.r - p.r - 8);
      moveBy(w, Math.cos(p.face) * go, Math.sin(p.face) * go);
      w.fx.emit('dash', p.x, p.y, p.face, go, 'counter');
    }
  } else {
    p.targetRef = ACTOR_NONE;
    if (w.intent.point || w.intent.ax || w.intent.ay) p.face = p.aim;
  }
  p.aim = p.face; // melee turns both
  w.fx.emit('slash', p.x, p.y, p.face, step.range, step.anim, 0, p.z, 0, 0, 0);
}

function stepAttack(w: World, dt: number): void {
  const p = w.player, st = p.step!, k = p.stepK;
  // soft lunge, stops before the target
  const lungeT = st.dur * k * 0.4;
  if (p.st < lungeT && st.lunge > 0) {
    let sp = (st.lunge / lungeT) * dt * (p.counter > 0 ? 1.5 : 1);
    const e = enemyAt(w, p.targetRef);
    if (e) { const d = Math.sqrt(dist2(p.x, p.y, e.x, e.y)) - e.r - p.r - 6; sp = Math.max(0, Math.min(sp, d)); }
    moveBy(w, Math.cos(p.face) * sp, Math.sin(p.face) * sp);
  }
  p.vx *= 0.8; p.vy *= 0.8;
  // slight steering during the windup
  if (p.st < st.hits[0] * k && (w.intent.mx || w.intent.my) && p.targetRef === ACTOR_NONE) p.face = wrap(p.face + angDiff(p.face, Math.atan2(w.intent.my, w.intent.mx)) * Math.min(1, dt * 8));
  while (p.hitIdx < st.hits.length && p.st >= st.hits[p.hitIdx] * k) { doHit(w, st); p.hitIdx++; }
}

const buf = new Int32Array(96);

/** Hit frame of a melee step: sector around the player, parry, reflection, charge */
function doHit(w: World, st: AttackStep): void {
  const p = w.player, kit = p.mw!;
  const range = st.range;
  const half = (st.arc / 2) * (Math.PI / 180);
  const state = p.state;
  const heavy = state === 'heavy', air = state === 'airAttack', smash = !!st.smash;
  const counter = p.counter > 0;
  // a charged heavy (R4) discharges the bar: x heavyMul damage, x heavyPosture posture, a strong hit
  const charged = heavy && p.heavyCharged;
  const mult = st.dmg * (heavy ? 1 + p.heavyK * MELEE_FEEL.heavyBonus : 1) * (charged ? CHARGE_R4.heavyMul : 1);
  let flags = 0;
  if (heavy) flags |= HF.HEAVY;
  if (charged) flags |= HF.CHARGED;
  if (st.launch) flags |= HF.LAUNCH;
  if (smash) flags |= HF.SMASH;
  if (counter) flags |= HF.COUNTER;
  if (state === 'attack' && p.chainIdx === 4) flags |= HF.ENDER;
  let any = false, stop = 0, kills = 0, targets = 0;
  const n = w.nearInto(p.x, p.y, range + 4, buf);
  for (let j = 0; j < n; j++) {
    const e = w.enemies[buf[j]];
    if (!w.targetable(e) || e.lastSwing === p.swing) continue;
    const a = Math.atan2(e.y - p.y, e.x - p.x);
    if (st.arc < 360 && Math.abs(angDiff(p.face, a)) > half + 0.15) continue;
    const dz = e.z - p.z;
    if (air ? Math.abs(dz) > 30 : dz > 36 && !smash) continue;
    e.lastSwing = p.swing;
    const isParry = parryable(w, e);
    const h = resetHit(w.hit);
    h.attacker = ACTOR_PLAYER; h.team = 1; h.from = FROM_IDX.melee; h.type = kit.dmgType;
    h.amount = kit.dmg * mult;
    h.posture = (st.posture ?? POSTURE_DMG.chain) * kit.postureMul * (heavy ? 1 + p.heavyK * MELEE_FEEL.heavyBonus : 1) * (charged ? CHARGE_R4.heavyPosture : 1) * (isParry ? PARRY_POSTURE_MUL : 1);
    h.flags = flags | (isParry ? HF.PARRY : 0);
    h.x = p.x; h.y = p.y; h.dir = a; h.knock = st.knock * (1 + p.heavyK * (heavy ? 1 : 0)); h.flinch = st.stagger; h.launch = st.launch ?? 0; h.move = st.anim;
    const r = applyDamage(w, e.ref, h);
    if (r.ignored) continue;
    if (r.killed) kills++;
    if (isParry && e.alive) parry(w, e);
    any = true; targets++;
    stop = Math.max(stop, st.stop * (heavy ? 1 + p.heavyK * 0.6 : 1) * (counter ? 2 : 1));
  }
  if (w.room) hitCoverArc(w, p.x, p.y, range, p.face, st.arc >= 360 ? Math.PI : half, kit.dmg * mult, p.swing);
  const refl = reflectArc(w, range, half, st.arc >= 360);
  if (targets > 0 && !charged) swingCharge(w, state, targets);
  if (any) {
    w.hitstop = Math.max(w.hitstop, stop + (kills > 1 ? 0.02 : 0));
    w.addShake(st.shake * (heavy ? 1 + p.heavyK : 1));
    if (counter) { p.counter = 0; p.counters++; w.zoomPunch = 1.2; trig(w, T.counter, p.counterRef, null, p.x, p.y); }
    if (air) p.airHitsTotal++;
    p.comboT = Math.max(p.comboT, COMBO_KEEP);
    if (flags & HF.HEAVY) trig(w, T.heavyHit, ACTOR_NONE, null, p.x, p.y);
    if (flags & HF.ENDER) trig(w, T.chainEnd, ACTOR_NONE, null, p.x, p.y);
  }
  w.fx.emit('arc', p.x, p.y, p.face, range, st.anim, 0, p.z, st.arc, any || refl > 0 ? 1 : 0, 0);
}

/** Follow a launched enemy into the air */
function jump(w: World): void {
  const p = w.player;
  setState(w, 'air');
  p.vz = MELEE_FEEL.jumpV;
  p.airHits = 0;
  const t = enemyAt(w, p.targetRef);
  if (t) { const d = Math.sqrt(dist2(p.x, p.y, t.x, t.y)); if (d > 14) moveBy(w, ((t.x - p.x) / d) * (d - 12), ((t.y - p.y) / d) * (d - 12)); }
  w.fx.emit('dash', p.x, p.y, -Math.PI / 2, 20, 'jump');
}
