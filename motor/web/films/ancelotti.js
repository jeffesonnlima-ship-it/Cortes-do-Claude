// Roteiro "E se Ancelotti fosse técnico do Vasco?" (cenário imaginário, humor). t = segundos do vídeo.
import * as THREE from 'three';
import { lerp, seg, smooth, easeInOut, easeOut, mixPose } from '../util.js';
import { BASE_POSE } from '../character.js';
import { G } from '../world.js';
import { ballAt, strikerAt, keeperAt, defenderAt, anchorFor, netPushAmp, remapMain, runPose, camMain, BALL_R } from '../lance.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const VAS = { shirt: '#f4f4f4', sash: '#111111', shorts: '#111111', socks: '#ffffff', sockStripe: '#111111', cuff: '#111111', crest: '#111111', crest2: '#f4f4f4' };
const RIV = { shirt: '#c4122f', hoops: '#111111', shorts: '#ffffff', socks: '#c4122f', sockStripe: '#111111', cuff: '#111111', crest: '#111111', crest2: '#c4122f' };
const SUIT = (c, tie) => ({ shirt: c, shorts: c, trousers: c, sleeve: c, cuff: c, longSleeve: true, tie, boots: '#0d0d0d' });
const SK = ['#c98c5f', '#8d5a3b', '#f0c49b', '#6b4026', '#b07a50'];
export const CAST = {
  anc: { size: 1536, kit: { ...SUIT('#1e2433', '#8a1c2b'), skin: '#f0c9a6', hair: '#8f8f8f', hairStyle: 'short' } },
  dir1: { size: 1536, kit: { ...SUIT('#555b66', '#1f4fbf'), skin: '#d9a273', hair: '#111', hairStyle: 'bald' } },
  dir2: { size: 1536, kit: { ...SUIT('#2c2f38', '#c9a227'), skin: '#c98c5f', hair: '#777', hairStyle: 'short' } },
  kid: { size: 1024, kit: { ...VAS, skin: '#8d5a3b', hair: '#111', hairStyle: 'curly' } },
  vGK: { size: 1536, kit: { shirt: '#ff8c1a', shorts: '#111', socks: '#ff8c1a', sockStripe: '#111', cuff: '#111', crest: '#111', crest2: '#ff8c1a', skin: '#c98c5f', hair: '#111', hairStyle: 'short', gloves: '#ffffff' } },
  r9: { size: 1536, kit: { ...RIV, skin: '#6b4026', hair: '#111', hairStyle: 'curly' } },
  v4: { size: 1024, kit: { ...VAS, skin: '#b07a50', hair: '#111', hairStyle: 'short' } },
  v7: { size: 1024, kit: { ...VAS, skin: '#8d5a3b', hair: '#111', hairStyle: 'curly' } },
  v9: { size: 1024, kit: { ...VAS, skin: '#c98c5f', hair: '#111', hairStyle: 'short' } },
};
for (let i = 1; i <= 5; i++) CAST['v' + i + 'x'] = { size: 768, kit: { ...VAS, skin: SK[i % 5], hair: '#111', hairStyle: i % 2 ? 'curly' : 'short' } };

export const CONFIG = {
  captions: '/projetos/ancelotti/captions.json', duration: 51.0,
  confetti: ['#111111', '#ffffff', '#111111', '#ffffff', '#c4122f'],
  world: { shirts: ['#111111', '#f4f4f4', '#111111', '#f4f4f4', '#111111', '#f4f4f4', '#c4122f', '#111111', '#888888', '#f4f4f4'], flags: [['#111111', '#ffffff'], ['#ffffff', '#111111'], ['#111111', '#ffffff'], ['#c4122f', '#111111']] },
  endcard: { q1: 'CAMPEÃO OU', q2: 'DEMISSÃO?', start: 38.76, balloon: 1.0, happy: 2.0, finger: 5.5 },
  brand: { name: 'FUTZUEIRA.ON', handle: '@futzueira.on' },
};

