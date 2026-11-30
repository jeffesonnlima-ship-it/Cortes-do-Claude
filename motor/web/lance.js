// Coreografia do lance: tempo da história (tau), bola, jogadores e câmera por plano.
import * as THREE from 'three';
import { clamp, lerp, seg, smooth, easeInOut, easeOut, easeIn, mixPose } from './util.js';
import { BASE_POSE } from './character.js';
import { G } from './world.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const BALL_R = 0.14;
export const DURATION = 10;

// ---------------- tempos da história
const T_KICK = 3.6, T_FLIGHT = 0.75, T_LINE = T_KICK + T_FLIGHT; // bola cruza a linha em 4.35
const T_NET = T_LINE + 0.1;                                     // bola estica a rede
const B = V(3.5, BALL_R, -36);           // onde a bola é chutada
const TGT = V(-2.85, 2.02, G);           // ângulo (canto superior)
const NET_HIT = V(-2.95, 1.9, G - 1.75); // onde estufa a rede
const S0 = V(9.5, 0, -19);               // início da corrida do atacante
const CELEB = V(10.5, 0, -43.5);         // onde ele comemora
const K0 = V(0.3, 0, G + 0.7);           // goleiro
const D0 = V(-0.8, 0, -41.8);            // zagueiro

// ---------------- velocidade (rampa de câmera lenta no chute)
function remapMain(v) {
  if (v < 3.35) return v;
  if (v < 4.15) return 3.35 + (v - 3.35) * 0.35;
  if (v < 4.5) { const x = v - 4.15; return 3.63 + 0.35 * x + (0.65 / 0.35) * x * x / 2; }
  return 3.63 + 0.35 * 0.35 + 0.65 * 0.35 / 2 + (v - 4.5);
}
const V_KICK_MAIN = 3.35 + (T_KICK - 3.35) / 0.35; // ~4.064

// ---------------- bola
function flightPos(t) { // t = tempo desde o chute
  const s = clamp(t / T_FLIGHT, 0, 1);
  const vy = (TGT.y - B.y + 4.9 * T_FLIGHT * T_FLIGHT) / T_FLIGHT;
  const x = lerp(B.x, TGT.x, s) + 1.15 * Math.sin(Math.PI * s); // efeito (curva)
  const y = B.y + vy * t - 4.9 * t * t;
  const z = lerp(B.z, TGT.z, s * (1.06 - 0.06 * s));
  return V(x, y, z);
}
export function ballAt(tau, striker) {
  const out = { pos: new THREE.Vector3(), spin: new THREE.Quaternion(), trailOK: false };
  let dist = 0, axis = V(1, 0, 0);
  if (tau < T_KICK) {
    // condução: a bola vai e volta à frente do pé a cada toque, depois para no ponto do chute
    const dir = B.clone().sub(S0).setY(0).normalize();
    const dribble = (t) => { const p = t / 0.72; const ph = p - Math.floor(p); const root = runnerRoot(t, striker); return root.clone().addScaledVector(dir, 0.35 + 1.05 * Math.pow(Math.sin(Math.PI * ph), 0.8)).setY(BALL_R); };
    if (tau < 2.52) out.pos.copy(dribble(tau));
    else { const a = dribble(2.52); const k = easeOut(seg(tau, 2.52, 3.15)); out.pos.lerpVectors(a, B, k); }
    dist = out.pos.distanceTo(S0) * 1.0 + tau * 0.6; axis = V(dir.z, 0, -dir.x);
  } else if (tau < T_LINE) {
    out.pos.copy(flightPos(tau - T_KICK)); out.trailOK = true;
    dist = (tau - T_KICK) * 40; axis = V(0.2, 1, 0.35).normalize();
  } else if (tau < T_NET) {
    const k = easeOut(seg(tau, T_LINE, T_NET)); out.pos.lerpVectors(flightPos(T_FLIGHT), NET_HIT, k); out.trailOK = true;
    dist = T_FLIGHT * 40 + (tau - T_LINE) * 25; axis = V(0.2, 1, 0.35).normalize();
  } else {
    // presa na rede: empurra a rede, depois cai e quica dentro do gol
    const t = tau - T_NET; const push = netPushAmp(tau);
    const fall = Math.max(0, t - 0.12);
    let y = NET_HIT.y - 4.9 * fall * fall; let bounce = 0;
    if (y < BALL_R) { const tb = fall - Math.sqrt((NET_HIT.y - BALL_R) / 4.9); const v0 = 9.8 * Math.sqrt((NET_HIT.y - BALL_R) / 4.9) * 0.45; const per = 2 * v0 / 9.8; const n = Math.floor(tb / per); const tt = tb - n * per; bounce = Math.max(0, v0 * Math.pow(0.45, n) * tt - 4.9 * tt * tt); y = BALL_R + bounce; }
    out.pos.set(NET_HIT.x + t * 0.25, y, NET_HIT.z - push * 0.9 + Math.min(t, 0.8) * 0.55);
    dist = T_FLIGHT * 40 + 3 + t * 6; axis = V(1, 0.2, 0).normalize();
  }
  out.spin.setFromAxisAngle(axis.normalize(), dist / BALL_R);
  return out;
}
export function netPushAmp(tau) {
  if (tau < T_LINE + 0.04) return 0;
  const t = tau - (T_LINE + 0.04);
  return 0.75 * (1 - Math.exp(-t * 22)) * Math.exp(-t * 2.2) * (1 + 0.25 * Math.sin(t * 18) * Math.exp(-t * 3));
}
export const netHitPoint = NET_HIT;

