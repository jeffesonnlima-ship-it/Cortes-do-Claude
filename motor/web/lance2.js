// Gerador de lances de gol variados. makeLance(opções) devolve bola, atacante, goleiro, zagueiro, cruzador e câmeras.
// Tipos: 'colocado' (condução + chute no ângulo), 'rasteiro' (chute cruzado rasteiro), 'longe' (bomba de fora da área),
//        'cabeca' (cruzamento + cabeçada), 'penalti' (goleiro cai para o outro lado).
// Câmeras: 'orbit' (drone + órbita em câmera lenta), 'ground' (rente à grama atrás da bola), 'side' (da lateral, panorâmica),
//          'behind' (atrás do gol, a bola vem na rede da câmera), 'penalty' (atrás do batedor + contraplano do gol).
import * as THREE from 'three';
import { clamp, lerp, seg, smooth, easeInOut, easeOut, easeIn, mixPose } from './util.js';
import { BASE_POSE } from './character.js';
import { G } from './world.js';
import { runPose, remapMain, BALL_R } from './lance.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const T_KICK = 3.6;
const K0 = V(0.3, 0, G + 0.7);
export { BALL_R };

const PRESETS = {
  colocado: { B: V(3.5, 0, -36), TGT: V(-2.85, 2.02, G), TF: 0.75, curve: 1.15, S0: V(9.5, 0, -19), mode: 'foot', cam: 'orbit' },
  rasteiro: { B: V(-6.5, 0, -39.5), TGT: V(2.75, 0.32, G), TF: 0.62, curve: -0.5, S0: V(-14, 0, -24), mode: 'foot', cam: 'ground', low: true },
  longe: { B: V(1.5, 0, -24), TGT: V(2.6, 2.05, G), TF: 1.05, curve: -1.6, S0: V(-5, 0, -9), mode: 'foot', cam: 'behind', arc: 1.6 },
  cabeca: { B: V(-0.8, 0, -42.5), TGT: V(-1.6, 1.4, G), TF: 0.42, curve: 0, S0: V(-6, 0, -30), mode: 'head', cam: 'side', cross: V(19, 0, -45) },
  penalti: { B: V(0, 0, G + 11), TGT: V(-2.4, 0.9, G), TF: 0.5, curve: 0, S0: V(1.4, 0, G + 14.2), mode: 'penalty', cam: 'penalty', wrongWay: true },
};

