// Roteiro "O Remo subiu, deu uma voltinha e já está com saudade da Série B". t = segundos do vídeo.
import * as THREE from 'three';
import { lerp, seg, smooth, easeInOut, easeOut, mixPose } from '../util.js';
import { BASE_POSE } from '../character.js';
import { G } from '../world.js';
import { runPose } from '../lance.js';
import { makeLance } from '../lance2.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const REM = { shirt: '#0f2a5c', shorts: '#ffffff', socks: '#0f2a5c', sockStripe: '#ffffff', cuff: '#ffffff', crest: '#ffffff', crest2: '#0f2a5c' };
const OPP = { shirt: '#0a7a3a', shorts: '#ffffff', socks: '#0a7a3a', sockStripe: '#ffffff', cuff: '#ffffff', crest: '#ffffff', crest2: '#0a7a3a' };
const TRACK = (skin, hair, hs) => ({ shirt: '#0f2a5c', shorts: '#0f2a5c', trousers: '#0f2a5c', longSleeve: true, sleeve: '#0f2a5c', cuff: '#ffffff', crest: '#ffffff', crest2: '#0f2a5c', skin, hair, hairStyle: hs });
export const CAST = {
  rem10: { size: 1536, kit: { ...REM, skin: '#8d5a3b', hair: '#111', hairStyle: 'curly' } },
  rem9: { size: 1536, kit: { ...REM, skin: '#c98c5f', hair: '#111', hairStyle: 'short' } },
  rem7: { size: 1024, kit: { ...REM, skin: '#6b4026', hair: '#111', hairStyle: 'curly' } },
  r2: { size: 1024, kit: { ...REM, skin: '#b07a50', hair: '#111', hairStyle: 'short' } },
  r3: { size: 1024, kit: { ...REM, skin: '#f0c49b', hair: '#5a3a1e', hairStyle: 'short' } },
  oppGK: { size: 1536, kit: { shirt: '#ffd200', shorts: '#111', socks: '#ffd200', sockStripe: '#111', cuff: '#111', crest: '#111', crest2: '#ffd200', skin: '#c98c5f', hair: '#111', hairStyle: 'short', gloves: '#ffffff' } },
  opp4: { size: 1024, kit: { ...OPP, skin: '#f0c49b', hair: '#111', hairStyle: 'short' } },
  fan: { size: 1536, kit: { ...REM, trousers: '#3b5b8a', skin: '#c98c5f', hair: '#111', hairStyle: 'curly', boots: '#eeeeee' } },
  c1: { size: 1536, kit: TRACK('#d9a273', '#111', 'bald') },
  c2: { size: 1536, kit: TRACK('#f0c9a6', '#9a9a9a', 'short') },
  c3: { size: 1536, kit: TRACK('#6b4026', '#111', 'curly') },
  dir: { size: 1536, kit: { shirt: '#3a3f4a', shorts: '#3a3f4a', trousers: '#3a3f4a', longSleeve: true, sleeve: '#3a3f4a', cuff: '#3a3f4a', tie: '#0f2a5c', boots: '#0d0d0d', skin: '#c98c5f', hair: '#333', hairStyle: 'short' } },
};
const NAVY = ['#0f2a5c', '#ffffff', '#0f2a5c', '#5b8bd8', '#ffffff'];
export const CONFIG = {
  captions: '/projetos/remo/captions.json', duration: 41.5,
  confetti: NAVY,
  world: { shirts: ['#0f2a5c', '#0f2a5c', '#ffffff', '#0f2a5c', '#1d3f8a', '#ffffff', '#0f2a5c', '#5b8bd8', '#e8e8e8'], flags: [['#0f2a5c', '#ffffff'], ['#ffffff', '#0f2a5c'], ['#0f2a5c', '#ffffff'], ['#0f2a5c', '#5b8bd8']] },
  endcard: { q1: 'VOLTA RAPIDINHO', q2: 'OU DEMORA?', start: 28.96, balloon: 1.0, happy: 2.0, finger: 5.6, b1: 'MARCA', b2: 'O AMIGO!' },
  brand: { name: 'FUTZUEIRA.ON', handle: '@futzueira.on' },
};