// ---------------- atacante
let kickAnchor = { main: null, replay: null };
function runnerRoot(tau, anchor) {
  const end = anchor || B.clone().add(V(0.6, -BALL_R, 0.5));
  const k = 1 - Math.pow(1 - clamp(tau / 3.5, 0, 1), 1.5);
  return new THREE.Vector3().lerpVectors(S0, end, k).setY(0);
}
function runPose(ph, amt = 1) {
  const s = Math.sin(ph);
  return {
    ...BASE_POSE,
    legL: { a: 0.8 * s * amt, k: (0.25 + 1.1 * Math.max(0, -Math.sin(ph - 0.7))) * amt },
    legR: { a: -0.8 * s * amt, k: (0.25 + 1.1 * Math.max(0, Math.sin(ph - 0.7))) * amt },
    armL: { a: 0.45 + 0.45 * s * amt, e: 1.4 }, armR: { a: 0.45 - 0.45 * s * amt, e: 1.4 },
    bodyRot: 0.13 * amt, lift: Math.abs(Math.cos(ph)) * 0.07 * amt,
  };
}
export function strikerAt(tau, anchor) {
  let root, pose, dir = TGT.clone().sub(B).setY(0).normalize();
  const face = { eyes: 'dot', mouth: 'none', brow: 0.8, look: 0.8 };
  if (tau < 3.3) {
    root = runnerRoot(tau, anchor); dir = B.clone().sub(S0).setY(0).normalize();
    pose = { ...runPose(tau * 10.5, 1 - 0.3 * seg(tau, 2.6, 3.3)), ...face };
  } else if (tau < 4.4) {
    root = runnerRoot(Math.min(tau, 3.5), anchor);
    const WIND = { ...BASE_POSE, ...face, legL: { a: 0.18, k: 0.35 }, legR: { a: -1.1, k: 1.8 }, armL: { a: 1.75, e: 0.3 }, armR: { a: 1.0, e: 0.6 }, bodyRot: -0.2, mouth: 'clench' };
    const HIT = { ...WIND, legR: { a: 0.35, k: 0.15 }, bodyRot: -0.12, armR: { a: 1.3, e: 0.3 } };
    const FOLLOW = { ...HIT, legL: { a: -0.12, k: 0.08 }, legR: { a: 1.5, k: 0.05 }, bodyRot: -0.3, armL: { a: 1.95, e: 0.2 }, armR: { a: 1.4, e: 0.2 }, lift: 0.1, mouth: 'open' };
    const WATCH = { ...BASE_POSE, legL: { a: -0.1, k: 0.2 }, legR: { a: 0.25, k: 0.3 }, armL: { a: 0.5, e: 0.9 }, armR: { a: 0.6, e: 0.9 }, bodyRot: 0.15, eyes: 'wide', mouth: 'o', look: 1, brow: 0 };
    if (tau < 3.5) pose = mixPose(runPose(3.3 * 10.5, 0.7), WIND, smooth(seg(tau, 3.3, 3.5)));
    else if (tau < T_KICK) pose = mixPose(WIND, HIT, easeIn(seg(tau, 3.5, T_KICK)));
    else if (tau < 3.85) pose = mixPose(HIT, FOLLOW, easeOut(seg(tau, T_KICK, 3.85)));
    else pose = mixPose(FOLLOW, WATCH, smooth(seg(tau, 3.85, 4.15)));
    pose.lift = (pose.lift || 0);
  } else {
    // comemoração: corre de braços abertos, pula com o punho para cima
    const start = runnerRoot(3.5, anchor);
    const k = easeInOut(seg(tau, 4.4, 6.45));
    root = new THREE.Vector3().lerpVectors(start, CELEB, k);
    dir = CELEB.clone().sub(start).setY(0).normalize();
    const happy = { eyes: 'happy', mouth: 'open', brow: 0, look: 0.6, blush: 1 };
    if (tau < 6.45) {
      const rp = runPose(tau * 11, 0.9 * (1 - seg(tau, 6.2, 6.45)));
      pose = { ...rp, ...happy, armL: { a: 1.55 + 0.1 * Math.sin(tau * 11), e: 0.1 }, armR: { a: 1.55 - 0.1 * Math.sin(tau * 11), e: 0.1 }, bodyRot: 0.05 };
    } else {
      const j = seg(tau, 6.55, 7.2);
      const JUMP = { ...BASE_POSE, ...happy, legL: { a: 0.7, k: 1.7 }, legR: { a: -0.25, k: 1.5 }, armR: { a: 3.0, e: 0.15 }, armL: { a: 1.0, e: 1.9 }, bodyRot: -0.08, headTilt: -0.1, mouth: 'grin' };
      const STAND = { ...BASE_POSE, ...happy, legL: { a: -0.15, k: 0.05 }, legR: { a: 0.15, k: 0.05 }, armL: { a: 2.55, e: 0.2 }, armR: { a: 2.55, e: 0.2 }, mouth: 'grin', headTilt: -0.12 };
      const PREP = { ...BASE_POSE, ...happy, legL: { a: 0.3, k: 0.9 }, legR: { a: -0.3, k: 0.9 }, armL: { a: 0.4, e: 1.2 }, armR: { a: 0.4, e: 1.2 }, mouth: 'grin' };
      if (tau < 6.55) pose = mixPose(PREP, PREP, 0);
      else if (tau < 7.2) pose = mixPose(PREP, JUMP, smooth(seg(tau, 6.55, 6.7)));
      else pose = mixPose(JUMP, STAND, smooth(seg(tau, 7.2, 7.45)));
      pose.lift = tau < 7.2 && tau > 6.6 ? 0.75 * Math.sin(Math.PI * seg(tau, 6.6, 7.2)) : 0;
      if (tau > 7.2) pose.lift = Math.max(0, 0.06 * Math.sin((tau - 7.2) * 9) * Math.exp(-(tau - 7.2) * 3));
    }
  }
  root = root.clone(); root.y = pose.lift || 0;
  return { root, pose, dir };
}

