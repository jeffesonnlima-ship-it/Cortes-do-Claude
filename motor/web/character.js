// Personagem 2D desenhado por código (vetor em canvas) e colocado como "cartão" dentro da cena 3D.
// Unidades do desenho em metros; origem no quadril; x = para onde o personagem olha; y = para cima.
import * as THREE from 'three';

const OL = 0.032;          // espessura do contorno preto
const INK = '#141414';
const L1 = 0.215, L2 = 0.21; // coxa, canela
const A1 = 0.17, A2 = 0.16; // braço, antebraço

export const BASE_POSE = {
  bodyRot: 0, lean: 0, headTilt: 0, look: 0.5,
  legL: { a: -0.05, k: 0.05 }, legR: { a: 0.05, k: 0.05 },
  armL: { a: 0.35, e: 0.25 }, armR: { a: 0.35, e: 0.25 },
  eyes: 'dot', mouth: 'none', brow: 0, sweat: 0, blush: 0,
};

export class Character {
  constructor({ kit, size = 1024, worldSize = 3.2 }) {
    this.kit = kit; this.size = size; this.ws = worldSize; this.ppm = size / worldSize;
    this.hipH = 0.56;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = size;
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({ map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide, alphaToCoverage: true });
    mat.color.setRGB(0.92, 0.93, 0.97);
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(worldSize, worldSize), mat);
    this.facing = 1;
    // sombra "blob"
    const sc = document.createElement('canvas'); sc.width = sc.height = 128;
    const g = sc.getContext('2d'); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const st = new THREE.CanvasTexture(sc);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.renderOrder = 1;
    this.group = new THREE.Group(); this.group.add(this.mesh); this.group.add(this.shadow);
  }

  // root = posição dos pés no mundo; cam = câmera; dir = vetor (mundo) da direção "para frente" do personagem
  place(root, cam, pose, dir) {
    const right = new THREE.Vector3(); cam.getWorldDirection(right);
    right.cross(cam.up).setY(0).normalize();
    if (dir) {
      const d = dir.x * right.x + dir.z * right.z;
      if (Math.abs(d) > 0.12) this.facing = d > 0 ? 1 : -1;
    }
    const hd = Math.hypot(cam.position.x - root.x, cam.position.z - root.z);
    const elev = Math.atan2(cam.position.y - (root.y + this.hipH), hd);
    const tilt = Math.max(0, elev - 0.3) * 0.9;
    this.mesh.rotation.set(-tilt, Math.atan2(cam.position.x - root.x, cam.position.z - root.z), 0, 'YXZ');
    const sc = pose.scale || 1; this.mesh.scale.setScalar(sc);
    const off = new THREE.Vector3(0, this.hipH * sc, 0).applyEuler(this.mesh.rotation);
    this.mesh.position.set(root.x + off.x, root.y + off.y, root.z + off.z);
    const h = Math.max(0, root.y + (pose.groundOffset || 0));
    this.shadow.position.set(root.x, 0.03, root.z);
    const s = (pose.shadowW || 0.9) * (pose.scale || 1) * (1 - Math.min(0.6, h * 0.35));
    this.shadow.scale.set(s, s * 0.55, 1);
    this.shadow.material.opacity = 1 - Math.min(0.7, h * 0.4);
    this.draw(pose);
  }

  draw(p) {
    const c = this.ctx, s = this.size, k = this.ppm, K = this.kit, f = this.facing;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s, s);
    c.translate(s / 2, s / 2); c.scale(k * f, -k);
    c.rotate(-(p.bodyRot || 0));
    c.lineCap = 'round'; c.lineJoin = 'round';
    const LW = 0.024; // risco fino de braços/pernas

    // ---- pernas: risco preto fino + meião largo colorido + chuteira oval preta
    const legY = -0.075;
    const leg = (hx, L) => {
      const a = L.a, a2 = L.a - L.k;
      const kn = [hx + L1 * Math.sin(a), legY - L1 * Math.cos(a)];
      const ft = [kn[0] + L2 * Math.sin(a2), kn[1] - L2 * Math.cos(a2)];
      return { h: [hx, legY + 0.02], kn, ft, a2 };
    };
    const drawLeg = (g) => {
      if (K.trousers) { line(c, [g.h, g.kn, g.ft], 0.09 + OL * 1.4, INK); line(c, [g.h, g.kn, g.ft], 0.09, K.trousers); }
      else line(c, [g.h, g.kn, g.ft], LW, INK);
      const m = [g.kn[0] * 0.8 + g.ft[0] * 0.2, g.kn[1] * 0.8 + g.ft[1] * 0.2];
      const e = [g.kn[0] * 0.05 + g.ft[0] * 0.95, g.kn[1] * 0.05 + g.ft[1] * 0.95];
      if (!K.trousers) { line(c, [m, e], 0.062 + OL * 1.4, INK); line(c, [m, e], 0.062, K.socks); }
      if (K.sockStripe && !K.trousers) { const q = [m[0] * 0.55 + e[0] * 0.45, m[1] * 0.55 + e[1] * 0.45], r = [m[0] * 0.4 + e[0] * 0.6, m[1] * 0.4 + e[1] * 0.6]; line(c, [q, r], 0.062, K.sockStripe); }
      c.save(); c.translate(g.ft[0] + Math.cos(g.a2) * 0.04, g.ft[1] + Math.sin(g.a2) * 0.04 - 0.005); c.rotate(g.a2);
      c.beginPath(); c.ellipse(0, 0, 0.085, 0.052, 0, 0, Math.PI * 2);
      c.fillStyle = K.boots || '#151515'; c.fill(); c.lineWidth = OL * 0.8; c.strokeStyle = INK; c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.ellipse(0.01, 0.022, 0.045, 0.014, 0, 0, 7); c.fill();
      c.restore();
    };
    const gL = leg(-0.1, p.legL), gR = leg(0.1, p.legR);
    // perninhas do calção (atrás das pernas? não: na frente do risco)
    drawLeg(gL); drawLeg(gR);
    for (const [g, sx] of [[gL, -1], [gR, 1]]) {
      const dir = [g.kn[0] - g.h[0], g.kn[1] - g.h[1]]; const len = Math.hypot(dir[0], dir[1]) || 1;
      const p2 = [g.h[0] + dir[0] / len * 0.04, g.h[1] + dir[1] / len * 0.04];
      line(c, [[sx * 0.1, 0.03], p2], 0.105 + OL * 2, INK); line(c, [[sx * 0.1, 0.03], p2], 0.105, K.shorts);
    }

    // ---- tronco: pílula (camisa + faixa do calção)
    c.save(); c.translate(0, 0.05); c.rotate(-(p.lean || 0)); c.translate(0, -0.05);
    const BW = 0.265, BT = 0.6, BB = -0.02;
    const pill = () => rrect(c, -BW, BB, BW * 2, BT - BB, 0.2);
    const shoulder = [0.235, 0.47];
    const arm = (side, A) => {
      const sh = [side * shoulder[0], shoulder[1]];
      const el = [sh[0] + side * A1 * Math.sin(A.a), sh[1] - A1 * Math.cos(A.a)];
      const b = A.a + A.e;
      const hd = [el[0] + side * A2 * Math.sin(b), el[1] - A2 * Math.cos(b)];
      return { sh, el, hd };
    };
    const drawArm = (g) => {
      line(c, [g.sh, g.el, g.hd], LW, INK);
      if (K.longSleeve) { line(c, [g.sh, g.el, g.hd], 0.075 + OL * 1.4, INK); line(c, [g.sh, g.el, g.hd], 0.075, K.sleeve || K.shirt); }
      const d = [g.el[0] - g.sh[0], g.el[1] - g.sh[1]]; const l = Math.hypot(d[0], d[1]) || 1;
      const sl = [g.sh[0] + d[0] / l * 0.07, g.sh[1] + d[1] / l * 0.07];
      line(c, [g.sh, sl], 0.105 + OL * 1.6, INK); line(c, [g.sh, sl], 0.105, K.sleeve || K.shirt);
      if (K.cuff) { const s2 = [g.sh[0] + d[0] / l * 0.055, g.sh[1] + d[1] / l * 0.055]; line(c, [s2, sl], 0.105, K.cuff); }
      if (K.gloves) {
        c.save(); c.translate(g.hd[0], g.hd[1]); c.rotate(Math.atan2(g.hd[1] - g.el[1], g.hd[0] - g.el[0]) - Math.PI / 2);
        rrect(c, -0.05, -0.03, 0.1, 0.12, 0.045); c.fillStyle = K.gloves; c.fill(); c.lineWidth = OL * 0.8; c.strokeStyle = INK; c.stroke(); c.restore();
      } else { c.beginPath(); c.arc(g.hd[0], g.hd[1], 0.034, 0, Math.PI * 2); c.fillStyle = INK; c.fill(); }
    };
    const aL = arm(-1, p.armL), aR = arm(1, p.armR);
    drawArm(aL);
    c.save(); pill(); c.clip();
    c.fillStyle = K.shirt; c.fillRect(-0.4, -0.1, 0.8, 0.9);
    if (K.hoops) { c.fillStyle = K.hoops; for (let y = 0.02; y < 0.7; y += 0.13) c.fillRect(-0.4, y, 0.8, 0.065); }
    if (K.stripe) { c.fillStyle = K.stripe; for (let x = -0.33; x < 0.4; x += 0.15) c.fillRect(x, -0.1, 0.06, 0.9); if (K.stripe2) { c.fillStyle = K.stripe2; for (let x = -0.255; x < 0.4; x += 0.15) c.fillRect(x, -0.1, 0.02, 0.9); } }
    if (K.sash) { c.fillStyle = K.sash; c.beginPath(); c.moveTo(-0.32, 0.5); c.lineTo(-0.22, 0.6); c.lineTo(0.32, 0.12); c.lineTo(0.22, 0.02); c.fill(); }
    const gr = c.createLinearGradient(-BW, 0, BW, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.13)'); gr.addColorStop(0.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.25)');
    c.fillStyle = gr; c.fillRect(-0.4, -0.1, 0.8, 0.9);
    c.fillStyle = K.shorts; c.fillRect(-0.4, -0.1, 0.8, 0.22);
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(-0.4, -0.1, 0.8, 0.05);
    c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = OL * 0.45; c.beginPath(); c.moveTo(-0.3, 0.12); c.quadraticCurveTo(0, 0.1, 0.3, 0.12); c.stroke();
    if (K.tie) { // terno: camisa branca em V, gravata e lapelas
      c.beginPath(); c.moveTo(-0.11, 0.62); c.lineTo(0.11, 0.62); c.lineTo(0, 0.34); c.closePath(); c.fillStyle = '#f7f7f7'; c.fill();
      c.beginPath(); c.moveTo(-0.025, 0.58); c.lineTo(0.025, 0.58); c.lineTo(0.04, 0.42); c.lineTo(0, 0.37); c.lineTo(-0.04, 0.42); c.closePath(); c.fillStyle = K.tie; c.fill(); c.lineWidth = 0.008; c.strokeStyle = INK; c.stroke();
      c.beginPath(); c.moveTo(-0.03, 0.6); c.lineTo(0.03, 0.6); c.lineTo(0.02, 0.565); c.lineTo(-0.02, 0.565); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 0.012; c.beginPath(); c.moveTo(-0.13, 0.62); c.lineTo(-0.005, 0.3); c.moveTo(0.13, 0.62); c.lineTo(0.005, 0.3); c.stroke();
      c.fillStyle = '#ddd'; for (const y of [0.24, 0.16]) { c.beginPath(); c.arc(0.015, y, 0.013, 0, 7); c.fill(); }
    } else {
    // escudinho no peito
    c.save(); c.translate(0.12, 0.36); c.scale(f, 1);
    c.beginPath(); c.moveTo(-0.035, 0.035); c.lineTo(0.035, 0.035); c.lineTo(0.035, -0.005); c.quadraticCurveTo(0.03, -0.035, 0, -0.045); c.quadraticCurveTo(-0.03, -0.035, -0.035, -0.005); c.closePath();
    c.fillStyle = K.crest || '#ffffff'; c.fill(); c.lineWidth = 0.008; c.strokeStyle = INK; c.stroke();
    c.fillStyle = K.crest2 || K.shirt; c.fillRect(-0.012, -0.03, 0.024, 0.06); c.restore();
    }
    c.restore();
    pill(); c.lineWidth = OL; c.strokeStyle = INK; c.stroke();
    drawArm(aR);
    if (p.card) { c.save(); c.translate(aR.hd[0], aR.hd[1] + 0.06); c.rotate(-0.15); rrect(c, -0.08, -0.02, 0.16, 0.24, 0.015); c.fillStyle = p.card; c.fill(); c.lineWidth = OL * 0.6; c.strokeStyle = INK; c.stroke(); c.restore(); }
    if (p.heart) { const hs = 0.09 * p.heart; c.save(); c.translate(0.09, 0.4); c.scale(hs, hs); c.beginPath(); c.moveTo(0, -0.9); c.bezierCurveTo(-1.6, 0.1, -0.8, 1.2, 0, 0.45); c.bezierCurveTo(0.8, 1.2, 1.6, 0.1, 0, -0.9); c.fillStyle = '#e0242f'; c.fill(); c.lineWidth = OL * 0.6 / hs; c.strokeStyle = INK; c.stroke(); c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.arc(-0.45, 0.45, 0.18, 0, 7); c.fill(); c.restore(); }

    // ---- cabeça grande, apoiada direto no corpo
    c.save(); c.translate(0, 0.55); c.rotate(-(p.headTilt || 0)); c.translate(0, -0.55);
    const lx = (p.look || 0) * 0.075;
    const hx = 0.015 + lx * 0.25, hy = BT + 0.25, R = 0.345;
    const head = () => { c.beginPath(); c.ellipse(hx, hy, R * 1.04, R, 0, 0, Math.PI * 2); };
    head();
    const hg = c.createRadialGradient(hx - 0.1, hy + 0.12, 0.03, hx + 0.03, hy - 0.02, R * 1.08);
    hg.addColorStop(0, shade(K.skin, 1.1)); hg.addColorStop(0.7, K.skin); hg.addColorStop(1, shade(K.skin, 0.72));
    c.fillStyle = hg; c.fill();
    // cabelo: "capacete" com reflexos
    c.save(); head(); c.clip(); c.fillStyle = K.hair;
    if (K.hairStyle === 'curly') {
      c.beginPath(); c.ellipse(hx, hy + 0.3, 0.42, 0.24, 0, 0, 7); c.fill();
      for (let i = 0; i < 11; i++) { const ang = Math.PI * (-0.02 + i * 0.104); c.beginPath(); c.arc(hx + Math.cos(ang) * 0.32, hy + 0.03 + Math.sin(ang) * 0.27, 0.075, 0, 7); c.fill(); }
      c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 0.012;
      for (let i = 0; i < 6; i++) { const ang = Math.PI * (0.25 + i * 0.1); c.beginPath(); c.arc(hx + Math.cos(ang) * 0.25, hy + 0.05 + Math.sin(ang) * 0.22, 0.04, 0.3, 2.2); c.stroke(); }
    } else if (K.hairStyle !== 'bald') {
      c.beginPath(); c.moveTo(hx - 0.4, hy + 0.02);
      c.bezierCurveTo(hx - 0.3, hy + 0.17, hx - 0.05, hy + 0.13, hx + 0.08, hy + 0.15);
      c.bezierCurveTo(hx + 0.2, hy + 0.17, hx + 0.32, hy + 0.1, hx + 0.4, hy - 0.04);
      c.lineTo(hx + 0.45, hy + 0.5); c.lineTo(hx - 0.45, hy + 0.5); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 0.013;
      for (const [r0, a0, a1] of [[0.25, 0.55, 1.35], [0.29, 0.7, 1.25], [0.21, 0.9, 1.5]]) { c.beginPath(); c.arc(hx - 0.02, hy - 0.02, r0, a0, a1); c.stroke(); }
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(hx - 0.3, hy + 0.1); c.bezierCurveTo(hx - 0.1, hy + 0.15, hx + 0.1, hy + 0.17, hx + 0.36, hy + 0.04); c.stroke();
    }
    c.restore();
    head(); c.lineWidth = OL * 1.05; c.strokeStyle = INK; c.stroke();

    // rosto (desloca para o lado que olha = vista 3/4)
    const ex = 0.088, ey = hy - 0.005;
    c.fillStyle = INK; c.strokeStyle = INK;
    const eyes = p.eyes;
    for (const sd of [-1, 1]) {
      const x = hx + lx + sd * ex;
      if (eyes === 'wide') {
        c.beginPath(); c.ellipse(x, ey, 0.068, 0.078, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = OL * 0.75; c.stroke();
        c.beginPath(); c.ellipse(x + lx * 0.3, ey, 0.03, 0.036, 0, 0, 7); c.fillStyle = INK; c.fill();
      } else if (eyes === 'happy') {
        c.beginPath(); c.arc(x, ey - 0.025, 0.045, 0.15 * Math.PI, 0.85 * Math.PI); c.lineWidth = OL * 0.85; c.stroke();
      } else if (eyes === 'closed') {
        c.beginPath(); c.moveTo(x - 0.045, ey + sd * 0.012); c.quadraticCurveTo(x, ey - 0.02, x + 0.045, ey - sd * 0.012); c.lineWidth = OL * 0.85; c.stroke();
      } else {
        c.beginPath(); c.ellipse(x, ey, 0.03, 0.048, 0, 0, 7); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(x - 0.008, ey + 0.018, 0.008, 0, 7); c.fill(); c.fillStyle = INK;
      }
      if (p.raise) { // sobrancelha levantada de um lado só
        c.beginPath();
        if (sd === 1) c.arc(x, ey + 0.085, 0.055, 0.2 * Math.PI, 0.8 * Math.PI); else { c.moveTo(x - 0.05, ey + 0.085); c.lineTo(x + 0.05, ey + 0.08); }
        c.lineWidth = OL * 0.8; c.stroke();
      } else if (p.brow) {
        c.beginPath(); c.moveTo(x - 0.05, ey + 0.095 + sd * p.brow * 0.028); c.lineTo(x + 0.05, ey + 0.095 - sd * p.brow * 0.028);
        c.lineWidth = OL * 0.75; c.stroke();
      }
    }
    if (p.blush) { c.fillStyle = `rgba(255,90,90,${0.3 * p.blush})`; for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(hx + lx + sd * 0.16, hy - 0.09, 0.05, 0.028, 0, 0, 7); c.fill(); } }
    const mx = hx + lx * 1.25 + 0.025, my = hy - 0.13;
    c.lineWidth = OL * 0.7; c.strokeStyle = INK;
    switch (p.mouth) {
      case 'none': case 'smile': c.beginPath(); c.moveTo(mx - 0.06, my + 0.01); c.quadraticCurveTo(mx, my - (p.mouth === 'smile' ? 0.04 : 0.015), mx + 0.055, my + 0.02); c.stroke(); break;
      case 'frown': c.beginPath(); c.moveTo(mx - 0.05, my - 0.015); c.quadraticCurveTo(mx, my + 0.03, mx + 0.05, my - 0.015); c.stroke(); break;
      case 'o': c.beginPath(); c.ellipse(mx, my, 0.03, 0.04, 0, 0, 7); c.fillStyle = '#2a0c0c'; c.fill(); c.stroke(); break;
      case 'open': {
        c.beginPath(); c.ellipse(mx, my - 0.01, 0.07, 0.065, 0, 0, 7); c.fillStyle = '#2a0c0c'; c.fill();
        c.save(); c.clip(); c.fillStyle = '#e0605e'; c.beginPath(); c.ellipse(mx, my - 0.065, 0.045, 0.03, 0, 0, 7); c.fill(); c.restore();
        c.beginPath(); c.ellipse(mx, my - 0.01, 0.07, 0.065, 0, 0, 7); c.stroke(); break;
      }
      case 'grin': case 'clench': {
        const w = p.mouth === 'grin' ? 0.105 : 0.08, h = p.mouth === 'grin' ? 0.07 : 0.048;
        rrect(c, mx - w, my - h, w * 2, h * 1.6, 0.03); c.fillStyle = '#f4f4f4'; c.fill(); c.stroke();
        c.lineWidth = OL * 0.45; c.beginPath(); c.moveTo(mx - w, my - h + h * 0.8); c.lineTo(mx + w, my - h + h * 0.8);
        for (let i = 1; i < 4; i++) { const x = mx - w + i * w / 2; c.moveTo(x, my - h); c.lineTo(x, my - h + h * 1.6); }
        c.stroke(); break;
      }
    }
    if (p.sweat) {
      const sx = hx - 0.3, sy = hy + 0.14;
      c.beginPath(); c.moveTo(sx, sy + 0.09); c.quadraticCurveTo(sx + 0.06, sy - 0.02, sx, sy - 0.04); c.quadraticCurveTo(sx - 0.06, sy - 0.02, sx, sy + 0.09);
      c.fillStyle = '#8fd4ff'; c.fill(); c.lineWidth = OL * 0.6; c.strokeStyle = '#1a4a7a'; c.stroke();
    }
    if (p.bulb) { // lâmpada da "ideia"
      const k2 = p.bulb, bx = hx + 0.05, by = hy + R + 0.27;
      c.save(); c.translate(bx, by); c.scale(k2, k2);
      const gl = c.createRadialGradient(0, 0.03, 0.01, 0, 0.03, 0.3); gl.addColorStop(0, 'rgba(255,240,120,0.9)'); gl.addColorStop(1, 'rgba(255,220,60,0)');
      c.fillStyle = gl; c.beginPath(); c.arc(0, 0.03, 0.3, 0, 7); c.fill();
      c.beginPath(); c.arc(0, 0.05, 0.11, 0, 7); c.fillStyle = '#ffe66b'; c.fill(); c.lineWidth = OL * 0.8; c.strokeStyle = INK; c.stroke();
      rrect(c, -0.055, -0.14, 0.11, 0.1, 0.02); c.fillStyle = '#9aa3ad'; c.fill(); c.stroke();
      c.lineWidth = OL * 0.6; for (let i = 0; i < 7; i++) { const an = Math.PI * (0.05 + i * 0.15); c.beginPath(); c.moveTo(Math.cos(an) * 0.16, 0.05 + Math.sin(an) * 0.16); c.lineTo(Math.cos(an) * 0.22, 0.05 + Math.sin(an) * 0.22); c.stroke(); }
      c.restore();
    }
    c.restore(); // cabeça
    c.restore(); // tronco
    this.tex.needsUpdate = true;
  }
}

function line(c, pts, w, col) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.lineWidth = w; c.strokeStyle = col; c.stroke();
}
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function shade(hex, m) {
  const n = parseInt(hex.slice(1), 16); const r = Math.min(255, ((n >> 16) & 255) * m), g = Math.min(255, ((n >> 8) & 255) * m), b = Math.min(255, (n & 255) * m);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
