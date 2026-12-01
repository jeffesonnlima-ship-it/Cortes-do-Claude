// Cenário 3D: gramado, fios de grama, gol com rede deformável, estádio noturno, torcida animada, cidade, céu.
import * as THREE from 'three';
import { rng } from './util.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

export const G = -50;            // linha do gol
export const GOAL_W = 3.66, GOAL_H = 2.44;

function canvasTex(w, h, draw, srgb = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
}

export function buildWorld(scene, renderer, opts = {}) {
  const W = {}; const R = rng(7);
  scene.background = new THREE.Color(0x050914);
  scene.fog = new THREE.Fog(0x0b1430, 90, 420);

  // ---------- luzes
  scene.add(new THREE.HemisphereLight(0x9fb4ff, 0x1d3a1d, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(30, 60, 20); scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfd0ff, 0.9); fill.position.set(-40, 40, -60); scene.add(fill);

  // ---------- gramado (textura pintada: listras de corte + linhas)
  const PX = 80, PZ = 120; // metros cobertos pela textura (x: -40..40, z: -60..60)
  const pitchTex = canvasTex(4096, 4096, (g, w, h) => {
    const X = x => (x + 40) / PX * w, Z = z => (z + 60) / PZ * h;
    for (let z = -60; z < 60; z += 5.5) { g.fillStyle = (Math.round((z + 60) / 5.5) % 2) ? '#2f8a36' : '#3a9c40'; g.fillRect(0, Z(z), w, Z(z + 5.5) - Z(z) + 1); }
    for (let i = 0; i < 90000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(10,40,10,0.18)' : 'rgba(190,255,150,0.08)'; g.fillRect(R() * w, R() * h, 3 + R() * 5, 2 + R() * 3); }
    g.strokeStyle = 'rgba(245,248,240,0.95)'; g.lineWidth = 0.12 / PX * w * 1.1;
    const rect = (x0, z0, x1, z1) => { g.strokeRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0)); };
    const GL = G, GL2 = G + 105;
    rect(-34, GL, 34, GL2);
    g.beginPath(); g.moveTo(X(-34), Z(GL + 52.5)); g.lineTo(X(34), Z(GL + 52.5)); g.stroke();
    const ell = (cx, cz, r, a0 = 0, a1 = Math.PI * 2) => { g.beginPath(); g.ellipse(X(cx), Z(cz), r / PX * w, r / PZ * h, 0, a0, a1); g.stroke(); };
    ell(0, GL + 52.5, 9.15);
    for (const [gl, s] of [[GL, 1], [GL2, -1]]) {
      rect(-20.16, gl, 20.16, gl + s * 16.5); rect(-9.16, gl, 9.16, gl + s * 5.5);
      g.fillStyle = '#f5f8f0'; g.beginPath(); g.ellipse(X(0), Z(gl + s * 11), 0.18 / PX * w, 0.18 / PZ * h, 0, 0, 7); g.fill();
      g.save(); g.beginPath(); g.rect(0, s > 0 ? Z(gl + 16.5) : 0, w, s > 0 ? h : Z(gl - 16.5)); g.clip(); ell(0, gl + s * 11, 9.15); g.restore();
    }
  });
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(PX, PZ), new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.95 }));
  pitch.rotation.x = -Math.PI / 2; scene.add(pitch);
  // faixa externa (pista/grama escura) para o chão não acabar
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x1f5a24, roughness: 1 }));
  outer.rotation.x = -Math.PI / 2; outer.position.y = -0.02; scene.add(outer);

  // ---------- fios de grama 3D (instanciados) na área do lance
  {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.012, 0, 0, 0.012, 0, 0, 0.004, 0.5, 0.0, -0.004, 0.5, 0, 0, 1, 0.02], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]);
    geo.setAttribute('color', new THREE.Float32BufferAttribute([0.35, 0.5, 0.35, 0.35, 0.5, 0.35, 0.8, 0.95, 0.8, 0.8, 0.95, 0.8, 1.25, 1.3, 1.1], 3));
    geo.computeVertexNormals();
    const N = 110000;
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 });
    const im = new THREE.InstancedMesh(geo, mat, N);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const x = -17 + R() * 34, z = -54 + R() * 30;
      const hgt = 0.05 + R() * 0.07;
      e.set((R() - 0.5) * 0.5, R() * Math.PI * 2, (R() - 0.5) * 0.5); q.setFromEuler(e);
      m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, hgt, 1)); im.setMatrixAt(i, m);
      const stripe = (Math.round((z + 60) / 5.5) % 2) ? 0.9 : 1.05;
      col.setRGB(0.2 * stripe, (0.52 + R() * 0.12) * stripe, 0.2 * stripe); im.setColorAt(i, col);
    }
    scene.add(im);
  }

  // ---------- gol: traves + rede deformável
  const postMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x333333, roughness: 0.4 });
  const pr = 0.06;
  for (const x of [-GOAL_W, GOAL_W]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr, GOAL_H + pr, 16), postMat); p.position.set(x, (GOAL_H + pr) / 2, G); scene.add(p); }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr, GOAL_W * 2 + pr * 2, 16), postMat); bar.rotation.z = Math.PI / 2; bar.position.set(0, GOAL_H, G); scene.add(bar);
  // perfil da rede: travessão (G,2.44) -> topo de trás (G-1.6, 2.15) -> base de trás (G-2.0, 0)
  const prof = [[0, GOAL_H], [1.6, 2.15], [2.0, 0]];
  const profLen = [0, Math.hypot(1.6, 0.29), Math.hypot(1.6, 0.29) + Math.hypot(0.4, 2.15)];
  const profAt = (s) => { // s em metros ao longo do perfil
    if (s <= profLen[1]) { const t = s / profLen[1]; return [prof[0][0] + (prof[1][0] - prof[0][0]) * t, prof[0][1] + (prof[1][1] - prof[0][1]) * t]; }
    const t = Math.min(1, (s - profLen[1]) / (profLen[2] - profLen[1])); return [prof[1][0] + (prof[2][0] - prof[1][0]) * t, prof[1][1] + (prof[2][1] - prof[1][1]) * t];
  };
  const netPts = [], netBase = [], netIdx = [], bulgeable = [];
  const step = 0.13;
  // fundo + teto
  const nx = Math.round(GOAL_W * 2 / step), ns = Math.round(profLen[2] / step);
  const id0 = 0;
  for (let j = 0; j <= ns; j++) for (let i = 0; i <= nx; i++) {
    const [dz, y] = profAt(j / ns * profLen[2]); netBase.push(-GOAL_W + i / nx * GOAL_W * 2, y, G - dz); bulgeable.push(1);
  }
  const at = (i, j) => id0 + j * (nx + 1) + i;
  for (let j = 0; j <= ns; j++) for (let i = 0; i <= nx; i++) { if (i < nx) netIdx.push(at(i, j), at(i + 1, j)); if (j < ns) netIdx.push(at(i, j), at(i, j + 1)); }
  // laterais
  for (const sx of [-GOAL_W, GOAL_W]) {
    const base = netBase.length / 3; const nd = 16, nh = 19;
    for (let j = 0; j <= nh; j++) for (let i = 0; i <= nd; i++) {
      const dz = i / nd * 2.0; const top = dz <= 1.6 ? GOAL_H + (2.15 - GOAL_H) * dz / 1.6 : 2.15 * (2.0 - dz) / 0.4;
      netBase.push(sx, top * j / nh, G - dz); bulgeable.push(0);
    }
    for (let j = 0; j <= nh; j++) for (let i = 0; i <= nd; i++) { const a = base + j * (nd + 1) + i; if (i < nd) netIdx.push(a, a + 1); if (j < nh) netIdx.push(a, a + nd + 1); }
  }
  const netGeo = new THREE.BufferGeometry();
  const netPos = new Float32Array(netBase); netGeo.setAttribute('position', new THREE.BufferAttribute(netPos, 3)); netGeo.setIndex(netIdx);
  const net = new THREE.LineSegments(netGeo, new THREE.LineBasicMaterial({ color: 0xf2f2f2, transparent: true, opacity: 0.75 }));
  scene.add(net);
  // armação de trás
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xdddddd });
  for (const sx of [-GOAL_W, GOAL_W]) {
    const pts = [new THREE.Vector3(sx, GOAL_H, G), new THREE.Vector3(sx, 2.15, G - 1.6), new THREE.Vector3(sx, 0, G - 2.0)];
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1), 20, 0.025, 8), frameMat); scene.add(tube);
  }
  W.netBulge = (cx, cy, amp, sigma = 0.85) => {
    for (let i = 0; i < bulgeable.length; i++) {
      let x = netBase[i * 3], y = netBase[i * 3 + 1], z = netBase[i * 3 + 2];
      if (bulgeable[i] && amp !== 0) {
        const d2 = ((x - cx) ** 2 + (y - cy) ** 2) / (sigma * sigma); const k = amp * Math.exp(-d2);
        z -= k; y -= k * 0.15;
      }
      netPos[i * 3] = x; netPos[i * 3 + 1] = y; netPos[i * 3 + 2] = z;
    }
    netGeo.attributes.position.needsUpdate = true;
  };
  W.netBackZ = (y) => G - (y > 2.15 ? 1.6 * (GOAL_H - y) / 0.29 : 1.6 + 0.4 * (2.15 - y) / 2.15);

  // ---------- torcida (shader com pulos individuais)
  const PEOPLE_X = 18, PEOPLE_Y = 7;
  const crowdTex = canvasTex(1152, 588, (g, w, h) => {
    g.fillStyle = '#23262e'; g.fillRect(0, 0, w, h);
    const cw = w / PEOPLE_X, ch = h / PEOPLE_Y;
    const skins = ['#f1c7a0', '#e0ac7e', '#c68a5c', '#8d5a3b', '#5e3b26', '#f6d3b5'];
    const shirts = opts.shirts || ['#1f4fbf', '#1f4fbf', '#ffc72c', '#2a5fd6', '#ffffff', '#d4202c', '#d4202c', '#0a7a3a', '#ffc72c', '#fcd116', '#e8e8e8'];
    const hairs = ['#1a1a1a', '#3b2416', '#6b4423', '#d9b36c', '#111', '#555'];
    for (let r = 0; r < PEOPLE_Y; r++) for (let cI = 0; cI < PEOPLE_X; cI++) {
      const x0 = cI * cw, y0 = r * ch; const cx = x0 + cw / 2 + (R() - 0.5) * cw * 0.15;
      g.fillStyle = '#1b1d24'; g.fillRect(x0, y0 + ch * 0.82, cw, ch * 0.18); // degrau
      if (R() < 0.06) continue; // lugar vazio
      const sh = shirts[(R() * shirts.length) | 0];
      g.fillStyle = sh; g.strokeStyle = '#111'; g.lineWidth = 2.5;
      g.beginPath(); g.ellipse(cx, y0 + ch * 0.9, cw * 0.36, ch * 0.32, 0, Math.PI, 0); g.fill(); g.stroke();
      if (R() < 0.35) { g.lineWidth = 6; g.strokeStyle = sh; g.beginPath(); g.moveTo(cx - cw * 0.3, y0 + ch * 0.7); g.lineTo(cx - cw * 0.38, y0 + ch * 0.3); g.moveTo(cx + cw * 0.3, y0 + ch * 0.7); g.lineTo(cx + cw * 0.36, y0 + ch * 0.28); g.stroke(); }
      const hr = cw * 0.3; const hy = y0 + ch * 0.5;
      g.fillStyle = skins[(R() * skins.length) | 0]; g.beginPath(); g.arc(cx, hy, hr, 0, 7); g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#111'; g.stroke();
      g.save(); g.beginPath(); g.arc(cx, hy, hr, 0, 7); g.clip(); g.fillStyle = hairs[(R() * hairs.length) | 0]; g.fillRect(cx - hr, hy - hr, hr * 2, hr * (0.45 + R() * 0.3)); g.restore();
      g.beginPath(); g.arc(cx, hy, hr, 0, 7); g.stroke();
      g.fillStyle = '#111'; g.beginPath(); g.arc(cx - hr * 0.33, hy + 2, 2.6, 0, 7); g.arc(cx + hr * 0.33, hy + 2, 2.6, 0, 7); g.fill();
      if (R() < 0.3) { g.beginPath(); g.arc(cx, hy + hr * 0.45, 4, 0, 7); g.fill(); }
    }
  });
  crowdTex.wrapS = crowdTex.wrapT = THREE.RepeatWrapping;
  const crowdMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: crowdTex }, time: { value: 0 }, amp: { value: 0.2 }, cells: { value: new THREE.Vector2(PEOPLE_X, PEOPLE_Y) }, bright: { value: 1.0 } },
    vertexShader: `varying vec2 vUv; varying float vH; void main(){ vUv=uv; vH=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D map; uniform float time, amp, bright; uniform vec2 cells; varying vec2 vUv; varying float vH;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){ vec2 c=floor(vUv*cells); float r=h(c);
        float j=amp*max(0.,sin(time*(7.+5.*r)+r*40.))*0.22/cells.y;
        vec2 uv=vUv; uv.y-=j; vec4 col=texture2D(map,uv);
        float shadeY=mix(1.0,0.55,clamp(vH/22.,0.,1.));
        gl_FragColor=vec4(col.rgb*shadeY*bright*0.85,1.); }`,
  });
  W.crowdMat = crowdMat;
  const standMat = new THREE.MeshStandardMaterial({ color: 0x2b2f3a, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x151821, roughness: 0.7, metalness: 0.3 });
  const lightStripMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  lightStripMat.color.setScalar(2.5);
  // arquibancada que "olha" para +z local
  function stand(width, depth, y0, height, tileW = 11) {
    const grp = new THREE.Group();
    const L = Math.hypot(depth, height);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-width / 2, y0, 0, width / 2, y0, 0, width / 2, y0 + height, -depth, -width / 2, y0 + height, -depth], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, width / tileW, 0, width / tileW, L / (tileW * 0.51), 0, L / (tileW * 0.51)], 2));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    grp.add(new THREE.Mesh(geo, crowdMat));
    const wall = new THREE.Mesh(new THREE.BoxGeometry(width, y0, 0.4), standMat); wall.position.set(0, y0 / 2, 0.2); grp.add(wall);
    const back = new THREE.Mesh(new THREE.BoxGeometry(width, y0 + height + 4, 1), standMat); back.position.set(0, (y0 + height + 4) / 2, -depth - 0.5); grp.add(back);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 2, 0.8, depth * 0.75), roofMat); roof.position.set(0, y0 + height + 7, -depth * 0.62); grp.add(roof);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(width, 0.25, 0.3), lightStripMat); strip.position.set(0, y0 + height + 6.55, -depth * 0.25); grp.add(strip);
    return grp;
  }
  const s1 = stand(110, 28, 1.4, 21); s1.position.set(0, 0, G - 9); scene.add(s1);
  const s2 = stand(150, 28, 1.4, 21); s2.position.set(42, 0, 0); s2.rotation.y = -Math.PI / 2; scene.add(s2);
  const s3 = stand(150, 28, 1.4, 21); s3.position.set(-42, 0, 0); s3.rotation.y = Math.PI / 2; scene.add(s3);
  const s4 = stand(110, 28, 1.4, 21); s4.position.set(0, 0, G + 105 + 9); s4.rotation.y = Math.PI; scene.add(s4);

  // ---------- placas de publicidade (LED) — marcas fictícias
  const adTex = canvasTex(2048, 64, (g, w, h) => {
    const ads = [['FUTZUANDO', '#0a7a3a', '#ffd23f'], ['GOL DE PLACA', '#ff7a1a', '#ffffff'], ['FUTZUANDO', '#111', '#7dff7a'], ['BOLA NA REDE', '#0f5c2e', '#ffffff'], ['CHUTEIRA X', '#c4122f', '#fff']];
    const cw = w / 5; ads.forEach(([t, bg, fg], i) => { g.fillStyle = bg; g.fillRect(i * cw, 0, cw, h); g.fillStyle = fg; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, i * cw + cw / 2, h / 2 + 2); });
  });
  adTex.wrapS = THREE.RepeatWrapping;
  const adMat = new THREE.MeshBasicMaterial({ map: adTex }); adMat.color.setScalar(1.6);
  const adBoard = (len, rep) => { const t = adTex.clone(); t.repeat.set(rep, 1); t.needsUpdate = true; const m = adMat.clone(); m.map = t; return new THREE.Mesh(new THREE.BoxGeometry(len, 0.9, 0.15), m); };
  const ab1 = adBoard(70, 3); ab1.position.set(0, 0.45, G - 5); scene.add(ab1);
  const ab2 = adBoard(100, 4); ab2.position.set(37, 0.45, 0); ab2.rotation.y = -Math.PI / 2; scene.add(ab2);
  const ab3 = adBoard(100, 4); ab3.position.set(-37, 0.45, 0); ab3.rotation.y = Math.PI / 2; scene.add(ab3);

  // ---------- placar de LED
  const sbCanvas = document.createElement('canvas'); sbCanvas.width = 1024; sbCanvas.height = 320;
  const sbTex = new THREE.CanvasTexture(sbCanvas); sbTex.colorSpace = THREE.SRGBColorSpace;
  W.setBoard = (l1, l2 = '') => {
    const key = l1 + '|' + l2; if (W._score === key) return; W._score = key;
    const g = sbCanvas.getContext('2d'); g.fillStyle = '#05070c'; g.fillRect(0, 0, 1024, 320);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const fit = (txt, size, y, col) => { g.font = `bold ${size}px Arial`; const w = g.measureText(txt).width; const k = Math.min(1, 960 / w); g.save(); g.translate(512, y); g.scale(k, 1); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore(); };
    if (l2) { fit(l1, 92, 115, '#ffb43a'); fit(l2, 74, 235, '#7fe3ff'); } else fit(l1, 100, 165, '#ffb43a');
    g.fillStyle = 'rgba(5,7,12,0.55)'; for (let y = 0; y < 320; y += 6) g.fillRect(0, y, 1024, 2); for (let x = 0; x < 1024; x += 6) g.fillRect(x, 0, 2, 320);
    sbTex.needsUpdate = true;
  };
  W.setScore = (a, b) => W.setBoard(`LEÕES ${a} x ${b} FALCÕES`);
  W.setScore(0, 0);
  const sbMat = new THREE.MeshBasicMaterial({ map: sbTex }); sbMat.color.setScalar(2.2);
  const sb = new THREE.Mesh(new THREE.PlaneGeometry(22, 6.9), sbMat); sb.position.set(0, 33, G - 30); scene.add(sb); W.sbPos = sb.position.clone();
  const sbFrame = new THREE.Mesh(new THREE.BoxGeometry(23, 7.8, 0.8), roofMat); sbFrame.position.set(0, 33, G - 30.5); scene.add(sbFrame);

  // ---------- refletores
  const lampTex = canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#20242c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(18 + x * 31, 18 + y * 31, 11, 0, 7); g.fill(); } });
  const glowTex = canvasTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.15, 'rgba(220,235,255,0.6)'); gr.addColorStop(1, 'rgba(150,180,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
  const lampMat = new THREE.MeshBasicMaterial({ map: lampTex }); lampMat.color.setScalar(5);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3a3f4a, metalness: 0.5, roughness: 0.5 });
  for (const [x, z] of [[-55, G - 18], [55, G - 18], [-55, G + 110], [55, G + 110], [-62, G + 50], [62, G + 50]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.0, 46, 10), poleMat); pole.position.set(x, 23, z); scene.add(pole);
    const head = new THREE.Mesh(new THREE.PlaneGeometry(10, 6.2), lampMat); head.position.set(x, 48, z); head.lookAt(0, 0, G + 20); scene.add(head);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    glow.material.color.setScalar(1.6); glow.scale.set(34, 34, 1); glow.position.set(x, 48, z); scene.add(glow);
  }

  // ---------- cidade
  const winTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#141a28'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const lit = R() < 0.4; g.fillStyle = lit ? (R() < 0.7 ? '#ffd98a' : '#bfe3ff') : '#1d2638'; g.fillRect(6 + x * 32, 6 + y * 32, 20, 22); }
  });
  winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
  for (let i = 0; i < 140; i++) {
    const a = R() * Math.PI * 2, rad = 120 + R() * 170; const x = Math.cos(a) * rad, z = Math.sin(a) * rad * 1.15 + 5;
    const bw = 12 + R() * 22, bd = 12 + R() * 22, bh = 18 + R() * 75;
    const geo = new THREE.BoxGeometry(bw, bh, bd); const uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * bw / 14, uv.getY(k) * bh / 14);
    const m = new THREE.MeshStandardMaterial({ color: 0x2a3142, emissive: 0xffffff, emissiveIntensity: 0.9, emissiveMap: winTex, map: winTex, roughness: 0.8 });
    const b = new THREE.Mesh(geo, m); b.position.set(x, bh / 2, z); b.rotation.y = R() * 0.3; scene.add(b);
  }

  // ---------- céu + estrelas
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vP; void main(){ float y=clamp(vP.y,0.,1.); vec3 top=vec3(0.006,0.012,0.04); vec3 hor=vec3(0.05,0.08,0.2); vec3 c=mix(hor,top,pow(y,0.45)); gl_FragColor=vec4(c,1.);} `,
  }));
  scene.add(sky);
  {
    const p = []; for (let i = 0; i < 1500; i++) { const th = R() * Math.PI * 2, ph = 0.15 + R() * 1.3; p.push(Math.cos(th) * Math.cos(ph) * 800, Math.sin(ph) * 800, Math.sin(th) * Math.cos(ph) * 800); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false })));
  }

  // ---------- bandeiras na torcida (pano com onda)
  const flags = [];
  const flagCols = opts.flags || [['#1f4fbf', '#ffc72c'], ['#d4202c', '#0a7a3a'], ['#1f4fbf', '#ffc72c'], ['#d4202c', '#fcd116']];
  for (let i = 0; i < 18; i++) {
    const [c1, c2] = flagCols[i % 4];
    const t = canvasTex(128, 80, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; g.fillRect(0, h * 0.36, w, h * 0.28); });
    const geo = new THREE.PlaneGeometry(2.6, 1.6, 14, 6);
    const fm = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8 }));
    const back = i < 10; const along = (i % 10) / 9 - 0.5;
    if (back) { fm.position.set(along * 80, 4 + (i % 3) * 3.5, G - 9 - 2.5 - (i % 3) * 4.6); }
    else { const sx = i % 2 ? 1 : -1; fm.position.set(sx * (42 + 2.5 + (i % 3) * 4.6), 4 + (i % 3) * 3.5, G + 8 + (i - 10) * 7); fm.rotation.y = sx * Math.PI / 2; }
    fm.userData.base = geo.attributes.position.array.slice(); fm.userData.ph = i * 1.7;
    scene.add(fm); flags.push(fm);
  }
  W.flags = flags;

  // ---------- flashes de câmera na torcida
  const flashes = [];
  const flashMat = new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
  for (let i = 0; i < 70; i++) {
    const sp = new THREE.Sprite(flashMat); sp.scale.set(1.4, 1.4, 1);
    const side = R(); const d = 3 + R() * 22; const y = 1.4 + d / 28 * 21 + 0.8;
    if (side < 0.5) sp.position.set((R() - 0.5) * 100, y, G - 9 - d); else { const sx = R() < 0.5 ? 1 : -1; sp.position.set(sx * (42 + d), y, G + R() * 90); }
    sp.userData.seed = R() * 1000; scene.add(sp); flashes.push(sp);
  }
  W.flashes = flashes;

  // ---------- grade de "replay" (linhas de análise)
  {
    const v = [];
    for (let x = -14; x <= 14; x += 2) v.push(x, 0.03, G - 4, x, 0.03, G + 22);
    for (let z = G - 4; z <= G + 22; z += 2) v.push(-14, 0.03, z, 14, 0.03, z);
    for (let x = -14; x <= 14; x += 2) v.push(x, 0, G - 4, x, 14, G - 4);
    for (let y = 0; y <= 14; y += 2) v.push(-14, y, G - 4, 14, y, G - 4);
    for (const sx of [-14, 14]) { for (let z = G - 4; z <= G + 22; z += 2) v.push(sx, 0, z, sx, 14, z); for (let y = 0; y <= 14; y += 2) v.push(sx, y, G - 4, sx, y, G + 22); }
    const g = new LineSegmentsGeometry(); g.setPositions(v);
    const lm = new LineMaterial({ color: 0xffffff, linewidth: 2.2, transparent: true, opacity: 0.7, fog: false, worldUnits: false });
    lm.resolution.set(renderer.domElement.width, renderer.domElement.height);
    const grid = new LineSegments2(g, lm);
    grid.visible = false; scene.add(grid); W.grid = grid;
  }

  // ---------- confete
  {
    const N = 900; const geo = new THREE.PlaneGeometry(0.07, 0.045);
    const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N);
    const cols = ['#ff7a1a', '#ffffff', '#ffd23f', '#ff7a1a', '#1d3d7a'].map(c => new THREE.Color(c));
    const data = [];
    for (let i = 0; i < N; i++) { im.setColorAt(i, cols[i % cols.length]); data.push({ x: (R() - 0.5) * 9, y: 3 + R() * 6, z: (R() - 0.5) * 9, vy: 0.5 + R() * 0.9, ph: R() * 10, sp: 2 + R() * 4, ax: R(), ay: R() }); }
    im.visible = false; scene.add(im);
    W.setConfettiColors = (arr) => { const cs = arr.map(c => new THREE.Color(c)); for (let i = 0; i < N; i++) im.setColorAt(i, cs[i % cs.length]); im.instanceColor.needsUpdate = true; };
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    W.confetti = (center, t) => {
      im.visible = t > 0;
      if (t <= 0) return;
      for (let i = 0; i < N; i++) {
        const d = data[i];
        p.set(center.x + d.x + Math.sin(t * 1.3 + d.ph) * 0.35, center.y + d.y - d.vy * t, center.z + d.z + Math.cos(t * 1.1 + d.ph) * 0.35);
        e.set(t * d.sp * d.ax + d.ph, t * d.sp + d.ph, t * d.sp * d.ay); q.setFromEuler(e);
        m.compose(p, q, s); im.setMatrixAt(i, m);
      }
      im.instanceMatrix.needsUpdate = true;
    };
  }

  // ---------- atualização por quadro
  W.update = (time, excite) => {
    crowdMat.uniforms.time.value = time;
    crowdMat.uniforms.amp.value = 0.25 + excite * 0.9;
    for (const fm of flags) {
      const a = fm.geometry.attributes.position, b = fm.userData.base;
      for (let i = 0; i < a.count; i++) {
        const x = b[i * 3], y = b[i * 3 + 1]; const u = (x + 1.3) / 2.6;
        a.setZ(i, Math.sin(x * 2.4 - time * (5 + excite * 4) + fm.userData.ph) * 0.22 * u + Math.sin(y * 3 + time * 3) * 0.05 * u);
        a.setY(i, y + Math.sin(time * (2 + excite * 3) + fm.userData.ph) * 0.25 * (1 - Math.abs(y)));
      }
      a.needsUpdate = true; fm.geometry.computeVertexNormals();
    }
    for (const sp of flashes) {
      const k = Math.floor(time * 12 + sp.userData.seed); const r = Math.sin(k * 91.7 + sp.userData.seed) * 43758.5; const fr = r - Math.floor(r);
      sp.visible = fr < 0.035 + excite * 0.08;
    }
  };
  return W;
}

// ---------- textura da bola (gomos pretos/brancos por Voronoi do icosaedro truncado)
export function ballTexture() {
  const w = 1024, h = 512; const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); const img = g.createImageData(w, h);
  const ico = new THREE.IcosahedronGeometry(1, 0); const P = ico.attributes.position;
  const verts = []; for (let i = 0; i < P.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(P, i).normalize(); if (!verts.some(u => u.distanceTo(v) < 1e-3)) verts.push(v); }
  const faces = []; for (let i = 0; i < P.count; i += 3) { const v = new THREE.Vector3().fromBufferAttribute(P, i).add(new THREE.Vector3().fromBufferAttribute(P, i + 1)).add(new THREE.Vector3().fromBufferAttribute(P, i + 2)).normalize(); faces.push(v); }
  const centers = [...verts.map(v => [v, 1]), ...faces.map(v => [v, 0])];
  for (let y = 0; y < h; y++) {
    const th = (y + 0.5) / h * Math.PI; const st = Math.sin(th), ct = Math.cos(th);
    for (let x = 0; x < w; x++) {
      const ph = (x + 0.5) / w * Math.PI * 2; const dx = st * Math.cos(ph), dy = ct, dz = st * Math.sin(ph);
      let b1 = -9, b2 = -9, pent = 0;
      for (const [c, isP] of centers) { const d = c.x * dx + c.y * dy + c.z * dz - (isP ? 0.035 : 0); if (d > b1) { b2 = b1; b1 = d; pent = isP; } else if (d > b2) b2 = d; }
      let col = pent ? 22 : 245; if (b1 - b2 < 0.012) col = pent ? 60 : 150;
      const k = (y * w + x) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = col; img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