// ---------------- goleiro
export function keeperAt(tau) {
  const ready = { ...BASE_POSE, legL: { a: -0.4, k: 0.7 }, legR: { a: 0.4, k: 0.7 }, armL: { a: 0.95, e: 0.5 }, armR: { a: 0.95, e: 0.5 }, bodyRot: 0.05, eyes: 'dot', brow: 0.9, look: 0.6 };
  const dive = V(-1, 0, 0);
  let x = K0.x + 0.35 * Math.sin(tau * 1.7), y = Math.abs(Math.sin(tau * 7)) * 0.035, pose = ready, dir = B.clone().sub(K0).setY(0);
  const xLoad = K0.x + 0.35 * Math.sin(4.1 * 1.7);
  if (tau >= 4.1 && tau < 4.22) {
    const k = smooth(seg(tau, 4.1, 4.22)); x = lerp(xLoad, xLoad - 0.3, k); y = 0;
    pose = mixPose(ready, { ...ready, legL: { a: -0.5, k: 1.1 }, legR: { a: 0.5, k: 1.1 }, bodyRot: 0.25, eyes: 'wide', mouth: 'clench', brow: 0 }, k); dir = dive;
  } else if (tau >= 4.22) {
    const u = seg(tau, 4.2, 4.98);
    const DIVE = { ...BASE_POSE, legL: { a: -0.25, k: 0.15 }, legR: { a: 0.35, k: 0.5 }, armL: { a: 2.75, e: 0.05 }, armR: { a: 2.95, e: 0.05 }, bodyRot: 1.45, eyes: 'wide', mouth: 'open', brow: 0, look: 1, groundOffset: 0 };
    x = lerp(xLoad - 0.3, -2.0, easeOut(u)); y = 1.2 * Math.pow(Math.sin(Math.PI * Math.min(u, 1) * 0.92), 0.85);
    pose = mixPose({ ...ready, bodyRot: 0.25, eyes: 'wide' }, DIVE, easeOut(Math.min(1, u / 0.5)));
    dir = dive;
    if (tau >= 4.98) {
      const LIE = { ...DIVE, bodyRot: 1.57, armL: { a: 2.4, e: 0.4 }, armR: { a: 2.6, e: 0.2 }, eyes: 'closed', mouth: 'frown' };
      const v = seg(tau, 4.98, 5.2);
      const y0 = 1.2 * Math.pow(Math.sin(Math.PI * 0.92), 0.85);
      pose = mixPose(DIVE, LIE, v);
      y = lerp(y0, -0.37, easeIn(Math.min(1, v * 1.4))) + Math.max(0, 0.12 * Math.sin(Math.PI * seg(tau, 5.15, 5.35)));
      if (tau > 5.9) {
        const SIT = { ...BASE_POSE, legL: { a: 1.45, k: 0.05 }, legR: { a: 1.55, k: 0.15 }, armL: { a: 0.6, e: 0.3 }, armR: { a: 2.6, e: 2.2 }, bodyRot: 0.15, headTilt: 0.25, eyes: 'closed', mouth: 'frown' };
        const s = smooth(seg(tau, 5.9, 6.5)); pose = mixPose(LIE, SIT, s); y = lerp(-0.37, -0.3, s);
      }
    }
  }
  return { root: V(x, y, K0.z), pose: { ...pose, shadowW: 1.1 }, dir };
}

