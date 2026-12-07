// Roteiro "Palmeiras pentacampeão da Copa do Brasil sobre o Grêmio". t = segundos do vídeo.
import * as THREE from 'three';
import { lerp, seg, smooth, easeInOut, easeOut, mixPose } from '../util.js';
import { BASE_POSE } from '../character.js';
import { G } from '../world.js';
import { runPose } from '../lance.js';
import { makeLance } from '../lance2.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PAL = { shirt: '#0b6b3a', shorts: '#ffffff', socks: '#0b6b3a', sockStripe: '#ffffff', cuff: '#ffffff', crest: '#ffffff', crest2: '#0b6b3a' };
const GRE = { shirt: '#2a7fd4', stripe: '#111111', stripe2: '#ffffff', shorts: '#111111', socks: '#ffffff', sockStripe: '#2a7fd4', cuff: '#111111', crest: '#ffffff', crest2: '#2a7fd4' };
const SK = ['#c98c5f', '#8d5a3b', '#f0c49b', '#6b4026', '#b07a50', '#d9a273'];
const JEANS = '#3b5b8a';
export const CAST = {
  pal5: { size: 1536, kit: { ...PAL, skin: '#c98c5f', hair: '#111', hairStyle: 'short' } },       // capitão
  pal9: { size: 1536, kit: { ...PAL, skin: '#d9a273', hair: '#3b2416', hairStyle: 'curly' } },     // centroavante
  pal11: { size: 1536, kit: { ...PAL, skin: '#6b4026', hair: '#111', hairStyle: 'curly' } },       // ponta
  pal7: { size: 1536, kit: { ...PAL, skin: '#b07a50', hair: '#111', hairStyle: 'short' } },        // expulso
  palGK: { size: 1536, kit: { shirt: '#ff7a1a', shorts: '#111', socks: '#ff7a1a', sockStripe: '#111', cuff: '#111', crest: '#111', crest2: '#ff7a1a', skin: '#c98c5f', hair: '#111', hairStyle: 'short', gloves: '#ffffff' } },
  greGK: { size: 1536, kit: { shirt: '#222222', shorts: '#222', socks: '#222', sockStripe: '#2a7fd4', cuff: '#2a7fd4', crest: '#2a7fd4', crest2: '#222', skin: '#f0c49b', hair: '#5a3a1e', hairStyle: 'short', gloves: '#ffffff' } },
  gre8: { size: 1536, kit: { ...GRE, skin: '#f0c49b', hair: '#5a3a1e', hairStyle: 'short' } },
  gre9: { size: 1536, kit: { ...GRE, skin: '#8d5a3b', hair: '#111', hairStyle: 'curly' } },
  gre4: { size: 1024, kit: { ...GRE, skin: '#c98c5f', hair: '#111', hairStyle: 'short' } },
  pal3: { size: 1024, kit: { ...PAL, skin: '#f0c49b', hair: '#111', hairStyle: 'short' } },
  ref: { size: 1536, kit: { shirt: '#ffcc00', shorts: '#111111', socks: '#111111', sockStripe: '#ffcc00', cuff: '#111111', crest: '#111111', crest2: '#ffcc00', skin: '#d9a273', hair: '#111', hairStyle: 'bald' } },
  palCoach: { size: 1536, kit: { shirt: '#0d3d24', shorts: '#0d3d24', trousers: '#0d3d24', longSleeve: true, sleeve: '#0d3d24', cuff: '#ffffff', crest: '#ffffff', crest2: '#0d3d24', skin: '#f0c9a6', hair: '#333', hairStyle: 'short' } },
  dir: { size: 1536, kit: { shirt: '#2c2f38', shorts: '#2c2f38', trousers: '#2c2f38', longSleeve: true, sleeve: '#2c2f38', cuff: '#2c2f38', tie: '#0b6b3a', boots: '#0d0d0d', skin: '#d9a273', hair: '#777', hairStyle: 'short' } },
};
for (let i = 1; i <= 5; i++) {
  CAST['p' + i] = { size: 768, kit: { ...PAL, skin: SK[i % 6], hair: '#111', hairStyle: i % 2 ? 'curly' : 'short' } };
  CAST['g' + i] = { size: 768, kit: { ...GRE, skin: SK[(i + 2) % 6], hair: '#111', hairStyle: i % 2 ? 'short' : 'curly' } };
}
for (let i = 1; i <= 4; i++) CAST['pf' + i] = { size: 1024, kit: { ...PAL, trousers: JEANS, boots: '#eeeeee', skin: SK[(i + 1) % 6], hair: '#111', hairStyle: i % 2 ? 'curly' : 'short' } };

