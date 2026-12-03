// Roteiro "Botafogo: de campeão da América à Série B". t = segundos do vídeo (= tempo da narração).
import * as THREE from 'three';
import { lerp, seg, smooth, easeInOut, easeOut, mixPose } from '../util.js';
import { BASE_POSE } from '../character.js';
import { G } from '../world.js';
import { ballAt, strikerAt, keeperAt, defenderAt, anchorFor, netPushAmp, remapMain, runPose, camMain, camReplay, BALL_R } from '../lance.js';
import { makeLance } from '../lance2.js';
const GOALS = { g1: makeLance('longe'), g2: makeLance('rasteiro'), g3: makeLance('cabeca'), g4: makeLance('penalti') };
const GIDS = { striker: 'san11', keeper: 'botGK', defender: 'bot4', crosser: 's2' };
function goalAt(L, t, tNet) { const v = L.vLine + (t - tNet); return L.state(v, L.remap(v), GIDS); }

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const BOT = { shirt: '#f4f4f4', stripe: '#111111', shorts: '#111111', socks: '#111111', sockStripe: '#f4f4f4', cuff: '#111111', crest: '#111111', crest2: '#f4f4f4' };
const SAN = { shirt: '#ffffff', shorts: '#ffffff', socks: '#ffffff', sockStripe: '#111111', cuff: '#111111', crest: '#111111', crest2: '#ffffff' };
const GRE = { shirt: '#2a7fd4', stripe: '#111111', stripe2: '#ffffff', shorts: '#111111', socks: '#ffffff', sockStripe: '#2a7fd4', cuff: '#111111', crest: '#ffffff', crest2: '#2a7fd4' };
const SK = ['#c98c5f', '#8d5a3b', '#f0c49b', '#6b4026', '#b07a50'];
export const CAST = {
  bot7: { size: 1536, kit: { ...BOT, skin: '#8d5a3b', hair: '#111', hairStyle: 'curly' } },
  bot4: { size: 1024, kit: { ...BOT, skin: '#c98c5f', hair: '#111', hairStyle: 'short' } },
  botGK: { size: 1536, kit: { shirt: '#1fa34a', shorts: '#111', socks: '#1fa34a', sockStripe: '#111', cuff: '#111', crest: '#111', crest2: '#1fa34a', skin: '#6b4026', hair: '#111', hairStyle: 'short', gloves: '#ffffff' } },
  san11: { size: 1536, kit: { ...SAN, skin: '#c98c5f', hair: '#111', hairStyle: 'short' } },
  gre8: { size: 1536, kit: { ...GRE, skin: '#f0c49b', hair: '#5a3a1e', hairStyle: 'short' } },
  fan: { size: 1536, kit: { ...BOT, trousers: '#3b5b8a', skin: '#f0c49b', hair: '#3b2416', hairStyle: 'short', boots: '#eeeeee' } },
  coach: { size: 1536, kit: { shirt: '#1d1d1d', shorts: '#1d1d1d', trousers: '#1d1d1d', longSleeve: true, sleeve: '#1d1d1d', cuff: '#1d1d1d', crest: '#ffffff', crest2: '#1d1d1d', skin: '#c98c5f', hair: '#555', hairStyle: 'short' } },
};
for (let i = 1; i <= 5; i++) {
  CAST['b' + i] = { size: 768, kit: { ...BOT, skin: SK[i % 5], hair: '#111', hairStyle: i % 2 ? 'curly' : 'short' } };
  CAST['s' + i] = { size: 768, kit: { ...SAN, skin: SK[(i + 2) % 5], hair: '#111', hairStyle: i % 2 ? 'short' : 'curly' } };
}

const BW = ['#111111', '#ffffff', '#111111', '#ffffff', '#bbbbbb'];
export const CONFIG = {
  captions: '/projetos/botafogo/captions.json', duration: 54.5,
  confetti: BW,
  world: { shirts: ['#ffffff', '#111111', '#ffffff', '#ffffff', '#111111', '#f4f4f4', '#888888', '#ffffff', '#111111'], flags: [['#ffffff', '#111111'], ['#111111', '#ffffff'], ['#ffffff', '#111111'], ['#111111', '#ffffff']] },
  endcard: { q1: 'VOLTA EM 2027', q2: 'OU SOFRE MAIS?', start: 44.16, balloon: 1.0, happy: 2.0, finger: 5.82 },
  brand: { name: 'FUTZUEIRA.ON', handle: '@futzueira.on' },
};