// ---------------- zagueiro
export function defenderAt(tau) {
  const p1 = V(1.45, 0, -39.4);
  let root, pose, dir = B.clone().sub(p1).setY(0);
  if (tau < 3.5) {
    root = new THREE.Vector3().lerpVectors(D0, p1, easeInOut(seg(tau, 0.3, 3.4)));
    const moving = seg(tau, 0.3, 0.8) * (1 - seg(tau, 3.1, 3.4));
    pose = { ...runPose(tau * 9, 0.55 * moving + 0.05), eyes: 'dot', brow: 0.6, look: 0.7 };
    if (moving < 0.2) pose = mixPose(pose, { ...BASE_POSE, legL: { a: -0.3, k: 0.6 }, legR: { a: 0.3, k: 0.6 }, armL: { a: 0.6, e: 0.6 }, armR: { a: 0.6, e: 0.6 }, bodyRot: 0.15, eyes: 'dot', brow: 0.6, look: 0.7 }, 1 - moving * 5);
  } else {
    root = p1.clone();
    const JUMP = { ...BASE_POSE, legL: { a: 0.6, k: 1.5 }, legR: { a: -0.2, k: 1.4 }, armL: { a: 0.25, e: 2.3 }, armR: { a: 0.25, e: 2.3 }, bodyRot: -0.05, headTilt: 0.2, eyes: 'closed', mouth: 'clench' };
    const SAD = { ...BASE_POSE, armL: { a: 2.5, e: 2.5 }, armR: { a: 2.5, e: 2.5 }, eyes: 'wide', mouth: 'o', look: 1 };
    if (tau < 3.95) { pose = mixPose({ ...BASE_POSE, legL: { a: -0.3, k: 0.8 }, legR: { a: 0.3, k: 0.8 } }, JUMP, smooth(seg(tau, 3.5, 3.62))); pose.lift = 0.45 * Math.sin(Math.PI * seg(tau, 3.58, 3.95)); }
    else { pose = mixPose(JUMP, SAD, smooth(seg(tau, 3.95, 4.5))); pose.lift = 0; dir = V(0, 0, -1); }
    root.y = pose.lift || 0;
  }
  return { root, pose, dir };
}

