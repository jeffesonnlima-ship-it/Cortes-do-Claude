// Roteiro "Grêmio fez o gol e o Mirassol transformou o jogo em treino de passe". t = segundos do vídeo.
// Cenários novos: coletiva, torcida na arquibancada atrás do alambrado, banco de reservas, bobinho/roda de passes.
import * as THREE from 'three';
import { lerp, seg, smooth, easeInOut, easeOut, mixPose } from '../util.js';
import { BASE_POSE } from '../character.js';
import { G } from '../world.js';
import { runPose, BALL_R } from '../lance.js';
import { makeLance } from '../lance2.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const GRE = { shirt: '#2a7fd4', stripe: '#111111', stripe2: '#ffffff', shorts: '#111111', socks: '#ffffff', sockStripe: '#2a7fd4', cuff: '#111111', crest: '#ffffff', crest2: '#2a7fd4' };
const MIR = { shirt: '#ffd200', shorts: '#0a7a3a', socks: '#ffd200', sockStripe: '#0a7a3a', cuff: '#0a7a3a', crest: '#0a7a3a', crest2: '#ffd200' };
const SK = ['#c98c5f', '#8d5a3b', '#f0c49b', '#6b4026', '#b07a50', '#d9a273'];
const JEANS = '#3b5b8a';
export const CAST = {
  gre9: { size: 1536, kit: { ...GRE, skin: '#f0c49b', hair: '#5a3a1e', hairStyle: 'short' } },
  gre7: { size: 1536, kit: { ...GRE, skin: '#8d5a3b', hair: '#111', hairStyle: 'curly' } },
  greCoach: { size: 1536, kit: { shirt: '#1e2433', shorts: '#1e2433', trousers: '#1e2433', longSleeve: true, sleeve: '#1e2433', cuff: '#1e2433', tie: '#2a7fd4', boots: '#0d0d0d', skin: '#f0c9a6', hair: '#6b6b6b', hairStyle: 'short' } },
  benchCoach: { size: 1536, kit: { shirt: '#111111', shorts: '#111111', trousers: '#111111', longSleeve: true, sleeve: '#111111', cuff: '#2a7fd4', crest: '#2a7fd4', crest2: '#111', skin: '#f0c9a6', hair: '#6b6b6b', hairStyle: 'short' } },
  mirGK: { size: 1536, kit: { shirt: '#222222', shorts: '#222', socks: '#222', sockStripe: '#ffd200', cuff: '#ffd200', crest: '#ffd200', crest2: '#222', skin: '#c98c5f', hair: '#111', hairStyle: 'short', gloves: '#ffffff' } },
  ref: { size: 1536, kit: { shirt: '#ffcc00', shorts: '#111111', socks: '#111111', sockStripe: '#ffcc00', cuff: '#111111', crest: '#111111', crest2: '#ffcc00', skin: '#d9a273', hair: '#111', hairStyle: 'bald' } },
};
for (let i = 1; i <= 7; i++) CAST['m' + i] = { size: i <= 2 ? 1536 : 1024, kit: { ...MIR, skin: SK[i % 6], hair: '#111', hairStyle: i % 2 ? 'curly' : 'short' } };
for (let i = 1; i <= 5; i++) CAST['g' + i] = { size: 1024, kit: { ...GRE, skin: SK[(i + 2) % 6], hair: i % 3 ? '#111' : '#5a3a1e', hairStyle: i % 2 ? 'short' : 'curly' } };
for (let i = 1; i <= 4; i++) {
  CAST['gf' + i] = { size: 1024, kit: { ...GRE, trousers: JEANS, boots: '#eeeeee', skin: SK[(i + 1) % 6], hair: '#111', hairStyle: i % 2 ? 'curly' : 'short' } };
  CAST['mf' + i] = { size: 1024, kit: { ...MIR, trousers: JEANS, boots: '#eeeeee', skin: SK[(i + 4) % 6], hair: '#3b2416', hairStyle: i % 2 ? 'short' : 'curly' } };
}
for (let i = 1; i <= 4; i++) CAST['sub' + i] = { size: 1024, kit: { ...GRE, shirt: '#ff7a1a', stripe: null, stripe2: null, cuff: '#111', crest: '#111', crest2: '#ff7a1a', skin: SK[i % 6], hair: '#111', hairStyle: i % 2 ? 'short' : 'curly' } }; // colete de reserva

