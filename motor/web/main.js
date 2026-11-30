import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { buildWorld, ballTexture } from './world.js';
import { Character } from './character.js';
import { frameState, BALL_R, netPushAmp, netHitPoint } from './lance.js';

const q = new URLSearchParams(location.search);
const W = +q.get('w') || 1080, H = +q.get('h') || 1920;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 1500);
const world = buildWorld(scene, renderer);

// ---- jogadores
const striker = new Character({ size: 2048, kit: { shirt: '#ff7a1a', shorts: '#16264f', socks: '#ff7a1a', sockStripe: '#16264f', cuff: '#16264f', crest: '#ffffff', crest2: '#16264f', skin: '#c98c5f', hair: '#1a1a1a', hairStyle: 'curly' } });
const keeper = new Character({ size: 1536, kit: { shirt: '#9fe03a', shorts: '#1b1b1b', socks: '#9fe03a', sockStripe: '#1b1b1b', cuff: '#1b1b1b', crest: '#1b1b1b', crest2: '#9fe03a', skin: '#f0c49b', hair: '#4a2e17', hairStyle: 'short', gloves: '#ffffff' } });
const defender = new Character({ size: 1024, kit: { shirt: '#6ec6ff', stripe: '#ffffff', shorts: '#ffffff', socks: '#6ec6ff', sockStripe: '#ffffff', crest: '#0b2a4a', crest2: '#6ec6ff', skin: '#8d5a3b', hair: '#111', hairStyle: 'short' } });
for (const c of [striker, keeper, defender]) scene.add(c.group);

// ---- bola + rastro
const ballMat = new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.45 });
const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 48, 32), ballMat); scene.add(ball);
const ballShadow = striker.shadow.clone(); ballShadow.material = striker.shadow.material.clone(); scene.add(ballShadow);
const trail = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(ball.geometry, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22 * (1 - i / 10), depthWrite: false })); m.visible = false; scene.add(m); trail.push(m); }

// ---- pós-processamento: cena -> profundidade de campo -> bloom -> grade de cor final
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
          vec2 o=vec2(cos(a),sin(a)*1.0/aspect)*r*c; o.y*=1.0; o.x*=1.0;
          vec2 uv=vUv+vec2(o.x, o.y);
          float zs=zAt(uv); float cs=coc(zs);
          float w = zs<z ? smoothstep(0., c*0.5, cs) : 1.0; // evita "vazar" o fundo borrado por cima do que está em foco
          acc+=texture2D(tColor,uv).rgb*w; wsum+=w;
        }
      }
      gl_FragColor=vec4(acc/wsum,1.);
    }`,
}));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.45, 0.4, 1.0);
const finalQ = new FullScreenQuad(new THREE.ShaderMaterial({
  uniforms: { tColor: { value: rtDof.texture }, replay: { value: 0 }, flash: { value: 0 }, exposure: { value: 1.0 }, time: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `uniform sampler2D tColor; uniform float replay, flash, exposure, time; varying vec2 vUv;
    vec3 aces(vec3 x){ x*=exposure*0.9; const float a=2.51,b=0.03,c=2.43,d=0.59,e=0.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.,1.); }
    vec3 toSRGB(vec3 c){ return mix(c*12.92, 1.055*pow(c,vec3(1./2.4))-0.055, step(0.0031308,c)); }
    float rnd(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+time*13.1)*43758.5453); }
    void main(){
      vec3 c=texture2D(tColor,vUv).rgb;
      c=aces(c); c=toSRGB(c);
      // leve contraste/saturação "cinema"
      float l=dot(c,vec3(0.299,0.587,0.114)); c=mix(vec3(l),c,1.12); c=(c-0.5)*1.06+0.5;
      // replay: frio, menos saturado
      c=mix(c, mix(vec3(l),c,0.55)*vec3(0.9,1.0,1.12)+0.02, replay);
      // vinheta
      vec2 d=vUv-0.5; d.x*=0.75; c*=1.0-0.55*smoothstep(0.25,0.75,length(d));
      c+= (rnd(vUv*1000.)-0.5)*0.025; // grão
      c=mix(c, vec3(1.), flash);
      gl_FragColor=vec4(clamp(c,0.,1.),1.);
    }`,
}));

function place(ch, st, cam) { ch.place(st.root, cam, st.pose, st.dir); }

window.renderFrame = (v) => {
  const s = frameState(v);
  camera.position.copy(s.cam.pos); camera.up.set(0, 1, 0); camera.lookAt(s.cam.look);
  camera.rotateZ(s.cam.roll || 0); camera.fov = s.cam.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  place(striker, s.striker, camera); place(keeper, s.keeper, camera); place(defender, s.defender, camera);
  ball.position.copy(s.ball.pos); ball.quaternion.copy(s.ball.spin);
  ballShadow.position.set(s.ball.pos.x, 0.031, s.ball.pos.z); const bh = s.ball.pos.y; const bs = 0.5 / (1 + bh * 0.6); ballShadow.scale.set(bs, bs, 1); ballShadow.material.opacity = 0.8 / (1 + bh);
  // rastro só no replay
  for (let i = 0; i < trail.length; i++) {
    const t2 = s.tau - (i + 1) * 0.014;
    trail[i].visible = s.replay && s.ball.trailOK && t2 > 3.62 && s.ball.pos.distanceTo(camera.position) > 4.0;
    if (trail[i].visible) { const p = ballAtTau(t2); trail[i].position.copy(p); trail[i].scale.setScalar(0.9 - i * 0.05); }
  }
  world.netBulge(netHitPoint.x, netHitPoint.y, netPushAmp(s.tau));
  world.setScore(s.score, 0);
  world.grid.visible = s.replay;
  world.confetti(s.celebCenter, s.confettiT);
  world.update(v * 1.0, s.excite);
  // pipeline
  const focusDist = camera.position.distanceTo(s.focusPt);
  dof.material.uniforms.focus.value = focusDist;
  dof.material.uniforms.aperture.value = s.shot.kind === 'main' && v < 2.2 ? 0.0025 : 0.0075;
  renderer.setRenderTarget(rtScene); renderer.clear(); renderer.render(scene, camera);
  renderer.setRenderTarget(rtDof); dof.render(renderer);
  bloom.render(renderer, null, rtDof, 0, false);
  renderer.setRenderTarget(null);
  finalQ.material.uniforms.replay.value = s.replay ? 1 : 0;
  finalQ.material.uniforms.flash.value = s.flash;
  finalQ.material.uniforms.time.value = v;
  finalQ.render(renderer);
  return { tau: s.tau, shot: s.shot.name };
};
import { ballAt } from './lance.js';
function ballAtTau(t) { return ballAt(t, null).pos; }

window.READY = true;
