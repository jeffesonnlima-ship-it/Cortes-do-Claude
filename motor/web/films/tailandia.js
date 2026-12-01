// Roteiro "Tailândia x Indonésia 1998 — o jogo que ninguém queria ganhar". t = segundos do vídeo (= tempo da narração).
import * as THREE from 'three';
import { clamp, lerp, seg, smooth, easeInOut, easeOut, mixPose } from '../util.js';
import { BASE_POSE } from '../character.js';
import { G } from '../world.js';
import { ballAt, strikerAt, defenderAt, anchorFor, netPushAmp, remapMain, runPose, camMain, camReplay, BALL_R, K0 } from '../lance.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

const THA = { shirt: '#1c3faa', shorts: '#ffffff', socks: '#1c3faa', sockStripe: '#e01e2b', cuff: '#e01e2b', crest: '#ffffff', crest2: '#e01e2b' };
const IDN = { shirt: '#d71920', shorts: '#ffffff', socks: '#d71920', sockStripe: '#ffffff', cuff: '#ffffff', crest: '#ffffff', crest2: '#d71920' };
const SK = ['#c98c5f', '#b07a50', '#d9a273', '#a8744a', '#be8657'];
export const CAST = {
  idn4: { size: 1536, kit: { ...IDN, skin: '#a8744a', hair: '#111', hairStyle: 'short' } },   // Mursyid Effendi
  tha10: { size: 1536, kit: { ...THA, skin: '#c98c5f', hair: '#111', hairStyle: 'curly' } },
  tha5: { size: 1024, kit: { ...THA, skin: '#b07a50', hair: '#111', hairStyle: 'short' } },
  t7: { size: 1024, kit: { ...THA, skin: '#d9a273', hair: '#111', hairStyle: 'short' } },
  t9: { size: 1024, kit: { ...THA, skin: '#be8657', hair: '#111', hairStyle: 'curly' } },
  idnGK: { size: 1536, kit: { shirt: '#2fbf4a', shorts: '#111', socks: '#2fbf4a', sockStripe: '#111', cuff: '#111', crest: '#111', crest2: '#2fbf4a', skin: '#b07a50', hair: '#111', hairStyle: 'short', gloves: '#ffffff' } },
  coach: { size: 1536, kit: { shirt: '#1d1d1d', shorts: '#1d1d1d', socks: '#1d1d1d', cuff: '#e01e2b', crest: '#e01e2b', crest2: '#1d1d1d', skin: '#c98c5f', hair: '#8a8a8a', hairStyle: 'short' } },
};
for (let i = 1; i <= 5; i++) {
  CAST['i' + i] = { size: 768, kit: { ...IDN, skin: SK[i % 5], hair: '#111', hairStyle: i % 2 ? 'curly' : 'short' } };
  CAST['t' + i] = { size: 768, kit: { ...THA, skin: SK[(i + 2) % 5], hair: '#111', hairStyle: i % 2 ? 'short' : 'curly' } };
}

export const CONFIG = {
  captions: '/projetos/tailandia/captions.json', duration: 53.0,
  confetti: ['#d71920', '#ffffff', '#d71920', '#ffffff'],
  world: {
    shirts: ['#d71920', '#d71920', '#ffd200', '#d71920', '#ffd200', '#1c3faa', '#ffffff', '#d71920', '#1c3faa', '#ffffff', '#e8e8e8'],
    flags: [['#d71920', '#ffd200'], ['#1c3faa', '#ffffff'], ['#d71920', '#ffffff'], ['#d71920', '#ffd200']],
  },
  endcard: { q1: 'JÁ TINHA', q2: 'VISTO ISSO?', start: 41.16, balloon: 1.2, happy: 5.4, finger: 5.5 },
};