const GREEN = ['#0b6b3a', '#ffffff', '#0b6b3a', '#7ddc9e', '#ffffff'];
export const CONFIG = {
  captions: '/projetos/palmeiras/captions.json', duration: 35.5,
  confetti: GREEN,
  world: { shirts: ['#0b6b3a', '#0b6b3a', '#ffffff', '#0b6b3a', '#2a7fd4', '#111111', '#0b6b3a', '#ffffff', '#2a7fd4'], flags: [['#0b6b3a', '#ffffff'], ['#2a7fd4', '#111111'], ['#0b6b3a', '#ffffff'], ['#ffffff', '#0b6b3a']] },
  endcard: { q1: 'BUSCA A SEXTA', q2: 'OU NOVA ESTANTE?', start: 30.5, balloon: 0.7, happy: 1.0, finger: 0.6 },
  brand: { name: 'FUTZUEIRA.ON', handle: '@futzueira.on' },
};

const idle = (t, ph = 0, extra = {}) => ({ ...BASE_POSE, legL: { a: -0.12, k: 0.08 }, legR: { a: 0.12, k: 0.08 }, armL: { a: 0.3 + 0.04 * Math.sin(t * 2 + ph), e: 0.25 }, armR: { a: 0.3 + 0.04 * Math.sin(t * 2.2 + ph), e: 0.25 }, lift: 0, ...extra });
const jump = (t, ph, extra = {}) => idle(t, ph, { eyes: 'happy', mouth: 'grin', blush: 0.5, armL: { a: 2.7, e: 0.2 }, armR: { a: 2.7, e: 0.2 }, lift: Math.max(0, Math.sin(t * 9 + ph)) * 0.28, ...extra });
const actor = (id, root, pose, dir) => ({ id, root: pose && pose.lift ? root.clone().setY(root.y + pose.lift) : root, pose, dir });
const SIT = { ...BASE_POSE, legL: { a: 1.45, k: 0.05 }, legR: { a: 1.55, k: 0.15 }, armL: { a: 0.6, e: 0.3 }, armR: { a: 0.6, e: 0.3 }, bodyRot: 0.15, headTilt: 0.3, eyes: 'closed', mouth: 'o' };
const SB = V(0, 33, G - 30);
function dyn(cam, t, t0, { whip = 0, punch = 0, hand = 0, roll = 0 } = {}) {
  const k = Math.max(0, 1 - (t - t0) / 0.2); const k2 = k * k;
  const f = cam.look.clone().sub(cam.pos).normalize(); const r = V(-f.z, 0, f.x).normalize();
  if (whip) cam.look.addScaledVector(r, whip * 6 * k2);
  if (punch) cam.fov += punch * 10 * k2;
  if (hand) { cam.pos.x += hand * 0.03 * Math.sin(t * 7.1) + hand * 0.015 * Math.sin(t * 13.3); cam.pos.y += hand * 0.025 * Math.sin(t * 5.3 + 1); cam.roll = (cam.roll || 0) + hand * 0.01 * Math.sin(t * 3.7); }
  if (roll) cam.roll = (cam.roll || 0) + roll;
  return cam;
}
const boardCam = (t, t0, t1, p0 = V(0, 27, 6), p1 = V(0, 31, -13)) => { const u = easeOut(seg(t, t0, t1)); return { pos: new THREE.Vector3().lerpVectors(p0, p1, u), look: SB.clone().add(V(0, -5.5, 0)), fov: lerp(42, 36, u) }; };
function lineup(t) { const out = []; for (let i = 0; i < 5; i++) { out.push(actor('p' + (i + 1), V(-5.6 + i * 1.15, 0, 2.5), idle(t, i, { armL: { a: 0.6, e: 0.1 }, armR: { a: 0.6, e: 0.1 }, look: 0.3 }), V(0, 0, 1))); out.push(actor('g' + (i + 1), V(0.8 + i * 1.15, 0, 2.5), idle(t, i + 5, { armL: { a: 0.6, e: 0.1 }, armR: { a: 0.6, e: 0.1 }, look: -0.3 }), V(0, 0, 1))); } return out; }
const PEN = makeLance('penalti'), ARIAS = makeLance('longe', { TGT: V(-2.6, 2.0, G), curve: 1.6, B: V(-2.0, 0, -25), S0: V(5, 0, -10) }), GREGOAL = makeLance('colocado');
const gl = (L, t, tNet, ids) => { const v = L.vLine + (t - tNet); return L.state(v, L.remap(v), ids); };

