// Roteiro do vídeo "Barbados x Granada 1994": cada plano devolve o estado da cena no tempo t (segundos do vídeo = tempo da narração).
import * as THREE from 'three';
import { clamp, lerp, seg, smooth, easeInOut, easeOut, easeIn, mixPose } from '../util.js';
import { BASE_POSE } from '../character.js';
import { G } from '../world.js';
import { ballAt, strikerAt, keeperAt, defenderAt, anchorFor, netPushAmp, remapMain, runPose, camMain, camReplay, camCeleb, BALL_R, B, K0, CELEB } from '../lance.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const FILM_DURATION = 48.0;

// ---------------- elenco (uniformes)
const BAR = { shirt: '#1f4fbf', shorts: '#ffc72c', socks: '#1f4fbf', sockStripe: '#ffc72c', cuff: '#ffc72c', crest: '#ffc72c', crest2: '#1f4fbf' };
const GRE = { shirt: '#d4202c', shorts: '#0a7a3a', socks: '#fcd116', sockStripe: '#0a7a3a', cuff: '#fcd116', crest: '#fcd116', crest2: '#0a7a3a' };
export const CAST = {
  bar4: { size: 1536, kit: { ...BAR, skin: '#6b4026', hair: '#111', hairStyle: 'short' } },        // fez o gol contra
  bar9: { size: 1536, kit: { ...BAR, skin: '#8d5a3b', hair: '#111', hairStyle: 'curly' } },        // gol de ouro
  barGK: { size: 1536, kit: { shirt: '#ffc72c', shorts: '#1b1b1b', socks: '#ffc72c', sockStripe: '#1b1b1b', cuff: '#1b1b1b', crest: '#1b1b1b', crest2: '#ffc72c', skin: '#5e3b26', hair: '#111', hairStyle: 'short', gloves: '#ffffff' } },
  gre10: { size: 1536, kit: { ...GRE, skin: '#5e3b26', hair: '#111', hairStyle: 'curly' } },     // percebe a estratégia
  gre5: { size: 1024, kit: { ...GRE, skin: '#7a4a2c', hair: '#111', hairStyle: 'short' } },
  greGK: { size: 1536, kit: { shirt: '#9fe03a', shorts: '#1b1b1b', socks: '#9fe03a', sockStripe: '#1b1b1b', cuff: '#1b1b1b', crest: '#1b1b1b', crest2: '#9fe03a', skin: '#6b4026', hair: '#111', hairStyle: 'short', gloves: '#ffffff' } },
  coach: { size: 1536, kit: { shirt: '#14275e', shorts: '#14275e', socks: '#14275e', cuff: '#ffc72c', crest: '#ffc72c', crest2: '#14275e', skin: '#5e3b26', hair: '#9a9a9a', hairStyle: 'short' } },
};
const SKINS = ['#5e3b26', '#7a4a2c', '#8d5a3b', '#6b4026', '#4a2e1c', '#9c6a45'];
for (let i = 1; i <= 6; i++) {
  CAST['b' + i] = { size: 768, kit: { ...BAR, skin: SKINS[i % 6], hair: '#111', hairStyle: i % 2 ? 'curly' : 'short' } };
  CAST['g' + i] = { size: 768, kit: { ...GRE, skin: SKINS[(i + 3) % 6], hair: '#111', hairStyle: i % 2 ? 'short' : 'curly' } };
}

const idle = (t, ph = 0, extra = {}) => ({ ...BASE_POSE, legL: { a: -0.12, k: 0.08 }, legR: { a: 0.12, k: 0.08 }, armL: { a: 0.3 + 0.04 * Math.sin(t * 2 + ph), e: 0.25 }, armR: { a: 0.3 + 0.04 * Math.sin(t * 2.2 + ph), e: 0.25 }, lift: 0, ...extra });
const actor = (id, root, pose, dir) => ({ id, root, pose, dir });
const look = (from, to) => to.clone().sub(from).setY(0);