const idle = (t, ph = 0, extra = {}) => ({ ...BASE_POSE, legL: { a: -0.12, k: 0.08 }, legR: { a: 0.12, k: 0.08 }, armL: { a: 0.3 + 0.04 * Math.sin(t * 2 + ph), e: 0.25 }, armR: { a: 0.3 + 0.04 * Math.sin(t * 2.2 + ph), e: 0.25 }, lift: 0, ...extra });
const actor = (id, root, pose, dir) => ({ id, root, pose, dir });
const SIT = { ...BASE_POSE, legL: { a: 1.45, k: 0.05 }, legR: { a: 1.55, k: 0.15 }, armL: { a: 0.6, e: 0.3 }, armR: { a: 2.6, e: 2.2 }, bodyRot: 0.15, headTilt: 0.25, eyes: 'closed', mouth: 'frown' };
const SB = V(0, 33, G - 30);
const boardCam = (t, t0, t1, p0 = V(0, 25, 6), p1 = V(0, 30.5, -12)) => { const u = easeOut(seg(t, t0, t1)); return { pos: new THREE.Vector3().lerpVectors(p0, p1, u), look: SB.clone().add(V(0, -5.5, 0)), fov: lerp(40, 36, u) }; };
const talk = (t, on = true) => (on && Math.sin(t * 13) > -0.2 ? 'open' : 'none');
const SANTOS = (a) => `SANTOS ${a} x 0 BOTAFOGO`;
const happyJump = (t, ph) => idle(t, ph, { eyes: 'happy', mouth: 'grin', blush: 0.6, armL: { a: 2.7, e: 0.2 }, armR: { a: 2.7, e: 0.2 }, lift: Math.max(0, Math.sin(t * 9 + ph)) * 0.28 });

function lineup(t) {
  const out = [];
  for (let i = 0; i < 5; i++) {
    out.push(actor('s' + (i + 1), V(-5.6 + i * 1.15, 0, 2.5), idle(t, i, { armL: { a: 0.6, e: 0.1 }, armR: { a: 0.6, e: 0.1 }, look: 0.3 }), V(0, 0, 1)));
    out.push(actor('b' + (i + 1), V(0.8 + i * 1.15, 0, 2.5), idle(t, i + 5, { armL: { a: 0.6, e: 0.1 }, armR: { a: 0.6, e: 0.1 }, look: -0.3 }), V(0, 0, 1)));
  }
  return out;
}
function chalk(t, P, t0, t1, lines, p0, p1, coachPose) {
  const bp = P.board.position, ry = P.board.rotation.y; const n = V(Math.sin(ry), 0, Math.cos(ry)), side = V(Math.cos(ry), 0, -Math.sin(ry));
  const u = easeOut(seg(t, t0, t1)); const cpos = bp.clone().addScaledVector(n, lerp(8.6, 7.4, u)).addScaledVector(side, 0.25); cpos.y = 1.6;
  const root = bp.clone().addScaledVector(side, 1.85).addScaledVector(n, 0.4).setY(0);
  return { actors: [actor('coach', root, coachPose, side.clone().negate())], cam: { pos: cpos, look: bp.clone().addScaledVector(side, 0.35).setY(1.2), fov: 50 }, focusPt: bp.clone(), chalk: { lines, prog: seg(t, p0, p1) + 0.0001 } };
}
function santosGoal(t, v, tau, kind) {
  const anchor = anchorFor(kind === 'replay' ? 'replay' : 'main'); const ball = ballAt(tau, anchor);
  const st = strikerAt(tau, anchor), k = keeperAt(tau), d = defenderAt(tau);
  const cam = kind === 'replay' ? camReplay(v, tau, ball.pos) : camMain(v, ball.pos);
  return { actors: [actor('san11', st.root, st.pose, st.dir), actor('botGK', k.root, k.pose, k.dir), actor('bot4', d.root, d.pose, d.dir)], ball: { ...ball, visible: true }, cam, focusPt: kind === 'replay' ? ball.pos : (v < 4.2 ? st.root.clone().setY(1) : ball.pos), net: netPushAmp(tau), tau, replay: kind === 'replay', excite: Math.max(0, Math.min(1, (tau - 4.38) / 0.4)) };
}