export const CONFIG = {
  captions: '/projetos/mirassol/captions.json', duration: 38.5,
  confetti: ['#2a7fd4', '#111111', '#ffffff', '#ffd200', '#0a7a3a'],
  world: { shirts: ['#2a7fd4', '#111111', '#2a7fd4', '#ffffff', '#ffd200', '#ffd200', '#0a7a3a', '#2a7fd4', '#e8e8e8'], flags: [['#2a7fd4', '#111111'], ['#ffd200', '#0a7a3a'], ['#2a7fd4', '#ffffff'], ['#ffd200', '#0a7a3a']] },
  endcard: { q1: 'INTELIGÊNCIA', q2: 'OU BOBINHO?', start: 28.42, balloon: 1.0, happy: 2.0, finger: 5.5 },
  brand: { name: 'FUTZUEIRA.ON', handle: '@futzueira.on' },
};

// ---------- utilidades de pose e câmera
const idle = (t, ph = 0, extra = {}) => ({ ...BASE_POSE, legL: { a: -0.12, k: 0.08 }, legR: { a: 0.12, k: 0.08 }, armL: { a: 0.3 + 0.04 * Math.sin(t * 2 + ph), e: 0.25 }, armR: { a: 0.3 + 0.04 * Math.sin(t * 2.2 + ph), e: 0.25 }, lift: 0, ...extra });
const ready = (t, ph, extra = {}) => idle(t, ph, { legL: { a: -0.35, k: 0.6 }, legR: { a: 0.35, k: 0.6 }, armL: { a: 0.6, e: 0.6 }, armR: { a: 0.6, e: 0.6 }, ...extra });
const hips = (t, ph, extra = {}) => idle(t, ph, { armL: { a: 0.5, e: 2.2 }, armR: { a: 0.5, e: 2.2 }, ...extra });
const jump = (t, ph, extra = {}) => idle(t, ph, { eyes: 'happy', mouth: 'grin', blush: 0.5, armL: { a: 2.7, e: 0.2 }, armR: { a: 2.7, e: 0.2 }, lift: Math.max(0, Math.sin(t * 9 + ph)) * 0.28, ...extra });
const KICK = { legR: { a: 1.0, k: 0.1 }, legL: { a: -0.2, k: 0.25 }, armL: { a: 1.1, e: 0.3 }, armR: { a: 0.7, e: 0.3 } };
const actor = (id, root, pose, dir) => ({ id, root: pose && pose.lift ? root.clone().setY(root.y + pose.lift) : root, pose, dir });
const SB = V(0, 33, G - 30);
// chicote + zoom-punch no começo do plano, e "câmera na mão"
function dyn(cam, t, t0, { whip = 0, punch = 0, hand = 0, roll = 0 } = {}) {
  const k = Math.max(0, 1 - (t - t0) / 0.2); const k2 = k * k;
  const f = cam.look.clone().sub(cam.pos).normalize(); const r = V(-f.z, 0, f.x).normalize();
  if (whip) cam.look.addScaledVector(r, whip * 6 * k2);
  if (punch) cam.fov += punch * 10 * k2;
  if (hand) { cam.pos.x += hand * 0.03 * Math.sin(t * 7.1) + hand * 0.015 * Math.sin(t * 13.3); cam.pos.y += hand * 0.025 * Math.sin(t * 5.3 + 1); cam.roll = (cam.roll || 0) + hand * 0.01 * Math.sin(t * 3.7); }
  if (roll) cam.roll = (cam.roll || 0) + roll;
  return cam;
}