// ---------------- lances reaproveitados do motor
function ownKeeper(tau) {
  const ready = { ...BASE_POSE, legL: { a: -0.4, k: 0.7 }, legR: { a: 0.4, k: 0.7 }, armL: { a: 0.95, e: 0.5 }, armR: { a: 0.95, e: 0.5 }, bodyRot: 0.05, eyes: 'dot', brow: 0.6, look: 0.6 };
  const OPEN = { ...BASE_POSE, legL: { a: -0.2, k: 0.1 }, legR: { a: 0.25, k: 0.1 }, armL: { a: 1.25, e: 0.2 }, armR: { a: 1.6, e: -0.3 }, bodyRot: -0.05, eyes: 'happy', mouth: 'grin', blush: 0.6, look: 0.4 };
  let x = K0.x + 0.3 * Math.sin(tau * 1.7), y = 0, pose = ready;
  const x0 = K0.x + 0.3 * Math.sin(3.2 * 1.7);
  if (tau >= 3.2) {
    const k = easeInOut(seg(tau, 3.2, 3.75)); x = lerp(x0, 2.3, k);
    pose = mixPose({ ...runPose(tau * 12, 0.6), eyes: 'dot', look: 0.6 }, OPEN, smooth(seg(tau, 3.55, 3.85)));
    y = Math.abs(Math.sin(tau * 12)) * 0.05 * (1 - seg(tau, 3.6, 3.8));
  }
  return { root: V(x, y, K0.z), pose: { ...pose, shadowW: 1.1 }, dir: V(1, 0, 0.6) };
}
function ownDefender(tau) {
  const d = defenderAt(Math.min(tau, 3.45));
  if (tau > 3.45) {
    const SHOCK = { ...BASE_POSE, armL: { a: 2.75, e: 2.35 }, armR: { a: 2.75, e: 2.35 }, eyes: 'wide', mouth: 'o', look: 1, sweat: 1, legL: { a: -0.15, k: 0.1 }, legR: { a: 0.15, k: 0.1 } };
    d.pose = mixPose(d.pose, SHOCK, smooth(seg(tau, 3.45, 3.9))); d.root.y = 0;
  }
  return d;
}
function ownStriker(tau, anchor) {
  const s = strikerAt(Math.min(tau, 4.35), anchor);
  if (tau < 3.5) Object.assign(s.pose, { brow: -0.5, mouth: 'smile', eyes: 'dot' });
  else if (tau > 3.85) Object.assign(s.pose, { eyes: 'happy', mouth: 'grin', blush: 0.5 });
  return s;
}
function lanceState(t, v, tau, mode, camKind) {
  const anchor = anchorFor(camKind === 'replay' ? 'replay' : 'main');
  const ball = ballAt(tau, anchor);
  let actors;
  if (mode === 'own') {
    const st = ownStriker(tau, anchor), k = ownKeeper(tau), d = ownDefender(tau);
    actors = [actor('bar4', st.root, st.pose, st.dir), actor('barGK', k.root, k.pose, k.dir), actor('gre10', d.root, d.pose, d.dir)];
  } else {
    const st = strikerAt(tau, anchor), k = keeperAt(tau), d = defenderAt(tau);
    actors = [actor('bar9', st.root, st.pose, st.dir), actor('greGK', k.root, k.pose, k.dir), actor('gre5', d.root, d.pose, d.dir)];
  }
  const cam = camKind === 'replay' ? camReplay(v, tau, ball.pos) : camMain(v, ball.pos);
  const focusPt = camKind === 'replay' ? ball.pos : (v < 4.2 ? actors[0].root.clone().setY(1) : ball.pos);
  return { actors, ball: { ...ball, visible: true }, cam, focusPt, net: netPushAmp(tau), tau, replay: camKind === 'replay', excite: mode === 'own' ? 0.2 * seg(tau, 4.4, 4.8) : clamp((tau - 4.38) / 0.4, 0, 1) };
}