export const SHOTS = [
  // 0 — GANCHO: campeão em 2024 (festa com a taça)
  { t0: 0, t1: 4.26, f: (t) => { const u = easeOut(seg(t, 0, 4.26));
      const acts = [actor('bot7', V(0.9, 0, 0.6), happyJump(t, 0), V(-1, 0, 0.4)), actor('b1', V(-1.0, 0, 0.2), happyJump(t, 1.7), V(1, 0, 0.4)), actor('b2', V(2.3, 0, -0.4), happyJump(t, 3.1), V(-1, 0, 0.2)), actor('b3', V(-2.3, 0, -0.5), happyJump(t, 4.4), V(1, 0, 0.2))];
      return { actors: acts, trophy: V(-0.1, 1.15, -1.4), cam: { pos: new THREE.Vector3().lerpVectors(V(8, 12, 18), V(0.3, 1.5, 6.4), u), look: new THREE.Vector3().lerpVectors(V(0, 0.5, 0), V(0, 1.4, 0), u), fov: lerp(55, 48, u) }, focusPt: V(0, 1.2, 0.3), confettiT: t + 0.8, confettiAt: V(0, 0, 0), confettiColors: BW, excite: 1, board: ['BOTAFOGO CAMPEÃO', 'LIBERTADORES + BRASILEIRÃO 2024'] }; } },
  // 1 — "dois anos depois": placar 2026 / Série B
  { t0: 4.26, t1: 5.6, f: (t) => ({ actors: lineup(t), cam: boardCam(t, 4.26, 5.6, V(0, 28, -2), V(0, 31, -13)), focusPt: SB, board: t < 5.0 ? ['2 ANOS DEPOIS...', '2026'] : ['BOTAFOGO', 'SÉRIE B'], boardFlash: t > 5.0 ? 1 - seg(t, 5.0, 5.3) : 0 }) },
  // 2 — o mesmo jogador, agora arrasado
  { t0: 5.6, t1: 6.98, f: (t) => { const r = V(0.9, 0, 0.6); const u = easeOut(seg(t, 5.6, 6.98));
      return { actors: [actor('bot7', r, idle(t, 0, { eyes: 'closed', mouth: 'frown', sweat: 1, headTilt: 0.2, armL: { a: 0.15, e: 0.1 }, armR: { a: 0.15, e: 0.1 } }), V(-1, 0, 0.4))], cam: { pos: V(1.0, 1.35, lerp(3.9, 3.3, u)), look: V(0.9, 1.25, 0.6), fov: 44 }, focusPt: r.clone().setY(1.3), board: ['BOTAFOGO', 'SÉRIE B'] }; } },
  // 3 — "Pois é, torcedor do Botafogo... o impossível aconteceu!"
  { t0: 6.98, t1: 10.44, f: (t) => { const r = V(-1.2, 0, G + 3.2); const u = easeInOut(seg(t, 6.98, 10.44)); const shock = t > 8.7;
      const pose = idle(t, 0, shock ? { armL: { a: 2.75, e: 2.35 }, armR: { a: 2.75, e: 2.35 }, eyes: 'wide', mouth: 'o', sweat: 1, look: 0.2 } : { eyes: 'dot', mouth: 'frown', look: 0.4, armR: { a: 0.6, e: 2.5 } });
      return { actors: [actor('fan', r, pose, V(1, 0, 0.6))], cam: { pos: V(lerp(0.6, 0.1, u), 1.35, lerp(G + 7.6, G + 6.4, u)), look: V(-1.1, 1.3, G + 3.2), fov: 44 }, focusPt: r.clone().setY(1.3), board: ['BOTAFOGO', 'SÉRIE B'] }; } },
  // 4 — lousa: última rodada, dependia de si
  { t0: 10.44, t1: 14.74, f: (t, P) => ({ ...chalk(t, P, 10.44, 14.74, [{ t: 'ÚLTIMA RODADA', size: 120, underline: true }, { t: 'DEPENDE', size: 115 }, { t: 'SÓ DE SI', size: 185, color: '#ffe45c', circle: true }, { t: 'PRA NÃO CAIR', size: 100 }], 10.5, 14.2, idle(t, 2, { armL: { a: 1.45, e: 0.15 }, eyes: 'dot', brow: 0.4, mouth: talk(t, t < 14.2), look: -0.4 })), board: ['BRASILEIRÃO 2026', 'ÚLTIMA RODADA'] }) },
  // 5 — "um pequeno detalhe"
  { t0: 14.74, t1: 16.44, f: (t) => { const r = V(0.9, 0, 0.6); const u = easeOut(seg(t, 14.74, 16.44)); const worry = t > 15.6;
      return { actors: [actor('bot7', r, idle(t, 0, worry ? { eyes: 'wide', mouth: 'clench', sweat: 1, look: 0.5 } : { eyes: 'dot', mouth: 'smile', raise: true, look: 0.3 }), V(-1, 0, 0.4))], cam: { pos: V(1.1, 1.35, lerp(3.9, 3.2, u)), look: V(0.9, 1.3, 0.6), fov: 44 }, focusPt: r.clone().setY(1.3), board: ['BRASILEIRÃO 2026', 'ÚLTIMA RODADA'] }; } },
  // 6 — Santos x Botafogo na Vila Belmiro
  { t0: 16.44, t1: 19.18, f: (t) => { const u = easeOut(seg(t, 16.44, 19.18));
      return { actors: lineup(t), cam: { pos: new THREE.Vector3().lerpVectors(V(14, 9, 14), V(0, 30.5, -8), u), look: new THREE.Vector3().lerpVectors(V(0, 2, 0), SB.clone().add(V(0, -5.5, 0)), smooth(u)), fov: lerp(55, 36, u) }, focusPt: SB, aperture: 0.002, board: ['SANTOS x BOTAFOGO', 'VILA BELMIRO'], excite: 0.6 }; } },
  // 7 — "E o que aconteceu?": goleiro nervoso
  { t0: 19.18, t1: 20.2, f: (t) => { const r = V(0.3, 0, G + 0.7); const u = easeOut(seg(t, 19.18, 20.2));
      return { actors: [actor('botGK', r, idle(t, 0, { legL: { a: -0.4, k: 0.7 }, legR: { a: 0.4, k: 0.7 }, armL: { a: 0.95, e: 0.5 }, armR: { a: 0.95, e: 0.5 }, eyes: 'wide', mouth: 'clench', sweat: 1, look: 0.3 }), V(0.3, 0, 1))], cam: { pos: V(0.6, 1.3, lerp(G + 5.0, G + 4.2, u)), look: V(0.3, 1.15, G + 0.7), fov: 46 }, focusPt: r.clone().setY(1.2), board: ['SANTOS 0 x 0 BOTAFOGO', "0'"] }; } },
  // 8 — Everton Cebolinha, o pesadelo
  { t0: 20.2, t1: 23.5, f: (t) => { const r = V(3.6, 0, -36.8); const u = easeInOut(seg(t, 20.2, 23.5)); const evil = t > 21.9;
      const pose = idle(t, 1, { eyes: 'dot', mouth: evil ? 'grin' : 'smile', brow: evil ? 1 : 0, raise: !evil, look: -0.3, armL: { a: 0.55, e: 2.0 }, armR: { a: 0.55, e: 2.0 } });
      const a = lerp(0.45, -0.05, u);
      return { actors: [actor('san11', r, pose, V(-1, 0, 0.3))], cam: { pos: V(3.6 + Math.sin(a) * 2.6, lerp(1.1, 1.3, u), -36.8 + Math.cos(a) * 2.6), look: V(3.6, 1.38, -36.8), fov: lerp(46, 39, u) }, focusPt: r.clone().setY(1.3), board: ['SANTOS 0 x 0 BOTAFOGO', "1'"] }; } },
  // 9 — 1º gol: bomba de fora da área, câmera atrás do gol
  { t0: 23.5, t1: 25.0, f: (t) => { const s = goalAt(GOALS.g1, t, 24.85); s.board = [t > 24.85 ? SANTOS(1) : 'SANTOS 0 x 0 BOTAFOGO', "8'"]; return s; } },
  // 10 — 2º gol: chute cruzado rasteiro (câmera rente à grama)
  { t0: 25.0, t1: 25.88, f: (t) => { const s = goalAt(GOALS.g2, t, 25.5); s.board = [t > 25.5 ? SANTOS(2) : SANTOS(1), "17'"]; return s; } },
  // 10b — 3º gol: cruzamento e cabeçada (câmera da lateral)
  { t0: 25.88, t1: 26.76, f: (t) => { const s = goalAt(GOALS.g3, t, 26.42); s.board = [t > 26.42 ? SANTOS(3) : SANTOS(2), "26'"]; return s; } },
  // 11 — 4º gol, no segundo tempo: pênalti com o goleiro caindo para o outro lado
  { t0: 26.76, t1: 28.46, f: (t) => { const s = goalAt(GOALS.g4, t, 27.96); s.board = [t > 27.96 ? SANTOS(4) : SANTOS(3), '2º TEMPO']; return s; } },
  // 12 — enquanto isso: o Grêmio vence o Mirassol
  { t0: 28.46, t1: 32.32, f: (t) => { const r = V(0, 0, -8); const u = easeOut(seg(t, 28.46, 32.32)); const cele = t > 29.9;
      const pose = cele ? happyJump(t, 0) : idle(t, 0, { eyes: 'dot', mouth: 'smile', look: 0.3 });
      return { actors: [actor('gre8', V(r.x, pose.lift || 0, r.z), pose, V(1, 0, 0.4))], cam: { pos: V(lerp(1.4, 0.7, u), 1.3, lerp(-3.4, -4.6, u)), look: V(0.1, 1.35, -8), fov: 46 }, focusPt: r.clone().setY(1.3), confettiT: cele ? t - 29.6 : -1, confettiAt: V(0, 0, -8), confettiColors: ['#2a7fd4', '#111111', '#ffffff'], board: ['GRÊMIO x MIRASSOL', 'GRÊMIO VENCE E FICA!'] }; } },
  // 13 — "Resultado? Santos 4, Botafogo ZERO!"
  { t0: 32.32, t1: 35.64, f: (t) => ({ actors: lineup(t), cam: boardCam(t, 32.32, 35.64), focusPt: SB, board: t < 33.16 ? ['RESULTADO?', ''] : (t < 34.28 ? ['SANTOS 4 x ...', ''] : [SANTOS(4), 'FIM DE JOGO']), boardFlash: t > 34.28 ? 1 - seg(t, 34.28, 34.6) : (t > 33.16 ? 0.6 * (1 - seg(t, 33.16, 33.4)) : 0) }) },
  // 14 — "caiu para a Série B pela quarta vez"
  { t0: 35.64, t1: 38.76, f: (t) => { const r = V(0, -0.3, -10); const u = easeOut(seg(t, 35.64, 38.76));
      return { actors: [actor('bot7', r, { ...SIT, sweat: 1 }, V(1, 0, 0.3))], cam: { pos: V(lerp(1.6, 0.9, u), lerp(1.6, 1.25, u), lerp(-6.0, -6.9, u)), look: V(0.1, 0.8, -10), fov: 46 }, focusPt: V(0, 0.8, -10), board: ['SÉRIE B', 'PELA 4ª VEZ'] }; } },
  // 15 — "De campeão da América a disputar a segunda divisão"
  { t0: 38.76, t1: 41.88, f: (t) => { const r = V(-24.8, 0, -11.0); const u = easeInOut(seg(t, 38.76, 41.88)); const a = lerp(0.35, -0.15, u);
      const pose = idle(t, 1, { eyes: t < 40.1 ? 'dot' : 'closed', mouth: 'frown', sweat: t > 40.1 ? 1 : 0, look: -0.6, headTilt: 0.15 });
      return { actors: [actor('bot7', r, pose, V(-1, 0, 0.5))], trophy: V(-26.0, 1.15, -11.6), cam: { pos: V(-25.4 + Math.sin(a) * 3.6, 1.45, -11.3 + Math.cos(a) * 3.6), look: V(-25.4, 1.4, -11.3), fov: 44 }, focusPt: V(-25.4, 1.3, -11.3), board: ['SÉRIE B', 'PELA 4ª VEZ'] }; } },
  // 16 — "nem no roteiro de Hollywood!"
  { t0: 41.88, t1: 44.16, f: (t, P) => ({ ...chalk(t, P, 41.88, 44.16, [{ t: 'NEM EM', size: 140 }, { t: 'HOLLYWOOD!', size: 165, color: '#ff6b5e', circle: true }], 41.95, 43.6, idle(t, 2, { armR: { a: 0.35, e: 2.7 }, armL: { a: 1.2, e: 0.2 }, eyes: 'closed', mouth: 'frown', headTilt: 0.15 })), board: ['SÉRIE B', 'PELA 4ª VEZ'] }) },
  // 17 — cartão final
  { t0: 44.16, t1: 54.51, f: (t) => ({ actors: [], cam: { pos: V(3, 2, 8), look: V(0, 0, 5), fov: 44 }, focusPt: V(0, 0, -30), endcard: t - 44.16, board: ['FUTZUEIRA.ON', ''] }) },
];

export function filmState(t, P) {
  const shot = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const st = shot.f(t, P); st.shotIndex = SHOTS.indexOf(shot);
  if (!st.ball) st.ball = { visible: false };
  return st;
}