const idle = (t, ph = 0, extra = {}) => ({ ...BASE_POSE, legL: { a: -0.12, k: 0.08 }, legR: { a: 0.12, k: 0.08 }, armL: { a: 0.3 + 0.04 * Math.sin(t * 2 + ph), e: 0.25 }, armR: { a: 0.3 + 0.04 * Math.sin(t * 2.2 + ph), e: 0.25 }, lift: 0, ...extra });
const actor = (id, root, pose, dir) => ({ id, root, pose, dir });
const SIT = { ...BASE_POSE, legL: { a: 1.45, k: 0.05 }, legR: { a: 1.55, k: 0.15 }, armL: { a: 0.6, e: 0.3 }, armR: { a: 0.6, e: 0.3 }, bodyRot: 0.15, headTilt: 0.25, eyes: 'closed', mouth: 'smile' };
const SB = V(0, 33, G - 30);
const boardCam = (t, t0, t1, p0 = V(0, 28, -2), p1 = V(0, 31, -13)) => { const u = easeOut(seg(t, t0, t1)); return { pos: new THREE.Vector3().lerpVectors(p0, p1, u), look: SB.clone().add(V(0, -5.5, 0)), fov: lerp(40, 36, u) }; };
const talk = (t, on = true) => (on && Math.sin(t * 13) > -0.2 ? 'open' : 'none');
const GOAL = makeLance('cabeca', { cross: V(-19, 0, -45), B: V(0.8, 0, -42.5), TGT: V(2.0, 1.5, G), S0: V(6, 0, -30) });
const lineup = (t) => [0, 1, 2, 3, 4].map(i => actor(['rem10', 'rem9', 'rem7', 'r2', 'r3'][i], V(-2.4 + i * 1.2, 0, 2.5), idle(t, i, { armL: { a: 0.6, e: 0.1 }, armR: { a: 0.6, e: 0.1 }, look: 0.3 }), V(0, 0, 1)));