// ---------------- câmera
function catmull(keys, u) { // keys: Vector3[]; u 0..1
  const curve = new THREE.CatmullRomCurve3(keys, false, 'centripetal'); return curve.getPoint(clamp(u, 0, 1));
}
const A_POS = [V(40, 42, 6), V(25, 23, -9), V(14, 8, -22.5), V(8.2, 1.95, -30.8)];
const A_LOOK = [V(1, 0, -40), V(3, 0, -37), V(4, 0.4, -35.5), V(4, 0.75, -35.6)];
const CC = V(3.5, 0.75, -36);

function camMain(v, ball) {
  let pos, look, fov = 50, roll = 0, focus = null;
  if (v < 3.0) {
    const u = 1 - Math.pow(1 - v / 3.0, 2.0);
    pos = catmull(A_POS, u); look = catmull(A_LOOK, u); fov = lerp(66, 50, u);
  } else if (v < 4.4) {
    const u = easeInOut(seg(v, 3.0, 4.4));
    const end = A_POS[3].clone().sub(CC); const th0 = Math.atan2(end.z, end.x), r0 = Math.hypot(end.x, end.z);
    const th = lerp(th0, 1.18, u), r = lerp(r0, 3.4, u), h = lerp(end.y, 0.4, u);
    pos = V(CC.x + r * Math.cos(th), CC.y + h, CC.z + r * Math.sin(th));
    look = new THREE.Vector3().lerpVectors(A_LOOK[3], CC, smooth(seg(v, 3.0, 3.5)));
    look.lerp(ball, 0.85 * smooth(seg(v, V_KICK_MAIN, 4.4)));
    fov = lerp(50, 44, u);
  } else {
    const u = seg(v, 4.4, 6.0);
    const startTh = 1.18; const p0 = V(CC.x + 3.4 * Math.cos(startTh), CC.y + 0.4, CC.z + 3.4 * Math.sin(startTh));
    const keys = [p0, V(5.2, 1.6, -37.6), V(1.6, 1.5, -41.9), V(-0.6, 1.45, -43.9)];
    pos = catmull(keys, easeOut(u) * 0.92 + u * 0.08);
    const vHit = 4.98;
    look = ball.clone().lerp(V(-1.2, 1.2, G), 0.35 * smooth(seg(v, 4.45, 4.75)));
    look.lerp(V(-2.4, 1.2, G - 1.0), smooth(seg(v, vHit, vHit + 0.5)));
    fov = lerp(44, 54, smooth(seg(v, 4.4, 4.7))); fov = lerp(fov, 36, smooth(seg(v, 4.95, 5.3))) - 3 * seg(v, 5.3, 6);
    if (v > vHit) { const a = 0.09 * Math.exp(-(v - vHit) * 5.5); pos.x += a * Math.sin(v * 71); pos.y += a * Math.sin(v * 53 + 1); roll = a * 0.6 * Math.sin(v * 37); }
  }
  return { pos, look, fov, roll };
}
function camReplay(v, tau, ball) {
  const s = easeOut(seg(tau, T_KICK, T_LINE + 0.15));
  const base = B.clone().add(V(0.75, 0.2, 1.9));
  const pos = base.clone().addScaledVector(TGT.clone().sub(B), 0.58 * s).add(V(0, 0.7 * s, 0));
  const look = new THREE.Vector3().lerpVectors(V(-1.2, 1.0, G), ball, 0.55 + 0.25 * (1 - s));
  return { pos, look, fov: 52 - 6 * s, roll: 0.06 - 0.04 * s };
}
function camCeleb(v, tau, strikerRoot) {
  const u = easeOut(seg(v, 8.0, 10.0));
  const end = CELEB.clone().add(V(2.25, 0.85, -2.4));
  const pos = new THREE.Vector3().lerpVectors(V(15.6, 1.35, -49.2), end, u);
  const look = strikerRoot.clone(); look.y = 1.25 + 0.15 * u + strikerRoot.y * 0.6;
  return { pos, look, fov: lerp(46, 39, u), roll: -0.02 };
}