// ---------------- planos
const SB = V(0, 33, G - 30);
function boardCam(t, t0, t1, p0, p1, fov0 = 40, fov1 = 34) { const u = easeOut(seg(t, t0, t1)); return { pos: new THREE.Vector3().lerpVectors(p0, p1, u), look: SB.clone().add(V(0, -5.5, 0)), fov: lerp(fov0, fov1, u), roll: 0 }; }
const clock = (t, t0, base) => { const s = base + Math.floor((t - t0) * 7); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export const SHOTS = [
  // 0 — GANCHO: gol contra de propósito
  { t0: 0, t1: 4.55, f: (t) => { const v = t + 0.9; const s = lanceState(t, v, remapMain(v), 'own', 'main'); s.board = ['BARBADOS 2 x 1 GRANADA', "87'"]; return s; } },
  // 1 — "Parece loucura": jogador de Granada em choque
  { t0: 4.55, t1: 5.7, f: (t) => {
      const r = V(-0.8, 0, -41.6); const u = easeOut(seg(t, 4.55, 5.7));
      const pose = idle(t, 0, { armL: { a: 2.75, e: 2.35 }, armR: { a: 2.75, e: 2.35 }, eyes: 'wide', mouth: 'o', sweat: 1, look: 0.25 });
      const shake = 0.012 * Math.sin(t * 60) * (1 - u);
      return { actors: [actor('gre10', r, pose, V(-1, 0, 0.3))], cam: { pos: V(-0.2 + shake, 1.45, -38.6 - u * 0.9), look: V(-0.75, 1.32, -41.6), fov: 44 }, focusPt: r.clone().setY(1.3), net: 0.25, board: ['BARBADOS 2 x 2 GRANADA', "88'"] };
    } },
  // 2 — "mas aconteceu de verdade": autor do gol contra, sorriso maroto
  { t0: 5.7, t1: 7.45, f: (t) => {
      const r = V(4.2, 0, -40); const u = easeInOut(seg(t, 5.7, 7.45));
      const happy = t > 6.5;
      const pose = idle(t, 1, { armL: { a: 0.55, e: 2.0 }, armR: { a: 0.55, e: 2.0 }, eyes: happy ? 'happy' : 'dot', mouth: happy ? 'grin' : 'smile', brow: happy ? 0 : -0.6, look: -0.35, blush: happy ? 0.6 : 0 });
      const a = lerp(-0.35, 0.15, u);
      return { actors: [actor('bar4', r, pose, V(-1, 0, 0.2))], cam: { pos: V(4.2 + Math.sin(a) * 2.5, 1.25, -40 - Math.cos(a) * 2.5), look: V(4.2, 1.35, -40), fov: lerp(46, 40, u) }, focusPt: r.clone().setY(1.3), board: ['BARBADOS 2 x 2 GRANADA', "88'"] };
    } },
  // 3 — "Em 1994": drone até o placar
  { t0: 7.45, t1: 9.2, f: (t) => {
      const u = easeOut(seg(t, 7.45, 9.2));
      return { actors: lineup(t), cam: { pos: new THREE.Vector3().lerpVectors(V(14, 9, 14), V(0, 30.5, -8), u), look: new THREE.Vector3().lerpVectors(V(0, 2, 0), SB.clone().add(V(0, -5.5, 0)), smooth(u)), fov: lerp(55, 36, u) }, focusPt: SB, aperture: 0.002, board: ['COPA DO CARIBE', '1994'] };
    } },
  // 4 — "Barbados enfrentava Granada": travelling pela fila dos times
  { t0: 9.2, t1: 10.95, f: (t) => {
      const u = easeInOut(seg(t, 9.2, 10.95)); const x = lerp(-5.2, 4.6, u);
      return { actors: lineup(t), cam: { pos: V(x, 1.35, 2.5 + 3.4), look: V(x + 0.6, 1.25, 2.5), fov: 46 }, focusPt: V(x + 0.6, 1.2, 2.5), board: ['BARBADOS x GRANADA', 'COPA DO CARIBE 1994'] };
    } },
  // 5 — lousa: "precisava vencer por dois gols de diferença"
  { t0: 10.95, t1: 14.35, f: (t, P) => {
      const bp = P.board.position, ry = P.board.rotation.y; const n = V(Math.sin(ry), 0, Math.cos(ry)), side = V(Math.cos(ry), 0, -Math.sin(ry));
      const u = easeOut(seg(t, 10.95, 14.35));
      const cpos = bp.clone().addScaledVector(n, lerp(7.6, 6.2, u)).addScaledVector(side, lerp(0.55, 0.25, u)); cpos.y = 1.6;
      const coachRoot = bp.clone().addScaledVector(side, 1.85).addScaledVector(n, 0.4).setY(0);
      const talking = Math.sin(t * 13) > 0 && t < 13.6;
      const pose = idle(t, 2, { armL: { a: 1.45, e: 0.15 }, eyes: 'dot', brow: 0.5, mouth: talking ? 'open' : 'none', look: -0.4 });
      return { actors: [actor('coach', coachRoot, pose, side.clone().negate())], cam: { pos: cpos, look: bp.clone().addScaledVector(side, 0.15).setY(1.25), fov: 48 }, focusPt: bp.clone(), chalk: { lines: [{ t: 'BARBADOS PRECISA', size: 105 }, { t: 'VENCER POR', size: 120 }, { t: '2 GOLS', size: 200, color: '#ffe45c', circle: true }, { t: 'DE DIFERENÇA', size: 105 }], prog: seg(t, 11.0, 13.3) * 0.94 + seg(t, 13.3, 13.9) * 0.06 + 0.0001 }, board: ['BARBADOS 0 x 0 GRANADA', "1'"] };
    } },
  // 6 — placar: 2 a 1, poucos minutos
  { t0: 14.35, t1: 17.0, f: (t) => ({ actors: lineup(t, true), cam: boardCam(t, 14.35, 17.0, V(0, 25, 6), V(0, 30.5, -12), 40, 36), focusPt: SB, board: ['BARBADOS 2 x 1 GRANADA', clock(t, 14.35, 87 * 60 + 12)] }) },
  // 7 — "teve uma ideia completamente maluca"
  { t0: 17.0, t1: 20.0, f: (t) => {
      const a = V(2.6, 0, -44.2), b = V(3.75, 0, -44.7); const u = easeInOut(seg(t, 17.0, 20.0));
      const pop = t < 18.0 ? 0 : Math.min(1.15, seg(t, 18.0, 18.2) * 1.15) - 0.15 * seg(t, 18.2, 18.35);
      const idea = t >= 18.0, crazy = t >= 18.6;
      const pA = idle(t, 0, { eyes: idea && !crazy ? 'wide' : 'dot', mouth: crazy ? 'grin' : (idea ? 'o' : 'none'), brow: crazy ? 0.9 : 0, look: crazy ? 0.9 : 0.2, bulb: pop, armR: { a: idea ? 2.2 : 0.3, e: idea ? 1.9 : 0.25 } });
      const pB = idle(t, 2, { eyes: t > 19.1 ? 'happy' : 'dot', mouth: t > 19.1 ? 'grin' : 'none', look: -0.8, blush: t > 19.1 ? 0.5 : 0 });
      return { actors: [actor('bar4', a, pA, V(1, 0, 0)), actor('barGK', b, pB, V(-1, 0, 0))], cam: { pos: V(3.15, lerp(0.85, 1.05, u), lerp(-40.0, -41.3, u)), look: V(3.15, 1.55, -44.4), fov: lerp(48, 42, u) }, focusPt: V(3.1, 1.4, -44.4), board: ['BARBADOS 2 x 1 GRANADA', "87:40"] };
    } },
  // 8 — replay do gol contra (grade)
  { t0: 20.0, t1: 22.2, f: (t) => { const v = 6.0 + (t - 20.0); const tau = 3.45 + (t - 20.0) * 0.55; const s = lanceState(t, v, tau, 'own', 'replay'); s.flash = 1 - seg(t, 20.0, 20.2); s.board = ['BARBADOS 2 x 1 GRANADA', "87'"]; return s; } },
  // 9 — placar 2 x 2 -> prorrogação
  { t0: 22.2, t1: 23.6, f: (t) => ({ actors: lineup(t, true), cam: boardCam(t, 22.2, 23.6, V(0, 29, -4), V(0, 31, -13), 38, 36), focusPt: SB, board: t < 22.45 ? ['BARBADOS 2 x 1 GRANADA', ''] : ['BARBADOS 2 x 2 GRANADA', t > 22.7 ? 'PRORROGAÇÃO!' : ''], boardFlash: 1 - seg(t, 22.45, 22.75) }) },
  // 10 — Granada percebe a estratégia
  { t0: 23.6, t1: 27.3, f: (t) => {
      const r = V(0, 0, -8); const u = easeInOut(seg(t, 23.6, 27.3));
      let face;
      if (t < 25.15) face = { eyes: 'wide', mouth: 'o', sweat: 1, look: 0.2 };
      else if (t < 26.55) face = { eyes: 'dot', mouth: 'none', brow: 0.9, look: 0.6 };
      else face = { eyes: 'dot', mouth: 'grin', brow: 1.0, look: 0.35 };
      const arms = t < 25.15 ? { armL: { a: 2.7, e: 2.4 }, armR: { a: 0.35, e: 0.3 } } : (t < 26.55 ? { armR: { a: 0.6, e: 2.5 } } : { armL: { a: 0.6, e: 2.0 }, armR: { a: 0.6, e: 2.0 } });
      return { actors: [actor('gre10', r, idle(t, 1, { ...face, ...arms }), V(1, 0, 0.3))], cam: { pos: V(lerp(1.1, 0.55, u), lerp(1.2, 1.4, u), lerp(-4.6, -6.35, u)), look: V(0.05, lerp(1.3, 1.36, u), -8), fov: 44 }, focusPt: r.clone().setY(1.3), board: ['BARBADOS 2 x 2 GRANADA', "89'"] };
    } },
  // 11 — visão tática: Granada ataca as DUAS balizas
  { t0: 27.3, t1: 30.45, f: (t) => tactical(t, 'attack') },
  // 12 — Barbados defende os dois gols
  { t0: 30.45, t1: 33.0, f: (t) => tactical(t, 'defend') },
  // 13 — prorrogação: gol de ouro
  { t0: 33.0, t1: 36.15, f: (t) => { const v = (t - 33.0) + 2.4; const s = lanceState(t, v, remapMain(v), 'gold', 'main'); s.gold = t >= 34.3; s.board = ['BARBADOS 2 x 2 GRANADA', 'PRORROGAÇÃO']; if (t > 35.58) s.board = ['BARBADOS 4 x 2 GRANADA', 'GOL DE OURO!']; return s; } },
  // 14 — placar 4 x 2
  { t0: 36.15, t1: 37.55, f: (t) => ({ actors: lineup(t, true), cam: boardCam(t, 36.15, 37.55, V(0, 28, -2), V(0, 31, -13), 40, 36), focusPt: SB, board: ['BARBADOS 4 x 2 GRANADA', 'GOL DE OURO VALE 2!'], gold: false, flash: 0.6 * (1 - seg(t, 36.15, 36.35)) }) },
  // 15 — comemoração (classificação)
  { t0: 37.55, t1: 39.3, f: (t) => {
      const v = 8.0 + (t - 37.55) * 1.14; const tau = 5.6 + (v - 8.0) * 1.0;
      const st = strikerAt(tau, anchorFor('main'));
      const mates = [actor('b2', V(8.2, 0, -46.5), idle(t, 1, { eyes: 'happy', mouth: 'grin', armL: { a: 2.7, e: 0.2 }, armR: { a: 2.7, e: 0.2 }, lift: Math.max(0, Math.sin(t * 9)) * 0.25 }), V(1, 0, 0)), actor('b3', V(13.0, 0, -46.0), idle(t, 2, { eyes: 'happy', mouth: 'open', armL: { a: 2.6, e: 0.3 }, armR: { a: 1.2, e: 0.2 }, lift: Math.max(0, Math.sin(t * 9 + 2)) * 0.25 }), V(-1, 0, 0))];
      return { actors: [actor('bar9', st.root, st.pose, st.dir), ...mates], cam: camCeleb(v, tau, st.root), focusPt: st.root.clone().setY(1.4), confettiT: tau - 5.2, excite: 1, board: ['BARBADOS 4 x 2 GRANADA', 'CLASSIFICADO!'] };
    } },
  // 16 — "xadrez com chuteiras"
  { t0: 39.3, t1: 42.45, f: (t, P) => {
      const c = P.chess.position; const u = easeInOut(seg(t, 39.3, 42.45));
      const ang = lerp(0.75, -0.2, u), R = lerp(6.2, 4.8, u) - 0.6 * smooth(seg(t, 40.7, 41.6));
      const pos = V(c.x + Math.sin(ang) * R, lerp(2.9, 2.1, u), c.z + Math.cos(ang) * R);
      const a = V(c.x - 0.6, 0, c.z - 2.75), b = V(c.x + 1.6, 0, c.z - 2.6);
      const chin = { armR: { a: 0.45, e: 2.75 }, armL: { a: 0.55, e: 1.9 } };
      const pA = idle(t, 0, { ...chin, eyes: t > 40.7 ? 'happy' : 'dot', mouth: t > 40.7 ? 'smile' : 'none', brow: t > 40.7 ? 0 : 0.7, look: 0.5 });
      const pB = idle(t, 3, { armL: { a: 2.6, e: 2.6 }, eyes: 'wide', mouth: 'frown', sweat: 1, look: -0.5 });
      const ballPos = P.chessCell(3, 4).add(V(0, BALL_R, 0));
      return { actors: [actor('bar4', a, pA, V(1, 0, 0)), actor('gre10', b, pB, V(-1, 0, 0))], ball: { pos: ballPos, spin: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4, t * 0.3, 0)), visible: true }, cam: { pos, look: V(c.x + 0.3, 0.8, c.z - 1.1), fov: 44 }, focusPt: V(c.x, 0.5, c.z), chess: true, board: ['XADREZ', 'COM CHUTEIRAS'] };
    } },
  // 17 — cartão final (2D por cima); 3D continua no tabuleiro desfocado
  { t0: 42.45, t1: 48.01, f: (t, P) => { const c = P.chess.position; return { actors: [], cam: { pos: V(c.x + 3, 2, c.z + 3), look: c.clone(), fov: 44 }, focusPt: V(0, 0, -30), chess: true, endcard: t - 42.45, board: ['FUTZUANDO', ''] }; } },
];