export const SHOTS = [
  // 0 — "subiu pra Série A, deu uma voltinha": dá uma volta no círculo central
  { t0: 0, t1: 2.56, f: (t) => {
      const th = lerp(-Math.PI / 2, Math.PI * 1.5, easeInOut(seg(t, 0.2, 2.45))); const R = 2.4;
      const r = V(Math.cos(th) * R, 0, 2.5 + Math.sin(th) * R); const tang = V(-Math.sin(th), 0, Math.cos(th));
      const pose = { ...runPose(t * 8, 0.5), eyes: 'happy', mouth: 'grin', blush: 0.5, armL: { a: 2.6, e: 0.3 }, armR: { a: 1.4 + 0.3 * Math.sin(t * 12), e: 0.2 } };
      const u = easeOut(seg(t, 0, 2.56));
      return { actors: [actor('rem10', r, pose, tang)], cam: { pos: new THREE.Vector3().lerpVectors(V(3, 8, 12), V(0.4, 2.4, 7.6), u), look: V(0, 1.0, 2.5), fov: lerp(52, 50, u) }, focusPt: V(0, 1, 2.5), confettiT: t + 0.6, confettiAt: V(0, 0, 2.5), excite: 0.8, board: ['REMO NA SÉRIE A!', 'DEPOIS DE 32 ANOS'] };
    } },
  // 1 — placar troca para Série B
  { t0: 2.56, t1: 3.6, f: (t) => ({ actors: lineup(t), cam: boardCam(t, 2.56, 3.6), focusPt: SB, board: t < 2.95 ? ['SÉRIE A', '2026'] : ['SÉRIE B', 'SAUDADE...'], boardFlash: t > 2.95 ? 1 - seg(t, 2.95, 3.2) : 0 }) },
  // 2 — sorriso amarelo de quem já sente saudade
  { t0: 3.6, t1: 5.04, f: (t) => { const r = V(0, 0, 2.5); const u = easeOut(seg(t, 3.6, 5.04));
      return { actors: [actor('rem10', r, idle(t, 0, { eyes: 'happy', mouth: 'clench', sweat: 1, blush: 0.7, armR: { a: 2.5 + 0.3 * Math.sin(t * 12), e: 0.3 }, headTilt: 0.12 }), V(0.3, 0, 1))], cam: { pos: V(0.2, 1.35, lerp(5.9, 5.1, u)), look: V(0, 1.3, 2.5), fov: 44 }, focusPt: r.clone().setY(1.3), board: ['SÉRIE B', 'SAUDADE...'] }; } },
  // 3 — "voltou à elite depois de 32 anos"
  { t0: 5.04, t1: 7.9, f: (t) => { const u = easeOut(seg(t, 5.04, 7.9));
      return { actors: lineup(t), cam: { pos: new THREE.Vector3().lerpVectors(V(14, 9, 14), V(0, 30.5, -8), u), look: new THREE.Vector3().lerpVectors(V(0, 2, 0), SB.clone().add(V(0, -5.5, 0)), smooth(u)), fov: lerp(55, 36, u) }, focusPt: SB, aperture: 0.002, board: t < 6.9 ? ['O LEÃO AZUL', 'VOLTOU À ELITE'] : ['32 ANOS DEPOIS!', 'SÉRIE A 2026'], boardFlash: t > 6.9 ? 1 - seg(t, 6.9, 7.2) : 0, excite: 0.6 }; } },
  // 4 — "cheio de esperança"
  { t0: 7.9, t1: 9.84, f: (t) => { const r = V(0, 0, 2.5); const u = easeInOut(seg(t, 7.9, 9.84));
      return { actors: [actor('rem10', r, idle(t, 0, { eyes: 'wide', mouth: 'grin', blush: 0.8, armL: { a: 0.6, e: 2.1 }, armR: { a: 0.6, e: 2.1 }, look: 0.2, lift: Math.max(0, Math.sin(t * 7)) * 0.12 }), V(0.3, 0, 1))], cam: { pos: V(lerp(0.9, 0.3, u), 1.2, lerp(6.2, 5.3, u)), look: V(0, 1.4, 2.5), fov: 44 }, focusPt: r.clone().setY(1.3), confettiT: t - 7.6, confettiAt: V(0, 0, 2.5), board: ['32 ANOS DEPOIS!', 'SÉRIE A 2026'] }; } },
  // 5 — "esqueceu o manual de sobrevivência"
  { t0: 9.84, t1: 13.84, f: (t, P) => {
      const bp = P.board.position, ry = P.board.rotation.y; const n = V(Math.sin(ry), 0, Math.cos(ry)), side = V(Math.cos(ry), 0, -Math.sin(ry));
      const u = easeOut(seg(t, 9.84, 13.84)); const cpos = bp.clone().addScaledVector(n, lerp(8.6, 7.4, u)).addScaledVector(side, 0.25); cpos.y = 1.6;
      const root = bp.clone().addScaledVector(side, 1.85).addScaledVector(n, 0.4).setY(0);
      const lost = t > 12.6;
      const pose = idle(t, 2, lost ? { armR: { a: 0.6, e: 2.5 }, armL: { a: 1.1, e: 0.2 }, eyes: 'wide', mouth: 'o', sweat: 1, look: -0.3 } : { armL: { a: 1.45, e: 0.15 }, eyes: 'dot', mouth: talk(t), look: -0.4 });
      return { actors: [actor('c1', root, pose, side.clone().negate())], cam: { pos: cpos, look: bp.clone().addScaledVector(side, 0.35).setY(1.2), fov: 50 }, focusPt: bp.clone(), chalk: { lines: [{ t: 'MANUAL DE', size: 120 }, { t: 'SOBREVIVÊNCIA', size: 120 }, { t: 'DA SÉRIE A', size: 120 }, { t: '???', size: 200, color: '#ff6b5e', circle: true }], prog: seg(t, 10.0, 13.2) + 0.0001 }, board: ['SÉRIE A 2026', ''] };
    } },
  // 6 — "Foram três técnicos": troca de técnico no mesmo lugar
  { t0: 13.84, t1: 15.22, f: (t) => { const r = V(-31, 0, -24); const id = t < 14.3 ? 'c1' : (t < 14.75 ? 'c2' : 'c3'); const n = id === 'c1' ? 0 : id === 'c2' ? 1 : 2;
      return { actors: [actor(id, r, idle(t, n, { eyes: 'dot', mouth: n === 2 ? 'smile' : 'none', brow: n === 1 ? 0.6 : 0, armL: { a: 0.55, e: 2.0 }, armR: { a: 0.55, e: 2.0 }, look: 0.1 }), V(0.5, 0, 1))], cam: { pos: V(-28.5, 1.35, -21.6), look: V(-31, 1.3, -24), fov: 44 }, focusPt: r.clone().setY(1.3), flash: (t > 14.3 && t < 14.42) || (t > 14.75 && t < 14.87) ? 0.6 : 0, board: ['SÉRIE A 2026', ''] }; } },
  // 7 — "muita emoção"
  { t0: 15.22, t1: 16.3, f: (t) => { const r = V(-1.2, 0, G + 3.2); const u = easeOut(seg(t, 15.22, 16.3));
      return { actors: [actor('fan', r, idle(t, 0, { armL: { a: 2.75, e: 2.35 }, armR: { a: 2.75, e: 2.35 }, eyes: 'wide', mouth: 'o', sweat: 1, look: 0.2 }), V(1, 0, 0.6))], cam: { pos: V(lerp(0.5, 0.1, u), 1.35, lerp(G + 7.2, G + 6.4, u)), look: V(-1.1, 1.3, G + 3.2), fov: 44 }, focusPt: r.clone().setY(1.3), board: ['SÉRIE A 2026', ''] }; } },
  // 8 — calculadora trabalhando mais que os jogadores
  { t0: 16.3, t1: 18.98, f: (t) => {
      const c = V(-6, 0, -14); const u = easeInOut(seg(t, 16.3, 18.98)); const tap = Math.abs(Math.sin(t * 22));
      const nums = ['38 PTS?', '41,5%', '12 JOGOS', '3 VITÓRIAS?', '0,8%', 'SOCORRO']; const txt = nums[Math.floor((t - 16.3) * 3.2) % nums.length];
      const d = actor('dir', V(c.x, 0, c.z - 0.7), idle(t, 0, { armL: { a: 0.9, e: 1.2 - 0.3 * tap }, armR: { a: 0.9, e: 1.2 - 0.3 * Math.abs(Math.sin(t * 22 + 1.5)) }, eyes: 'wide', mouth: 'clench', sweat: 1, look: -0.2, headTilt: 0.15 }), V(0, 0, 1));
      const s1 = actor('r2', V(c.x - 2.6, -0.3, c.z - 3.5), { ...SIT }, V(1, 0, 0)), s2 = actor('r3', V(c.x + 2.4, -0.3, c.z - 3.8), { ...SIT, armR: { a: 2.7, e: 2.5 } }, V(-1, 0, 0));
      return { actors: [d, s1, s2], calc: { pos: c, text: txt }, cam: { pos: V(c.x + lerp(0.9, 0.4, u), lerp(2.0, 1.75, u), c.z + lerp(2.6, 2.0, u)), look: V(c.x, 0.95, c.z - 0.6), fov: 50 }, focusPt: V(c.x, 0.9, c.z), board: ['SÉRIE A 2026', 'ZONA DE REBAIXAMENTO'] };
    } },
  // 9 — rebaixamento confirmado
  { t0: 18.98, t1: 20.88, f: (t) => ({ actors: lineup(t), cam: boardCam(t, 18.98, 20.88), focusPt: SB, board: t < 19.98 ? ['RODADA 36', 'REMO...'] : ['REBAIXADO', 'SÉRIE B 2027'], boardFlash: t > 19.98 ? 1 - seg(t, 19.98, 20.3) : 0 }) },
  // 10 — arrumando as malas para 2027
  { t0: 20.88, t1: 24.2, f: (t) => {
      const u = easeInOut(seg(t, 20.88, 24.2)); const acts = [], bags = [];
      ['rem10', 'rem9', 'rem7'].forEach((id, i) => {
        const k = seg(t, 21.0 + i * 0.2, 24.2); const x = lerp(-1.2 + i * 1.3, 6.5 + i * 1.3, easeInOut(k));
        const pose = { ...runPose(t * 8 + i, 0.4), eyes: 'happy', mouth: 'smile', blush: 0.4, look: 0.4, armR: { a: 0.35, e: 0.1 }, armL: { a: 2.5 + 0.3 * Math.sin(t * 11 + i), e: 0.3 } };
        acts.push(actor(id, V(x, 0, -6 - i * 0.15), pose, V(1, 0, 0.2))); bags.push({ pos: V(x - 0.45, 0, -5.9 - i * 0.15), ry: 0 });
      });
      return { actors: acts, bags, cam: { pos: V(lerp(0.5, 5.0, u), 1.45, -0.2), look: V(lerp(0.8, 5.8, u), 1.1, -6), fov: 50 }, focusPt: V(lerp(0.8, 5.8, u), 1.1, -6), board: ['ATÉ LOGO, SÉRIE A!', 'SÉRIE B 2027'] };
    } },
  // 11 — "calma, torcedor azulino"
  { t0: 24.2, t1: 26.02, f: (t) => { const r = V(-1.2, 0, G + 3.2); const u = easeOut(seg(t, 24.2, 26.02)); const calm = t > 25.0;
      return { actors: [actor('fan', r, idle(t, 0, calm ? { eyes: 'happy', mouth: 'smile', blush: 0.4, look: 0.2 } : { eyes: 'closed', mouth: 'frown', sweat: 1, armR: { a: 0.6, e: 2.5 } }), V(1, 0, 0.6))], cam: { pos: V(lerp(0.4, 0.0, u), 1.35, lerp(G + 6.8, G + 6.0, u)), look: V(-1.1, 1.3, G + 3.2), fov: 44 }, focusPt: r.clone().setY(1.3), board: ['REMO', 'SÉRIE A 2026'] }; } },
  // 12 — "rendeu história pra contar": um golaço de cabeça do Remo
  { t0: 26.02, t1: 28.96, f: (t) => { const v = GOAL.vLine + (t - 28.1); const s = GOAL.state(v, GOAL.remap(v), { striker: 'rem9', keeper: 'oppGK', defender: 'opp4', crosser: 'rem7' }); s.board = ['REMO 1 x 0', 'SÉRIE A 2026']; if (t > 28.1) { s.confettiT = t - 28.0; s.confettiAt = V(0, 0, G + 3); } return s; } },
  // 13 — cartão final
  { t0: 28.96, t1: 41.51, f: (t) => ({ actors: [], cam: { pos: V(3, 2, 8), look: V(0, 0, 5), fov: 44 }, focusPt: V(0, 0, -30), endcard: t - 28.96, board: ['FUTZUEIRA.ON', ''] }) },
];

export function filmState(t, P) {
  const shot = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const st = shot.f(t, P); st.shotIndex = SHOTS.indexOf(shot);
  if (!st.ball) st.ball = { visible: false };
  return st;
}
