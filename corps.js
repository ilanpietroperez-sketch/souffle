// Le corps en 3D : chargement, squelette, postures, zones colorées, flèches, vue en coupe du diaphragme.
import * as T from 'three';
import {GLTFLoader} from './lib/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './lib/meshopt_decoder.module.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),D2=Math.PI/180,X=V(1),Y=V(0,1),Z=V(0,0,1),A2=a=>V(...a),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const S={L:'Left',R:'Right'},FING=['Index','Middle','Ring','Pinky'];
const axis=(d,n)=>{const x=d.clone().normalize(),z=n.clone().addScaledVector(x,-n.dot(x)).normalize(),y=z.clone().cross(x);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))};
const carry=(d,n,d0,n0)=>axis(d,n).multiply(axis(d0,n0).invert());
const eul=(f,s,t)=>new T.Quaternion().setFromAxisAngle(Y,t*D2).multiply(new T.Quaternion().setFromAxisAngle(Z,-s*D2)).multiply(new T.Quaternion().setFromAxisAngle(X,f*D2));
const rot=(a,x)=>new T.Quaternion().setFromAxisAngle(a,x*D2);
const twistOf=(q,a)=>{const p=q.x*a.x+q.y*a.y+q.z*a.z;let w=2*Math.atan2(p,q.w);if(w>Math.PI)w-=2*Math.PI;if(w<-Math.PI)w+=2*Math.PI;return w};