const idle = (t, ph = 0, extra = {}) => ({ ...BASE_POSE, legL: { a: -0.12, k: 0.08 }, legR: { a: 0.12, k: 0.08 }, armL: { a: 0.3 + 0.04 * Math.sin(t * 2 + ph), e: 0.25 }, armR: { a: 0.3 + 0.04 * Math.sin(t * 2.2 + ph), e: 0.25 }, lift: 0, ...extra });
const actor = (id, root, pose, dir) => ({ id, root, pose, dir });
const SIT = { ...BASE_POSE, legL: { a: 1.45, k: 0.05 }, legR: { a: 1.55, k: 0.15 }, armL: { a: 0.6, e: 0.3 }, armR: { a: 2.6, e: 2.2 }, bodyRot: 0.15, headTilt: 0.25, eyes: 'closed', mouth: 'frown' };
const SB = V(0, 33, G - 30);
function boardCam(t, t0, t1, p0, p1, fov0 = 40, fov1 = 36) { const u = easeOut(seg(t, t0, t1)); return { pos: new THREE.Vector3().lerpVectors(p0, p1, u), look: SB.clone().add(V(0, -5.5, 0)), fov: lerp(fov0, fov1, u) }; }
const clock = (t, t0, base) => { const s = base + Math.floor((t - t0) * 6); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const SCORE22 = 'TAILÂNDIA 2 x 2 INDONÉSIA', SCORE32 = 'TAILÂNDIA 3 x 2 INDONÉSIA';

// ---------- lance do gol contra (zagueiro indonésio chuta no próprio gol)
function keeperShock(tau) {
  const ready = { ...BASE_POSE, legL: { a: -0.4, k: 0.7 }, legR: { a: 0.4, k: 0.7 }, armL: { a: 0.95, e: 0.5 }, armR: { a: 0.95, e: 0.5 }, bodyRot: 0.05, eyes: 'dot', brow: 0.4, look: 0.6 };
  const SHOCK = { ...BASE_POSE, legL: { a: -0.25, k: 0.2 }, legR: { a: 0.25, k: 0.2 }, armL: { a: 2.75, e: 2.35 }, armR: { a: 2.75, e: 2.35 }, eyes: 'wide', mouth: 'o', sweat: 1, look: 0.7 };
  const x = K0.x + 0.3 * Math.sin(Math.min(tau, 3.6) * 1.7);
  const pose = mixPose(ready, SHOCK, smooth(seg(tau, 3.62, 3.95)));
  const hop = tau > 3.62 && tau < 3.95 ? 0.18 * Math.sin(Math.PI * seg(tau, 3.62, 3.95)) : 0;
  return { root: V(x + 0.6 * smooth(seg(tau, 3.62, 3.95)), hop, K0.z), pose: { ...pose, shadowW: 1.1 }, dir: V(1, 0, 0.6) };
}
function ownGoal(t, v, tau, camKind) {
  const anchor = anchorFor(camKind === 'replay' ? 'replay' : 'main');
  const ball = ballAt(tau, anchor);
  const st = strikerAt(Math.min(tau, 4.35), anchor);
  if (tau < 3.5) Object.assign(st.pose, { brow: 0.7, mouth: 'none', eyes: 'dot' }); else Object.assign(st.pose, { eyes: 'dot', mouth: 'smile', brow: -0.4 });
  const k = keeperShock(tau);
  const d = defenderAt(tau); Object.assign(d.pose, tau > 3.95 ? { sweat: 1 } : {});
  const actors = [actor('idn4', st.root, st.pose, st.dir), actor('idnGK', k.root, k.pose, k.dir), actor('tha5', d.root, d.pose, d.dir)];
  if (camKind === 'replay') { // mais tailandeses correndo para salvar o gol do adversário
    for (const [id, from, to, ph] of [['t7', V(7.5, 0, -33.5), V(-0.6, 0, G + 1.6), 0], ['t9', V(-6.5, 0, -35.5), V(-2.4, 0, G + 1.3), 1.3]]) {
      const k2 = easeInOut(seg(tau, 3.3, 4.3)); const p = new THREE.Vector3().lerpVectors(from, to, k2);
      const DIVE = { ...BASE_POSE, legL: { a: -0.3, k: 0.2 }, legR: { a: 0.3, k: 0.4 }, armL: { a: 2.8, e: 0.05 }, armR: { a: 2.9, e: 0.05 }, bodyRot: 1.35, eyes: 'wide', mouth: 'open', sweat: 1 };
      let pose = { ...runPose(tau * 13 + ph, 1), eyes: 'wide', mouth: 'open', sweat: 1, look: 0.8 };
      const dv = seg(tau, 4.2, 4.5); if (dv > 0) { pose = mixPose(pose, DIVE, smooth(dv)); p.y = 0.5 * Math.sin(Math.PI * Math.min(1, dv * 0.9)); }
      actors.push(actor(id, p, pose, to.clone().sub(from)));
    }
  }
  const cam = camKind === 'replay' ? camReplay(v, tau, ball.pos) : camMain(v, ball.pos);
  return { actors, ball: { ...ball, visible: true }, cam, focusPt: camKind === 'replay' ? ball.pos : (v < 4.2 ? st.root.clone().setY(1) : ball.pos), net: netPushAmp(tau), tau, replay: camKind === 'replay', excite: 0.6 * seg(tau, 4.4, 4.9) };
}

function lineup(t) {
  const out = []; const z = 2.5;
  for (let i = 0; i < 5; i++) {
    out.push(actor('t' + (i + 1), V(-5.6 + i * 1.15, 0, z), idle(t, i, { armL: { a: 0.6, e: 0.1 }, armR: { a: 0.6, e: 0.1 }, look: 0.3 }), V(0, 0, 1)));
    out.push(actor('i' + (i + 1), V(0.8 + i * 1.15, 0, z), idle(t, i + 5, { armL: { a: 0.6, e: 0.1 }, armR: { a: 0.6, e: 0.1 }, look: -0.3 }), V(0, 0, 1)));
  }
  return out;
}

function chalkShot(t, P, t0, t1, lines, p0, p1, sideOff, coachTalk) {
  const bp = P.board.position, ry = P.board.rotation.y; const n = V(Math.sin(ry), 0, Math.cos(ry)), side = V(Math.cos(ry), 0, -Math.sin(ry));
  const u = easeOut(seg(t, t0, t1));
  const cpos = bp.clone().addScaledVector(n, lerp(8.8, 7.4, u)).addScaledVector(side, sideOff); cpos.y = 1.6;
  const coachRoot = bp.clone().addScaledVector(side, 1.85).addScaledVector(n, 0.4).setY(0);
  const talking = Math.sin(t * 13) > 0 && t < coachTalk;
  const pose = idle(t, 2, { armL: { a: 1.45, e: 0.15 }, eyes: 'dot', brow: 0.5, mouth: talking ? 'open' : 'none', look: -0.4 });
  return { actors: [actor('coach', coachRoot, pose, side.clone().negate())], cam: { pos: cpos, look: bp.clone().addScaledVector(side, 0.35).setY(1.2), fov: 50 }, focusPt: bp.clone(), chalk: { lines, prog: seg(t, p0, p1) + 0.0001 }, board: ['COPA TIGER 1998', 'GRUPO A'] };
}

export const SHOTS = [
  // 0 — GANCHO: os dois empurram a bola um para o outro
  { t0: 0, t1: 3.5, f: (t) => {
      const L = V(-1.3, 0, 0.6), R = V(1.3, 0, 0.6); const per = 0.85;
      const k = Math.floor(t / per), ph = (t % per) / per; const fromL = k % 2 === 0;
      const bx = lerp(fromL ? -0.85 : 0.85, fromL ? 0.85 : -0.85, easeInOut(Math.min(1, ph * 1.15)));
      const kick = 1 - smooth(seg(ph, 0.02, 0.3));
      const KICK = { legR: { a: 1.0, k: 0.1 }, legL: { a: -0.2, k: 0.25 }, armL: { a: 1.1, e: 0.3 }, armR: { a: 0.7, e: 0.3 } };
      const face = (who) => t > 2.7 ? { eyes: 'dot', mouth: 'open', brow: 0.4, look: 0.9, armR: { a: 1.55, e: 0.05 } } : (t > 1.94 ? { eyes: 'dot', mouth: 'frown', brow: -0.3, look: 0.8, headTilt: 0.12 * Math.sin(t * 16 + who) } : { eyes: 'dot', mouth: 'smile', brow: -0.4, look: 0.8 });
      const pL = mixPose(idle(t, 0, face(0)), { ...idle(t, 0, face(0)), ...KICK }, fromL ? kick : 0);
      const pR = mixPose(idle(t, 1, face(1)), { ...idle(t, 1, face(1)), ...KICK }, fromL ? 0 : kick);
      const u = easeOut(seg(t, 0, 3.5));
      return { actors: [actor('tha10', L, pL, V(1, 0, 0)), actor('idn4', R, pR, V(-1, 0, 0))], ball: { pos: V(bx, BALL_R, 0.75), spin: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -bx / BALL_R), visible: true },
        cam: { pos: new THREE.Vector3().lerpVectors(V(6, 9, 17), V(0.2, 1.35, 7.0), u), look: new THREE.Vector3().lerpVectors(V(0, 0.4, 0.6), V(0, 1.0, 0.6), u), fov: lerp(52, 48, u) }, focusPt: V(0, 0.8, 0.6), board: [SCORE22, "90'"] };
    } },
  // 1 — "Parece mentira": tailandês espantado
  { t0: 3.5, t1: 4.6, f: (t) => { const r = V(-1.3, 0, 0.6); const u = easeOut(seg(t, 3.5, 4.6)); const sh = 0.012 * Math.sin(t * 60) * (1 - u);
      return { actors: [actor('tha10', r, idle(t, 0, { armL: { a: 2.75, e: 2.35 }, armR: { a: 2.75, e: 2.35 }, eyes: 'wide', mouth: 'o', sweat: 1, look: 0.3 }), V(1, 0, 0.3))], cam: { pos: V(-0.9 + sh, 1.45, 3.6 - u * 0.8), look: V(-1.25, 1.32, 0.6), fov: 44 }, focusPt: r.clone().setY(1.3), board: [SCORE22, "90'"] }; } },
  // 2 — "mas aconteceu de verdade": Mursyid com cara de quem aprontou
  { t0: 4.6, t1: 6.36, f: (t) => { const r = V(1.3, 0, 0.6); const u = easeInOut(seg(t, 4.6, 6.36)); const h = t > 5.4;
      const a = lerp(0.35, -0.1, u);
      return { actors: [actor('idn4', r, idle(t, 1, { armL: { a: 0.55, e: 2.0 }, armR: { a: 0.55, e: 2.0 }, eyes: h ? 'happy' : 'dot', mouth: h ? 'grin' : 'smile', brow: h ? 0 : -0.6, look: -0.3, blush: h ? 0.5 : 0 }), V(-1, 0, 0.2))], cam: { pos: V(1.3 + Math.sin(a) * 2.5, 1.25, 0.6 + Math.cos(a) * 2.5), look: V(1.3, 1.35, 0.6), fov: lerp(46, 40, u) }, focusPt: r.clone().setY(1.3), board: [SCORE22, "90'"] }; } },
  // 3 — "Em 1998": drone até o placar
  { t0: 6.36, t1: 8.06, f: (t) => { const u = easeOut(seg(t, 6.36, 8.06));
      return { actors: lineup(t), cam: { pos: new THREE.Vector3().lerpVectors(V(14, 9, 14), V(0, 30.5, -8), u), look: new THREE.Vector3().lerpVectors(V(0, 2, 0), SB.clone().add(V(0, -5.5, 0)), smooth(u)), fov: lerp(55, 36, u) }, focusPt: SB, aperture: 0.002, board: ['COPA TIGER', '1998 · VIETNÃ'] }; } },
  // 4 — "Tailândia e Indonésia": travelling pela fila
  { t0: 8.06, t1: 9.76, f: (t) => { const u = easeInOut(seg(t, 8.06, 9.76)); const x = lerp(-5.2, 4.6, u);
      return { actors: lineup(t), cam: { pos: V(x, 1.35, 5.9), look: V(x + 0.6, 1.25, 2.5), fov: 46 }, focusPt: V(x + 0.6, 1.2, 2.5), board: ['TAILÂNDIA x INDONÉSIA', 'COPA TIGER 1998'] }; } },
  // 5 — lousa: as duas já classificadas
  { t0: 9.76, t1: 12.28, f: (t, P) => chalkShot(t, P, 9.76, 12.28, [{ t: 'SEMIFINAL', size: 140, underline: true }, { t: 'TAILÂNDIA ✓', size: 130 }, { t: 'INDONÉSIA ✓', size: 130 }], 9.8, 11.9, 0.45, 11.9) },
  // 6 — lousa: quem vencer pega o Vietnã
  { t0: 12.28, t1: 15.64, f: (t, P) => chalkShot(t, P, 12.28, 15.64, [{ t: 'QUEM VENCER', size: 115 }, { t: 'PEGA O', size: 105 }, { t: 'VIETNÃ', size: 210, color: '#ff6b5e', circle: true }, { t: 'DONO DA CASA', size: 100 }], 12.3, 15.3, 0.05, 15.0) },
  // 7 — "nenhum dos dois queria esse confronto"
  { t0: 15.64, t1: 17.88, f: (t) => { const u = easeInOut(seg(t, 15.64, 17.88)); const no = (ph) => ({ eyes: 'dot', mouth: 'frown', sweat: 1, headTilt: 0.16 * Math.sin(t * 14 + ph), look: 0.2, armL: { a: 0.5, e: 2.0 }, armR: { a: 1.3, e: 0.6 + 0.4 * Math.sin(t * 14 + ph) } });
      return { actors: [actor('tha10', V(-0.7, 0, -6), idle(t, 0, no(0)), V(1, 0, 0.4)), actor('idn4', V(0.7, 0, -6), idle(t, 1, no(1.5)), V(-1, 0, 0.4))], cam: { pos: V(0, lerp(1.2, 1.3, u), lerp(-1.6, -3.0, u)), look: V(0, 1.3, -6), fov: 46 }, focusPt: V(0, 1.3, -6), board: [SCORE22, "90'"] }; } },
  // 8 — placar 2 x 2, últimos segundos
  { t0: 17.88, t1: 21.78, f: (t) => ({ actors: lineup(t), cam: boardCam(t, 17.88, 21.78, V(0, 25, 6), V(0, 30.5, -12)), focusPt: SB, board: [SCORE22, t < 20.4 ? clock(t, 17.88, 92 * 60 + 30) : 'ÚLTIMOS SEGUNDOS!'], boardFlash: t > 20.4 ? 1 - seg(t, 20.4, 20.7) : 0 }) },
  // 9 — Mursyid recebe a bola
  { t0: 21.78, t1: 24.3, f: (t) => { const r = V(3.6, 0, -38.5); const u = easeInOut(seg(t, 21.78, 24.3));
      const bk = easeOut(seg(t, 22.2, 23.8)); const bpos = new THREE.Vector3().lerpVectors(V(10, BALL_R, -33), V(3.95, BALL_R, -38.0), bk);
      const trap = seg(t, 23.6, 23.85) * (1 - seg(t, 23.85, 24.1));
      const pose = idle(t, 0, { eyes: 'dot', brow: 0.3, look: Math.sin(t * 2.2) > 0 ? 0.7 : -0.7, legR: { a: 0.12 + 0.5 * trap, k: 0.08 + 0.3 * trap } });
      return { actors: [actor('idn4', r, pose, V(1, 0, 0.5))], ball: { pos: bpos, spin: new THREE.Quaternion().setFromAxisAngle(V(0.6, 0, -1).normalize(), -bk * 40), visible: true }, cam: { pos: V(lerp(7.2, 6.4, u), 1.5, lerp(-33.8, -34.6, u)), look: V(4.0, 1.0, -38.4), fov: 44 }, focusPt: r.clone().setY(1), board: [SCORE22, '92:59'] }; } },
  // 10 — olha para o próprio gol... e sorri
  { t0: 24.3, t1: 26.54, f: (t) => { const r = V(3.6, 0, -38.5); const u = easeInOut(seg(t, 24.3, 26.54)); const evil = t > 25.25;
      const pose = idle(t, 0, { eyes: evil ? 'dot' : 'wide', mouth: evil ? 'grin' : 'none', brow: evil ? 1 : 0, look: -0.8, bulb: 0 });
      return { actors: [actor('idn4', r, pose, V(-0.4, 0, -1))], ball: { pos: V(3.95, BALL_R, -38.0), spin: new THREE.Quaternion(), visible: true }, cam: { pos: V(lerp(5.6, 4.6, u), 1.35, lerp(-35.0, -36.6, u)), look: V(3.4, 1.35, -38.6), fov: 46 }, focusPt: r.clone().setY(1.3), board: [SCORE22, '93:00'] }; } },
  // 11 — o chute contra o próprio gol (câmera lenta)
  { t0: 26.54, t1: 28.74, f: (t) => { const v = (t - 26.54) + 3.3; const s = ownGoal(t, v, remapMain(v), 'main'); s.board = [t > 28.25 ? SCORE32 : SCORE22, '93:00']; return s; } },
  // 12 — replay com grade: tailandeses tentando impedir o gol contra
  { t0: 28.74, t1: 32.62, f: (t) => { const tau = 3.35 + (t - 28.74) * 0.55; const s = ownGoal(t, 6.0 + (t - 28.74), tau, 'replay'); s.flash = 1 - seg(t, 28.74, 28.94); s.board = [SCORE22, '93:00']; return s; } },
  // 13 — placar final 3 x 2
  { t0: 32.62, t1: 34.68, f: (t) => ({ actors: lineup(t), cam: boardCam(t, 32.62, 34.68, V(0, 29, -4), V(0, 31, -13)), focusPt: SB, board: [SCORE32, 'FIM DE JOGO'], flash: 0.5 * (1 - seg(t, 32.62, 32.8)) }) },
  // 14 — Indonésia "comemora" a derrota
  { t0: 34.68, t1: 36.32, f: (t) => { const u = easeOut(seg(t, 34.68, 36.32)); const jump = (ph) => Math.max(0, Math.sin(t * 9 + ph)) * 0.3;
      const happy = (ph) => idle(t, ph, { eyes: 'happy', mouth: 'grin', blush: 0.6, armL: { a: 2.7, e: 0.2 }, armR: { a: 2.7, e: 0.2 }, lift: jump(ph) });
      const a = [actor('idn4', V(0, jump(0), -10), happy(0), V(1, 0, 0.3)), actor('i1', V(-1.3, jump(1.5), -10.8), happy(1.5), V(1, 0, 0)), actor('i2', V(1.4, jump(3), -10.9), happy(3), V(-1, 0, 0)),
        actor('tha10', V(2.9, 0, -9.4), idle(t, 0, { eyes: 'wide', mouth: 'o', look: -0.8, armR: { a: 0.6, e: 2.5 } }), V(-1, 0, 0))];
      return { actors: a, cam: { pos: V(lerp(1.6, 0.9, u), 1.3, lerp(-5.0, -6.0, u)), look: V(0.4, 1.25, -10.2), fov: 48 }, focusPt: V(0, 1.2, -10), confettiT: t - 34.6, confettiAt: V(0, 0, -10), board: [SCORE32, 'FIM DE JOGO'] }; } },
  // 15 — eliminada por Singapura
  { t0: 36.32, t1: 37.5, f: (t) => ({ actors: lineup(t), cam: boardCam(t, 36.32, 37.5, V(0, 29, -4), V(0, 31, -13)), focusPt: SB, board: ['SINGAPURA 2 x 1 INDONÉSIA', 'SEMIFINAL'], flash: 0.5 * (1 - seg(t, 36.32, 36.5)) }) },
  { t0: 37.5, t1: 38.28, f: (t) => { const r = V(0, -0.3, -10); const u = easeOut(seg(t, 37.5, 38.28));
      return { actors: [actor('idn4', r, { ...SIT, sweat: 1 }, V(1, 0, 0.3))], cam: { pos: V(0.8, lerp(1.4, 1.2, u), lerp(-6.8, -7.6, u)), look: V(0.1, 0.8, -10), fov: 46 }, focusPt: V(0, 0.8, -10), board: ['SINGAPURA 2 x 1 INDONÉSIA', 'SEMIFINAL'] }; } },
  // 16 — Tailândia cai diante do Vietnã
  { t0: 38.28, t1: 39.72, f: (t) => ({ actors: lineup(t), cam: boardCam(t, 38.28, 39.72, V(0, 29, -4), V(0, 31, -13)), focusPt: SB, board: ['VIETNÃ 3 x 0 TAILÂNDIA', 'SEMIFINAL'], flash: 0.5 * (1 - seg(t, 38.28, 38.46)) }) },
  { t0: 39.72, t1: 41.16, f: (t) => { const r = V(0, -0.3, -8); const u = easeOut(seg(t, 39.72, 41.16));
      return { actors: [actor('tha10', r, { ...SIT }, V(-1, 0, 0.3))], cam: { pos: V(-0.8, lerp(1.5, 1.2, u), lerp(-4.6, -5.6, u)), look: V(-0.1, 0.8, -8), fov: 46 }, focusPt: V(0, 0.8, -8), board: ['VIETNÃ 3 x 0 TAILÂNDIA', 'SEMIFINAL'] }; } },
  // 17 — cartão final
  { t0: 41.16, t1: 53.01, f: (t) => ({ actors: [], cam: { pos: V(3, 2, 8), look: V(0, 0, 5), fov: 44 }, focusPt: V(0, 0, -30), endcard: t - 41.16, board: ['FUTZUANDO', ''] }) },
];

export function filmState(t, P) {
  const shot = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const st = shot.f(t, P); st.shotIndex = SHOTS.indexOf(shot);
  if (!st.ball) st.ball = { visible: false };
  return st;
}