const idle = (t, ph = 0, extra = {}) => ({ ...BASE_POSE, legL: { a: -0.12, k: 0.08 }, legR: { a: 0.12, k: 0.08 }, armL: { a: 0.3 + 0.04 * Math.sin(t * 2 + ph), e: 0.25 }, armR: { a: 0.3 + 0.04 * Math.sin(t * 2.2 + ph), e: 0.25 }, lift: 0, ...extra });
const actor = (id, root, pose, dir) => ({ id, root, pose, dir });
const SIT = { ...BASE_POSE, legL: { a: 1.45, k: 0.05 }, legR: { a: 1.55, k: 0.15 }, armL: { a: 0.6, e: 0.3 }, armR: { a: 2.6, e: 2.2 }, bodyRot: 0.15, headTilt: 0.25, eyes: 'closed', mouth: 'frown' };
const SB = V(0, 33, G - 30);
const boardCam = (t, t0, t1, p0, p1) => { const u = easeOut(seg(t, t0, t1)); return { pos: new THREE.Vector3().lerpVectors(p0, p1, u), look: SB.clone().add(V(0, -5.5, 0)), fov: lerp(40, 36, u) }; };
const SCORE11 = 'VASCO 1 x 1 FLAMENGO', SCORE12 = 'VASCO 1 x 2 FLAMENGO';
const talk = (t, on = true) => (on && Math.sin(t * 13) > -0.2 ? 'open' : 'none');

function lineup(t) { const out = []; for (let i = 0; i < 5; i++) out.push(actor('v' + (i + 1) + 'x', V(-4.6 + i * 1.15, 0, 2.5), idle(t, i, { armL: { a: 0.6, e: 0.1 }, armR: { a: 0.6, e: 0.1 }, look: 0.3, mouth: i === 1 ? 'smile' : 'none' }), V(0, 0, 1))); return out; }

