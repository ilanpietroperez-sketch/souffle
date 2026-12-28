// Sons : nappe qui monte et descend avec le souffle, bol, bois, voix enregistrée.
let ctx,sortie,nappe,voixG,rev,base='',src=null,tampons=new Map();
export const opt={sons:true,voix:true,musique:false};
const P=(p,v,t)=>{p.cancelScheduledValues(t);p.setValueAtTime(Math.max(p.value,1e-4),t);return p};
export function ouvre(b=''){base=b;try{if(navigator.audioSession)navigator.audioSession.type=opt.musique?'ambient':'playback'}catch{}
 if(!ctx)monte(new (window.AudioContext||window.webkitAudioContext)());clearTimeout(arret);ctx.resume?.()}
export function monte(c){ctx=c;const cp=ctx.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=3;cp.connect(ctx.destination);
 sortie=ctx.createGain();sortie.gain.value=.9;sortie.connect(cp);
 const n=Math.floor(ctx.sampleRate*3.2),ir=ctx.createBuffer(2,n,ctx.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);let l=0;for(let i=0;i<n;i++){const e=Math.pow(1-i/n,2.6);l+=.22*((Math.random()*2-1)-l);d[i]=l*e}}
 rev=ctx.createConvolver();rev.buffer=ir;const rg=ctx.createGain();rg.gain.value=1.1;rev.connect(rg).connect(sortie);
 voixG=ctx.createGain();voixG.gain.value=1;voixG.connect(cp);
 // nappe : trois voix douces et un souffle filtré
 nappe=ctx.createGain();nappe.gain.value=0;const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=520;f.Q.value=.4;nappe.f=f;nappe.o=[1,1.5,2.003,3.006].map((r,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=i?'sine':'triangle';o.frequency.value=220*r;o.r=r;g.gain.value=[.3,.19,.13,.06][i];o.connect(g).connect(f);o.start();return o});
 f.connect(nappe);nappe.connect(sortie);nappe.connect(rev);
 const nb=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),q=nb.getChannelData(0);let a=0;for(let i=0;i<q.length;i++){a=.97*a+.03*(Math.random()*2-1);q[i]=a*4}
 const s=ctx.createBufferSource();s.buffer=nb;s.loop=true;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=420;bp.Q.value=.7;const vg=ctx.createGain();vg.gain.value=0;s.connect(bp).connect(vg);vg.connect(sortie);s.start();nappe.bp=bp;nappe.v=vg}
// une phase de souffle : le son dure exactement la phase
export function souffle(l,d,b0,b1){if(!ctx||!opt.sons)return;const t=ctx.currentTime,m=Math.abs(b1-b0)>.05,mo=b1>b0,F=v=>220*Math.pow(2,v*5/12),N=nappe;
 for(const o of N.o)P(o.frequency,0,t).linearRampToValueAtTime(F(b1)*o.r,t+d);
 P(N.f.frequency,0,t).linearRampToValueAtTime(480+900*b1,t+d);P(N.bp.frequency,0,t).linearRampToValueAtTime(420+760*b1,t+d);
 const g=P(N.gain,0,t),v=P(N.v.gain,0,t),fin=.05+.13*b1;if(m){const pic=mo?.2:.17;g.linearRampToValueAtTime(pic*(mo?.6:1),t+d*(mo?.45:.12));g.linearRampToValueAtTime(mo?pic:.045,t+d);v.linearRampToValueAtTime(mo?.055:.075,t+d*(mo?.55:.22));v.linearRampToValueAtTime(.004,t+d)}else{g.linearRampToValueAtTime(fin*.55,t+Math.min(d,1));v.linearRampToValueAtTime(.002,t+.4)}
 if(m&&d>1.7)bol(mo?440:293.7,.045,mo?2.6:3.2)}
export function silence(d=.8){if(!ctx)return;const t=ctx.currentTime;P(nappe.gain,0,t).linearRampToValueAtTime(1e-4,t+d);P(nappe.v.gain,0,t).linearRampToValueAtTime(1e-4,t+d)}
export function bol(f=196,v=.2,d=6,dt=0){if(!ctx||!opt.sons)return;const t=ctx.currentTime+dt;[[1,1],[1.004,.6],[2.71,.34],[5.15,.13],[8.1,.04]].forEach(([r,a])=>{const o=ctx.createOscillator(),g=ctx.createGain(),D=d/Math.pow(r,.55);o.frequency.value=f*r;g.gain.setValueAtTime(1e-4,t);g.gain.exponentialRampToValueAtTime(v*a,t+.012+.02/r);g.gain.exponentialRampToValueAtTime(1e-4,t+D);o.connect(g);g.connect(sortie);g.connect(rev);o.start(t);o.stop(t+D+.05)})}
export function bois(f=520,v=.13,dt=0){if(!ctx||!opt.sons)return;const t=ctx.currentTime+dt;[[1,1],[2.6,.3]].forEach(([r,a])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(f*r*1.06,t);o.frequency.exponentialRampToValueAtTime(f*r,t+.03);g.gain.setValueAtTime(1e-4,t);g.gain.exponentialRampToValueAtTime(v*a,t+.004);g.gain.exponentialRampToValueAtTime(1e-4,t+.16);o.connect(g);g.connect(sortie);g.connect(rev);o.start(t);o.stop(t+.2)})}
// trois touches de bol : annonce d'un nouvel exercice
export const annonce=()=>{bol(293.7,.15,6.5);bol(440,.09,5.5,.6)};
export const depart=()=>{bois(587,.26,0);bois(587,.26,.8);bois(880,.28,1.6)};
export const fin=()=>{bol(220,.18,9);bol(330,.12,8,.9);bol(440,.09,8,1.8)};
async function charge(id){if(!tampons.has(id))tampons.set(id,(async()=>{const r=await fetch(base+'voix/'+id+'.mp3');if(!r.ok)throw 0;const a=await r.arrayBuffer();return new Promise((k,e)=>{const p=ctx.decodeAudioData(a,k,e);p?.catch?.(e)})})().catch(()=>{tampons.delete(id);return null}));return tampons.get(id)}
export const prepare=ids=>ctx&&opt.voix&&ids.forEach(i=>i&&charge(i));
let jeton=0;
export async function dis(...ids){if(!ctx||!opt.voix)return;const j=++jeton;tais(false);const bs=(await Promise.all(ids.map(charge))).filter(Boolean);if(j!==jeton||!bs.length)return;let t=ctx.currentTime+.05;const t0=t;src=[];for(const b of bs){const s=ctx.createBufferSource();s.buffer=b;s.connect(voixG);s.start(t);src.push(s);t+=b.duration+.18}
 const g=sortie.gain;g.cancelScheduledValues(t0);g.setValueAtTime(g.value,t0);g.linearRampToValueAtTime(.42,t0+.2);g.setValueAtTime(.42,Math.max(t0+.21,t-.1));g.linearRampToValueAtTime(.9,t+.6)}
export function tais(p=true){if(p)jeton++;src?.forEach(s=>{try{s.stop()}catch{}});src=null;if(ctx&&p){const g=sortie.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(.9,t+.3)}}
let arret;export const pause=()=>{silence(.3);tais();clearTimeout(arret);arret=setTimeout(()=>ctx?.suspend?.(),350)};
export const reprise=()=>{clearTimeout(arret);ctx?.resume?.()};
