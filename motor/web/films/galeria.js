// Galeria dos 5 tipos de lance (para testar e escolher): cada um com 4,5 s.
import * as THREE from 'three';
import { makeLance } from '../lance2.js';

const SAN = { shirt: '#ffffff', shorts: '#ffffff', socks: '#ffffff', sockStripe: '#111111', cuff: '#111111', crest: '#111111', crest2: '#ffffff' };
const BOT = { shirt: '#f4f4f4', stripe: '#111111', shorts: '#111111', socks: '#111111', sockStripe: '#f4f4f4', cuff: '#111111', crest: '#111111', crest2: '#f4f4f4' };
export const CAST = {
  atk: { size: 1536, kit: { ...SAN, skin: '#c98c5f', hair: '#111', hairStyle: 'short' } },
  crs: { size: 1024, kit: { ...SAN, skin: '#8d5a3b', hair: '#111', hairStyle: 'curly' } },
  gk: { size: 1536, kit: { shirt: '#1fa34a', shorts: '#111', socks: '#1fa34a', sockStripe: '#111', cuff: '#111', crest: '#111', crest2: '#1fa34a', skin: '#6b4026', hair: '#111', hairStyle: 'short', gloves: '#ffffff' } },
  def: { size: 1024, kit: { ...BOT, skin: '#c98c5f', hair: '#111', hairStyle: 'short' } },
};
export const CONFIG = { captions: '/projetos/galeria/captions.json', duration: 22.5, confetti: ['#111', '#fff'], world: {}, endcard: { q1: '', q2: '', start: 99, balloon: 9, happy: 9, finger: 9 } };
const KINDS = ['colocado', 'rasteiro', 'longe', 'cabeca', 'penalti'];
const NAMES = { colocado: 'CHUTE COLOCADO', rasteiro: 'CHUTE RASTEIRO', longe: 'BOMBA DE LONGE', cabeca: 'CABEÇADA', penalti: 'PÊNALTI' };
const LS = Object.fromEntries(KINDS.map(k => [k, makeLance(k)]));
const ids = { striker: 'atk', keeper: 'gk', defender: 'def', crosser: 'crs' };
export function filmState(t) {
  const i = Math.min(4, Math.floor(t / 4.5)); const k = KINDS[i]; const L = LS[k];
  const v = 1.9 + (t - i * 4.5) * 1.0; const tau = L.remap(v);
  const s = L.state(v, tau, ids); s.board = [NAMES[k], 'TIPO ' + (i + 1) + ' DE 5']; s.shotIndex = i;
  return s;
}
