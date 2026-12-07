// Renderizador do filme: cena 3D + pós-processamento + camada 2D (legendas, marca d'água, cartão final).
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { buildWorld, ballTexture } from './world.js';
import { buildProps } from './props.js';
import { Character, BASE_POSE } from './character.js';
const FILM = new URLSearchParams(location.search).get('film') || 'barbados';
const { filmState, CAST, CONFIG } = await import(`./films/${FILM}.js`);
const EC = CONFIG.endcard; const BR = CONFIG.brand || { name: 'FUTZUANDO', handle: '@futzuando' };
import { ballAt, BALL_R } from './lance.js';
import { clamp, seg, smooth, easeOut } from './util.js';

const q = new URLSearchParams(location.search);
const W = +q.get('w') || 1080, H = +q.get('h') || 1920;
const S = W / 1080; // escala da camada 2D
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); document.body.appendChild(renderer.domElement);
const out = document.createElement('canvas'); out.id = 'out'; out.width = W; out.height = H; document.body.appendChild(out);
const ox = out.getContext('2d');

// fontes (Nunito 900 para legendas, Fredoka 700 para títulos)
for (const [fam, file, wt] of [['Nunito', '/node_modules/@fontsource/nunito/files/nunito-latin-900-normal.woff2', 900], ['Fredoka', '/node_modules/@fontsource/fredoka/files/fredoka-latin-700-normal.woff2', 700]]) {
  const f = new FontFace(fam, `url(${file})`, { weight: String(wt) }); await f.load(); document.fonts.add(f);
}
const captions = await (await fetch(CONFIG.captions)).json();

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 1500);
const world = buildWorld(scene, renderer, CONFIG.world);
const P = buildProps(scene);
const arrowMeshes = [P.addArrow(0xff3b3b), P.addArrow(0xff3b3b)];
world.setConfettiColors(CONFIG.confetti);

const pool = {};
for (const [id, c] of Object.entries(CAST)) { const ch = new Character({ size: c.size, kit: c.kit }); ch.group.visible = false; scene.add(ch.group); pool[id] = ch; }

const ballMat = new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.45 });
const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 48, 32), ballMat); scene.add(ball);
const P0 = Object.values(pool)[0]; const ballShadow = P0.shadow.clone(); ballShadow.material = P0.shadow.material.clone(); scene.add(ballShadow);
const goldGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,220,120,1)'); gr.addColorStop(1, 'rgba(255,180,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
goldGlow.scale.set(0.9, 0.9, 1); scene.add(goldGlow);
const trail = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(ball.geometry, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22 * (1 - i / 10), depthWrite: false })); m.visible = false; scene.add(m); trail.push(m); }

