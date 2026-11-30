export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const seg=(t,a,b)=>clamp((t-a)/(b-a),0,1);
export const smooth=t=>t*t*(3-2*t);
export const easeInOut=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
export const easeOut=t=>1-Math.pow(1-t,3);
export const easeIn=t=>t*t*t;
export function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export const hash=(n)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
// blend two pose objects (numbers / nested numbers); strings taken from b when t>0.5
export function mixPose(a,b,t){
  if(typeof a==='number')return lerp(a,b,t);
  if(typeof a!=='object'||a===null)return t<0.5?a:b;
  const o={};for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
    if(!(k in a))o[k]=b[k];else if(!(k in b))o[k]=a[k];else o[k]=mixPose(a[k],b[k],t);}
  return o;
}