export const SHOTS = [
  // 0 — GANCHO: Ancelotti chega em São Januário
  { t0: 0, t1: 3.9, f: (t) => {
      const r = V(0, 0, 2.5); const u = easeOut(seg(t, 0, 3.9)); const wave = t > 2.9;
      const pose = idle(t, 0, { raise: true, eyes: 'dot', mouth: 'smile', look: 0.15, armR: wave ? { a: 2.6 + 0.25 * Math.sin(t * 10), e: 0.3 } : { a: 0.3, e: 0.25 } });
      const clap = (ph) => idle(t, ph, { armL: { a: 1.0, e: 1.35 + 0.35 * Math.sin(t * 18 + ph) }, armR: { a: 1.0, e: 1.35 + 0.35 * Math.sin(t * 18 + ph) }, eyes: 'happy', mouth: 'grin' });
      return { actors: [actor('anc', r, pose, V(0.3, 0, 1)), actor('dir1', V(-1.5, 0, 1.6), clap(0), V(1, 0, 0.3)), actor('dir2', V(1.5, 0, 1.6), clap(2), V(-1, 0, 0.3))],
        cam: { pos: new THREE.Vector3().lerpVectors(V(9, 14, 20), V(0.4, 1.4, 6.6), u), look: new THREE.Vector3().lerpVectors(V(0, 0, 2), V(0, 1.25, 2.3), u), fov: lerp(55, 46, u) }, focusPt: r.clone().setY(1.2), confettiT: t + 0.5, confettiAt: V(0, 0, 2.5), excite: 0.8, board: ['BEM-VINDO, ANCELOTTI!', 'SÃO JANUÁRIO'] };
    } },
  // 1 — chega com tranquilidade (travelling acompanhando a caminhada)
  { t0: 3.9, t1: 6.5, f: (t) => {
      const x = lerp(-7, -2.2, seg(t, 3.9, 6.5)); const r = V(x, 0, -20);
      const pose = { ...runPose(t * 5.2, 0.32), eyes: 'happy', mouth: 'smile', raise: true, look: 0.6, armL: { a: 0.15 + 0.12 * Math.sin(t * 5.2), e: 0.2 }, armR: { a: 0.15 - 0.12 * Math.sin(t * 5.2), e: 0.2 }, bodyRot: 0 };
      return { actors: [actor('anc', r, pose, V(1, 0, 0))], cam: { pos: V(x + 0.6, 1.3, -16.2), look: V(x + 0.3, 1.2, -20), fov: 44 }, focusPt: r.clone().setY(1.2), board: ['BEM-VINDO, ANCELOTTI!', 'SÃO JANUÁRIO'] };
    } },
  // 2 — "quem já ganhou tudo na vida": close tranquilo com a taça ao fundo
  { t0: 6.5, t1: 9.58, f: (t) => {
      const r = V(-24.6, 0, -10.2); const u = easeInOut(seg(t, 6.5, 9.58)); const a = lerp(0.55, 0.15, u);
      const pose = idle(t, 1, { eyes: t > 8.0 ? 'happy' : 'dot', mouth: 'smile', raise: true, look: -0.25, blush: t > 8.0 ? 0.4 : 0 });
      return { actors: [actor('anc', r, pose, V(-0.4, 0, 1))], cam: { pos: V(r.x + Math.sin(a) * 3.1, 1.35, r.z + Math.cos(a) * 3.1), look: V(-25.0, 1.3, -10.6), fov: lerp(44, 38, u) }, focusPt: r.clone().setY(1.3), trophy: V(-26.2, 1.15, -12.2), board: ['BEM-VINDO, ANCELOTTI!', 'SÃO JANUÁRIO'] };
    } },
  // 3 — o primeiro treino (cones, tombo e chute para a arquibancada)
  { t0: 9.58, t1: 13.64, f: (t) => {
      const anc = V(8.75, 0, -29.3); const cones = []; for (let i = 0; i < 6; i++) cones.push(V(5 + (i % 2 ? 0.45 : -0.45), 0, -30.5 - i * 1.35));
      // v7 conduz pelos cones e cai
      const k7 = seg(t, 9.6, 11.3); const p7 = V(5 + 0.45 * Math.sin(k7 * Math.PI * 4), 0, lerp(-29.6, -36.0, k7));
      let pose7 = { ...runPose(t * 11, 0.8), eyes: 'dot', mouth: 'clench', look: 0.5 };
      if (t > 11.3) { const FALL = { ...BASE_POSE, legL: { a: 0.3, k: 0.4 }, legR: { a: -0.6, k: 0.9 }, armL: { a: 2.7, e: 0.2 }, armR: { a: 2.4, e: 0.5 }, bodyRot: 1.55, eyes: 'closed', mouth: 'open' }; const f = smooth(seg(t, 11.3, 11.6)); pose7 = mixPose(pose7, FALL, f); p7.y = -0.35 * f; }
      // v9 chuta a bola por cima do gol
      const s9 = V(1.6, 0, -40.4); const KICK = { ...BASE_POSE, legR: { a: 1.35, k: 0.05 }, legL: { a: -0.15, k: 0.1 }, armL: { a: 1.8, e: 0.2 }, armR: { a: 1.1, e: 0.3 }, bodyRot: -0.25, eyes: 'dot', mouth: 'clench' };
      const kk = seg(t, 11.7, 11.95); const pose9 = mixPose(idle(t, 2, { eyes: 'dot', brow: 0.6 }), KICK, kk < 1 ? smooth(kk) : 1 - smooth(seg(t, 12.4, 12.8)));
      const bt = Math.max(0, t - 11.9); const b0 = V(1.9, BALL_R, -40.9);
      const bpos = t < 11.9 ? b0 : V(b0.x - bt * 2.2, BALL_R + 13 * bt - 4.9 * bt * bt, b0.z - bt * 15);
      const face = t < 11.4 ? { eyes: 'dot', mouth: 'smile', raise: true } : (t < 12.1 ? { eyes: 'wide', mouth: 'o', raise: true } : { eyes: 'dot', mouth: 'frown', raise: true, sweat: 1 });
      const u = easeInOut(seg(t, 9.58, 13.64));
      return { actors: [actor('anc', anc, idle(t, 0, { ...face, look: -0.5 }), V(-0.6, 0, -1)), actor('v7', p7, pose7, V(0, 0, -1)), actor('v9', s9, pose9, V(-0.25, 0, -1))],
        ball: { pos: bpos, spin: new THREE.Quaternion().setFromEuler(new THREE.Euler(-bt * 30, 0, 0)), visible: true }, cones,
        cam: { pos: V(lerp(9.6, 9.2, u), 1.6, lerp(-26.4, -27.2, u)), look: V(4.4, 1.0, -35.5), fov: 50 }, focusPt: V(5, 1, -33), aperture: 0.004, board: ['TREINO', 'SÃO JANUÁRIO'] };
    } },
  // 4 — olha para o elenco
  { t0: 13.64, t1: 15.76, f: (t) => { const u = easeInOut(seg(t, 13.64, 15.76)); const x = lerp(-4.6, 2.2, u);
      return { actors: [...lineup(t), actor('anc', V(1.6, 0, 4.6), idle(t, 0, { raise: true, eyes: 'dot', mouth: 'none', look: -0.7 }), V(-1, 0, -0.6))], cam: { pos: V(x, 1.35, 6.9), look: V(x + 0.5, 1.2, 2.5), fov: 46 }, focusPt: V(x + 0.5, 1.2, 2.5), board: ['VASCO', 'ELENCO 2026'] }; } },
  // 5 — "Cadê os reforços?"
  { t0: 15.76, t1: 17.0, f: (t) => { const r = V(1.6, 0, 4.6); const u = easeOut(seg(t, 15.76, 17.0));
      const pose = idle(t, 0, { armL: { a: 0.7, e: 1.0 }, armR: { a: 0.7, e: 1.0 }, raise: true, eyes: 'dot', mouth: talk(t), look: 0.1, headTilt: 0.1 * Math.sin(t * 6) });
      return { actors: [actor('anc', r, pose, V(0.2, 0, 1))], cam: { pos: V(1.6, 1.4, lerp(7.9, 7.0, u)), look: V(1.6, 1.3, 4.6), fov: 44 }, focusPt: r.clone().setY(1.3), board: ['VASCO', 'ELENCO 2026'] }; } },
  // 6 — a diretoria responde (sorriso nervoso)
  { t0: 17.0, t1: 18.46, f: (t) => { const u = easeOut(seg(t, 17.0, 18.46));
      return { actors: [actor('dir1', V(-0.6, 0, -6), idle(t, 0, { eyes: 'dot', mouth: 'clench', sweat: 1, look: 0.4, armL: { a: 0.55, e: 1.9 }, armR: { a: 0.55, e: 1.9 } }), V(1, 0, 0.6)), actor('dir2', V(0.65, 0, -6.2), idle(t, 2, { eyes: 'wide', mouth: 'clench', sweat: 1, look: -0.3 }), V(-1, 0, 0.6))],
        cam: { pos: V(0, 1.35, lerp(-2.4, -3.2, u)), look: V(0, 1.3, -6), fov: 46 }, focusPt: V(0, 1.3, -6), board: ['VASCO', 'ELENCO 2026'] }; } },
  // 7 — "uma promessa da base e três jogadores voltando de empréstimo"
  { t0: 18.46, t1: 22.86, f: (t) => {
      const u = easeInOut(seg(t, 18.46, 22.86));
      const d1 = actor('dir1', V(-2.2, 0, -6), idle(t, 0, { eyes: 'happy', mouth: talk(t, t < 22.6), sweat: 1, armR: { a: 1.5 + 0.1 * Math.sin(t * 5), e: 0.1 }, look: 0.7 }), V(1, 0, 0.4));
      const kidIn = easeOut(seg(t, 19.3, 20.2)); const kid = actor('kid', V(lerp(-1.4, -0.9, kidIn), 0, -6.1), idle(t, 3, { scale: 0.74, eyes: 'happy', mouth: 'grin', armR: { a: 2.6 + 0.3 * Math.sin(t * 11), e: 0.3 } }), V(1, 0, 0.5));
      const acts = [d1, kid], bags = [];
      ['v4', 'v7', 'v9'].forEach((id, i) => {
        const k = easeOut(seg(t, 20.5 + i * 0.25, 21.9 + i * 0.25)); const x = lerp(6 + i * 1.2, 0.4 + i * 1.15, k); const walking = k > 0 && k < 1;
        const pose = walking ? { ...runPose(t * 9 + i, 0.45), eyes: 'dot', mouth: 'smile', look: -0.6, armR: { a: 0.35, e: 0.1 } } : idle(t, i, { eyes: 'dot', mouth: 'smile', look: -0.3, armR: { a: 0.35, e: 0.1 } });
        acts.push(actor(id, V(x, 0, -6.2 - i * 0.12), pose, walking ? V(-1, 0, 0) : V(-0.3, 0, 1)));
        bags.push({ pos: V(x + 0.42, 0, -6.05 - i * 0.12), ry: 0.1 });
      });
      return { actors: acts, bags, cam: { pos: V(lerp(0.2, 0.9, u), 1.45, lerp(0.6, -0.4, u)), look: V(lerp(-0.4, 0.6, u), 1.15, -6.1), fov: 50 }, focusPt: V(0, 1.1, -6.1), board: ['VASCO', 'REFORÇOS?'] };
    } },
  // 8 — respira fundo e ajeita a gravata
  { t0: 22.86, t1: 25.96, f: (t) => { const r = V(1.6, 0, 4.6); const u = easeInOut(seg(t, 22.86, 25.96)); const breath = Math.sin(Math.PI * seg(t, 23.2, 24.4));
      const tie = t > 24.6; const adj = tie ? 0.12 * Math.sin(t * 14) : 0;
      const pose = idle(t, 0, { eyes: t < 24.4 ? 'closed' : 'dot', mouth: 'none', raise: t > 24.4, lean: -0.06 * breath, headTilt: -0.12 * breath, lift: 0.03 * breath, armR: tie ? { a: 0.22, e: 2.75 + adj } : { a: 0.3, e: 0.25 }, look: 0.05 });
      return { actors: [actor('anc', r, pose, V(0.1, 0, 1))], cam: { pos: V(1.65, 1.45, lerp(7.3, 6.5, u)), look: V(1.6, 1.38, 4.6), fov: 42 }, focusPt: r.clone().setY(1.3), board: ['VASCO', 'REFORÇOS?'] }; } },
  // 9 — "reforços para ontem!" na lousa
  { t0: 25.96, t1: 27.68, f: (t, P) => {
      const bp = P.board.position, ry = P.board.rotation.y; const n = V(Math.sin(ry), 0, Math.cos(ry)), side = V(Math.cos(ry), 0, -Math.sin(ry));
      const u = easeOut(seg(t, 25.96, 27.68)); const cpos = bp.clone().addScaledVector(n, lerp(8.6, 7.4, u)).addScaledVector(side, 0.25); cpos.y = 1.6;
      const root = bp.clone().addScaledVector(side, 1.85).addScaledVector(n, 0.4).setY(0);
      const pose = idle(t, 2, { armL: { a: 1.45 + 0.15 * Math.sin(t * 9), e: 0.15 }, eyes: 'dot', brow: 1, mouth: talk(t), look: -0.4 });
      return { actors: [actor('anc', root, pose, side.clone().negate())], cam: { pos: cpos, look: bp.clone().addScaledVector(side, 0.35).setY(1.2), fov: 50 }, focusPt: bp.clone(), chalk: { lines: [{ t: 'REFORÇOS', size: 150 }, { t: 'PARA', size: 120 }, { t: 'ONTEM!', size: 220, color: '#ff6b5e', circle: true }], prog: seg(t, 26.0, 27.35) + 0.0001 }, board: ['VASCO', 'REFORÇOS?'] };
    } },
  // 10 — o primeiro clássico (drone até o placar)
  { t0: 27.68, t1: 30.3, f: (t) => { const u = easeOut(seg(t, 27.68, 30.3));
      return { actors: lineup(t), cam: { pos: new THREE.Vector3().lerpVectors(V(14, 9, 14), V(0, 30.5, -8), u), look: new THREE.Vector3().lerpVectors(V(0, 2, 0), SB.clone().add(V(0, -5.5, 0)), smooth(u)), fov: lerp(55, 36, u) }, focusPt: SB, aperture: 0.002, board: [SCORE11, 'CLÁSSICO'], excite: 0.6 }; } },
  // 11 — gol do rival aos 48 do segundo tempo
  { t0: 30.3, t1: 32.45, f: (t) => {
      const v = (t - 30.3) + 3.364, tau = remapMain(v); const anchor = anchorFor('main'); const ball = ballAt(tau, anchor);
      const st = strikerAt(tau, anchor), k = keeperAt(tau), d = defenderAt(tau);
      return { actors: [actor('r9', st.root, st.pose, st.dir), actor('vGK', k.root, k.pose, k.dir), actor('v4', d.root, d.pose, d.dir)], ball: { ...ball, visible: true }, cam: camMain(v, ball.pos), focusPt: v < 4.2 ? st.root.clone().setY(1) : ball.pos, net: netPushAmp(tau), tau, excite: Math.max(0, Math.min(1, (tau - 4.38) / 0.4)), board: [t > 31.95 ? SCORE12 : SCORE11, "48' 2ºT"] };
    } },
  // 12 — reação: mãos na cabeça
  { t0: 32.45, t1: 33.24, f: (t) => { const r = V(-30.5, 0, -30); const u = easeOut(seg(t, 32.45, 33.24)); const sh = 0.015 * Math.sin(t * 55) * (1 - u);
      return { actors: [actor('anc', r, idle(t, 0, { armL: { a: 2.75, e: 2.35 }, armR: { a: 2.75, e: 2.35 }, eyes: 'wide', mouth: 'o', sweat: 1, look: 0.4 }), V(1, 0, 0.2))], cam: { pos: V(-27.8 + sh, 1.45, lerp(-29.2, -29.6, u)), look: V(-30.5, 1.35, -30), fov: lerp(48, 42, u) }, focusPt: r.clone().setY(1.3), board: [SCORE12, "48' 2ºT"] }; } },
  // 13 — "finalmente entenderia": sentado no gramado, derrotado
  { t0: 33.24, t1: 35.1, f: (t) => { const r = V(-30.5, -0.3, -30); const u = easeOut(seg(t, 33.24, 35.1));
      return { actors: [actor('anc', r, { ...SIT, sweat: 1 }, V(1, 0, 0.3))], cam: { pos: V(lerp(-28.0, -28.6, u), lerp(1.5, 1.2, u), -29.0), look: V(-30.4, 0.8, -30), fov: 46 }, focusPt: V(-30.5, 0.8, -30), board: [SCORE12, 'FIM DE JOGO'] }; } },
  // 14 — "campeão da Champions é mais fácil": lembrança com a taça
  { t0: 35.1, t1: 37.0, f: (t) => { const r = V(-24.8, 0, -11.0); const u = easeInOut(seg(t, 35.1, 37.0)); const a = lerp(-0.2, 0.35, u);
      const pose = idle(t, 1, { eyes: 'happy', mouth: 'grin', blush: 0.6, raise: false, armL: { a: 1.5, e: 0.2 }, look: -0.5 });
      return { actors: [actor('anc', r, pose, V(-1, 0, 0.5))], trophy: V(-26.0, 1.15, -11.6), cam: { pos: V(-25.4 + Math.sin(a) * 3.6, 1.45, -11.3 + Math.cos(a) * 3.6), look: V(-25.4, 1.4, -11.3), fov: 44 }, focusPt: V(-25.4, 1.3, -11.3), flash: 0.6 * (1 - seg(t, 35.1, 35.3)), board: [SCORE12, 'FIM DE JOGO'] }; } },
  // 15 — "do que ser técnico do Vasco!": olha o placar, suando
  { t0: 37.0, t1: 38.76, f: (t) => { const r = V(0, 0, -20); const u = easeOut(seg(t, 37.0, 38.76));
      return { actors: [actor('anc', r, idle(t, 0, { eyes: 'dot', mouth: 'frown', raise: true, sweat: 1, look: 0.2, headTilt: -0.15, armR: { a: 0.6, e: 2.5 } }), V(0.2, 0, 1))], cam: { pos: V(0.9, lerp(0.75, 0.6, u), lerp(-15.8, -16.6, u)), look: V(0.2, lerp(3.4, 3.0, u), -24), fov: 46 }, focusPt: r.clone().setY(1.3), aperture: 0.003, board: [SCORE12, 'FIM DE JOGO'] }; } },
  // 16 — cartão final
  { t0: 38.76, t1: 51.01, f: (t) => ({ actors: [], cam: { pos: V(3, 2, 8), look: V(0, 0, 5), fov: 44 }, focusPt: V(0, 0, -30), endcard: t - 38.76, board: ['FUTZUEIRA.ON', ''] }) },
];

export function filmState(t, P) {
  const shot = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const st = shot.f(t, P); st.shotIndex = SHOTS.indexOf(shot);
  if (!st.ball) st.ball = { visible: false };
  return st;
}