// ---- pipeline (igual ao lance de teste)
const rtScene = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(W, H) });
const rtDof = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const dof = new FullScreenQuad(new THREE.ShaderMaterial({
  uniforms: { tColor: { value: rtScene.texture }, tDepth: { value: rtScene.depthTexture }, focus: { value: 5 }, aperture: { value: 0.006 }, maxblur: { value: 0.0065 }, near: { value: camera.near }, far: { value: camera.far }, aspect: { value: H / W } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `#include <packing>
    uniform sampler2D tColor, tDepth; uniform float focus, aperture, maxblur, near, far, aspect; varying vec2 vUv;
    float zAt(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tDepth,uv).x, near, far); }
    float coc(float z){ return clamp(abs(z-focus)/max(z,0.01)*aperture, 0., maxblur); }
    void main(){
      float z=zAt(vUv); float c=coc(z);
      vec3 acc=texture2D(tColor,vUv).rgb; float wsum=1.;
      if(c>0.0004){
        for(int i=1;i<40;i++){
          float fi=float(i); float r=sqrt(fi/40.); float a=fi*2.39996;
          vec2 uv=vUv+vec2(cos(a),sin(a)/aspect)*r*c;
          float zs=zAt(uv); float cs=coc(zs);
          float w = zs<z ? smoothstep(0., c*0.5, cs) : 1.0;
          acc+=texture2D(tColor,uv).rgb*w; wsum+=w;
        }
      }
      gl_FragColor=vec4(acc/wsum,1.);
    }`,
}));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.45, 0.4, 1.0);
const finalQ = new FullScreenQuad(new THREE.ShaderMaterial({
  uniforms: { tColor: { value: rtDof.texture }, replay: { value: 0 }, flash: { value: 0 }, time: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `uniform sampler2D tColor; uniform float replay, flash, time; varying vec2 vUv;
    vec3 aces(vec3 x){ x*=0.9; const float a=2.51,b=0.03,c=2.43,d=0.59,e=0.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.,1.); }
    vec3 toSRGB(vec3 c){ return mix(c*12.92, 1.055*pow(c,vec3(1./2.4))-0.055, step(0.0031308,c)); }
    float rnd(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+time*13.1)*43758.5453); }
    void main(){
      vec3 c=texture2D(tColor,vUv).rgb; c=aces(c); c=toSRGB(c);
      float l=dot(c,vec3(0.299,0.587,0.114)); c=mix(vec3(l),c,1.12); c=(c-0.5)*1.06+0.5;
      c=mix(c, mix(vec3(l),c,0.55)*vec3(0.9,1.0,1.12)+0.02, replay);
      vec2 d=vUv-0.5; d.x*=0.75; c*=1.0-0.55*smoothstep(0.25,0.75,length(d));
      c+=(rnd(vUv*1000.)-0.5)*0.025; c=mix(c, vec3(1.), flash);
      gl_FragColor=vec4(clamp(c,0.,1.),1.);
    }`,
}));

// ---------------- camada 2D
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function outlined(g, txt, x, y, size, fill = '#fff', stroke = '#111', sw = 0.2, font = 'Nunito', wt = 900) {
  g.font = `${wt} ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y);
}
function drawCaption(t, yFrac = 0.575) {
  const c = captions.find(c => t >= c.s && t < c.e); if (!c) return;
  const k = easeOut(seg(t, c.s, c.s + 0.12)); const sc = 0.82 + 0.18 * k;
  ox.save(); ox.translate(W / 2, H * yFrac); ox.scale(sc, sc); ox.globalAlpha = Math.min(1, k * 1.5);
  ox.shadowColor = 'rgba(0,0,0,0.55)'; ox.shadowBlur = 14 * S; ox.shadowOffsetY = 5 * S;
  let size = 82 * S; ox.font = `900 ${size}px Nunito`; const w = ox.measureText(c.t).width; if (w > W * 0.86) size *= W * 0.86 / w;
  outlined(ox, c.t, 0, 0, size, '#ffffff', '#111', 0.22);
  ox.restore();
}
function watermark() {
  ox.save(); ox.globalAlpha = 0.6; ox.font = `900 ${26 * S}px Nunito`; ox.textAlign = 'center'; ox.fillStyle = '#fff'; ox.shadowColor = 'rgba(0,0,0,0.6)'; ox.shadowBlur = 6 * S;
  ox.fillText(BR.handle, W / 2, H * 0.205); ox.fillText(BR.handle, W / 2, H * 0.86); ox.restore();
}

// mascote do canal (boneco próprio com a camisa da Futzuando)
const mascot = new Character({ size: 1024, kit: { shirt: '#ffd23f', shorts: '#0a7a3a', socks: '#ffd23f', sockStripe: '#0a7a3a', cuff: '#0a7a3a', crest: '#0a7a3a', crest2: '#ffd23f', skin: '#c98c5f', hair: '#1a1a1a', hairStyle: 'curly' } });
function fitSize(txt, size) { ox.font = `700 ${size}px Fredoka`; return size * Math.min(1, 800 * S / ox.measureText(txt).width); }
function drawEndcard(te, t) {
  const k = easeOut(seg(te, 0, 0.3));
  ox.save(); ox.globalAlpha = k; ox.translate(W / 2, H / 2); ox.scale(1.12 - 0.12 * k, 1.12 - 0.12 * k); ox.translate(-W / 2, -H / 2);
  // fundo: raios verdes girando
  const gr = ox.createRadialGradient(W / 2, H * 0.48, 50, W / 2, H * 0.48, H * 0.75); gr.addColorStop(0, '#20c35c'); gr.addColorStop(1, '#06612b');
  ox.fillStyle = gr; ox.fillRect(0, 0, W, H);
  ox.save(); ox.translate(W / 2, H * 0.48); ox.rotate(t * 0.15); ox.fillStyle = 'rgba(255,255,255,0.07)';
  for (let i = 0; i < 18; i++) { ox.rotate(Math.PI * 2 / 18); ox.beginPath(); ox.moveTo(0, 0); ox.lineTo(H, -90 * S); ox.lineTo(H, 90 * S); ox.fill(); }
  ox.restore();
  ox.fillStyle = 'rgba(0,0,0,0.06)'; for (let y = 0; y < H; y += 22 * S) for (let x = (y / 22) % 2 ? 11 * S : 0; x < W; x += 22 * S) { ox.beginPath(); ox.arc(x, y, 3 * S, 0, 7); ox.fill(); }
  // placa pendurada com a pergunta
  const drop = te < 0.25 ? 0 : Math.min(1, easeOut(seg(te, 0.25, 0.65)));
  const bounce = Math.sin(seg(te, 0.65, 1.2) * Math.PI * 3) * 14 * S * (1 - seg(te, 0.65, 1.2));
  const py = -300 * S + drop * (300 * S + 230 * S) + bounce;
  ox.strokeStyle = '#2a2a2a'; ox.lineWidth = 6 * S; ox.beginPath(); ox.moveTo(W * 0.3, 0); ox.lineTo(W * 0.3, py); ox.moveTo(W * 0.7, 0); ox.lineTo(W * 0.7, py); ox.stroke();
  ox.save(); ox.translate(W / 2, py + 120 * S); ox.rotate(Math.sin(te * 2.2) * 0.012);
  ox.shadowColor = 'rgba(0,0,0,0.4)'; ox.shadowBlur = 25 * S; ox.shadowOffsetY = 10 * S;
  rrect(ox, -440 * S, -125 * S, 880 * S, 250 * S, 34 * S); ox.fillStyle = '#132a54'; ox.fill(); ox.shadowColor = 'transparent';
  ox.lineWidth = 12 * S; ox.strokeStyle = '#ffd23f'; ox.stroke();
  outlined(ox, EC.q1, 0, -42 * S, fitSize(EC.q1, 92 * S), '#ffffff', '#0b1a33', 0.12, 'Fredoka', 700);
  outlined(ox, EC.q2, 0, 58 * S, fitSize(EC.q2, 104 * S), '#ffd23f', '#0b1a33', 0.12, 'Fredoka', 700);
  ox.restore();
  // mascote acenando
  const wave = Math.sin(t * 9) * 0.35;
  const mp = { ...BASE_POSE, legL: { a: -0.12, k: 0.06 }, legR: { a: 0.12, k: 0.06 }, armL: { a: 0.35, e: 0.25 }, armR: { a: 2.55 + wave, e: 0.35 }, eyes: (te % 2.6) > 2.45 ? 'closed' : (te > EC.happy ? 'happy' : 'dot'), mouth: te > EC.happy ? 'grin' : 'smile', look: 0.15, blush: 0.6 };
  mascot.facing = 1; mascot.draw(mp);
  const ms = 1500 * S, my = H * 0.555 + Math.sin(te * 3) * 6 * S;
  ox.drawImage(mascot.canvas, W / 2 - ms / 2, my - ms / 2, ms, ms);
  // balão "COMENTA AÍ"
  const B0 = EC.balloon; const bp = te < B0 ? 0 : easeOut(seg(te, B0, B0 + 0.25)) * (1 + 0.12 * Math.sin(seg(te, B0, B0 + 0.5) * Math.PI));
  if (bp > 0) {
    ox.save(); ox.translate(W * 0.78, H * 0.36); ox.scale(bp, bp); ox.rotate(0.08);
    rrect(ox, -170 * S, -80 * S, 340 * S, 150 * S, 40 * S); ox.fillStyle = '#fff'; ox.fill(); ox.lineWidth = 8 * S; ox.strokeStyle = '#111'; ox.stroke();
    ox.beginPath(); ox.moveTo(-90 * S, 66 * S); ox.lineTo(-150 * S, 130 * S); ox.lineTo(-30 * S, 66 * S); ox.fillStyle = '#fff'; ox.fill(); ox.stroke();
    ox.fillStyle = '#fff'; ox.fillRect(-86 * S, 58 * S, 54 * S, 14 * S);
    outlined(ox, EC.b1 || 'COMENTA', 0, -24 * S, 56 * S, '#e0242f', '#fff', 0.0, 'Fredoka', 700);
    outlined(ox, EC.b2 || 'AÍ!', 0, 34 * S, 50 * S, '#111', '#fff', 0.0, 'Fredoka', 700);
    ox.restore();
  }
  // botão SEGUIR -> SEGUINDO
  const F0 = EC.finger; const btIn = easeOut(seg(te, F0 - 1.4, F0 - 1.1)); const tapped = te > F0 + 0.7;
  ox.save(); ox.translate(W / 2, H * 0.815); const press = te > F0 + 0.55 && te < F0 + 0.75 ? 0.92 : 1; ox.scale(btIn * press, btIn * press);
  ox.shadowColor = 'rgba(0,0,0,0.35)'; ox.shadowBlur = 18 * S; ox.shadowOffsetY = 8 * S;
  rrect(ox, -250 * S, -62 * S, 500 * S, 124 * S, 62 * S); ox.fillStyle = tapped ? '#1db954' : '#e0242f'; ox.fill(); ox.shadowColor = 'transparent';
  ox.lineWidth = 8 * S; ox.strokeStyle = '#fff'; ox.stroke();
  outlined(ox, tapped ? 'SEGUINDO ✓' : 'SEGUIR', 0, 4 * S, 64 * S, '#fff', '#111', 0.0, 'Fredoka', 700);
  ox.restore();
  // dedo tocando
  if (te > F0 && te < F0 + 1.4) {
    const fk = easeOut(seg(te, F0, F0 + 0.55)); const fx = W / 2 + 60 * S + (1 - fk) * 260 * S, fy = H * 0.815 + 40 * S + (1 - fk) * 320 * S;
    ox.save(); ox.translate(fx, fy); ox.rotate(-0.35); ox.fillStyle = '#f0c49b'; ox.strokeStyle = '#111'; ox.lineWidth = 7 * S;
    rrect(ox, -34 * S, 0, 68 * S, 260 * S, 34 * S); ox.fill(); ox.stroke(); ox.beginPath(); ox.ellipse(0, 26 * S, 20 * S, 14 * S, 0, 0, 7); ox.fillStyle = '#ffe3cc'; ox.fill(); ox.restore();
    if (te > F0 + 0.65 && te < F0 + 1.1) { const rk = seg(te, F0 + 0.65, F0 + 1.1); ox.save(); ox.globalAlpha = 1 - rk; ox.strokeStyle = '#fff'; ox.lineWidth = 6 * S; ox.beginPath(); ox.arc(W / 2 + 60 * S, H * 0.815 + 40 * S, 40 * S + rk * 90 * S, 0, 7); ox.stroke(); ox.restore(); }
  }
  // faixa de baixo com o nome do canal
  ox.fillStyle = '#0b1a33'; ox.fillRect(0, H * 0.885, W, H * 0.07);
  ox.fillStyle = '#ffd23f'; ox.fillRect(0, H * 0.885, W, 6 * S);
  { ox.font = `700 ${64 * S}px Fredoka`; const k = Math.min(1, 560 * S / ox.measureText(BR.name).width); outlined(ox, BR.name, W / 2 - 120 * S, H * 0.918, 64 * S * k, '#ffffff', '#111', 0.0, 'Fredoka', 700); }
  ox.font = `900 ${30 * S}px Nunito`; ox.fillStyle = '#ffd23f'; ox.textAlign = 'center'; ox.fillText(BR.handle, W / 2 + 250 * S, H * 0.92);
  ox.restore();
}

window.renderFrame = (t) => {
  const s = filmState(t, P);
  camera.position.copy(s.cam.pos); camera.up.set(0, 1, 0); camera.lookAt(s.cam.look);
  camera.rotateZ(s.cam.roll || 0); camera.fov = s.cam.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  for (const ch of Object.values(pool)) ch.group.visible = false;
  for (const a of s.actors) { const ch = pool[a.id]; if (camera.position.distanceTo(a.root.clone().setY(a.root.y + 0.9)) < 1.4 * ((a.pose && a.pose.scale) || 1)) continue; ch.group.visible = true; ch.place(a.root, camera, a.pose, a.dir); }
  ball.visible = ballShadow.visible = !!s.ball.visible; goldGlow.visible = false;
  if (s.ball.visible) {
    ball.position.copy(s.ball.pos); ball.quaternion.copy(s.ball.spin);
    ballShadow.position.set(s.ball.pos.x, 0.031, s.ball.pos.z); const bh = s.ball.pos.y; const bs = 0.5 / (1 + bh * 0.6); ballShadow.scale.set(bs, bs, 1); ballShadow.material.opacity = 0.8 / (1 + bh);
    ball.material = s.gold ? P.goldMat : ballMat;
    if (s.gold) { goldGlow.visible = true; goldGlow.position.copy(s.ball.pos); goldGlow.material.opacity = 0.75 + 0.25 * Math.sin(t * 20); }
  }
  for (let i = 0; i < trail.length; i++) {
    const t2 = (s.tau || 0) - (i + 1) * 0.014;
    trail[i].visible = !!s.replay && s.ball.trailOK && t2 > 3.62 && s.ball.pos.distanceTo(camera.position) > 4.0;
    if (trail[i].visible) { trail[i].position.copy(s.ballFn ? s.ballFn(t2) : ballAt(t2, null).pos); trail[i].scale.setScalar(0.9 - i * 0.05); }
  }
  world.netBulge(s.netAt ? s.netAt.x : -2.95, s.netAt ? s.netAt.y : 1.9, s.net || 0);
  if (s.board) world.setBoard(s.board[0], s.board[1] || '');
  world.grid.visible = !!s.replay;
  world.confetti(V0, -1);
  if (s.confettiT !== undefined) world.confetti(s.confettiAt || new THREE.Vector3(11.5, 0, -44.5), s.confettiT);
  if (s.confettiColors && s.confettiColors.join() !== window._cc) { world.setConfettiColors(s.confettiColors); window._cc = s.confettiColors.join(); }
  world.update(t, s.excite || 0);
  P.board.visible = !!s.chalk; if (s.chalk) P.setBoard(s.chalk.lines, s.chalk.prog);
  P.chess.visible = !!s.chess; P.showCones(s.cones); P.showBags(s.bags); P.trophy.visible = !!s.trophy; P.press.visible = !!s.press; if (s.press) P.setPress(...s.press); P.fence.visible = !!s.fence; P.cup.visible = !!s.cup; if (s.cup) { P.cup.position.copy(s.cup.pos); P.cup.scale.setScalar(s.cup.scale || 1); P.cup.rotation.set(0, s.cup.ry || 0, s.cup.rz || 0); } P.shelf.visible = !!s.shelf; if (s.shelf) P.shelfExtra.rotation.z = s.shelf.tilt || -0.35; P.bench.visible = !!s.bench; P.calc.visible = !!s.calc; if (s.calc) { P.calc.position.copy(s.calc.pos); P.setCalc(s.calc.text); } if (s.trophy) P.trophy.position.copy(s.trophy);
  P.hideTactics();
  if (s.tactics) {
    s.tactics.arrows.forEach((a, i) => P.setArrow(arrowMeshes[i], a.from[0], a.from[1], a.to[0], a.to[1], a.w, a.p));
    s.tactics.rings.forEach((r, i) => { const m = P.rings[i]; m.visible = r.r > 0.05; m.position.set(r.x, 0.07, r.z); m.scale.setScalar(r.r); });
  }
  dof.material.uniforms.focus.value = camera.position.distanceTo(s.focusPt);
  dof.material.uniforms.aperture.value = s.aperture !== undefined ? s.aperture : 0.0075;
  renderer.setRenderTarget(rtScene); renderer.clear(); renderer.render(scene, camera);
  renderer.setRenderTarget(rtDof); dof.render(renderer);
  bloom.render(renderer, null, rtDof, 0, false);
  renderer.setRenderTarget(null);
  finalQ.material.uniforms.replay.value = s.replay ? 1 : 0;
  finalQ.material.uniforms.flash.value = Math.max(s.flash || 0, s.boardFlash ? 0.35 * s.boardFlash : 0);
  finalQ.material.uniforms.time.value = t;
  finalQ.render(renderer);
  // camada 2D
  ox.setTransform(1, 0, 0, 1, 0, 0); ox.globalAlpha = 1;
  ox.drawImage(renderer.domElement, 0, 0);
  if (s.endcard !== undefined) { drawEndcard(s.endcard, t); drawCaption(t, 0.728); }
  else { watermark(); drawCaption(t); }
  return { tau: s.tau || 0, shot: 'plano ' + s.shotIndex };
};
const V0 = new THREE.Vector3();
window.READY = true;