// times perfilados na linha do meio-campo
function lineup(t, far = false) {
  const out = []; const z = 2.5;
  for (let i = 0; i < 5; i++) {
    out.push(actor('b' + (i + 1), V(-5.6 + i * 1.15, 0, z), idle(t, i, { armL: { a: 0.6, e: 0.1 }, armR: { a: 0.6, e: 0.1 }, eyes: 'dot', look: 0.3, mouth: i === 2 ? 'smile' : 'none' }), V(0, 0, 1)));
    out.push(actor('g' + (i + 1), V(0.8 + i * 1.15, 0, z), idle(t, i + 5, { armL: { a: 0.6, e: 0.1 }, armR: { a: 0.6, e: 0.1 }, eyes: 'dot', look: -0.3, brow: i === 1 ? 0.6 : 0 }), V(0, 0, 1)));
  }
  return out;
}

// plano tático (câmera alta): setas de Granada para as duas balizas e Barbados defendendo as duas
const NEAR = G + 105;
function tactical(t, phase) {
  const S = 2.8; // bonecos maiores nas tomadas abertas (como na referência)
  const T0 = 27.3; const tt = t - T0;
  const actors = [];
  const run = (id, from, to, t0, dur, face) => {
    const k = easeInOut(seg(tt, t0, t0 + dur)); const p = new THREE.Vector3().lerpVectors(from, to, k);
    const moving = k > 0 && k < 1;
    const pose = moving ? { ...runPose(tt * 11 + from.x, 0.9), ...face } : idle(t, from.x, face);
    pose.scale = S; return actor(id, p, pose, moving ? to.clone().sub(from) : V(0, 0, 1));
  };
  const angry = { eyes: 'dot', brow: 0.9, mouth: 'grin', look: 0.5 }, worried = { eyes: 'wide', mouth: 'o', sweat: 1, look: 0.4 };
  // Granada: metade vai para cada gol
  const gFar = [V(-4, 0, -2), V(3, 0, -4), V(0, 0, -1)], gNear = [V(-2, 0, 6), V(4, 0, 5), V(1, 0, 8)];
  gFar.forEach((p, i) => actors.push(run('g' + (i + 1), p, V(-6 + i * 6, 0, G + 13 + i * 2), 0.9 + i * 0.15, 2.6, angry)));
  gNear.forEach((p, i) => actors.push(run('g' + (i + 4), p, V(-6 + i * 6, 0, NEAR - 13 - i * 2), 1.9 + i * 0.15, 2.4, angry)));
  // Barbados: corre para defender os dois gols (fase 2)
  const bFar = [V(-8, 0, -12), V(8, 0, -14), V(0, 0, -18)], bNear = [V(-8, 0, 14), V(8, 0, 16), V(0, 0, 20)];
  bFar.forEach((p, i) => actors.push(run('b' + (i + 1), p, V(-3.5 + i * 3.5, 0, G + 3 + (i === 1 ? 0 : 2)), 3.3 + i * 0.12, 2.0, worried)));
  bNear.forEach((p, i) => actors.push(run('b' + (i + 4), p, V(-3.5 + i * 3.5, 0, NEAR - 3 - (i === 1 ? 0 : 2)), 3.4 + i * 0.12, 2.0, worried)));
  // câmera: aberta e alta; na fase 2 gira por cima
  let cam;
  if (phase === 'attack') { const u = easeInOut(seg(t, 27.3, 30.45)); cam = { pos: V(lerp(18, 8, u), lerp(78, 92, u), lerp(52, 44, u)), look: V(0, 0, 0.5), fov: 52 }; }
  else { const u = easeInOut(seg(t, 30.45, 33.0)); const a = lerp(0.18, -0.12, u); cam = { pos: V(Math.sin(a) * 40, lerp(92, 98, u), Math.cos(a) * 40 + 3), look: V(0, 0, 0.5), fov: 54 }; }
  const tactics = {
    arrows: [
      { color: 0xff3b3b, from: [0, -2], to: [0, G + 8], w: 3.2, p: seg(tt, 0.7, 1.6) },
      { color: 0xff3b3b, from: [0, 7], to: [0, NEAR - 8], w: 3.2, p: seg(tt, 1.9, 2.8) },
    ],
    rings: phase === 'defend' ? [{ x: 0, z: G + 4, r: 9 * smooth(seg(tt, 3.4, 3.9)) }, { x: 0, z: NEAR - 4, r: 9 * smooth(seg(tt, 3.7, 4.2)) }] : [],
  };
  return { actors, ball: { pos: V(0, BALL_R, 0.5), spin: new THREE.Quaternion(), visible: true }, cam, focusPt: V(0, 0, 0), aperture: 0.0008, tactics, board: ['BARBADOS 2 x 2 GRANADA', "89'"], excite: 0.5 };
}

export function filmState(t, P) {
  const shot = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const st = shot.f(t, P);
  st.shotIndex = SHOTS.indexOf(shot);
  if (!st.ball) st.ball = { visible: false };
  // pequeno "punch" de zoom no começo de cada plano (dinâmica de corte)
  return st;
}

export const CONFIG = {
  captions: '/projetos/barbados/captions.json', duration: 48.0,
  confetti: ['#1f4fbf', '#ffc72c', '#ffffff', '#ffc72c', '#1f4fbf'],
  world: {},
  endcard: { q1: 'GÊNIO OU', q2: 'TRAPAÇA?', start: 42.45, balloon: 1.4, happy: 1.8, finger: 2.2 },
};