// ---------------- planos (shots)
export const SHOTS = [
  { name: 'drone+chute+bola', v0: 0, v1: 6.0, tau: remapMain, kind: 'main' },
  { name: 'replay', v0: 6.0, v1: 8.0, tau: v => 3.45 + (v - 6.0) * 0.55, kind: 'replay' },
  { name: 'comemoracao', v0: 8.0, v1: 10.01, tau: v => 5.6 + (v - 8.0), kind: 'celeb' },
];
export function shotAt(v) { return SHOTS.find(s => v >= s.v0 && v < s.v1) || SHOTS[SHOTS.length - 1]; }

// direita da câmera (horizontal) no momento do contato em cada plano, para encaixar o pé na bola
function rightOf(cam) { const f = cam.look.clone().sub(cam.pos).setY(0).normalize(); return V(-f.z, 0, f.x); }
export function anchorFor(kind) {
  if (kickAnchor[kind]) return kickAnchor[kind];
  let cam;
  if (kind === 'replay') cam = camReplay(6.0 + (T_KICK - 3.45) / 0.55, T_KICK, B);
  else cam = camMain(V_KICK_MAIN, B);
  const r = rightOf(cam); const fwd = cam.look.clone().sub(cam.pos).setY(0).normalize();
  const kickDir = TGT.clone().sub(B).setY(0).normalize();
  const facing = (kickDir.x * r.x + kickDir.z * r.z) > 0 ? 1 : -1;
  const a = B.clone().addScaledVector(r, -facing * 0.27).addScaledVector(fwd, 0.2).setY(0);
  kickAnchor[kind] = a; return a;
}

export function frameState(v) {
  const shot = shotAt(v); const tau = shot.tau(v);
  const anchor = anchorFor(shot.kind === 'replay' ? 'replay' : 'main');
  const striker = strikerAt(tau, anchor);
  const ball = ballAt(tau, anchor);
  const keeper = keeperAt(tau), defender = defenderAt(tau);
  let cam, focusPt;
  if (shot.kind === 'main') { cam = camMain(v, ball.pos); focusPt = v < 4.2 ? striker.root.clone().setY(1) : (v < 4.98 ? ball.pos : NET_HIT); }
  else if (shot.kind === 'replay') { cam = camReplay(v, tau, ball.pos); focusPt = ball.pos; }
  else { cam = camCeleb(v, tau, striker.root); focusPt = striker.root.clone().setY(1.4); }
  const excite = clamp((tau - 4.38) / 0.4, 0, 1);
  let flash = 0; if (v >= 6.0 && v < 6.2) flash = 1 - seg(v, 6.0, 6.2);
  const confettiT = shot.kind === 'celeb' ? tau - 6.4 : -1;
  return { v, tau, shot, striker, ball, keeper, defender, cam, focusPt, excite, flash, replay: shot.kind === 'replay', confettiT, celebCenter: CELEB.clone().add(V(1, 0, -1)), score: tau >= T_LINE ? 1 : 0 };
}
export { remapMain, runPose, camMain, camReplay, camCeleb, T_KICK, T_LINE, B, TGT, K0, D0, CELEB, V_KICK_MAIN };