export const SHOTS = [
  // 0 — "foi lá, enfrentou o Grêmio": drone até os times perfilados
  { t0: 0, t1: 2.12, f: (t) => { const u = easeOut(seg(t, 0, 2.12));
      return { actors: lineup(t), cam: { pos: new THREE.Vector3().lerpVectors(V(12, 14, 22), V(0.4, 1.6, 8.4), u), look: new THREE.Vector3().lerpVectors(V(0, 0, 0), V(0, 1.1, 2.5), u), fov: lerp(56, 50, u) }, focusPt: V(0, 1.1, 2.5), excite: 0.6, board: ['GRÊMIO x PALMEIRAS', 'FINAL · COPA DO BRASIL'] }; } },
  // 1 — "voltou pra casa com mais uma taça na bagagem": puxando a mala com a taça em cima
  { t0: 2.12, t1: 5.2, f: (t) => { const x = lerp(-4.5, 1.8, seg(t, 2.12, 5.2)); const r = V(x, 0, -20);
      const pose = { ...runPose(t * 6, 0.35), eyes: 'happy', mouth: Math.sin(t * 5) > 0 ? 'o' : 'smile', blush: 0.5, look: 0.6, armL: { a: 0.6 + 0.1 * Math.sin(t * 6), e: 0.2 }, armR: { a: 0.35, e: 0.1 } };
      const bag = V(x - 0.48, 0, -20.05);
      return { actors: [actor('pal5', r, pose, V(1, 0, 0))], bags: [{ pos: bag, ry: 0 }], cup: { pos: bag.clone().add(V(0, 0.6, 0)), scale: 0.55, rz: 0.05 * Math.sin(t * 6) }, cam: dyn({ pos: V(x + 0.3, 1.2, -16.4), look: V(x - 0.1, 1.05, -20), fov: 44 }, t, 2.12, { whip: 1, hand: 0.4 }), focusPt: r.clone().setY(1), board: ['PALMEIRAS CAMPEÃO', 'COPA DO BRASIL'] }; } },
  // 2 — Flaco López abre o placar de pênalti
  { t0: 5.2, t1: 7.3, f: (t) => { const s = gl(PEN, t, 6.95, { striker: 'pal9', keeper: 'greGK', defender: 'gre4' }); s.board = [t > 6.95 ? 'GRÊMIO 0 x 1 PALMEIRAS' : 'GRÊMIO 0 x 0 PALMEIRAS', "14'"]; return s; } },
  // 3 — Arias amplia: bomba de fora da área, câmera atrás do gol
  { t0: 7.3, t1: 8.4, f: (t) => { const s = gl(ARIAS, t, 8.15, { striker: 'pal11', keeper: 'greGK', defender: 'gre4' }); s.board = [t > 8.15 ? 'GRÊMIO 0 x 2 PALMEIRAS' : 'GRÊMIO 0 x 1 PALMEIRAS', "33'"]; return s; } },
  // 4 — "o Verdão parecia estar passeando"
  { t0: 8.4, t1: 10.5, f: (t) => { const u = easeInOut(seg(t, 8.4, 10.5));
      const stroll = (id, x0, ph) => { const x = x0 + (t - 8.4) * 0.9; return actor(id, V(x, 0, -12 - ph * 0.4), { ...runPose(t * 4.5 + ph, 0.28), eyes: 'happy', mouth: Math.sin(t * 6 + ph) > 0 ? 'o' : 'smile', blush: 0.3, look: 0.4, armL: { a: -0.25, e: 0.2 }, armR: { a: -0.25, e: 0.2 } }, V(1, 0, 0.2)); };
      const acts = [stroll('pal5', -3.5, 0), stroll('pal9', -1.8, 1), stroll('pal11', -0.1, 2)];
      return { actors: acts, cam: dyn({ pos: V(lerp(-2.5, 0.5, u), 1.35, -7.4), look: V(lerp(-1.2, 1.4, u), 1.15, -12.3), fov: 48 }, t, 8.4, { whip: -1 }), focusPt: V(0, 1.1, -12.3), board: ['GRÊMIO 0 x 2 PALMEIRAS', 'INTERVALO'] }; } },
  // 5 — "o Grêmio resolveu acordar no segundo tempo"
  { t0: 10.5, t1: 12.6, f: (t) => { const r = V(0, 0, -8); const wake = smooth(seg(t, 11.4, 11.75)); const u = easeOut(seg(t, 10.5, 12.6));
      const pose = mixPose({ ...SIT, sweat: 0 }, idle(t, 0, { eyes: 'wide', mouth: t > 12.0 ? 'clench' : 'o', brow: t > 12.0 ? 1 : 0, armL: { a: 0.9, e: 1.6 }, armR: { a: 0.9, e: 1.6 }, look: 0.3 }), wake);
      const root = r.clone(); root.y = lerp(-0.3, 0, wake) + 0.25 * Math.sin(Math.PI * seg(t, 11.4, 11.75));
      return { actors: [actor('gre8', root, pose, V(0.3, 0, 1))], cam: dyn({ pos: V(0.6, lerp(1.0, 1.3, u), lerp(-4.4, -5.3, u)), look: V(0, lerp(0.8, 1.35, wake), -8), fov: 44 }, t, 10.5, { punch: 1, hand: wake * 0.8 }), focusPt: V(0, 1.1, -8), board: ['GRÊMIO 0 x 2 PALMEIRAS', '2º TEMPO'] }; } },
  // 6 — "colocou fogo na decisão": gol do Grêmio
  { t0: 12.6, t1: 14.5, f: (t) => { const s = gl(GREGOAL, t, 13.55, { striker: 'gre9', keeper: 'palGK', defender: 'pal3' }); s.board = [t > 13.55 ? 'GRÊMIO 1 x 2 PALMEIRAS' : 'GRÊMIO 0 x 2 PALMEIRAS', "61'"]; s.confettiColors = ['#2a7fd4', '#111111', '#ffffff']; if (t > 13.6) { s.confettiT = t - 13.4; s.confettiAt = V(-1, 0, G + 5); } return s; } },
  // 7 — expulsão: cartão vermelho
  { t0: 14.5, t1: 16.26, f: (t) => { const show = t > 15.0; const u = easeOut(seg(t, 14.5, 16.26));
      const ref = actor('ref', V(0.9, 0, -10), idle(t, 0, { armR: show ? { a: 2.2, e: 0.2 } : { a: 0.5, e: 0.3 }, card: show ? '#e0242f' : null, eyes: 'dot', brow: 1, mouth: 'frown', look: -0.6 }), V(-1, 0, 0.4));
      const pl = actor('pal7', V(-0.6, 0, -9.6), idle(t, 2, { eyes: show ? 'wide' : 'dot', mouth: show ? 'o' : 'none', sweat: show ? 1 : 0, armL: { a: 2.6, e: 2.4 * (show ? 1 : 0) + 0.25 }, armR: { a: show ? 2.6 : 0.3, e: show ? 2.4 : 0.25 }, look: 0.7 }), V(1, 0, 0.3));
      return { actors: [ref, pl], cam: dyn({ pos: V(0.15, lerp(1.0, 1.15, u), lerp(-4.6, -5.4, u)), look: V(0.15, 1.5, -9.8), fov: 52 }, t, 14.5, { whip: 1, punch: 1, roll: -0.06 }), focusPt: V(0.2, 1.4, -9.8), board: ['GRÊMIO 1 x 2 PALMEIRAS', "78'"] }; } },
  // 8 — pressão até o último minuto: relógio no telão
  { t0: 16.26, t1: 17.9, f: (t) => { const s0 = 90 * 60 + 41 + Math.floor((t - 16.26) * 9); const clock = `${Math.floor(s0 / 60)}:${String(s0 % 60).padStart(2, '0')}`;
      return { actors: lineup(t), cam: dyn(boardCam(t, 16.26, 17.9), t, 16.26, { whip: -1, hand: 0.8 }), focusPt: SB, board: ['GRÊMIO 1 x 2 PALMEIRAS', clock + '  ·  +6'], boardFlash: 0.25 * (Math.sin(t * 18) > 0.6 ? 1 : 0) }; } },
  // 9 — coração palmeirense em hora extra (torcida atrás do alambrado)
  { t0: 17.9, t1: 20.72, f: (t, P) => { const beat = 0.75 + 0.5 * Math.pow(Math.abs(Math.sin(t * 7.5)), 6);
      const fans = [[0, -8.4, 'pf1', { heart: beat, armL: { a: 2.6, e: 2.5 }, armR: { a: 0.6, e: 2.2 }, eyes: 'wide', mouth: 'clench', sweat: 1, look: 0.5 }], [0, -9.5, 'pf2', { armL: { a: 0.5, e: 2.6 }, armR: { a: 0.5, e: 2.6 }, eyes: 'closed', mouth: 'frown', sweat: 1 }], [0, -7.3, 'pf3', { armL: { a: 2.75, e: 2.35 }, armR: { a: 2.75, e: 2.35 }, eyes: 'wide', mouth: 'o' }], [1, -8.9, 'pf4', { eyes: 'dot', mouth: 'clench', sweat: 1, armR: { a: 0.6, e: 2.6 } }]]
        .map(([row, z, id, ex], i) => actor(id, P.standSpot(row, z), idle(t, i, ex), V(1, 0, 0.2)));
      const u = easeInOut(seg(t, 17.9, 20.72));
      return { actors: fans, fence: true, cam: dyn({ pos: V(lerp(-38.4, -40.2, u), lerp(2.9, 3.15, u), -8.2), look: V(-43.2, 3.25, -8.4), fov: lerp(48, 40, u) }, t, 17.9, { punch: 1, hand: 1.2 }), focusPt: V(-43.1, 3.1, -8.4), excite: 0.4, board: ['GRÊMIO 1 x 2 PALMEIRAS', "90+5'"] }; } },
  // 10 — "mas não teve jeito": apito final
  { t0: 20.72, t1: 21.88, f: (t) => { const r = V(0, 0, -6); const blow = t > 20.95;
      return { actors: [actor('ref', r, idle(t, 0, { armR: { a: blow ? 2.9 : 0.6, e: 0.1 }, armL: { a: 0.5, e: 2.4 }, eyes: blow ? 'closed' : 'dot', mouth: blow ? 'o' : 'none', blush: blow ? 0.8 : 0 }), V(0.3, 0, 1))], cam: dyn({ pos: V(0.4, 1.25, lerp(-2.6, -3.2, seg(t, 20.72, 21.88))), look: V(0, 1.45, -6), fov: 42 }, t, 20.72, { whip: -1, punch: 1 }), focusPt: r.clone().setY(1.3), board: ['GRÊMIO 1 x 2 PALMEIRAS', 'FIM DE JOGO'] }; } },
  // 11 — placar final
  { t0: 21.88, t1: 23.2, f: (t) => ({ actors: lineup(t), cam: dyn(boardCam(t, 21.88, 23.2, V(0, 29, -4), V(0, 31, -13)), t, 21.88, { whip: 1 }), focusPt: SB, board: ['GRÊMIO 1 x 2 PALMEIRAS', 'PALMEIRAS CAMPEÃO!'], boardFlash: 1 - seg(t, 21.88, 22.2) }) },
  // 12 — PENTACAMPEÃO: capitão levanta a taça
  { t0: 23.2, t1: 25.52, f: (t) => { const r = V(0, 0, -6); const up = smooth(seg(t, 23.3, 23.75)); const u = easeInOut(seg(t, 23.2, 25.52));
      const cap = actor('pal5', r, idle(t, 0, { eyes: 'happy', mouth: 'open', blush: 0.7, armL: { a: 0.95, e: 1.25 }, armR: { a: 0.95, e: 1.25 }, look: 0, lift: 0.12 * Math.max(0, Math.sin(t * 8)) * up }), V(0.2, 0, 1));
      const mates = [['pal9', -1.3, 1], ['pal11', 1.3, 2.2], ['pal7', -2.4, 3.1], ['pal3', 2.5, 4.3]].map(([id, x, ph]) => actor(id, V(x, 0, -6.6), jump(t, ph), V(-x, 0, 1)));
      const a = lerp(-0.45, 0.45, u);
      return { actors: [cap, ...mates], cup: { pos: r.clone().add(V(0.02, 0.62 + 0.12 * Math.max(0, Math.sin(t * 8)) * up, 0.3)), scale: 0.62 }, cam: dyn({ pos: V(Math.sin(a) * 5.2, lerp(0.9, 1.5, u), -6 + Math.cos(a) * 5.2), look: V(0, 1.35, -6), fov: 50 }, t, 23.2, { punch: 1 }), focusPt: V(0, 1.8, -6), confettiT: t - 22.9, confettiAt: V(0, 0, -6), confettiColors: GREEN, excite: 1, board: ['PENTACAMPEÃO!', 'COPA DO BRASIL'] }; } },
  // 13 — "vai buscar a sexta?": coletiva do técnico do Palmeiras
  { t0: 25.52, t1: 27.8, f: (t, P) => { const base = P.PRESS; const r = base.clone().add(V(0, 0.12, -1.45)); const u = easeInOut(seg(t, 25.52, 27.8));
      const talking = Math.sin(t * 13) > -0.2; const six = t > 27.1;
      const pose = idle(t, 0, { eyes: six ? 'happy' : 'dot', mouth: six ? 'grin' : (talking ? 'open' : 'smile'), raise: !six, look: 0.1, armR: six ? { a: 2.3, e: 0.6 } : { a: 0.6, e: 1.7 + 0.2 * Math.sin(t * 5) } });
      return { actors: [actor('palCoach', r, pose, V(0.2, 0, 1))], press: ['PALMEIRAS', '#0b6b3a', '#ffffff', 'COLETIVA'], cam: dyn({ pos: base.clone().add(V(lerp(0.8, 0.3, u), 1.5, lerp(5.2, 4.2, u))), look: base.clone().add(V(0, 1.2, -1.35)), fov: 40 }, t, 25.52, { whip: 1, hand: 0.8 }), focusPt: base.clone().add(V(0, 1.2, -1.35)), aperture: 0.004, board: ['PALMEIRAS', 'PENTACAMPEÃO'] }; } },
  // 14 — "ou já pode mandar fazer outra estante?": a estante lotada
  { t0: 27.8, t1: 30.5, f: (t, P) => { const base = P.PRESS; const sh = base.clone().add(V(4.6, 0, -1.6)); const u = easeInOut(seg(t, 27.8, 30.5));
      const tilt = -0.35 - 0.25 * Math.max(0, Math.sin(t * 9)) * seg(t, 29.2, 30.4);
      const d = actor('dir', sh.clone().add(V(-1.95, 0, 0.9)), idle(t, 0, { eyes: 'wide', mouth: 'o', sweat: 1, armR: { a: 0.6, e: 2.6 }, look: 0.7 }), V(1, 0, 0.2));
      return { actors: [d], press: ['PALMEIRAS', '#0b6b3a', '#ffffff', 'COLETIVA'], shelf: { tilt }, cam: dyn({ pos: sh.clone().add(V(lerp(-1.6, -0.9, u), 1.5, lerp(5.6, 4.7, u))), look: sh.clone().add(V(-0.6, 1.1, 0)), fov: 50 }, t, 27.8, { whip: -1, punch: 1 }), focusPt: sh.clone().add(V(0, 1, 0)), board: ['PALMEIRAS', 'PENTACAMPEÃO'] }; } },
  // 15 — cartão final
  { t0: 30.5, t1: 35.51, f: (t) => ({ actors: [], cam: { pos: V(3, 2, 8), look: V(0, 0, 5), fov: 44 }, focusPt: V(0, 0, -30), endcard: t - 30.5, board: ['FUTZUEIRA.ON', ''] }) },
];

export function filmState(t, P) {
  const shot = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const st = shot.f(t, P); st.shotIndex = SHOTS.indexOf(shot);
  if (!st.ball) st.ball = { visible: false };
  return st;
}