// ---------- roda de passes: N jogadores num círculo, a bola corre entre eles
function rondo(t, t0, center, R, ids, passDur, opts = {}) {
  const N = ids.length; const pos = ids.map((_, i) => { const a = (i / N) * Math.PI * 2 + (opts.rot || 0); return V(center.x + Math.cos(a) * R, 0, center.z + Math.sin(a) * R); });
  const k = Math.max(0, Math.floor((t - t0) / passDur)); const ph = ((t - t0) / passDur) - k;
  const seq = [0]; for (let i = 0; i <= k + 1; i++) seq.push((seq[seq.length - 1] + 2 + (i % 2)) % N);
  const from = seq[k], to = seq[k + 1];
  const foot = (i) => pos[i].clone().lerp(center, 0.12 / R * 3).setY(BALL_R);
  const bpos = foot(from).lerp(foot(to), easeInOut(Math.min(1, ph * 1.1)));
  const actors = ids.map((id, i) => {
    const kick = i === from ? 1 - smooth(seg(ph, 0.02, 0.3)) : 0;
    const base = ready(t, i, { eyes: 'dot', mouth: opts.happy ? 'grin' : 'smile', look: 0.6, blush: opts.happy ? 0.4 : 0 });
    return actor(id, pos[i], mixPose(base, { ...base, ...KICK }, kick), bpos.clone().sub(pos[i]).setY(0));
  });
  return { actors, ball: { pos: bpos, spin: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0).cross(foot(to).sub(foot(from)).normalize()).normalize(), (t - t0) * 40), visible: true }, from, to, ph };
}

const GOAL = makeLance('rasteiro');
const FENCE_Z = -8;

