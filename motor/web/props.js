// Objetos de cena extras: lousa no cavalete, setas táticas, anéis, tabuleiro de xadrez, bola dourada.
import * as THREE from 'three';
import { clamp } from './util.js';

export function buildProps(scene) {
  const P = {};

  // ---------------- lousa (quadro-negro) num cavalete na lateral do campo
  const bc = document.createElement('canvas'); bc.width = 1400; bc.height = 1000;
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 8;
  const board = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.0), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.95 }));
  face.position.z = 0.04; board.add(face);
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.7 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.2, 0.07), wood); board.add(frame);
  const tray = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.16), wood); tray.position.set(0, -1.07, 0.1); board.add(tray);
  for (const sx of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 3.6, 0.09), wood); leg.position.set(sx * 1.25, -0.55, -0.15); leg.rotation.z = sx * 0.06; board.add(leg); }
  const chalk = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8), new THREE.MeshStandardMaterial({ color: 0xffffff })); chalk.rotation.z = Math.PI / 2; chalk.position.set(0.7, -1.02, 0.12); board.add(chalk);
  board.position.set(-31.5, 1.75, -20); board.rotation.y = Math.PI / 2 - 0.25; board.rotation.x = -0.06;
  scene.add(board); board.visible = false; P.board = board;
  // escreve linhas com "giz" de forma progressiva. lines: [{t:'texto', size, color, circle?}], prog 0..1
  const chalkNoise = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.55})`; g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 1 + Math.random() * 2); } return c; })();
  P.setBoard = (lines, prog) => {
    const key = JSON.stringify(lines) + prog.toFixed(3); if (P._bk === key) return; P._bk = key;
    const g = bc.getContext('2d');
    g.fillStyle = '#1f3b2c'; g.fillRect(0, 0, 1400, 1000);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.015 + (i % 3) * 0.006})`; g.beginPath(); g.ellipse((i * 137) % 1400, (i * 251) % 1000, 220, 60, i, 0, 7); g.fill(); }
    let total = lines.reduce((a, l) => a + l.t.length, 0), used = 0;
    let y = 120 + (4 - lines.length) * 60;
    for (const l of lines) {
      const size = l.size || 120; g.font = `900 ${size}px Nunito, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const share = l.t.length / total; const lp = clamp((prog - used) / share, 0, 1); used += share;
      const w = g.measureText(l.t).width;
      g.save(); g.beginPath(); g.rect(700 - w / 2 - 10, y - size, (w + 20) * lp, size * 2); g.clip();
      g.fillStyle = l.color || '#f3f3ea'; g.fillText(l.t, 700, y);
      if (l.underline) { g.strokeStyle = l.color || '#f3f3ea'; g.lineWidth = 9; g.beginPath(); g.moveTo(700 - w / 2, y + size * 0.6); g.lineTo(700 + w / 2, y + size * 0.6); g.stroke(); }
      g.restore();
      if (l.circle && lp >= 1) { const cp = clamp((prog - used) * 6, 0, 1); g.strokeStyle = '#ffd23f'; g.lineWidth = 12; g.beginPath(); g.ellipse(700, y, w / 2 + 50, size * 0.75, -0.04, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2.1 * cp); g.stroke(); }
      y += size * 1.45;
    }
    g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.5;
    for (let x = 0; x < 1400; x += 256) for (let yy = 0; yy < 1000; yy += 256) g.drawImage(chalkNoise, x, yy);
    g.globalCompositeOperation = 'destination-over'; g.globalAlpha = 1; g.fillStyle = '#1f3b2c'; g.fillRect(0, 0, 1400, 1000);
    g.globalCompositeOperation = 'source-over';
    bt.needsUpdate = true;
  };

  // ---------------- setas táticas no gramado
  const arrowShape = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0.5, 0.82); s.lineTo(1.0, 0.82); s.lineTo(0, 1.0 + 0.001); s.lineTo(-1.0, 0.82); s.lineTo(-0.5, 0.82); s.closePath(); return s; })();
  const arrowGeo = new THREE.ShapeGeometry(arrowShape);
  P.arrows = [];
  P.addArrow = (color) => {
    const m = new THREE.Mesh(arrowGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
    m.material.color.multiplyScalar(1.3); m.rotation.x = -Math.PI / 2; m.renderOrder = 3; m.visible = false; scene.add(m); P.arrows.push(m); return m;
  };
  // desenha seta de (x0,z0) para (x1,z1) com largura w e progresso p
  P.setArrow = (m, x0, z0, x1, z1, w, p) => {
    m.visible = p > 0.001; if (!m.visible) return;
    const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) * p;
    m.position.set(x0, 0.06, z0); m.scale.set(w, L, 1);
    m.rotation.set(-Math.PI / 2, Math.atan2(-dx, -dz), 0, 'YXZ');
  };

  // ---------------- anéis de destaque (amarelos) no chão
  P.rings = [];
  for (let i = 0; i < 12; i++) {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 48), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }));
    r.material.color.multiplyScalar(1.4); r.rotation.x = -Math.PI / 2; r.renderOrder = 3; r.visible = false; scene.add(r); P.rings.push(r);
  }
  P.hideTactics = () => { for (const a of P.arrows) a.visible = false; for (const r of P.rings) r.visible = false; };

  // ---------------- tabuleiro de xadrez no gramado com peças
  const chess = new THREE.Group();
  const sq = 0.55;
  const light = new THREE.MeshStandardMaterial({ color: 0xf1e3c6, roughness: 0.5 }), dark = new THREE.MeshStandardMaterial({ color: 0x5b3a22, roughness: 0.5 });
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const t = new THREE.Mesh(new THREE.BoxGeometry(sq, 0.08, sq), (i + j) % 2 ? dark : light); t.position.set((i - 3.5) * sq, 0.04, (j - 3.5) * sq); chess.add(t); }
  const rim = new THREE.Mesh(new THREE.BoxGeometry(sq * 8 + 0.3, 0.07, sq * 8 + 0.3), new THREE.MeshStandardMaterial({ color: 0x3a2414 })); rim.position.y = 0.03; chess.add(rim);
  const lathe = (pts, mat) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 32), mat);
  const pawnPts = [[0, 0], [0.2, 0], [0.2, 0.05], [0.15, 0.08], [0.09, 0.2], [0.07, 0.32], [0.12, 0.34], [0.07, 0.37], [0.11, 0.43], [0.11, 0.5], [0.06, 0.56], [0, 0.57]];
  const kingPts = [[0, 0], [0.24, 0], [0.24, 0.06], [0.17, 0.1], [0.11, 0.3], [0.09, 0.55], [0.16, 0.58], [0.1, 0.62], [0.15, 0.72], [0.13, 0.8], [0, 0.82]];
  const blue = new THREE.MeshStandardMaterial({ color: 0x1f4fbf, roughness: 0.35, metalness: 0.1 });
  const red = new THREE.MeshStandardMaterial({ color: 0xd4202c, roughness: 0.35, metalness: 0.1 });
  const place = (mesh, i, j, s = 1) => { mesh.position.set((i - 3.5) * sq, 0.08, (j - 3.5) * sq); mesh.scale.setScalar(s); chess.add(mesh); return mesh; };
  for (const [i, j] of [[1, 6], [2, 5], [4, 6], [5, 6], [6, 5]]) place(lathe(pawnPts, blue), i, j, 1.1);
  for (const [i, j] of [[1, 2], [3, 1], [5, 2], [6, 1]]) place(lathe(pawnPts, red), i, j, 1.1);
  const kB = place(lathe(kingPts, blue), 3, 7, 1.25); const cB = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.05), blue); cB.position.y = 0.88; kB.add(cB); const cB2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.05), blue); cB2.position.y = 0.9; kB.add(cB2);
  const kR = place(lathe(kingPts, red), 4, 0, 1.25); const cR = cB.clone(); cR.material = red; kR.add(cR); const cR2 = cB2.clone(); cR2.material = red; kR.add(cR2);
  chess.position.set(0, 0, 5); chess.visible = false; scene.add(chess); P.chess = chess; P.chessSq = sq;
  P.chessCell = (i, j) => new THREE.Vector3(chess.position.x + (i - 3.5) * sq, 0.08, chess.position.z + (j - 3.5) * sq);

  // ---------------- cones de treino
  P.cones = [];
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.5 });
  for (let i = 0; i < 8; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 20), coneMat); c.position.y = 0.19; c.visible = false; scene.add(c); P.cones.push(c); }
  P.showCones = (pts) => P.cones.forEach((c, i) => { c.visible = !!pts && i < pts.length; if (c.visible) c.position.set(pts[i].x, 0.19, pts[i].z); });

  // ---------------- malas (jogadores voltando de empréstimo)
  P.bags = [];
  const bagCols = [0x2b3a67, 0x7a1f2b, 0x3c5a3a];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.22), new THREE.MeshStandardMaterial({ color: bagCols[i], roughness: 0.6 })); body.position.y = 0.33; g.add(body);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.5, 0.03), new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.6 })); handle.position.set(0, 0.85, -0.06); g.add(handle);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.03), handle.material); bar.position.set(0, 1.1, -0.06); g.add(bar);
    for (const sx of [-0.15, 0.15]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), new THREE.MeshStandardMaterial({ color: 0x111111 })); w.rotation.z = Math.PI / 2; w.position.set(sx, 0.04, 0.08); g.add(w); }
    g.visible = false; scene.add(g); P.bags.push(g);
  }
  P.showBags = (list) => P.bags.forEach((b, i) => { b.visible = !!list && i < list.length; if (b.visible) { b.position.copy(list[i].pos); b.rotation.y = list[i].ry || 0; } });

  // ---------------- taça "orelhuda" prateada num pedestal
  {
    const g = new THREE.Group();
    const silver = new THREE.MeshStandardMaterial({ color: 0xdfe5ee, metalness: 0.35, roughness: 0.25, emissive: 0x3a3f48 });
    const cup = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.22, 0], [0.22, 0.05], [0.09, 0.12], [0.06, 0.35], [0.09, 0.42], [0.2, 0.5], [0.3, 0.68], [0.33, 0.85], [0.31, 0.87], [0.0, 0.87]].map(([x, y]) => new THREE.Vector2(x, y)), 48), silver);
    g.add(cup);
    for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 12, 32, Math.PI * 1.3), silver); h.position.set(sx * 0.36, 0.62, 0); h.rotation.z = sx > 0 ? -Math.PI * 0.55 : Math.PI * 1.55; h.scale.set(0.9, 1.5, 1); g.add(h); }
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 1.0, 32), new THREE.MeshStandardMaterial({ color: 0x15171f, roughness: 0.4 })); ped.position.y = -0.5; g.add(ped);
    g.scale.setScalar(1.15); g.position.set(-26, 1.15, -12); g.visible = false; scene.add(g); P.trophy = g;
  }

  // ---------------- calculadora gigante numa mesinha
  {
    const g = new THREE.Group();
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.75), new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.7 })); table.position.y = 0.78; g.add(table);
    for (const [x, z] of [[-0.48, -0.3], [0.48, -0.3], [-0.48, 0.3], [0.48, 0.3]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.78, 0.06), table.material); l.position.set(x, 0.39, z); g.add(l); }
    const kc = document.createElement('canvas'); kc.width = 512; kc.height = 768; const kg = kc.getContext('2d');
    kg.fillStyle = '#2b2f38'; kg.fillRect(0, 0, 512, 768);
    const keys = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', ',', '=', '+'];
    keys.forEach((k, i) => { const x = 40 + (i % 4) * 112, y = 300 + Math.floor(i / 4) * 112; kg.fillStyle = i % 4 === 3 ? '#ff8c1a' : '#e8e8e8'; kg.beginPath(); kg.roundRect(x, y, 92, 92, 16); kg.fill(); kg.fillStyle = '#111'; kg.font = 'bold 56px Arial'; kg.textAlign = 'center'; kg.textBaseline = 'middle'; kg.fillText(k, x + 46, y + 48); });
    const dc = document.createElement('canvas'); dc.width = 512; dc.height = 160; const dt = new THREE.CanvasTexture(dc); dt.colorSpace = THREE.SRGBColorSpace;
    const kt = new THREE.CanvasTexture(kc); kt.colorSpace = THREE.SRGBColorSpace;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.93), [0, 0, 0, 0, 0, 0].map((_, i) => new THREE.MeshStandardMaterial(i === 2 ? { map: kt, roughness: 0.5 } : { color: 0x2b2f38, roughness: 0.5 })));
    body.position.set(0, 0.84, 0); body.rotation.x = 0.0; g.add(body);
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.16), new THREE.MeshBasicMaterial({ map: dt })); disp.rotation.x = -Math.PI / 2; disp.position.set(0, 0.875, -0.3); g.add(disp);
    g.rotation.y = 0; g.visible = false; scene.add(g); P.calc = g;
    P.setCalc = (txt) => { if (P._ct === txt) return; P._ct = txt; dc.getContext('2d').fillStyle = '#b8d8a8'; const c = dc.getContext('2d'); c.fillRect(0, 0, 512, 160); c.fillStyle = '#1b2a14'; c.font = 'bold 96px monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(txt, 490, 84); dt.needsUpdate = true; };
  }

  // ================= CENÁRIOS NOVOS =================
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, c }; };

  // ---------- sala de coletiva (fica num "estúdio" fechado abaixo do campo)
  P.PRESS = new THREE.Vector3(0, -40, 0);
  {
    const g = new THREE.Group(); g.position.copy(P.PRESS);
    const dark = new THREE.MeshStandardMaterial({ color: 0x1a1d26, roughness: 0.9 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.1, 12), new THREE.MeshStandardMaterial({ color: 0x2b3a52, roughness: 1 })); floor.position.y = -0.05; g.add(floor);
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(14, 0.1, 12), dark); ceil.position.y = 4.6; g.add(ceil);
    for (const sx of [-7, 7]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.6, 12), dark); w.position.set(sx, 2.3, 0); g.add(w); }
    const back2 = new THREE.Mesh(new THREE.BoxGeometry(14, 4.6, 0.1), dark); back2.position.set(0, 2.3, 6); g.add(back2);
    const bd = tex(2048, 1152, () => {}); P._pressTex = bd;
    const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.06), new THREE.MeshBasicMaterial({ map: bd.t })); backdrop.material.color.setScalar(0.95); backdrop.position.set(0, 2.4, -2.3); g.add(backdrop);
    const wallB = new THREE.Mesh(new THREE.BoxGeometry(14, 4.6, 0.1), dark); wallB.position.set(0, 2.3, -2.4); g.add(wallB);
    const cloth = tex(1024, 256, () => {}); P._pressCloth = cloth;
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.07, 0.9), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.6 })); top.position.set(0, 0.78, -0.75); g.add(top);
    const skirt = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.76), new THREE.MeshBasicMaterial({ map: cloth.t })); skirt.position.set(0, 0.39, -0.299); g.add(skirt);
    const micCols = [0xd71920, 0x1f4fbf, 0xffc72c, 0x1db954];
    [-0.42, -0.14, 0.14, 0.42].forEach((x, i) => {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.5 })); stem.position.set(x, 0.98, -0.52); stem.rotation.x = -0.35; stem.rotation.z = -x * 0.5; g.add(stem);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 })); head.position.set(x - x * 0.1, 1.17, -0.45); g.add(head);
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.085), new THREE.MeshStandardMaterial({ color: micCols[i], roughness: 0.4 })); cube.position.set(x - x * 0.07, 1.08, -0.47); g.add(cube);
    });
    for (const x of [-1.2, 1.25]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 16), new THREE.MeshStandardMaterial({ color: 0x9fd6ff, transparent: true, opacity: 0.7, roughness: 0.1 })); b.position.set(x, 0.92, -0.85); g.add(b); }
    const lamp = new THREE.PointLight(0xfff1dd, 30, 12); lamp.position.set(0, 3.6, 2.5); g.add(lamp);
    g.visible = false; scene.add(g); P.press = g;
    P.setPress = (club, c1, c2, txt = 'COLETIVA') => {
      const key = club + c1 + c2 + txt; if (P._pk === key) return; P._pk = key;
      const x = bd.c.getContext('2d'); x.fillStyle = c1; x.fillRect(0, 0, 2048, 1152);
      x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let r = 0; r < 7; r++) for (let k = 0; k < 6; k++) {
        const cx = 170 + k * 340 + (r % 2) * 170, cy = 90 + r * 165; const alt = (r + k) % 2;
        x.fillStyle = alt ? c2 : 'rgba(255,255,255,0.9)';
        if (alt) { x.beginPath(); x.arc(cx, cy, 52, 0, 7); x.fill(); x.fillStyle = c1; x.font = '900 34px Nunito, Arial'; x.fillText(club.slice(0, 3), cx, cy + 2); }
        else { x.font = '900 40px Nunito, Arial'; x.fillText('FUTZUEIRA.ON', cx, cy); }
      }
      bd.t.needsUpdate = true;
      const y = cloth.c.getContext('2d'); y.fillStyle = c1; y.fillRect(0, 0, 1024, 256); y.fillStyle = c2; y.fillRect(0, 200, 1024, 56);
      y.fillStyle = '#fff'; y.font = '900 92px Nunito, Arial'; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillText(txt, 512, 108); cloth.t.needsUpdate = true;
    };
  }

  // ---------- alambrado (grade em losango) na frente da arquibancada
  {
    const ft = tex(512, 512, (g) => { g.clearRect(0, 0, 512, 512); g.strokeStyle = 'rgba(200,205,215,0.95)'; g.lineWidth = 5; for (let i = -512; i < 1024; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 512, 512); g.stroke(); g.beginPath(); g.moveTo(i, 512); g.lineTo(i + 512, 0); g.stroke(); } });
    ft.t.wrapS = ft.t.wrapT = THREE.RepeatWrapping; ft.t.repeat.set(14, 2.2);
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.4), new THREE.MeshBasicMaterial({ map: ft.t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }));
    fence.material.color.setScalar(0.8);
    const g = new THREE.Group(); g.add(fence);
    const post = new THREE.MeshStandardMaterial({ color: 0x8a8f99, metalness: 0.6, roughness: 0.4 });
    for (let z = -12; z <= 12; z += 3) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.5, 8), post); p.position.set(0, 0, z); p.rotation.x = 0; g.add(p); }
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 24, 8), post); rail.rotation.x = Math.PI / 2; rail.position.y = 1.7; g.add(rail);
    fence.rotation.y = Math.PI / 2;
    g.position.set(-41.6, 3.1, -8); g.visible = false; scene.add(g); P.fence = g;
  }
  // posição de um torcedor na arquibancada lateral (lado -x): fila (0..), deslocamento ao longo do campo
  P.standSpot = (row, z) => new THREE.Vector3(-43.0 - row * 1.6, 1.4 + (1.0 + row * 1.6) * 0.75 - 0.05, z);

  // ---------- banco de reservas (lado -x, virado para o campo)
  P.BENCH = new THREE.Vector3(-35.4, 0, -8);
  {
    const g = new THREE.Group(); g.position.copy(P.BENCH);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.3, 7.0), new THREE.MeshStandardMaterial({ color: 0x23324d, roughness: 0.8 })); wall.position.set(-1.0, 1.15, 0); g.add(wall);
    const glass = new THREE.MeshStandardMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.05, 7.0), glass); roof.position.set(0.0, 2.15, 0); roof.rotation.z = -0.18; g.add(roof);
    for (const sz of [-3.5, 3.5]) { const side = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.2, 0.04), glass); side.position.set(0, 1.1, sz); g.add(side); }
    const frameM = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.7, roughness: 0.3 });
    for (const sz of [-3.5, 3.5]) { const f = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.06), frameM); f.position.set(0, 2.15, sz); f.rotation.z = -0.18; g.add(f); }
    const seatM = new THREE.MeshStandardMaterial({ color: 0x1f4fbf, roughness: 0.5 });
    for (let i = 0; i < 9; i++) { const z = -3.0 + i * 0.75; const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.6), seatM); s.position.set(-0.55, 0.47, z); g.add(s); const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.6), seatM); b.position.set(-0.82, 0.8, z); g.add(b); }
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 6.8), new THREE.MeshStandardMaterial({ color: 0x333a48 })); leg.position.set(-0.55, 0.22, 0); g.add(leg);
    g.visible = false; scene.add(g); P.bench = g;
    P.benchSeat = (i) => P.BENCH.clone().add(new THREE.Vector3(-0.5, 0.17, -3.0 + i * 0.75));
  }

  // ---------- taça sem pedestal (para levar na mala / levantar) e estante de troféus
  const cupGeo = new THREE.LatheGeometry([[0, 0], [0.22, 0], [0.22, 0.05], [0.09, 0.12], [0.06, 0.35], [0.09, 0.42], [0.2, 0.5], [0.3, 0.68], [0.33, 0.85], [0.31, 0.87], [0.0, 0.87]].map(([x, y]) => new THREE.Vector2(x, y)), 40);
  const makeCup = (mat) => { const g = new THREE.Group(); g.add(new THREE.Mesh(cupGeo, mat)); for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 12, 32, Math.PI * 1.3), mat); h.position.set(sx * 0.36, 0.62, 0); h.rotation.z = sx > 0 ? -Math.PI * 0.55 : Math.PI * 1.55; h.scale.set(0.9, 1.5, 1); g.add(h); } return g; };
  P.goldCupMat = new THREE.MeshStandardMaterial({ color: 0xffc94a, metalness: 0.45, roughness: 0.25, emissive: 0x4a3200 });
  P.cup = makeCup(P.goldCupMat); P.cup.visible = false; scene.add(P.cup);
  {
    const g = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.6 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 0.06), new THREE.MeshStandardMaterial({ color: 0x0b6b3a, roughness: 0.8 })); back.position.set(0, 1.2, -0.25); g.add(back);
    for (const y of [0.05, 0.85, 1.65, 2.4]) { const sh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.5), wood); sh.position.set(0, y, 0); g.add(sh); }
    for (const x of [-1.3, 1.3]) { const sd = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.42, 0.5), wood); sd.position.set(x, 1.2, 0); g.add(sd); }
    const spots = [[-0.85, 0.08], [0, 0.08], [0.85, 0.08], [-0.6, 0.88], [0.25, 0.88]];
    for (const [x, y] of spots) { const c = makeCup(P.goldCupMat); c.scale.setScalar(0.72); c.position.set(x, y, 0); g.add(c); }
    const extra = makeCup(P.goldCupMat); extra.scale.setScalar(0.72); extra.position.set(0.95, 0.88, 0.1); extra.rotation.z = -0.35; g.add(extra); P.shelfExtra = extra;
    g.position.copy(P.PRESS).add(new THREE.Vector3(4.6, 0, -1.6)); g.visible = false; scene.add(g); P.shelf = g;
  }

  // ---------------- material da bola dourada ("gol de ouro")
  P.goldMat = new THREE.MeshStandardMaterial({ color: 0xffc53d, metalness: 0.85, roughness: 0.25, emissive: 0x6a4500, emissiveIntensity: 0.7 });
  return P;
}