export function makeLance(kind = 'colocado', over = {}) {
  const P = { ...PRESETS[kind], ...over };
  const B = P.B.clone().setY(BALL_R), TGT = P.TGT.clone(), TF = P.TF, S0 = P.S0.clone();
  const T_LINE = T_KICK + TF, T_NET = T_LINE + 0.1;
  const netBackZ = (y) => G - (y > 2.15 ? 1.6 * (2.44 - y) / 0.29 : 1.6 + 0.4 * (2.15 - y) / 2.15);
  const NET_HIT = V(TGT.x * 1.03, Math.max(0.35, TGT.y * 0.94), 0); NET_HIT.z = netBackZ(NET_HIT.y) + 0.15;
  const side = Math.sign(TGT.x - K0.x) || 1;
  const kSide = P.wrongWay ? -side : side;
  const CELEB = V(B.x > 0 || P.mode === 'penalty' ? 10.5 : -10.5, 0, G + 6.5);
  const H = B.clone().setY(2.0); // ponto da cabeçada
  // ---------- inverso do remap (para alinhar o gol com a narração)
  const vOf = (tau) => { let a = 0, b = 20; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (remapMain(m) < tau) a = m; else b = m; } return (a + b) / 2; };
  const L = { kind, P, B, TGT, NET_HIT, T_KICK, T_LINE, T_NET, vKick: vOf(T_KICK), vLine: vOf(T_LINE), vOf, remap: remapMain, CELEB };

  // ---------- bola
  const arc = P.arc || 1;
  function flightPos(t) {
    const s = clamp(t / TF, 0, 1); const start = P.mode === 'head' ? H : B;
    let y;
    if (P.low) y = BALL_R + 0.18 * Math.sin(Math.PI * s) + (TGT.y - BALL_R) * s;
    else { const vy = (TGT.y - start.y + 4.9 * arc * TF * TF) / TF; y = start.y + vy * t - 4.9 * arc * t * t; }
    return V(lerp(start.x, TGT.x, s) + P.curve * Math.sin(Math.PI * s), y, lerp(start.z, TGT.z, s * (1.06 - 0.06 * s)));
  }
  const crossT0 = 2.75;
  function crossPos(tau) { // cruzamento: da ponta até a cabeça do atacante
    const s = clamp((tau - crossT0) / (T_KICK - crossT0), 0, 1); const c = P.cross.clone().add(V(-0.4, BALL_R, 0.3));
    return V(lerp(c.x, H.x, s), lerp(c.y, H.y, s) + 4.2 * Math.sin(Math.PI * s), lerp(c.z, H.z, s));
  }
  L.netPush = (tau) => { if (tau < T_LINE + 0.04) return 0; const t = tau - (T_LINE + 0.04); return 0.75 * (1 - Math.exp(-t * 22)) * Math.exp(-t * 2.2) * (1 + 0.25 * Math.sin(t * 18) * Math.exp(-t * 3)); };
  L.ballAt = (tau, anchor) => {
    const out = { pos: new THREE.Vector3(), spin: new THREE.Quaternion(), trailOK: false };
    let dist = 0, axis = V(1, 0, 0);
    if (tau < T_KICK) {
      if (P.mode === 'penalty') { out.pos.copy(B); }
      else if (P.mode === 'head') { if (tau < crossT0) out.pos.copy(P.cross.clone().add(V(-0.4, BALL_R, 0.3))); else out.pos.copy(crossPos(tau)); dist = Math.max(0, tau - crossT0) * 30; }
      else {
        const dir = B.clone().sub(S0).setY(0).normalize();
        const dribble = (t) => { const p = t / 0.72; const ph = p - Math.floor(p); return runnerRoot(t, anchor).addScaledVector(dir, 0.35 + 1.05 * Math.pow(Math.sin(Math.PI * ph), 0.8)).setY(BALL_R); };
        if (tau < 2.52) out.pos.copy(dribble(tau)); else out.pos.lerpVectors(dribble(2.52), B, easeOut(seg(tau, 2.52, 3.15)));
        dist = out.pos.distanceTo(S0) + tau * 0.6; axis = V(dir.z, 0, -dir.x);
      }
    } else if (tau < T_LINE) { out.pos.copy(flightPos(tau - T_KICK)); out.trailOK = true; dist = (tau - T_KICK) * 40; axis = V(0.2, 1, 0.35).normalize(); }
    else if (tau < T_NET) { out.pos.lerpVectors(flightPos(TF), NET_HIT, easeOut(seg(tau, T_LINE, T_NET))); out.trailOK = true; dist = TF * 40 + (tau - T_LINE) * 25; }
    else {
      const t = tau - T_NET; const push = L.netPush(tau); const fall = Math.max(0, t - 0.12);
      let y = NET_HIT.y - 4.9 * fall * fall;
      if (y < BALL_R) { const h0 = Math.max(0.01, NET_HIT.y - BALL_R); const tb = fall - Math.sqrt(h0 / 4.9); const v0 = 9.8 * Math.sqrt(h0 / 4.9) * 0.45; const per = 2 * v0 / 9.8; const n = Math.floor(tb / per); const tt = tb - n * per; y = BALL_R + Math.max(0, v0 * Math.pow(0.45, n) * tt - 4.9 * tt * tt); }
      out.pos.set(NET_HIT.x - Math.sign(NET_HIT.x) * t * 0.25, y, NET_HIT.z - push * 0.9 + Math.min(t, 0.8) * 0.55);
      dist = TF * 40 + 3 + t * 6;
    }
    out.spin.setFromAxisAngle(axis.normalize(), dist / BALL_R);
    return out;
  };

  // ---------- atacante
  function runnerRoot(tau, anchor) {
    const end = anchor || B.clone().add(V(0.6, -BALL_R, 0.5));
    if (P.mode === 'penalty') { const k = easeIn(seg(tau, 2.55, 3.5)); return new THREE.Vector3().lerpVectors(S0, end, k).setY(0); }
    if (P.mode === 'head') { const k = easeInOut(seg(tau, 0.4, 3.45)); return new THREE.Vector3().lerpVectors(S0, H.clone().add(V(0.15, 0, 0.35)), k).setY(0); }
    const k = 1 - Math.pow(1 - clamp(tau / 3.5, 0, 1), 1.5); return new THREE.Vector3().lerpVectors(S0, end, k).setY(0);
  }
  const face = { eyes: 'dot', mouth: 'none', brow: 0.8, look: 0.8 };
  L.strikerAt = (tau, anchor) => {
    let root, pose, dir = TGT.clone().sub(B).setY(0).normalize();
    if (tau < 3.3) {
      root = runnerRoot(tau, anchor);
      if (P.mode === 'penalty' && tau < 2.55) { pose = { ...BASE_POSE, ...face, armL: { a: 0.5, e: 2.2 }, armR: { a: 0.5, e: 2.2 }, legL: { a: -0.15, k: 0.05 }, legR: { a: 0.15, k: 0.05 }, lift: 0 }; dir = B.clone().sub(S0).setY(0); }
      else { const moving = P.mode === 'head' ? seg(tau, 0.4, 0.8) : 1; pose = { ...runPose(tau * 10.5, (1 - 0.3 * seg(tau, 2.6, 3.3)) * moving), ...face }; dir = (P.mode === 'head' ? H : B).clone().sub(S0).setY(0).normalize(); }
    } else if (tau < 4.4) {
      root = runnerRoot(Math.min(tau, 3.5), anchor);
      const WATCH = { ...BASE_POSE, legL: { a: -0.1, k: 0.2 }, legR: { a: 0.25, k: 0.3 }, armL: { a: 0.5, e: 0.9 }, armR: { a: 0.6, e: 0.9 }, bodyRot: 0.15, eyes: 'wide', mouth: 'o', look: 1, brow: 0 };
      if (P.mode === 'head') {
        const JUMP = { ...BASE_POSE, legL: { a: 0.5, k: 1.3 }, legR: { a: -0.3, k: 1.1 }, armL: { a: 1.7, e: 0.6 }, armR: { a: 1.7, e: 0.6 }, headTilt: 0.35, bodyRot: -0.1, eyes: 'closed', mouth: 'clench' };
        pose = tau < 3.85 ? mixPose(runPose(3.3 * 10.5, 0.7), JUMP, smooth(seg(tau, 3.3, 3.45))) : mixPose(JUMP, WATCH, smooth(seg(tau, 3.85, 4.15)));
        pose.lift = 0.62 * Math.sin(Math.PI * seg(tau, 3.35, 3.95));
      } else {
        const WIND = { ...BASE_POSE, ...face, legL: { a: 0.18, k: 0.35 }, legR: { a: -1.1, k: 1.8 }, armL: { a: 1.75, e: 0.3 }, armR: { a: 1.0, e: 0.6 }, bodyRot: -0.2, mouth: 'clench' };
        const HIT = { ...WIND, legR: { a: 0.35, k: 0.15 }, bodyRot: -0.12, armR: { a: 1.3, e: 0.3 } };
        const FOLLOW = { ...HIT, legL: { a: -0.12, k: 0.08 }, legR: { a: 1.5, k: 0.05 }, bodyRot: -0.3, armL: { a: 1.95, e: 0.2 }, armR: { a: 1.4, e: 0.2 }, lift: 0.1, mouth: 'open' };
        if (tau < 3.5) pose = mixPose(runPose(3.3 * 10.5, 0.7), WIND, smooth(seg(tau, 3.3, 3.5)));
        else if (tau < T_KICK) pose = mixPose(WIND, HIT, easeIn(seg(tau, 3.5, T_KICK)));
        else if (tau < 3.85) pose = mixPose(HIT, FOLLOW, easeOut(seg(tau, T_KICK, 3.85)));
        else pose = mixPose(FOLLOW, WATCH, smooth(seg(tau, 3.85, 4.15)));
      }
    } else {
      const start = runnerRoot(3.5, anchor); const k = easeInOut(seg(tau, 4.4, 6.45));
      root = new THREE.Vector3().lerpVectors(start, CELEB, k); dir = CELEB.clone().sub(start).setY(0).normalize();
      const happy = { eyes: 'happy', mouth: 'open', brow: 0, look: 0.6, blush: 1 };
      const rp = runPose(tau * 11, 0.9 * (1 - seg(tau, 6.2, 6.45)));
      pose = { ...rp, ...happy, armL: { a: 1.55 + 0.1 * Math.sin(tau * 11), e: 0.1 }, armR: { a: 1.55 - 0.1 * Math.sin(tau * 11), e: 0.1 }, bodyRot: 0.05 };
      if (tau > 6.45) { pose = { ...BASE_POSE, ...happy, legL: { a: -0.15, k: 0.05 }, legR: { a: 0.15, k: 0.05 }, armL: { a: 2.55, e: 0.2 }, armR: { a: 2.55, e: 0.2 }, mouth: 'grin' }; pose.lift = Math.max(0, Math.sin((tau - 6.45) * 9)) * 0.3; }
    }
    root = root.clone(); root.y = pose.lift || 0;
    return { root, pose, dir };
  };

  // ---------- cruzador (só na cabeçada)
  L.crosserAt = (tau) => {
    if (P.mode !== 'head') return null;
    const root = P.cross.clone(); const dir = H.clone().sub(root).setY(0);
    const KICK = { ...BASE_POSE, legR: { a: 1.2, k: 0.05 }, legL: { a: -0.2, k: 0.2 }, armL: { a: 1.6, e: 0.3 }, armR: { a: 1.0, e: 0.3 }, bodyRot: -0.2, eyes: 'dot', mouth: 'clench', brow: 0.6 };
    const WIND = { ...KICK, legR: { a: -1.0, k: 1.6 } };
    let pose;
    if (tau < 2.55) pose = { ...runPose(tau * 9, 0.5), eyes: 'dot', brow: 0.6, look: 0.6 };
    else if (tau < crossT0) pose = mixPose(WIND, KICK, easeIn(seg(tau, 2.55, crossT0)));
    else pose = mixPose(KICK, { ...BASE_POSE, eyes: 'dot', look: 0.8 }, smooth(seg(tau, 2.95, 3.3)));
    if (tau < 2.55) root.add(V(1.2 * (1 - tau / 2.55), 0, 1.6 * (1 - tau / 2.55)));
    return { root, pose, dir };
  };

  // ---------- goleiro: reage tarde (a bola chega antes) e cai para o lado do chute (ou o errado no pênalti)
  L.keeperAt = (tau) => {
    const ready = { ...BASE_POSE, legL: { a: -0.4, k: 0.7 }, legR: { a: 0.4, k: 0.7 }, armL: { a: 0.95, e: 0.5 }, armR: { a: 0.95, e: 0.5 }, bodyRot: 0.05, eyes: 'dot', brow: 0.9, look: 0.6 };
    const t0 = P.wrongWay ? 3.5 : T_KICK + TF * 0.55, t1 = t0 + 0.12, t2 = t1 + 0.78;
    const xLoad = K0.x + 0.3 * Math.sin(t0 * 1.7);
    const peak = P.wrongWay ? 0.7 : clamp(TGT.y * 0.55, 0.25, 1.2);
    const reach = P.wrongWay ? 2.3 : clamp(Math.abs(TGT.x - K0.x) - 1.5, 0.4, 2.0);
    const dir = V(kSide, 0, 0);
    let x = K0.x + 0.3 * Math.sin(tau * 1.7), y = Math.abs(Math.sin(tau * 7)) * 0.035, pose = ready;
    if (tau >= t0 && tau < t1) { const k = smooth(seg(tau, t0, t1)); x = xLoad; y = 0; pose = mixPose(ready, { ...ready, legL: { a: -0.5, k: 1.1 }, legR: { a: 0.5, k: 1.1 }, bodyRot: 0.25, eyes: 'wide', mouth: 'clench', brow: 0 }, k); }
    else if (tau >= t1) {
      const u = seg(tau, t1, t2);
      const DIVE = { ...BASE_POSE, legL: { a: -0.25, k: 0.15 }, legR: { a: 0.35, k: 0.5 }, armL: { a: 2.75, e: 0.05 }, armR: { a: 2.95, e: 0.05 }, bodyRot: 1.45, eyes: 'wide', mouth: 'open', brow: 0, look: 1 };
      x = xLoad + kSide * reach * easeOut(u); y = peak * Math.pow(Math.sin(Math.PI * Math.min(u, 1) * 0.92), 0.85);
      pose = mixPose({ ...ready, bodyRot: 0.25, eyes: 'wide' }, DIVE, easeOut(Math.min(1, u / 0.5)));
      if (tau >= t2) {
        const LIE = { ...DIVE, bodyRot: 1.57, armL: { a: 2.4, e: 0.4 }, armR: { a: 2.6, e: 0.2 }, eyes: 'closed', mouth: 'frown' };
        const v = seg(tau, t2, t2 + 0.22); const y0 = peak * Math.pow(Math.sin(Math.PI * 0.92), 0.85);
        pose = mixPose(DIVE, LIE, v); y = lerp(y0, -0.37, easeIn(Math.min(1, v * 1.4))) + Math.max(0, 0.12 * Math.sin(Math.PI * seg(tau, t2 + 0.17, t2 + 0.37)));
      }
    }
    return { root: V(x, y, K0.z), pose: { ...pose, shadowW: 1.1 }, dir };
  };

  function rightG0() { const tg = TGT.clone().sub(B).setY(0).normalize(); return V(-tg.z, 0, tg.x); }
  // ---------- zagueiro (tenta bloquear; no pênalti fica parado na meia-lua)
  const p1 = B.clone().lerp(TGT, P.mode === 'head' ? 0.05 : 0.28).add(V(P.mode === 'head' ? 1.1 : 0.7, 0, P.mode === 'head' ? 0.6 : 0)).setY(0);
  if (P.low) p1.copy(B.clone().lerp(TGT, 0.45).addScaledVector(rightG0(), 2.2).setY(0));
  const D0 = p1.clone().add(V(-2.2, 0, -2.4));
  L.defenderAt = (tau) => {
    if (P.mode === 'penalty') { const r = B.clone().add(V(3.5, 0, 6)).setY(0); return { root: r, pose: { ...BASE_POSE, armL: { a: 0.5, e: 2.2 }, armR: { a: 0.5, e: 2.2 }, eyes: 'dot', brow: 0.6, look: -0.6, mouth: tau > T_LINE ? 'o' : 'none' }, dir: V(-1, 0, -1) }; }
    let root, pose, dir = B.clone().sub(p1).setY(0);
    const tj = P.mode === 'head' ? 3.35 : 3.5;
    if (tau < tj) {
      root = new THREE.Vector3().lerpVectors(D0, p1, easeInOut(seg(tau, 0.3, tj - 0.1)));
      const moving = seg(tau, 0.3, 0.8) * (1 - seg(tau, tj - 0.4, tj - 0.1));
      pose = { ...runPose(tau * 9, 0.55 * moving + 0.05), eyes: 'dot', brow: 0.6, look: 0.7 };
    } else {
      root = p1.clone();
      const JUMP = { ...BASE_POSE, legL: { a: 0.6, k: 1.5 }, legR: { a: -0.2, k: 1.4 }, armL: { a: 0.25, e: 2.3 }, armR: { a: 0.25, e: 2.3 }, bodyRot: -0.05, headTilt: 0.2, eyes: 'closed', mouth: 'clench' };
      const SAD = { ...BASE_POSE, armL: { a: 2.5, e: 2.5 }, armR: { a: 2.5, e: 2.5 }, eyes: 'wide', mouth: 'o', look: 1 };
      if (tau < tj + 0.45) { pose = mixPose({ ...BASE_POSE, legL: { a: -0.3, k: 0.8 }, legR: { a: 0.3, k: 0.8 } }, JUMP, smooth(seg(tau, tj, tj + 0.12))); pose.lift = 0.45 * Math.sin(Math.PI * seg(tau, tj + 0.08, tj + 0.45)); }
      else { pose = mixPose(JUMP, SAD, smooth(seg(tau, tj + 0.45, tj + 1.0))); pose.lift = 0; dir = V(0, 0, -1); }
      root.y = pose.lift || 0;
    }
    return { root, pose, dir };
  };

  // ---------- câmeras
  const catmull = (keys, u) => new THREE.CatmullRomCurve3(keys, false, 'centripetal').getPoint(clamp(u, 0, 1));
  const toGoal = TGT.clone().sub(B).setY(0).normalize(); const rightG = V(-toGoal.z, 0, toGoal.x);
  const shake = (cam, v, vHit) => { if (v > vHit) { const a = 0.09 * Math.exp(-(v - vHit) * 5.5); cam.pos.x += a * Math.sin(v * 71); cam.pos.y += a * Math.sin(v * 53 + 1); cam.roll = a * 0.6 * Math.sin(v * 37); } return cam; };
  function droneIn(v, endPos, endLook) { // 0..3: desce do alto até a posição de partida do plano
    const u = 1 - Math.pow(1 - v / 3.0, 2.0);
    const start = B.clone().addScaledVector(toGoal, -10).addScaledVector(rightG, 30).add(V(0, 40, 0));
    const mid = B.clone().addScaledVector(toGoal, -6).addScaledVector(rightG, 14).add(V(0, 12, 0));
    return { pos: catmull([start, mid, endPos], u), look: new THREE.Vector3().lerpVectors(B.clone().lerp(TGT, 0.5), endLook, u), fov: lerp(66, 50, u), roll: 0 };
  }
  const vHit = L.vOf(T_LINE + 0.05);
  L.camMain = (v, ball) => {
    const tau = remapMain(v);
    if (P.cam === 'orbit') {
      const CC = B.clone().setY(0.75), O = B.clone().addScaledVector(rightG, 4.0).addScaledVector(toGoal, -3.4).setY(1.95);
      if (v < 3.0) return droneIn(v, O, CC);
      if (v < 4.4) {
        const u = easeInOut(seg(v, 3.0, 4.4)); const rel0 = O.clone().sub(CC);
        const ang = Math.atan2(rel0.z, rel0.x), r0 = Math.hypot(rel0.x, rel0.z);
        const targetAng = Math.atan2(rightG.z * 0.4 - toGoal.z * 0.9, rightG.x * 0.4 - toGoal.x * 0.9);
        let d = targetAng - ang; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        const th = ang + d * u, r = lerp(r0, 3.4, u);
        const pos = V(CC.x + r * Math.cos(th), lerp(1.95, 1.15, u), CC.z + r * Math.sin(th));
        const look = CC.clone().lerp(ball, 0.85 * smooth(seg(v, L.vKick, 4.4)));
        return { pos, look, fov: lerp(50, 44, u), roll: 0 };
      }
      const u = seg(v, 4.4, 6.0); const p0 = L.camMain(4.3999, ball).pos;
      const pos = catmull([p0, B.clone().lerp(TGT, 0.25).addScaledVector(rightG, 2.2).setY(1.6), B.clone().lerp(TGT, 0.6).addScaledVector(rightG, 1.4).setY(1.5), TGT.clone().addScaledVector(toGoal, -5.5).addScaledVector(rightG, 1.0).setY(1.45)], easeOut(u) * 0.92 + u * 0.08);
      const look = ball.clone().lerp(NET_HIT.clone().setZ(G - 0.8), smooth(seg(v, vHit, vHit + 0.5)));
      let fov = lerp(44, 54, smooth(seg(v, 4.4, 4.7))); fov = lerp(fov, 36, smooth(seg(v, vHit - 0.03, vHit + 0.32))) - 3 * seg(v, vHit + 0.3, 6);
      return shake({ pos, look, fov, roll: 0 }, v, vHit);
    }
    if (P.cam === 'ground') { // rente à grama, atrás da bola
      const behind = B.clone().addScaledVector(toGoal, -2.6).addScaledVector(rightG, 0.5).setY(0.28);
      if (v < 3.0) return droneIn(v, behind.clone().setY(1.4), B.clone().addScaledVector(toGoal, 6).setY(0.5));
      if (tau < T_KICK) { const u = smooth(seg(v, 3.0, 3.6)); return { pos: behind.clone().setY(lerp(1.4, 0.28, u)), look: B.clone().addScaledVector(toGoal, 6).setY(lerp(0.5, 0.4, u)), fov: 50, roll: 0 }; }
      const stopZ = G + 7.0; const p = ball.clone().addScaledVector(toGoal, -2.3).addScaledVector(rightG, -0.9).setY(0.3); if (p.z < stopZ) p.z = stopZ;
      const pos = behind.clone().lerp(p, smooth(seg(tau, T_KICK, T_KICK + 0.25)));
      const look = ball.clone().setY(Math.max(0.3, ball.y)).lerp(NET_HIT, smooth(seg(v, vHit, vHit + 0.4)));
      return shake({ pos, look, fov: lerp(50, 40, smooth(seg(v, vHit, vHit + 0.4))), roll: 0.04 }, v, vHit);
    }
    if (P.cam === 'behind') { // atrás da rede: a bola vem na direção da câmera
      if (v < 3.0) return droneIn(v, B.clone().addScaledVector(toGoal, -4).addScaledVector(rightG, 2).setY(2.2), B.clone().setY(0.9));
      const u = easeOut(seg(v, 3.0, 4.2));
      const pos = V(lerp(-Math.sign(TGT.x) * 1.8, -Math.sign(TGT.x) * 0.9, u), lerp(1.9, 1.45, u), G - 3.4);
      const look = B.clone().setY(1.0).lerp(ball, smooth(seg(tau, T_KICK, T_KICK + 0.3)) * 0.85);
      return shake({ pos, look, fov: lerp(50, 60, smooth(seg(tau, T_KICK, T_LINE))), roll: 0 }, v, vHit);
    }
    if (P.cam === 'side') { // lateral do campo, panorâmica acompanhando o cruzamento e a cabeçada
      const X = P.cross.x > 0 ? 1 : -1;
      if (v < 3.0) return droneIn(v, V(X * 15, 4.5, -36), H.clone().lerp(P.cross, 0.5).setY(1));
      const u = easeInOut(seg(v, 3.0, 5.2));
      const pos = V(X * lerp(15, 9.5, u), lerp(4.5, 2.4, u), lerp(-36, -41.5, u));
      const look = ball.clone().setY(Math.max(1.0, ball.y)); look.lerp(NET_HIT, smooth(seg(v, vHit, vHit + 0.4)));
      return shake({ pos, look, fov: lerp(50, 38, u), roll: 0 }, v, vHit);
    }
    // 'penalty': atrás do batedor e, depois do chute, contraplano de dentro da área
    if (tau < T_KICK) { const u = easeOut(seg(v, 0, 4.0)); return { pos: V(lerp(2.2, 0.9, u), lerp(2.6, 1.2, u), lerp(G + 19, G + 14.6, u)), look: V(0, lerp(1.0, 1.1, u), G), fov: lerp(48, 40, u), roll: 0 }; }
    const pos = V(kSide * 5.4, 1.3, G + 3.4);
    return shake({ pos, look: V(-kSide * 0.4, 1.0, G + 0.3).lerp(NET_HIT, 0.4 * smooth(seg(v, vHit, vHit + 0.4))), fov: 56, roll: 0 }, v, vHit);
  };
  L.camReplay = (v, tau, ball) => {
    const st = P.mode === 'head' ? H : B;
    const s = easeOut(seg(tau, T_KICK, T_LINE + 0.15));
    const pos = st.clone().addScaledVector(toGoal, -1.9).addScaledVector(rightG, 0.75).setY(st.y + 0.2).addScaledVector(TGT.clone().sub(st), 0.58 * s).add(V(0, 0.7 * s, 0));
    const look = new THREE.Vector3().lerpVectors(TGT.clone().setY(1.0), ball, 0.55 + 0.25 * (1 - s));
    return { pos, look, fov: 52 - 6 * s, roll: 0.06 - 0.04 * s };
  };
  const anchors = {};
  L.anchorFor = (camKind) => {
    if (anchors[camKind]) return anchors[camKind];
    const cam = camKind === 'replay' ? L.camReplay(0, T_KICK, B) : L.camMain(L.vKick, B);
    const f = cam.look.clone().sub(cam.pos).setY(0).normalize(); const r = V(-f.z, 0, f.x);
    const facing = (toGoal.x * r.x + toGoal.z * r.z) > 0 ? 1 : -1;
    return (anchors[camKind] = B.clone().addScaledVector(r, -facing * 0.27).addScaledVector(f, 0.2).setY(0));
  };
  // estado completo num tempo de vídeo (v) — ids dos personagens vêm do filme
  L.state = (v, tau, ids, camKind = 'main') => {
    const anchor = L.anchorFor(camKind === 'replay' ? 'replay' : 'main');
    const ball = L.ballAt(tau, anchor), st = L.strikerAt(tau, anchor), k = L.keeperAt(tau), d = L.defenderAt(tau), c = L.crosserAt(tau);
    const actors = [{ id: ids.striker, ...st }, { id: ids.keeper, ...k }, { id: ids.defender, ...d }];
    if (c && ids.crosser) actors.push({ id: ids.crosser, ...c });
    const cam = camKind === 'replay' ? L.camReplay(v, tau, ball.pos) : L.camMain(v, ball.pos);
    const focusPt = camKind === 'replay' || tau >= T_KICK - 0.1 ? ball.pos : st.root.clone().setY(1);
    return { actors, ball: { ...ball, visible: true }, ballFn: (x) => L.ballAt(x, anchor).pos, cam, focusPt, net: L.netPush(tau), netAt: NET_HIT, tau, replay: camKind === 'replay', excite: clamp((tau - T_LINE) / 0.4, 0, 1) };
  };
  return L;
}