export const SHOTS = [
  // 0 — "O Grêmio fez o gol": chute rasteiro, câmera rente à grama
  { t0: 0, t1: 1.0, f: (t) => { const v = GOAL.vLine + (t - 0.8); const s = GOAL.state(v, GOAL.remap(v), { striker: 'gre9', keeper: 'mirGK', defender: 'm3' }); s.board = [t > 0.8 ? 'GRÊMIO 1 x 0 MIRASSOL' : 'GRÊMIO 0 x 0 MIRASSOL', "21' 2ºT"]; return s; } },
  // 1 — "e o Mirassol decidiu…": a ideia
  { t0: 1.0, t1: 2.1, f: (t) => { const r = V(0, 0, -12); const pop = t < 1.6 ? 0 : Math.min(1.15, seg(t, 1.6, 1.78) * 1.15) - 0.15 * seg(t, 1.78, 1.9);
      const cam = dyn({ pos: V(0.7, 1.15, lerp(-8.6, -9.3, seg(t, 1, 2.1))), look: V(0, 1.55, -12), fov: 44 }, t, 1.0, { whip: 1, punch: 1 });
      return { actors: [actor('m1', r, idle(t, 0, { eyes: t > 1.6 ? 'dot' : 'wide', mouth: t > 1.6 ? 'grin' : 'o', brow: t > 1.6 ? 1 : 0, bulb: pop, look: 0.4 }), V(0.4, 0, 1))], cam, focusPt: r.clone().setY(1.3), board: ['GRÊMIO 1 x 0 MIRASSOL', "21' 2ºT"] }; } },
  // 2 — "treino de passe": drone girando sobre a roda
  { t0: 2.1, t1: 4.78, f: (t) => { const C = V(0, 0, -15); const ro = rondo(t, 2.1, C, 6, ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'], 0.55);
      const a = lerp(0.3, 1.5, easeInOut(seg(t, 2.1, 4.78))); const h = lerp(16, 9, easeOut(seg(t, 2.1, 4.78)));
      const watchers = [actor('g1', V(-9, 0, -11), hips(t, 1, { look: 0.6 }), V(1, 0, -0.4)), actor('g2', V(9.5, 0, -18), hips(t, 2, { look: 0.6 }), V(-1, 0, 0.3))];
      return { actors: [...ro.actors, ...watchers], ball: ro.ball, cam: { pos: V(Math.sin(a) * 14, h, C.z + Math.cos(a) * 14), look: C.clone().setY(0.5), fov: 48 }, focusPt: C, aperture: 0.003, board: ['GRÊMIO 1 x 0 MIRASSOL', "22' 2ºT"] }; } },
  // 3 — torcida do Grêmio comemorando atrás do alambrado
  { t0: 4.78, t1: 6.18, f: (t, P) => { const fans = [[0, -9.4, 'gf1'], [0, -8.3, 'gf2'], [0, -7.2, 'gf3'], [1, -8.8, 'gf4']].map(([row, z, id], i) => actor(id, P.standSpot(row, z), jump(t, i * 1.3, { mouth: i % 2 ? 'open' : 'grin' }), V(1, 0, 0.2)));
      const u = easeOut(seg(t, 4.78, 6.18)); const cam = dyn({ pos: V(-38.0, lerp(2.6, 3.0, u), lerp(-6.4, -7.2, u)), look: V(-43.6, 3.2, -8.3), fov: lerp(48, 42, u) }, t, 4.78, { whip: -1, hand: 1.5 });
      return { actors: fans, fence: true, cam, focusPt: V(-43.3, 3.0, -8.3), excite: 1, board: ['GRÊMIO 1 x 0 MIRASSOL', "22' 2ºT"] }; } },
  // 4 — coletiva: técnico do Grêmio satisfeito com o resultado
  { t0: 6.18, t1: 8.6, f: (t, P) => { const base = P.PRESS; const r = base.clone().add(V(0, 0.12, -1.45)); const u = easeInOut(seg(t, 6.18, 8.6));
      const talking = Math.sin(t * 13) > -0.2 && t < 8.3; const thumbs = t > 7.6;
      const pose = idle(t, 0, { eyes: thumbs ? 'happy' : 'dot', mouth: thumbs ? 'grin' : (talking ? 'open' : 'smile'), raise: !thumbs, look: 0.1, blush: thumbs ? 0.4 : 0, armR: thumbs ? { a: 1.9, e: 1.6 } : { a: 0.6, e: 1.7 + 0.2 * Math.sin(t * 5) } });
      const cam = dyn({ pos: base.clone().add(V(lerp(0.8, 0.3, u), 1.5, lerp(5.2, 4.2, u))), look: base.clone().add(V(0, 1.2, -1.35)), fov: 40 }, t, 6.18, { punch: 1, hand: 1 });
      return { actors: [actor('greCoach', r, pose, V(0.2, 0, 1))], press: ['GRÊMIO', '#1a5fae', '#111111', 'COLETIVA'], cam, focusPt: base.clone().add(V(0, 1.2, -1.35)), aperture: 0.004, board: ['GRÊMIO 1 x 0 MIRASSOL', ''] }; } },
  // 5 — "de um lado para o outro": panorâmica acompanhando a bola
  { t0: 8.6, t1: 11.8, f: (t) => {
      const A = V(-7, 0, -14), Bp = V(7, 0, -14); const per = 0.8; const k = Math.floor((t - 8.6) / per), ph = (t - 8.6) / per - k; const fromA = k % 2 === 0;
      const bx = lerp(fromA ? -6.6 : 6.6, fromA ? 6.6 : -6.6, easeInOut(Math.min(1, ph * 1.1))); const bpos = V(bx, BALL_R, -14);
      const kA = fromA ? 1 - smooth(seg(ph, 0.02, 0.3)) : 0, kB = fromA ? 0 : 1 - smooth(seg(ph, 0.02, 0.3));
      const pa = ready(t, 0, { eyes: 'dot', mouth: 'smile', look: 0.7 }), pb = ready(t, 1, { eyes: 'dot', mouth: 'smile', look: 0.7 });
      const g = actor('gre7', V(0, 0, -17.5), hips(t, 0, { eyes: 'dot', mouth: 'frown', look: 0.9 }), V(bx > 0 ? 1 : -1, 0, 0.6));
      const look = V(bx * 0.85, 0.7, -14);
      const cam = dyn({ pos: V(bx * 0.25, 1.5, -6.6), look, fov: 50 }, t, 8.6, { whip: 1, hand: 0.6 });
      return { actors: [actor('m2', A, mixPose(pa, { ...pa, ...KICK }, kA), V(1, 0, 0)), actor('m3', Bp, mixPose(pb, { ...pb, ...KICK }, kB), V(-1, 0, 0)), g], ball: { pos: bpos, spin: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -bx / BALL_R), visible: true }, cam, focusPt: bpos, board: ['GRÊMIO 1 x 0 MIRASSOL', "25' 2ºT"] };
    } },
  // 6 — "passe pra cá… passe pra lá" (closes com ângulo inclinado)
  { t0: 11.8, t1: 13.58, f: (t) => {
      const first = t < 12.9; const id = first ? 'm1' : 'm2'; const r = V(first ? -2 : 2, 0, -20);
      const t0 = first ? 11.8 : 12.9; const kick = smooth(seg(t, t0 + 0.15, t0 + 0.32)) * (1 - smooth(seg(t, t0 + 0.55, t0 + 0.8)));
      const base = ready(t, 0, { eyes: 'dot', mouth: 'grin', brow: 0.4, look: 0.8 });
      const bt = Math.max(0, t - (t0 + 0.3)); const dirx = first ? 1 : -1; const bpos = V(r.x + dirx * (0.35 + bt * 7), BALL_R, -19.7);
      const cam = dyn({ pos: V(r.x - dirx * 0.6, 0.9, -17.0), look: V(r.x + dirx * 0.4, 0.95, -20), fov: 44 }, t, t0, { whip: first ? 1 : -1, punch: 1, roll: first ? 0.12 : -0.12 });
      return { actors: [actor(id, r, mixPose(base, { ...base, ...KICK }, kick), V(dirx, 0, 0.3))], ball: { pos: bpos, spin: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -bt * 50 * dirx), visible: true }, cam, focusPt: r.clone().setY(1), board: ['GRÊMIO 1 x 0 MIRASSOL', "27' 2ºT"] };
    } },
  // 7 — "e os jogadores do Grêmio só assistindo": as cabeças acompanham a bola
  { t0: 13.58, t1: 16.14, f: (t) => {
      const bx = 9 * Math.sin((t - 13.58) * 2.2); const bpos = V(bx, BALL_R, -22);
      const line = ['g1', 'g2', 'g3', 'g4'].map((id, i) => { const p = V(-2.7 + i * 1.8, 0, -10.5 - (i % 2) * 0.4); return actor(id, p, hips(t, i, { eyes: 'dot', mouth: i === 2 ? 'o' : 'none', look: 0.85 }), V(bx - p.x, 0, -1)); });
      const passers = [actor('m4', V(-9.3, 0, -22.4), ready(t, 0, { look: 0.6 }), V(1, 0, 0)), actor('m5', V(9.3, 0, -22.4), ready(t, 1, { look: 0.6 }), V(-1, 0, 0))];
      const u = easeInOut(seg(t, 13.58, 16.14));
      const cam = dyn({ pos: V(lerp(-3.5, 3.5, u), 1.3, -6.6), look: V(lerp(-1.5, 1.5, u), 1.15, -11), fov: 50 }, t, 13.58, { whip: -1 });
      return { actors: [...line, ...passers], ball: { pos: bpos, spin: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -bx / BALL_R), visible: true }, cam, focusPt: V(0, 1.2, -10.7), board: ['GRÊMIO 1 x 0 MIRASSOL', "30' 2ºT"] };
    } },
  // 8 — banco de reservas: tédio total, técnico olhando o relógio
  { t0: 16.14, t1: 18.1, f: (t, P) => {
      const subs = [0, 2, 3, 5].map((seat, i) => { const yawn = i === 1 && t > 16.8 && t < 17.5; const sleep = i === 3;
        return actor('sub' + (i + 1), P.benchSeat(seat), { ...BASE_POSE, legL: { a: 1.45, k: 1.4 }, legR: { a: 1.5, k: 1.45 }, armL: { a: 0.5, e: 2.0 }, armR: { a: yawn ? 2.8 : 0.5, e: yawn ? 2.3 : 2.0 }, eyes: sleep || yawn ? 'closed' : 'dot', mouth: yawn ? 'o' : (sleep ? 'none' : 'frown'), headTilt: sleep ? 0.35 : 0.08, look: 0.5 }, V(1, 0, 0.2)); });
      const coach = actor('benchCoach', P.BENCH.clone().add(V(2.4, 0, 1.2)), idle(t, 0, { armL: { a: 1.2, e: 1.9 }, eyes: 'dot', look: -0.2, mouth: 'none', headTilt: 0.18, raise: true }), V(-0.3, 0, 1));
      const u = easeInOut(seg(t, 16.14, 18.1));
      const cam = dyn({ pos: V(-30.6, 1.5, lerp(-11.0, -5.4, u)), look: V(-35.4, 1.15, lerp(-9.6, -6.4, u)), fov: 50 }, t, 16.14, { punch: 1, hand: 0.5 });
      return { actors: [...subs, coach], bench: true, cam, focusPt: V(-35.0, 1.0, lerp(-10, -6.2, u)), board: ['GRÊMIO 1 x 0 MIRASSOL', "33' 2ºT"] };
    } },
  // 9 — contador de passes no telão: 394
  { t0: 18.1, t1: 21.52, f: (t) => { const n = Math.round(1 + 393 * easeOut(seg(t, 18.14, 20.0))); const u = easeOut(seg(t, 18.1, 21.52));
      return { actors: [], cam: dyn({ pos: new THREE.Vector3().lerpVectors(V(0, 27, 8), V(0, 31, -13), u), look: SB.clone().add(V(0, -5.5, 0)), fov: lerp(42, 36, u) }, t, 18.1, { whip: 1 }), focusPt: SB, board: ['PASSES SEGUIDOS', String(n) + (t > 20.0 ? '  ·  23:47 MIN' : '')], boardFlash: t > 20.0 ? 1 - seg(t, 20.0, 20.3) : 0 }; } },
  // 10 — o bobinho: Mirassol na roda, um gremista no meio tonto
  { t0: 21.52, t1: 25.24, f: (t) => {
      const C = V(0, 0, -15); const ro = rondo(t, 21.52, C, 3.0, ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'], 0.6, { happy: true });
      const chase = C.clone().lerp(ro.ball.pos.clone().setY(0), 0.45); const spin = Math.sin(t * 9);
      const mid = actor('gre7', chase, { ...runPose(t * 12, 0.8), eyes: 'closed', mouth: 'open', sweat: 1, headTilt: 0.2 * spin, look: 0.6 }, V(spin, 0, Math.cos(t * 9)));
      const callIt = t > 23.8; const outsiders = [actor('g3', V(-6.2, 0, -10.5), hips(t, 0, { eyes: 'wide', mouth: 'o', look: 0.5 }), V(1, 0, -1)), actor('g4', V(-7.4, 0, -11.8), hips(t, 1, { eyes: 'dot', look: 0.5 }), V(1, 0, -1))];
      if (callIt) ro.actors[0].pose = idle(t, 0, { eyes: 'happy', mouth: 'grin', armR: { a: 1.6, e: 1.2 + 0.6 * Math.sin(t * 12) }, look: -0.8 });
      const a = lerp(-0.6, 0.9, easeInOut(seg(t, 21.52, 25.24)));
      const cam = dyn({ pos: V(Math.sin(a) * 7.8, lerp(3.8, 1.5, easeOut(seg(t, 21.52, 23.2))), C.z + Math.cos(a) * 7.8), look: C.clone().setY(0.8), fov: 52 }, t, 21.52, { punch: 1 });
      return { actors: [...ro.actors, mid, ...outsiders], ball: ro.ball, cam, focusPt: C.clone().setY(1), excite: 1, board: ['OLÉ!', 'GRÊMIO 1 x 0 MIRASSOL'] };
    } },
  // 11 — "No fim": apito final
  { t0: 25.24, t1: 26.3, f: (t) => { const r = V(0, 0, -6); const blow = t > 25.5 && t < 26.1;
      const cam = dyn({ pos: V(0.5, 1.25, lerp(-2.6, -3.3, seg(t, 25.24, 26.3))), look: V(0, 1.45, -6), fov: 42 }, t, 25.24, { whip: 1, punch: 1 });
      return { actors: [actor('ref', r, idle(t, 0, { armR: { a: blow ? 2.9 : 0.6, e: 0.1 }, armL: { a: 0.5, e: 2.4 }, eyes: blow ? 'closed' : 'dot', mouth: blow ? 'o' : 'none', blush: blow ? 0.8 : 0, look: 0.2 }), V(0.3, 0, 1))], cam, focusPt: r.clone().setY(1.3), board: ['GRÊMIO 1 x 0 MIRASSOL', 'FIM DE JOGO'] }; } },
  // 12 — "todo mundo feliz": os dois times comemorando juntos
  { t0: 26.3, t1: 27.4, f: (t) => { const ids = ['gre9', 'm1', 'gre7', 'm2', 'g1', 'm3']; const acts = ids.map((id, i) => actor(id, V(-3.1 + i * 1.25, 0, -6 - (i % 2) * 0.6), jump(t, i * 1.1), V(i < 3 ? 1 : -1, 0, 1)));
      const u = easeOut(seg(t, 26.3, 27.4)); const cam = dyn({ pos: V(0, lerp(1.4, 3.0, u), lerp(-0.4, 0.6, u)), look: V(0, 1.2, -6.3), fov: 52 }, t, 26.3, { whip: -1 });
      return { actors: acts, cam, focusPt: V(0, 1.2, -6.3), confettiT: t - 26.0, confettiAt: V(0, 0, -6.3), excite: 1, board: ['GRÊMIO 1 x 0 MIRASSOL', 'FIM DE JOGO'] }; } },
  // 13 — torcidas felizes na arquibancada
  { t0: 27.4, t1: 28.42, f: (t, P) => { const fans = [[0, -9.6, 'gf1'], [0, -8.5, 'mf1'], [0, -7.4, 'gf2'], [1, -9.0, 'mf2'], [1, -7.9, 'gf3']].map(([row, z, id], i) => actor(id, P.standSpot(row, z), idle(t, i, { eyes: 'happy', mouth: 'grin', blush: 0.5, armL: { a: 1.2, e: 1.4 + 0.4 * Math.sin(t * 16 + i) }, armR: { a: 1.2, e: 1.4 + 0.4 * Math.sin(t * 16 + i) }, lift: Math.max(0, Math.sin(t * 8 + i)) * 0.12 }), V(1, 0, 0.2)));
      const u = easeInOut(seg(t, 27.4, 28.42)); const cam = dyn({ pos: V(-38.2, 3.1, lerp(-10.2, -6.8, u)), look: V(-43.6, 3.2, lerp(-9.6, -7.6, u)), fov: 44 }, t, 27.4, { hand: 1 });
      return { actors: fans, fence: true, cam, focusPt: V(-43.4, 3.0, -8.5), excite: 0.7, board: ['GRÊMIO 1 x 0 MIRASSOL', 'FIM DE JOGO'] }; } },
  // 14 — cartão final
  { t0: 28.42, t1: 38.51, f: (t) => ({ actors: [], cam: { pos: V(3, 2, 8), look: V(0, 0, 5), fov: 44 }, focusPt: V(0, 0, -30), endcard: t - 28.42, board: ['FUTZUEIRA.ON', ''] }) },
];

export function filmState(t, P) {
  const shot = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const st = shot.f(t, P); st.shotIndex = SHOTS.indexOf(shot);
  if (!st.ball) st.ball = { visible: false };
  return st;
}