/* ---------- zones du corps (au repos, bras en croix) : segment et rayon ---------- */
const Zn={mollets:[[.155,.47,-.03],[.19,.2,-.03],.085],ischios:[[.12,.9,-.09],[.15,.58,-.05],.1],quadriceps:[[.12,.88,.08],[.145,.6,.07],.095],fessiers:[[.1,.98,-.11],[.13,.9,-.1],.115],hanche:[[.1,1.01,.07],[.12,.86,.09],.085],adducteurs:[[.045,.88,.01],[.1,.62,.01],.07],pectoraux:[[.05,1.35,.1],[.19,1.41,.08],.095],epaules:[[.22,1.47,.02],[.28,1.46,.02],.09],dorsaux:[[.15,1.36,-.06],[.13,1.12,-.05],.1],hautdos:[[.07,1.42,-.1],[.06,1.24,-.11],.1],lombaires:[[.04,1.12,-.1],[.04,1.02,-.11],.085],abdos:[[.035,1.24,.11],[.035,1.02,.11],.085],flancs:[[.15,1.24,.02],[.14,1.06,.02],.085],nuque:[[.03,1.58,-.03],[.06,1.5,-.04],.075],triceps:[[.3,1.44,-.03],[.45,1.45,-.02],.06],avantbras:[[.52,1.45,.02],[.7,1.45,.02],.055],pieds:[[.2,.03,.02],[.21,.02,.14],.06],bras:[[.3,1.45,.04],[.72,1.45,.03],.07],machoire:[[0,1.625,.1],[.03,1.63,.08],.06],gorge:[[0,1.55,.07],[0,1.51,.07],.055],plexus:[[0,1.26,.13],[0,1.2,.13],.075],ventre:[[0,1.1,.13],[0,1.03,.13],.09],bassin:[[.06,.95,.06],[.06,.9,.06],.11],cotes:[[.13,1.27,.05],[.14,1.17,.05],.085]};
const NZ=12,uni={zA:{value:Array.from({length:NZ},()=>new T.Vector4())},zB:{value:Array.from({length:NZ},()=>new T.Vector4())},zN:{value:0},zK:{value:0},bB:{value:0},bC:{value:0}};
function zones(list){let n=0;for(const z of list||[]){const [nom,cote]=z.split(':'),q=Zn[nom];for(const s of cote==='L'?[1]:cote==='R'?[-1]:[1,-1]){if(n>=NZ)break;uni.zA.value[n].set(q[0][0]*s,q[0][1],q[0][2],q[2]);uni.zB.value[n].set(q[1][0]*s,q[1][1],q[1][2],0);n++}}uni.zN.value=n}
function patch(m){m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aRest;varying vec3 vRest;uniform float bB,bC;').replace('#include <begin_vertex>',`#include <begin_vertex>
 vRest=aRest;{float a=abs(aRest.x);float t=1.-smoothstep(.17,.24,a);
 float be=smoothstep(.93,1.04,aRest.y)*(1.-smoothstep(1.12,1.2,aRest.y))*smoothstep(-.02,.06,aRest.z);
 float co=smoothstep(1.06,1.16,aRest.y)*(1.-smoothstep(1.34,1.47,aRest.y));
 transformed+=normal*t*(be*bB*.026+co*bC*.013);}`);
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vRest;uniform vec4 zA[${NZ}];uniform vec4 zB[${NZ}];uniform int zN;uniform float zK;`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 {float g=0.;for(int i=0;i<${NZ};i++){if(i>=zN)break;vec3 a=zA[i].xyz,ab=zB[i].xyz-a,p=vRest-a;float h=clamp(dot(p,ab)/dot(ab,ab),0.,1.);g=max(g,1.-smoothstep(zA[i].w*.62,zA[i].w*1.08,length(p-ab*h)));}
 g*=zK;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.05,.09),g*.8);totalEmissiveRadiance+=vec3(.6,.03,.05)*g*.34;}`)};m.customProgramCacheKey=()=>'corps'}

/* ---------- miroir gauche/droite d'une posture ---------- */
const mx=v=>v&&[-v[0],v[1],v[2]];
const mh=h=>h&&{...h,w:mx(h.w),p:mx(h.p),f:mx(h.f),m:mx(h.m),e:mx(h.e),on:h.on?.replace(/^([LR])/,(q)=>q==='L'?'R':'L')};
const mf=f=>f&&(f.a?{...f,a:mx(f.a),t:mx(f.t),u:mx(f.u),k:mx(f.k)}:{...f,x:-f.x,yaw:-(f.yaw||0),k:mx(f.k)});
export const miroir=s=>({...s,p:mx(s.p||[0,0,0]),pr:s.pr&&[s.pr[0],-s.pr[1],-s.pr[2]],sp:s.sp&&[s.sp[0],-s.sp[1],-s.sp[2]],nk:s.nk&&[s.nk[0],-s.nk[1],-s.nk[2]],L:mh(s.R),R:mh(s.L),fL:mf(s.fR),fR:mf(s.fL)});

export class Corps{
 constructor(g){this.root=g;const B=this.b={},P=this.r={},Q=this.rq={};g.updateMatrixWorld(true);
  g.traverse(o=>{if(o.isBone){B[o.name]=o;P[o.name]=o.getWorldPosition(V());Q[o.name]=o.getWorldQuaternion(new T.Quaternion())}});
  const seen=new Map();
  g.traverse(o=>{if(!o.isSkinnedMesh)return;o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;const G=o.geometry,pa=G.attributes.position;
   if(!seen.has(pa)){const a=new Float32Array(pa.count*3),v=V();for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i);o.applyBoneTransform(i,v);v.applyMatrix4(o.matrixWorld);v.toArray(a,i*3)}seen.set(pa,new T.BufferAttribute(a,3))}
   G.setAttribute('aRest',seen.get(pa));const m=o.material;m.envMapIntensity=.6;if(m.name==='Skin')m.roughness=.72;if(/Eyelashes|details|Eyebrows/.test(m.name))o.castShadow=false;patch(m)});
  for(const o of this.peaux(g)){const G=o.geometry,si=G.attributes.skinIndex,sw=G.attributes.skinWeight,ar=G.attributes.aRest,bn=o.skeleton.bones.map(b=>b.name),id=n=>bn.indexOf(n);if(G.userData.pied||seen.get(sw)){continue}seen.set(sw,1);
   const W=new Float32Array(sw.count*4),J=new Uint16Array(si.count*4);for(let i=0;i<sw.count;i++){const w=[sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)],j=[si.getX(i),si.getY(i),si.getZ(i),si.getW(i)];
    for(const s of ['Left','Right']){const t=j.indexOf(id(s+'ToeBase'));if(t<0||w[t]===0)continue;let u=clamp((ar.getZ(i)-.118)/.05);u=u*u*(3-2*u);const F=id(s+'Foot'),k=j.indexOf(F),mv=w[t]*(1-u);if(k>=0){w[k]+=mv;w[t]-=mv}else if(u<.5){j[t]=F}}
    W.set(w,i*4);J.set(j,i*4)}
   const wa=new T.BufferAttribute(W,4),ja=new T.BufferAttribute(J,4);for(const q of this.peaux(g))if(q.geometry.attributes.skinWeight===sw){q.geometry.setAttribute('skinWeight',wa);q.geometry.setAttribute('skinIndex',ja)}}
  this.arm0=B.Hips.parent;this.inv=new T.Matrix4().copy(this.arm0.matrixWorld).invert();this.aq=this.arm0.getWorldQuaternion(new T.Quaternion()).invert();
  this.len={u:P.LeftArm.distanceTo(P.LeftForeArm),f:P.LeftForeArm.distanceTo(P.LeftHand),t:P.LeftUpLeg.distanceTo(P.LeftLeg),s:P.LeftLeg.distanceTo(P.LeftFoot)};
  this.names=Object.keys(B).filter(n=>!/End|Weapon|4$/.test(n))}
 peaux(g){const l=[];g.traverse(o=>o.isSkinnedMesh&&l.push(o));return l}
 // hauteur du bassin jambes presque tendues pour un demi-écart w
 static haut(w,cr=0){return .075+Math.sqrt(.911*.911-(w-.112)**2)+.009-cr}
 pied(f,s){const sg=s==='L'?1:-1;if(f.a)return {a:A2(f.a),q:carry(A2(f.t),A2(f.u),Z,Y),tb:f.tb||0,k:f.k?A2(f.k):null};
  const yaw=(f.yaw??8*sg),q0=rot(Y,yaw),q=q0.clone().multiply(rot(X,f.heel||0)),off=V(0,-.055,.13);
  const ball=V(f.x,.02+(f.y||0),f.z||0).add(V(0,0,off.z).applyQuaternion(q0));return {a:ball.sub(off.clone().applyQuaternion(q)),q,tb:-(f.heel||0),k:f.k?A2(f.k):V(Math.sin(yaw*D2)+.12*sg,.0,Math.cos(yaw*D2))}}
 // état complet d'une posture : rotations globales relatives au repos
 etat(s){const r=this.r,G={},pos={},st={p:s.p?A2(s.p):V(0,.99,0),G,pos};
  G.Hips=eul(...(s.pr||[0,0,0]));pos.Hips=st.p.clone();const kid=(n,p)=>{pos[n]=r[n].clone().sub(r[p]).applyQuaternion(G[p]).add(pos[p])};
  const sp=s.sp||[0,0,0],nk=s.nk||[0,0,0];let par='Hips';
  [['Spine',.3],['Spine1',.33],['Spine2',.37]].forEach(([n,k])=>{kid(n,par);G[n]=G[par].clone().multiply(eul(sp[0]*k,sp[1]*k,sp[2]*k));par=n});
  [['Neck',.45],['Head',.55]].forEach(([n,k])=>{kid(n,par);G[n]=G[par].clone().multiply(eul(nk[0]*k,nk[1]*k,nk[2]*k));par=n});
  st.feet={L:this.pied(s.fL||{x:.11},'L'),R:this.pied(s.fR||{x:-.11},'R')};this.jambes(st);
  st.fix={L:!!s.L?.fix,R:!!s.R?.fix};st.arm={};for(const c of 'LR')this.bras(st,c,s[c]);
  return st}
 jambes(st){const r=this.r,G=st.G,pos=st.pos;for(const c of 'LR'){const n=S[c],F=st.feet[c],H=pos[n+'UpLeg']=r[n+'UpLeg'].clone().sub(r.Hips).applyQuaternion(G.Hips).add(pos.Hips);
   const k=F.k||V(0,0,1).applyQuaternion(G.Hips),{E,W,nn}=ik(H,F.a,this.len.t,this.len.s,k);pos[n+'Leg']=E;pos[n+'Foot']=W;
   G[n+'UpLeg']=carry(E.clone().sub(H),nn,r[n+'Leg'].clone().sub(r[n+'UpLeg']),X);G[n+'Leg']=carry(W.clone().sub(E),nn,r[n+'Foot'].clone().sub(r[n+'Leg']),X);
   G[n+'Foot']=F.q.clone();G[n+'ToeBase']=F.q.clone().multiply(rot(X,F.tb))}}
 bras(st,c,h){const r=this.r,G=st.G,pos=st.pos,n=S[c],sg=c==='L'?1:-1;h=h||{w:[.262*sg,.935,.03],f:[.06*sg,-1,.12],e:[.25*sg,0,-1],c:.28,libre:1};
  let f=h.f&&A2(h.f).normalize(),m=h.m&&A2(h.m).normalize(),e=A2(h.e||[sg,-.6,-.2]),w;
  if(h.on){const o={chest:'Spine2',hips:'Hips',head:'Head',Lcuisse:'LeftUpLeg',Rcuisse:'RightUpLeg',Ltibia:'LeftLeg',Rtibia:'RightLeg'}[h.on],q=G[o],tr=v=>A2(v).sub(r[o]).applyQuaternion(q).add(pos[o]);f?.applyQuaternion(q);m?.applyQuaternion(q);if(!h.em)e.applyQuaternion(q);
   w=h.p?tr(h.p):tr(h.w);if(h.p)w.addScaledVector(f,-.09).addScaledVector(m,-.024)}
  else{if(h.libre){w=A2(h.w);const d=pos.Spine2.clone().sub(r.Spine2);w=V(h.w[0],0,h.w[2]);w.x+=d.x;w.z+=d.z;w.y=h.w[1]+d.y}else w=h.p?A2(h.p).addScaledVector(f,-.09).addScaledVector(m,-.024):A2(h.w)}
  st.arm[c]={w,f,m,e,c:h.c??.12,ix:h.ix,th:h.th??(Array.isArray(h.c)?.5:(h.c??.12))};this.brasIK(st,c)}
 brasIK(st,c){const r=this.r,G=st.G,pos=st.pos,n=S[c],sg=c==='L'?1:-1,a=st.arm[c],x0=V(sg),n0=V(0,-sg);
  pos[n+'Shoulder']=r[n+'Shoulder'].clone().sub(r.Spine2).applyQuaternion(G.Spine2).add(pos.Spine2);
  // clavicule : suit le bras qui monte ou avance
  const inv=G.Spine2.clone().invert(),A0=r[n+'Arm'].clone().sub(r.Spine2).applyQuaternion(G.Spine2).add(pos.Spine2),dl=a.w.clone().sub(A0).normalize().applyQuaternion(inv);
  const up=clamp((dl.y+.15)/1.15)*26-3,av=clamp(dl.z,-1,1)*13;
  G[n+'Shoulder']=G.Spine2.clone().multiply(rot(Z,up*sg)).multiply(rot(Y,-av*sg));
  const A=pos[n+'Arm']=r[n+'Arm'].clone().sub(r[n+'Shoulder']).applyQuaternion(G[n+'Shoulder']).add(pos[n+'Shoulder']);
  const {E,W,nn}=ik(A,a.w,this.len.u,this.len.f,a.e);pos[n+'ForeArm']=E;pos[n+'Hand']=W;
  G[n+'Arm']=carry(E.clone().sub(A),nn,x0,n0);const F0=carry(W.clone().sub(E),nn,x0,n0);
  const H=a.q?a.q.clone():a.f?carry(a.f,a.m||V(0,-1,0).applyQuaternion(F0),x0,V(0,-1,0)):F0.clone();
  const tw=twistOf(F0.clone().invert().multiply(H),x0);G[n+'ForeArm']=F0.multiply(new T.Quaternion().setFromAxisAngle(x0,tw*.55));G[n+'Hand']=H;
  FING.forEach((k,i)=>{let q=H;const cu=Array.isArray(a.c)?a.c[i]:a.c;[62,78,48].forEach((g,j)=>{q=q.clone().multiply(rot(Z,-g*cu*sg));G[n+'Hand'+k+(j+1)]=q})});
  let q=H;const ax=V(.58,.66*sg,-.4*sg).normalize();[44,34,48].forEach((g,j)=>{q=q.clone().multiply(rot(ax,g*a.th));G[n+'HandThumb'+(j+1)]=q})}
 // écrit un état dans le squelette
 pose(st){const B=this.b,G=st.G;B.Hips.position.copy(st.p).applyMatrix4(this.inv);
  for(const n of this.names){const o=B[n],g=G[n];if(!g)continue;const p=o.parent?.isBone?o.parent.name:null,pg=p&&G[p]?G[p].clone().multiply(this.rq[p]):null,w=g.clone().multiply(this.rq[n]);
   o.quaternion.copy(pg?pg.invert().multiply(w):this.aq.clone().multiply(w))}
  for(const s of ['Left','Right']){const q=G[s+'Foot'],pv=V(0,-.055,.13),of=this.r[s+'ToeBase'].clone().sub(this.r[s+'Foot']);
   const d=pv.clone().applyQuaternion(q).add(of.sub(pv).applyQuaternion(G[s+'ToeBase']));B[s+'ToeBase'].position.copy(d.applyQuaternion(q.clone().multiply(this.rq[s+'Foot']).invert()))}
  this.dernier=st}
 // état intermédiaire : keys = états, u dans 0..1 sur toute la suite
 entre(keys,u){const N=keys.length-1;if(N<1)return keys[0];const j=Math.min(N-1,Math.floor(u*N)),t=u*N-j,g=i=>keys[clamp(i,0,N)],k=[g(j-1),g(j),g(j+1),g(j+2)];
  if(t<=0)return k[1];if(t>=1)return k[2];
  const cv=(...v)=>V().set(...['x','y','z'].map(a=>cr(v[0][a],v[1][a],v[2][a],v[3][a],t))),cq=(...q)=>{const o=q.map(z=>z.clone());for(let i=1;i<4;i++)if(o[i].dot(o[i-1])<0)o[i].set(-o[i].x,-o[i].y,-o[i].z,-o[i].w);return new T.Quaternion(...['x','y','z','w'].map(a=>cr(o[0][a],o[1][a],o[2][a],o[3][a],t))).normalize()};
  const L=this.loc,G={},st={p:cv(...k.map(s=>s.p)),G,pos:{},feet:{},arm:{},fix:k[1].fix},r=this.r;
  const rel=(n,p)=>{G[n]=(p?G[p].clone():new T.Quaternion()).multiply(cq(...k.map(s=>p?s.G[p].clone().invert().multiply(s.G[n]):s.G[n])))};
  rel('Hips');st.pos.Hips=st.p.clone();let par='Hips';for(const n of ['Spine','Spine1','Spine2','Neck','Head']){st.pos[n]=r[n].clone().sub(r[par]).applyQuaternion(G[par]).add(st.pos[par]);rel(n,par);par=n}
  for(const c of 'LR'){const f=k.map(s=>s.feet[c]),h=V(0,0,1).applyQuaternion(G.Hips);st.feet[c]={a:cv(...f.map(x=>x.a)),q:cq(...f.map(x=>x.q)),tb:cr(...f.map(x=>x.tb),t),k:cv(...f.map(x=>x.k||h))}}
  this.jambes(st);
  for(const c of 'LR'){const n=S[c];
   if(k[1].fix[c]&&k[2].fix[c]){const a=k.map(s=>s.arm[c]);st.arm[c]={w:a[1].w.clone().lerp(a[2].w,ease(t)),e:a[1].e.clone().lerp(a[2].e,t),q:cq(...k.map(s=>s.G[n+'Hand'])),c:mixc(a[1].c,a[2].c,t),th:a[1].th+(a[2].th-a[1].th)*t};this.brasIK(st,c)}
   else{let p='Spine2';for(const b of ['Shoulder','Arm','ForeArm','Hand']){const m=n+b;st.pos[m]=r[m].clone().sub(r[p]).applyQuaternion(G[p]).add(st.pos[p]);rel(m,p);p=m}
    for(const F of [...FING,'Thumb']){let q=n+'Hand';for(let i=1;i<4;i++){rel(n+'Hand'+F+i,q);q=n+'Hand'+F+i}}}}
  return st}
}
const ease=t=>t*t*(3-2*t),cr=(a,b,c,d,t)=>b+t*((c-a)/2+t*(a-2.5*b+2*c-d/2+t*((d-a)/2+1.5*(b-c)))),mixc=(a,b,t)=>Array.isArray(a)||Array.isArray(b)?[0,1,2,3].map(i=>{const p=Array.isArray(a)?a[i]:a,q=Array.isArray(b)?b[i]:b;return p+(q-p)*t}):a+(b-a)*t;
function ik(A,W,l1,l2,pole){const d=W.clone().sub(A);let L=d.length()||.001;d.divideScalar(L);const m=clamp(L,Math.abs(l1-l2)+.01,l1+l2-.0015),a=(l1*l1-l2*l2+m*m)/(2*m),h=Math.sqrt(Math.max(0,l1*l1-a*a));
 let e=pole.clone().addScaledVector(d,-pole.dot(d));if(e.lengthSq()<1e-5){e=V(0,0,1).addScaledVector(d,-d.z);if(e.lengthSq()<1e-5)e=V(1)}e.normalize();
 return {E:A.clone().addScaledVector(d,a).addScaledVector(e,h),W:A.clone().addScaledVector(d,m),nn:e.clone().cross(d).normalize()}}

/* ---------- accessoires ---------- */
const mt=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.85,...o}),bx=(w,h,d,m,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o},cy=(r,h,m,x,y,z,ax)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,h,32),m);o.position.set(x,y,z);if(ax==='x')o.rotation.z=Math.PI/2;if(ax==='z')o.rotation.x=Math.PI/2;o.castShadow=o.receiveShadow=true;return o};
const bois=()=>mt('#b98a5a'),noir=()=>mt('#22323a'),acier=()=>mt('#aab7bd',{metalness:.5,roughness:.35});
const Obj={
 tapis:()=>bx(.72,.016,2.1,mt('#2f8f86'),0,-.008,0),tapisLong:()=>bx(.8,.016,2.3,mt('#2f8f86'),0,-.008,-.1),
 chaise:()=>{const g=new T.Group(),m=bois();g.add(bx(.46,.04,.44,m,0,.44,-.02));for(const x of [-.2,.2])for(const z of [-.21,.17])g.add(bx(.035,.42,.035,m,x,.21,z));for(const x of [-.2,.2])g.add(bx(.035,.46,.03,m,x,.68,-.23));g.add(bx(.43,.14,.025,m,0,.82,-.235));return g},
 mur:()=>{const o=bx(1.5,1.7,.05,mt('#e7dfd0',{transparent:true,opacity:.55}),0,.85,.17);o.castShadow=false;return o},
 murFace:()=>{const o=bx(1.5,2.1,.05,mt('#e7dfd0',{transparent:true,opacity:.6}),0,1.05,.795);o.castShadow=false;return o},
 montant:()=>{const g=new T.Group();g.add(bx(.075,2.25,.075,noir(),.5,1.125,-.03),bx(.42,.05,.5,noir(),.5,.025,-.03));return g},
 banc:()=>{const g=new T.Group();g.add(bx(.32,.09,1.1,noir(),.09,.41,.93),bx(.05,.36,.05,acier(),.09,.18,.5),bx(.05,.36,.05,acier(),.09,.18,1.36),bx(.34,.03,.05,acier(),.09,.015,.5));return g},
 bancArr:()=>{const g=new T.Group();g.add(bx(.34,.09,.9,noir(),-.11,.4,-.86),bx(.05,.36,.05,acier(),-.11,.18,-.55),bx(.05,.36,.05,acier(),-.11,.18,-1.2),bx(.34,.03,.05,acier(),-.11,.015,-.55));return g},
 barre:()=>{const g=new T.Group();g.add(cy(.016,1.7,acier(),0,.99,.62,'x'));for(const x of [-.62,.62])g.add(bx(.075,1.6,.075,noir(),x,.8,.68),bx(.075,.05,.5,noir(),x,.025,.68));return g},
 rouleau:()=>cy(.075,.56,mt('#ff8a5c'),0,.075,0,'x')};

/* ---------- scène ---------- */
export class Scene3D{
 constructor(canvas){this.r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});this.r.shadowMap.enabled=true;this.r.shadowMap.type=T.PCFShadowMap;this.r.toneMapping=T.ACESFilmicToneMapping;this.r.toneMappingExposure=1.12;
  const s=this.s=new T.Scene();s.add(new T.HemisphereLight('#fff6ea','#6f9a98',1.75));const l=this.l=new T.DirectionalLight('#fff1dc',2.6);l.position.set(1.4,5,2.4);l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-1.6,right:1.6,top:2.2,bottom:-1.2,near:.5,far:9});l.shadow.bias=-.0006;l.shadow.radius=5;l.shadow.intensity=.62;l.shadow.normalBias=.02;s.add(l,l.target);const b=new T.DirectionalLight('#9fe3ff',1.1);b.position.set(-2.5,2.2,-3);s.add(b);
  const f=this.sol=new T.Mesh(new T.CircleGeometry(3,48),new T.ShadowMaterial({opacity:.32}));f.rotation.x=-Math.PI/2;f.receiveShadow=true;s.add(f);
  this.cam=new T.PerspectiveCamera(26,1,.1,30);this.props=new T.Group();this.fl=new T.Group();s.add(this.props,this.fl);this.cache={}}
 async charge(base=''){const L=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),va=async n=>{try{return await L.loadAsync(base+n+'.glb')}catch(e){const r=await fetch(base+n+'.json');if(!r.ok)throw e;return L.parseAsync(Uint8Array.from(atob((await r.json()).b64),c=>c.charCodeAt(0)).buffer,'')}}, // .json : même modèle, pour les hébergeurs qui refusent le .glb
  [g,a]=await Promise.all([va('modeles/guide'),va('modeles/souffle')]);
  this.c=new Corps(g.scene);this.s.add(g.scene);this.an=anatomie(a.scene);this.an.visible=false;this.s.add(this.an);return this}
 etat(spec){const k=spec;if(!this.ec)this.ec=new WeakMap();let e=this.ec.get(k);if(!e)this.ec.set(k,e=this.c.etat(k));return e}
 // décor d'un exercice
 plante(o){this.coupe=!!o.coupe;this.c.root.visible=!this.coupe;this.an.visible=this.coupe;this.sol.visible=!this.coupe;zones(o.zones);const k=(o.obj||[]).join()+(o.mir?'m':'');if(k!==this.pk){this.pk=k;this.props.clear();for(const n of o.obj||[]){const [nm,z]=n.split('@'),g=Obj[nm]();if(z)g.position.z+=+z;this.props.add(g)}this.props.scale.x=o.mir?-1:1}
  this.vide()}
 vise(cam,asp,tour=0,haut=0){const a=(cam.a+tour)*D2,e=clamp(cam.e+haut,-8,80)*D2,c=A2(cam.c),t=Math.tan(this.cam.fov*D2/2),d=Math.max(cam.h/2/t,cam.w/2/t/asp);this.cam.aspect=asp;this.cam.position.set(c.x+Math.sin(a)*Math.cos(e)*d,c.y+Math.sin(e)*d,c.z+Math.cos(a)*Math.cos(e)*d);this.cam.lookAt(c);this.cam.updateProjectionMatrix();this.l.target.position.set(c.x,.6,c.z)}
 souffle(v,m='v'){uni.bB.value=m==='c'?v*.3:v;uni.bC.value=v;if(this.an)anu.b.value=v}
 zone(k){uni.zK.value=k}
 taille(w,h,dpr){this.r.setPixelRatio(dpr);this.r.setSize(w,h,false)}
 rend(){this.r.render(this.s,this.cam)}
 ecran(p,w,h){const v=A2(p).project(this.cam);return [(v.x+1)/2*w,(1-v.y)/2*h]}
 suivi(st,j){const p=st.pos;if(j==='tete')return p.Head.clone().add(V(0,.17,.02).applyQuaternion(st.G.Head));if(j==='bassin')return p.Hips.clone();if(j==='LK')return p.LeftLeg.clone();if(j==='RK')return p.RightLeg.clone();if(j==='LF')return p.LeftFoot.clone();if(j==='RF')return p.RightFoot.clone();const n=S[j[0]];const w=p[n+'Hand'],e=p[n+'ForeArm'];return w.clone().add(w.clone().sub(e).normalize().multiplyScalar(.1))}
 // flèches jaunes : trajet réel des mains, de la tête… pendant une phase
 fleches(keys,joints,ep=.011){this.vide();for(const j of joints||[]){const pts=[];const N=26;for(let i=0;i<=N;i++)pts.push(this.suivi(this.c.entre(keys,i/N),j));let L=0;for(let i=1;i<pts.length;i++)L+=pts[i].distanceTo(pts[i-1]);if(L<.025)continue;
   const d=pts.at(-1).clone().sub(pts[0]),l=d.length();if(l<.2&&!/^.H$/.test(j)){d.divideScalar(l||1);const b=pts.at(-1).clone();if(j==='bassin'&&Math.abs(d.y)>.7)b.x+=.34;else b.addScaledVector(d,j==='bassin'?.21:j==='tete'?.05:.09);if(j==='tete'&&Math.abs(d.y)>.7)b.y=Math.max(b.y,pts[0].y+.05);const q=d.y<-.7&&j==='tete';const a=q?b.clone().addScaledVector(d,-.2):b,c=q?b:b.clone().addScaledVector(d,.2);this.fleche([a,a.clone().lerp(c,.5),c],ep*1.15);this.fl.children.slice(-2).forEach(o=>o.material.depthTest=false);continue}
   this.fleche(pts,ep)}}
 // air qui entre ou sort, vibration, pression des doigts
 air(k,insp,o={}){const w='#eafcff',A=(a,b,c=w)=>{this.fleche([V(...a),V(...a).lerp(V(...b),.5),V(...b)],.01,c);this.fl.children.slice(-2).forEach(q=>q.material.depthTest=false)},c=k==='couche';
  if(o.onde)for(const [i,r] of [.07,.115,.16].entries()){const t=new T.Mesh(new T.TorusGeometry(r,.0055,8,48,Math.PI*.9),new T.MeshBasicMaterial({color:w,transparent:true,opacity:.95-.27*i,depthTest:false}));t.position.set(0,.235,-.6);t.rotation.set(0,Math.PI/2,0);t.renderOrder=8;this.fl.add(t)}
  else if(c)insp?A([0,.56,-.6],[0,.33,-.635]):A([0,.3,-.6],[0,.53,-.53]);else insp?A([0,1.215,.5],[0,1.225,.24]):A([0,1.165,.23],[0,1.11,.49]);
  if(o.doigts)for(const x of [-.075,.075])insp?A([x,.3,-.17],[x,.47,-.17],'#ffcf3f'):A([x,.47,-.17],[x,.3,-.17],'#ffcf3f')}
 // boucle continue : x avance sans fin sur les états donnés
 tourne(keys,x){const n=keys.length,j=Math.floor(x),g=i=>keys[((i%n)+n)%n];return this.c.entre([g(j-1),g(j),g(j+1),g(j+2)],(1+x-j)/3)}
 // cadrage serré sur une posture
 cadre(st,cam,marge=.1){const a=cam.a*D2,e=cam.e*D2,f=V(-Math.sin(a)*Math.cos(e),-Math.sin(e),-Math.cos(a)*Math.cos(e)),d=V(Math.cos(a),0,-Math.sin(a)),u=d.clone().cross(f),B=[9,-9,9,-9],c=A2(cam.c),pt=[...Object.values(st.pos),this.suivi(st,'tete')];
  for(const s of ['L','R']){const n=S[s];pt.push(this.suivi(st,s+'H').addScaledVector(V(s==='L'?.07:-.07,0,0).applyQuaternion(st.G[n+'Hand']),1));for(const z of [-.06,.2])pt.push(st.pos[n+'Foot'].clone().add(V(0,-.07,z).applyQuaternion(st.G[n+'Foot'])))}
  this.fl.children.forEach(o=>{const p=o.geometry.attributes.position;if(o.geometry.type==='TubeGeometry')for(let i=0;i<p.count;i+=9)pt.push(V().fromBufferAttribute(p,i))});
  for(const p of pt){const q=p.clone().sub(c),x=q.dot(d),y=q.dot(u);B[0]=Math.min(B[0],x);B[1]=Math.max(B[1],x);B[2]=Math.min(B[2],y);B[3]=Math.max(B[3],y)}
  const cc=c.addScaledVector(d,(B[0]+B[1])/2).addScaledVector(u,(B[2]+B[3])/2);return {a:cam.a,e:cam.e,c:cc.toArray(),w:B[1]-B[0]+marge*2,h:B[3]-B[2]+marge*2}}
 vide(){this.fl.children.forEach(o=>o.geometry.dispose());this.fl.clear();this.orb=null}
 // petite circulation : dos à l'inspiration, avant à l'expiration
 orbite(st,mont,p){if(!this.orb){this.vide();const q=(b,v)=>A2(v).sub(this.c.r[b]).applyQuaternion(st.G[b]).add(st.pos[b]),D=[['Hips',[0,.85,-.02]],['Hips',[0,.97,-.2]],['Spine1',[0,1.15,-.17]],['Spine2',[0,1.36,-.19]],['Neck',[0,1.56,-.13]],['Head',[0,1.7,-.14]],['Head',[0,1.86,.02]]],F=[['Head',[0,1.86,.02]],['Head',[0,1.72,.2]],['Neck',[0,1.55,.15]],['Spine2',[0,1.38,.2]],['Spine1',[0,1.18,.2]],['Hips',[0,1.02,.2]],['Hips',[0,.85,-.02]]];
   const mk=l=>{const c=new T.CatmullRomCurve3(l.map(([b,v])=>q(b,v)));const tube=(e,o)=>{const t=new T.Mesh(new T.TubeGeometry(c,60,e,8),new T.MeshBasicMaterial({color:'#ffcf3f',transparent:true,opacity:o,depthTest:false}));t.renderOrder=8;this.fl.add(t);return t};return {c,f:tube(.006,.28),p:tube(.013,.95)}};
   this.orb={u:mk(D),d:mk(F),b:new T.Mesh(new T.SphereGeometry(.034,20,16),new T.MeshBasicMaterial({color:'#fff0b8',depthTest:false}))};this.orb.b.renderOrder=9;this.fl.add(this.orb.b)}
  const o=this.orb,a=mont?o.u:o.d,z=mont?o.d:o.u;z.p.visible=false;a.p.visible=true;a.p.geometry.setDrawRange(0,Math.floor(60*p)*48);o.b.position.copy(a.c.getPoint(clamp(p)))}
 // sens du mouvement dans la vue en coupe
 flechesCoupe(insp){this.vide();const L=(a,b)=>this.fleche([V(...a),V(...a).lerp(V(...b),.5),V(...b)],.007,'#ffcf3f');for(const x of [-1,1])insp?L([x*.15,1.2,.06],[x*.215,1.21,.07]):L([x*.225,1.21,.07],[x*.16,1.2,.06]);insp?L([.0,1.185,.17],[.0,1.085,.18]):L([.0,1.09,.18],[.0,1.19,.17]);this.fl.children.forEach(o=>{o.material.depthTest=false;o.renderOrder=9})}
 fleche(pts,ep=.011,col='#ffcf3f'){const m=new T.MeshBasicMaterial({color:col,transparent:true,opacity:.95}),c=new T.CatmullRomCurve3(pts),L=c.getLength(),q=Math.min(.4,ep*9/L),t=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(c.getSpacedPoints(40).slice(0,Math.max(3,Math.round(41*(1-q*.8))))),40,ep,8),m),k=new T.Mesh(new T.ConeGeometry(ep*3.4,ep*9,20),m),a=c.getPointAt(1-q),b=c.getPointAt(1);k.position.copy(a.clone().add(b).multiplyScalar(.5));k.quaternion.setFromUnitVectors(Y,b.clone().sub(a).normalize());t.renderOrder=k.renderOrder=5;this.fl.add(t,k)}
}

// enveloppe d'un poumon : sommet arrondi, base creusée posée sur le dôme du diaphragme
function poumon(s){const nu=40,nv=30,ps=[],ix=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const v=j/nv,a=i/nu*Math.PI*2,t=Math.min(1,v/.82),k=Math.sin(Math.min(1,t*1.15)*Math.PI/2)**.62*(v>.82?1-((v-.82)/.18)**1.5:1),rx=.054*k,rz=.082*k;
  let y=1.428-.285*t;const c=Math.cos(a),q=Math.sin(a),inn=c*s<0?.72:1;let x=.066*s+(1-t)*-.012*s+c*rx*inn,z=-.006+q*rz-(1-t)*.012;if(v>.82){y=1.143+.072*((v-.82)/.18)}y-=(v<=.82?Math.max(0,c*s)*.03*t:Math.max(0,c*s)*.03*(1-(v-.82)/.18));ps.push(x,y,z);if(j<nv&&i<nu){const p=j*(nu+1)+i;ix.push(p,p+nu+1,p+1,p+1,p+nu+1,p+nu+2)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g);m.name='poumon';return m}
/* ---------- coupe : côtes, poumons, diaphragme ---------- */
const anu={b:{value:0}};
function anatomie(g){const sh=`uniform float uS;vec3 respire(vec3 p,float k){float w=smoothstep(1.06,1.16,p.y)*(1.-smoothstep(1.3,1.44,p.y));p.x*=1.+.085*uS*w;p.z+=(p.z+.03)*.09*uS*w;p.y+=.007*uS*w;
 float be=smoothstep(.9,1.0,p.y)*(1.-smoothstep(1.09,1.18,p.y));
 if(k<.5){p.z+=.034*uS*be*smoothstep(-.02,.06,p.z);p.x*=1.+.045*uS*be;}
 else if(k<1.5){float h=max(0.,p.y-1.1);p.y-=h*.62*uS;}
 else if(k<2.5){float h=max(0.,min(p.y,1.28)-1.1);p.y-=h*.62*uS*(1.-smoothstep(1.25,1.4,p.y));}
 return p;}`;
 const k={skin:0,diaphragm:1,lung_l:2,lung_r:2,poumon:2};g.updateMatrixWorld(true);const ms=[];g.traverse(o=>o.isMesh&&ms.push(o));for(const o of ms){o.geometry=o.geometry.clone();for(const a of ['position','normal']){const s=o.geometry.attributes[a],f=new Float32Array(s.count*3),v=V();for(let i=0;i<s.count;i++)v.fromBufferAttribute(s,i).toArray(f,i*3);o.geometry.setAttribute(a,new T.BufferAttribute(f,3))}o.geometry.applyMatrix4(o.matrixWorld);const n=new T.Mesh(o.geometry,o.material);n.name=o.name;o.userData.n=n}
 g=new T.Group();for(const o of ms)g.add(o.userData.n);g.add(poumon(1),poumon(-1));
 g.traverse(o=>{if(!o.isMesh)return;const n=o.name.replace(/_\d+$/,'')in k?o.name.replace(/_\d+$/,''):o.name,q=k[n]??3;o.frustumCulled=false;let m;
  if(n==='skin'){m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,uniforms:{uS:anu.b},vertexShader:sh+`varying vec3 n,v;varying float y;void main(){vec3 p=respire((modelMatrix*vec4(position,1.)).xyz,0.);y=p.y;vec4 e=viewMatrix*vec4(p,1.);n=normalize(normalMatrix*normal);v=normalize(-e.xyz);gl_Position=projectionMatrix*e;}`,fragmentShader:`varying vec3 n,v;varying float y;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.6);float a=(.1+.75*f)*smoothstep(.86,.95,y);gl_FragColor=vec4(mix(vec3(.93,.72,.6),vec3(1.,.95,.88),f),a);}`});o.renderOrder=6}
  else{m=new T.MeshStandardMaterial(n==='diaphragm'?{color:'#e8452b',roughness:.5,emissive:'#7a1405',emissiveIntensity:.55,side:T.DoubleSide}:n==='poumon'?{color:'#ff9f98',roughness:.5,emissive:'#6a1a16',emissiveIntensity:.3,transparent:true,opacity:.7,side:T.DoubleSide}:/lung/.test(n)?{color:'#d9434a',roughness:.55}:/trachea|bronchi/.test(n)?{color:'#d9e6ea',roughness:.6}:/spine/.test(n)?{color:'#d9ccb2',roughness:.8}:{color:'#fff3da',roughness:.7,transparent:true,opacity:.62});
   m.onBeforeCompile=s=>{s.uniforms.uS=anu.b;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+sh).replace('#include <begin_vertex>',`vec3 transformed=respire(position,${q}.);`)};m.customProgramCacheKey=()=>'an'+q;if(/ribs|stern|clav/.test(n))o.renderOrder=4;if(n==='poumon')o.renderOrder=3}
  o.material=m});
 return g}
export {T};
