import {Scene3D,miroir} from './corps.js';import {P} from './poses.js';import {E,S,V,COUPE} from './exos.js';import * as son from './son.js';
const $=i=>document.getElementById(i),cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ez=p=>p*p*(3-2*p),fixe=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---------- préférences ---------- */
let pr={niv:{},off:{},ry:1};try{pr={...pr,...JSON.parse(localStorage.getItem('souffle-2')||'{}')}}catch{}
for(const k in E)if(!(k in pr.off))pr.off[k]=!!E[k].off;for(const s in S)if(S[s].pre&&!pr['v'+s]){pr['v'+s]=1;if(s!=='soir'){const f=S[s].pre[0][1];for(const x of S[s].ex)pr.off[x]=!f.includes(x)}}
Object.assign(son.opt,pr.son||{});const garde=()=>{pr.son={...son.opt};try{localStorage.setItem('souffle-2',JSON.stringify(pr))}catch{}};
const niv=x=>pr.niv[x]||'N',RY=[['Lent',1.3],['Posé',1],['Fluide',.82]];
/* ---------- déroulé d'un exercice ---------- */
const spec=new Map(),pose=(k,m)=>{let mi=!!m;if(k.endsWith('~')){mi=!mi;k=k.slice(0,-1)}const q=k+(mi?'~':'');if(!spec.has(q))spec.set(q,mi?miroir(P[k]):P[k]);return spec.get(q)};
function deroule(id,L,cote=0,ry=pr.ry){const e=E[id],v=e[L],m=cote===1,o={id,L,cote,e,v,segs:[],air:[],m};const push=(l,q)=>{q.t=l.at(-1)?l.at(-1).t+l.at(-1).s:0;l.push(q)};
 const natur=(d,i=4.5,x=6.5)=>{let t=0,b=0;while(t<d-1){const s=(b?x:i)*Math.max(1,ry),q=Math.min(s,d-t);push(o.air,{l:b?'Expire':'Inspire',s:q,b0:b,b1:b?0:1,libre:1});t+=q;b=b?0:1}};
 if(v.boucle){o.dur=v.sec;o.loop={s:v.boucle.s*(ry>1?1.15:1),k:v.boucle.k.map(k=>pose(k,m))};push(o.segs,{l:'Souffle libre',s:v.sec,d:v.txt,v:'*libre',rep:0,keys:[o.loop.k[0]]});natur(v.sec);o.reps=1}
 else{const c=v.cyc,fz=e.balayage?1:ry;let last=c.map(q=>q.to).filter(Boolean).at(-1)?.at(-1);const k0=v.k||e.k;const d0=v.dep||e.dep||(e.neutre&&c[0].to?.at(-1));let av=d0?pose(d0,m):last?pose(last,m):pose(k0||'deb',m),b=c.at(-1).b;o.reps=v.reps;o.depart=av;
  for(let r=0;r<v.reps;r++){const mi=m!==(!!e.alt&&r%2===1);for(const [i,q] of c.entries()){const ks=[av,...(q.to||[]).map(k=>pose(k,mi))];const s=q.s*fz;push(o.segs,{...q,s,i,b0:b,b1:q.b,keys:ks,rep:r,mi});av=ks.at(-1);b=q.b}}
  o.dur=o.segs.reduce((a,q)=>a+q.s,0);if(e.balayage)natur(o.dur,4.5,7);else o.air=o.segs}
 return o}
const duree=(id,L=niv(id))=>deroule(id,L).dur*(E[id].deux?2:1);
const ACT=s=>S[s].ex.filter(x=>!pr.off[x]),PREP=17,tot=(s,l=ACT(s))=>l.reduce((a,x)=>a+duree(x)+PREP+(E[x].deux?11:0),0),min=s=>Math.max(1,Math.round(s/60))+' min';
const tr=(l,t)=>{let i=0;while(i<l.length-1&&t>=l[i+1].t)i++;return i},niveau=(o,t)=>{const l=o.air;if(!l.length)return 0;if(t<=0)return l[0].b0;const q=l[tr(l,t)];return q.b0+(q.b1-q.b0)*ez(cl((t-q.t)/q.s))};
/* ---------- 3D partagée ---------- */
const gl=document.createElement('canvas');gl.className='gl';let sc=null,vue=null,pret=false;const file=[];
const cam=(e,v,cp,m)=>{const c=cp?COUPE:v?.camV||(v===e.A&&e.camA)||e.cam;return m?{...c,a:-c.a,c:[-c.c[0],c.c[1],c.c[2]]}:c},obj=(e,v)=>v?.obj||e.obj||[],zon=(l,m)=>m?(l||[]).map(z=>z.replace(/:([LR])/,(_,a)=>a==='L'?':R':':L')):l;
const ETI=[[[.13,1.3,.06],'Côtes',1,-.06],[[-.075,1.34,.08],'Poumons',0,-.05],[[-.09,1.17,.09],'Diaphragme',0,.12],[[.02,1.0,.13],'Ventre',1,.1]];
function etiquettes(x,w,h,b){const f=Math.max(13,Math.min(17,w*.036));x.font=`500 ${f}px Lexend,sans-serif`;x.textAlign='left';x.lineWidth=1.5;for(const [p,t,d,dy] of ETI){const q=[...p];if(t==='Diaphragme')q[1]-=.045*b;const [a,c]=sc.ecran(q,w,h),tw=x.measureText(t).width,tx=d?w-tw-16:16,ty=cl(c+dy*h,f*1.2,h-f*1.2);x.strokeStyle='#ffffffb0';x.beginPath();x.moveTo(d?tx-6:tx+tw+6,ty);x.lineTo(a,c);x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(a,c,3.5,0,7);x.fill();x.fillStyle='#0b2b30d9';x.beginPath();x.roundRect(tx-8,ty-f*.85,tw+16,f*1.7,f*.85);x.fill();x.fillStyle='#fff';x.fillText(t,tx,ty+f*.35)}}
function photo(c,q){file.push([c,q]);}
function tire([c,q]){if(!c.isConnected)return;const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;const d=Math.min(2,devicePixelRatio||1);c.width=w*d;c.height=h*d;const {e,v,m}=q;sc.taille(w,h,d);sc.plante({obj:q.cp?[]:obj(e,v),zones:q.cp||q.sz?[]:zon(q.z||e.zones,m),coupe:q.cp,mir:m});sc.zone(1);sc.souffle(q.b??0);sc.vise(cam(e,v,q.cp,m),w/h);
 if(!q.cp){const ks=q.k.map(k=>sc.etat(k)),st=ks.at(-1);sc.c.pose(st);if(e.orbite&&q.orb)sc.orbite(st,q.orb>0,.96);else if(ks.length>1)sc.fleches(ks,(q.tr||[]).map(j=>q.mi!==undefined&&q.mi?j.replace(/^[LR]/,a=>a==='L'?'R':'L'):j),.013);if(e.air&&ks.length>1)sc.air(e.air,q.b>.5,{onde:q.onde,doigts:e.doigts});if(!q.large)sc.vise(sc.cadre(st,cam(e,v,0,m),obj(e,v).length?.17:.1),w/h)}else if(q.fl)sc.flechesCoupe(q.fl>0);
 sc.rend();const x=c.getContext('2d');x.drawImage(gl,0,0,c.width,c.height);if(q.cp&&w>230){x.scale(d,d);etiquettes(x,w,h,q.b||0)}sale=true}
let sale=true,tw=0,th=0;
function regle(){if(!vue)return;const b=vue.boite,w=b.clientWidth,h=b.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!w)return;if(sale||w!==tw||h!==th){sc.taille(w,h,d);tw=w;th=h;const l=vue.lab;if(l){l.width=w*d;l.height=h*d}vue.dirty=1;sale=false}}
const monte=(boite,o)=>{boite.prepend(gl);vue={boite,tx:0,ty:0,...o};sale=true},demonte=()=>{vue=null;gl.remove()};
// dessine un exercice à l'instant t ; coupe : vue du diaphragme
function dessine(o,t,cp,dt,op={}){const {e,v,m}=o;if(vue.dirty||vue.o!==o||vue.cp!==cp){vue.o=o;vue.cp=cp;vue.boite.classList.toggle('cp',!!cp);vue.dirty=0;vue.fk='';sc.plante({obj:cp?[]:obj(e,v),zones:cp?[]:zon(e.zones,m),coupe:cp,mir:m})}
 const n=niveau(o,t),i=tr(o.segs,t),q=o.segs[i],p=cl((t-q.t)/q.s);sc.souffle(fixe?q.b1??0:n);let st;
 if(!cp){if(o.loop)st=sc.tourne(o.loop.k.map(k=>sc.etat(k)),fixe?0:Math.max(0,t)/(o.loop.s/o.loop.k.length));else{const ks=q.keys.map(k=>sc.etat(k));st=sc.c.entre(ks,fixe?1:ez(p))}sc.c.pose(st);
  if(q.z&&vue.zk!==q.z[0]){vue.zk=q.z[0];sc.plante({obj:obj(e,v),zones:q.z,mir:m})}
  if(e.orbite){if(q.l==='Inspire'||q.l==='Expire')sc.orbite(st,q.l==='Inspire',ez(p));else sc.orbite(st,q.b===1,1)}
  else{const fk=o.loop?'':q.keys.length>1&&op.fl!==0?i+'':'';if(vue.fk!==fk){vue.fk=fk;if(fk)sc.fleches(q.keys.map(k=>sc.etat(k)),(o.L==='A'&&e.trA||e.tr).map(j=>q.mi?j.replace(/^[LR]/,a=>a==='L'?'R':'L'):j));else sc.vide();if(fk&&e.air)sc.air(e.air,q.b1>q.b0,{onde:q.l==='Mmm',doigts:e.doigts})}
   if(sc.fl.children.length){const a=q.keys.length>1?.95*cl(1.25-p*1.1):0;sc.fl.children.forEach(k=>k.material.opacity=a)}}}
 else{const f=q.b1>q.b0+.05?1:q.b1<q.b0-.05?-1:0;if(vue.fk!==f){vue.fk=f;f?sc.flechesCoupe(f>0):sc.vide()}}
 const h=e.vibre&&q.l==='Mmm'?.7+.3*Math.sin(performance.now()/45):.86+.14*Math.sin(performance.now()/420);sc.zone(h);
 vue.dr=(vue.dr||0)+dt;const w=vue.boite;sc.vise(cam(e,v,cp,m),w.clientWidth/w.clientHeight,vue.tx+(fixe?0:Math.sin(vue.dr*.35)*(cp?9:4)),vue.ty);sc.rend();
 if(vue.lab){const x=vue.lab.getContext('2d'),d=vue.lab.width/w.clientWidth;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w.clientWidth,w.clientHeight);if(cp)etiquettes(x,w.clientWidth,w.clientHeight,n)}
 return {q,i,p,n}}
function tourne(b){let a=null;b.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;a=[e.clientX,e.clientY,vue?.tx||0,vue?.ty||0];b.setPointerCapture(e.pointerId)});b.addEventListener('pointermove',e=>{if(!a||!vue)return;vue.tx=a[2]-(e.clientX-a[0])*.6;vue.ty=cl(a[3]+(e.clientY-a[1])*.25,-14,50)});for(const n of ['pointerup','pointercancel'])b.addEventListener(n,()=>a=null)}
/* ---------- écrans ---------- */
const ic={ret:'<path d="M15 5l-7 7 7 7"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',play:'<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',pause:'<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="3"/>',av:'<path d="M6 6l8 6-8 6zM17.5 6v12"/>',ar:'<path d="M18 6l-8 6 8 6zM6.5 6v12"/>',s:'<path d="M9 5l7 7-7 7"/>',i:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.2"/>'},I=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ic[n]}</svg>`;
const grad=s=>`--c1:${S[s].c[0]};--c2:${S[s].c[1]}`;
const vig=(c,s)=>{const [x,k]=S[s].vig;photo(c,{e:E[x],v:E[x].N,k:[P[k]],sz:1,b:.5})};
const seg=(id,l,cur)=>`<div class="seg" id="${id}" role="group">${l.map(([t,v])=>`<button data-v="${v}" aria-pressed="${String(v)===String(cur)}">${t}</button>`).join('')}</div>`;
const inter=(k,t,d,v)=>`<label class="inter"><span><b>${t}</b>${d?`<small>${d}</small>`:''}</span><input type="checkbox" id="r-${k}" data-r="${k}" ${v?'checked':''}></label>`;
const web=/github\.io$|^localhost$/.test(location.hostname),inst=web&&/iPhone|iPad/.test(navigator.userAgent)&&!navigator.standalone;
if(web&&'serviceWorker' in navigator){const av=navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js').catch(()=>{});let deja=0;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(av&&!deja){deja=1;const f=()=>J?setTimeout(f,4000):location.reload();f()}})}
function conseil(){const h=new Date().getHours();return h<11?'reveil':h<18?'maison':'soir'}
function accueil(){const c=conseil(),q=Object.keys(S).filter(s=>s!==c),h=new Date().getHours();
 $('v').innerHTML=`<div class="acc"><header>${inst?'<p class="inst">Pour installer l’appli : touche Partager dans Safari, puis « Sur l’écran d’accueil ».</p>':''}<h1>Souffle</h1><p>${h<11?'Ce matin':h<18?'Cet après-midi':'Ce soir'}, commence par ça.</p></header>
 <article class="hero" style="${grad(c)}"><canvas class="ph" id="ph0"></canvas><div><h2>${S[c].n}</h2><p>${S[c].d}</p><div class="bt"><button class="go" data-j="${c}">${I('play')}Commencer, ${min(tot(c))}</button><a class="btn" href="#s-${c}">Voir les exercices</a></div></div></article>
 <div class="grille">${q.map(s=>`<a class="tuile" href="#s-${s}" style="${grad(s)}"><canvas class="ph" data-s="${s}"></canvas><b>${S[s].n}</b><span>${min(tot(s))}</span></a>`).join('')}</div>
 <section class="reg"><h2>Réglages</h2><div class="duo"><div><h3>Rythme du souffle</h3><p class="d">Lent si tu débutes ou si le tempo te semble court.</p>${seg('ry',RY,pr.ry)}</div>
 <div>${inter('voix','Voix','Annonce chaque exercice et guide la première répétition',son.opt.voix)}${inter('sons','Sons','Nappe qui monte et descend avec le souffle, bols',son.opt.sons)}${inter('musique','Garder ma musique','À cocher à la salle. Le mode silencieux coupe alors les sons.',son.opt.musique)}</div></div></section>
 <section class="reg"><h2>Quand faire quoi</h2><div class="duo t"><div><h3>Matin</h3><p>Réveil du corps, tous les jours. Ajoute le souffle du matin quand tu as dix minutes de plus.</p></div><div><h3>À la salle</h3><p>Étirements après la séance, sur les muscles que tu viens de travailler. Avant de soulever lourd, préfère des mouvements dynamiques.</p></div><div><h3>Avant un appel</h3><p>Sang-froid : cinq soupirs suffisent.</p></div><div><h3>Soir</h3><p>Relâchement, ou juste le soupir cyclique si tu es pressé.</p></div><div><h3>Semaines 1 et 2</h3><p>Reste au niveau normal partout. Laisse le souffle énergisant décoché.</p></div><div><h3>Semaines 3 et 4</h3><p>Passe en avancé les exercices que tu fais sans y penser, un par un.</p></div></div></section>
 <section class="reg"><h2>Prudence et sources</h2><div class="duo t"><div><h3>Arrête si ça ne va pas</h3><p>Douleur, vertige ou malaise : stop, assieds-toi, respire normalement. En cas de problème de santé connu, demande d’abord l’avis d’un médecin.</p></div>
 <div><h3>Qi gong</h3><p><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5359459">Une synthèse de 19 essais</a> sur le Baduanjin complet relève des progrès de sommeil, d’équilibre et de souplesse. Le qi est une notion traditionnelle, pas une grandeur mesurée.</p></div>
 <div><h3>Soupir cyclique</h3><p><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9873947">Un essai d’un mois</a>, à cinq minutes par jour : plus d’effet sur les émotions positives que la méditation.</p></div>
 <div><h3>Étirements</h3><p><a href="https://pubmed.ncbi.nlm.nih.gov/40513717/">Un consensus de 20 experts</a> les recommande pour gagner en amplitude et réduire la raideur, pas pour éviter les blessures ni récupérer plus vite.</p></div>
 <div><h3>Fascias et rouleau</h3><p>Le rouleau soulage et assouplit à court terme, mais <a href="https://pubmed.ncbi.nlm.nih.gov/31256353/">rien ne prouve qu’il « libère » les fascias</a>. L’effet passe surtout par le système nerveux.</p></div>
 <div><h3>Crédits</h3><p>Personnage : données MakeHuman (CC0). Coupe anatomique : BodyParts3D © The Database Center for Life Science (CC BY 4.0), modifiée par open-anatomy-3d puis pour cette appli. Voix de synthèse : Supertonic.</p></div></div></section></div>`;
 vig($('ph0'),c);document.querySelectorAll('.tuile .ph').forEach(x=>vig(x,x.dataset.s))}
const dose=(id,L)=>{const e=E[id],v=e[L];return (v.boucle||e.balayage?(v.sec<100?v.sec+' secondes':Math.round(v.sec/60)+' minutes'):id==='boost'?(v.reps>1?v.reps+' tours':'1 tour'):v.reps+(e.alt?' fois, en alternant':' fois'))+(e.deux?' par côté':'')};
function seance(s){const q=S[s],L=q.ex.map(niv),lv=L.every(x=>x==='N')?'N':L.every(x=>x==='A')?'A':'',on=ACT(s);
 $('v').innerHTML=`<div class="sea" style="${grad(s)}"><header><a class="rond" href="#" aria-label="Retour à l’accueil">${I('ret')}</a><canvas class="ph" id="ph0"></canvas><div><h1>${q.n}</h1><p>${q.d}</p></div></header>
 <div class="corps"><div class="barre">${seg('lv',[['Normal','N'],['Avancé','A']],lv)}<p class="d">Le niveau s’applique à toute la séance. Tu peux aussi le changer exercice par exercice.</p></div>
 ${q.pre?`<div class="puces">${q.pre.map(([t,l],i)=>{const w=l||q.ex.filter(x=>!E[x].off);return `<button data-pre="${i}" aria-pressed="${w.length===on.length&&w.every(x=>on.includes(x))}">${t}<small>${min(tot(s,w))}</small></button>`}).join('')}</div>`:''}
 <ol class="liste">${q.ex.map(x=>`<li class="${pr.off[x]?'off':''}"><a href="#e-${x}"><canvas class="ph" data-x="${x}"></canvas><span><b>${E[x].n}</b><small>${dose(x,niv(x))} · ${niv(x)==='A'?'avancé':'normal'}</small></span></a><label><input type="checkbox" data-o="${x}" ${pr.off[x]?'':'checked'} aria-label="Inclure ${E[x].n}"></label></li>`).join('')}</ol></div>
 <div class="pied"><button class="go" data-j="${s}" ${on.length?'':'disabled'}>${I('play')}Commencer, ${min(tot(s))}</button></div></div>`;
 vig($('ph0'),s);document.querySelectorAll('.liste .ph').forEach(c=>{const e=E[c.dataset.x],v=e[niv(e.id)];mini(c,e,v)})}
function mini(c,e,v){if(e.coupe&&e.id!=='sos')return photo(c,{e,v,cp:1,b:.7});const o=deroule(e.id,e.A===v?'A':'N'),q=o.loop?o.loop.k:null,g=o.segs.find(s=>s.keys.length>1);photo(c,{e,v,k:[q?q[0]:g?g.keys.at(-1):o.depart],b:.5})}
let ex=null;
function fiche(id){const e=E[id],L=niv(id),v=e[L],s=Object.keys(S).find(k=>S[k].ex.includes(id)),ord=S[s].ex,ix=ord.indexOf(id);
 const o=deroule(id,L,0,pr.ry),vus=[];
 if(e.coupe){vus.push([{e,v,k:[pose(v.k||e.k)],b:.3},'Position de départ',(L==='A'&&e.posA)||e.pos],[{e,v,cp:1,b:1,fl:1},'Inspire','Le diaphragme descend et s’aplatit. Les côtes s’écartent, le ventre se gonfle, l’air entre.'],[{e,v,cp:1,b:0,fl:-1},'Expire','Le diaphragme se relâche et remonte en dôme. Les côtes se referment, l’air sort.'])}
 else if(o.loop)[...new Set(o.loop.k)].slice(0,3).forEach((k,i,a)=>vus.push([{e,v,k:i?[a[i-1],k]:[k],tr:e.trP||e.tr,b:.5},['Départ','Puis','Puis de l’autre côté'][i],i?i===1?v.txt:'Et on recommence, sans à-coup.':e.pos]));
 else if(e.balayage)vus.push([{e,v,k:[P.mu0],z:['machoire','plexus','bassin'],b:.5},'Balayage',e.balayage.map(z=>z[1]).join(', ')+'. '+(L==='A'?'Une minute':'Environ 35 secondes')+' par zone.']);
 else{const u=[],bo=id==='boost',p0=(L==='A'&&e.posA)||e.pos;if(!e.orbite)vus.push([{e,v,k:[o.depart],b:0},'Départ',e.neutre?p0+' '+o.segs[0].d:p0]);for(const q of o.segs.filter(q=>q.rep===0&&(q.keys.length>1&&new Set(q.keys).size>1||q.l==='Pousse'||q.l==='Poumons vides'))){const c=bo?q.l:q.l+q.keys.length+q.d;if(u.includes(c)||u.length>4)continue;u.push(c);vus.push([{e,v,k:q.keys,tr:L==='A'&&e.trA||e.tr,mi:q.mi,b:q.b,onde:q.l==='Mmm',orb:e.orbite?(q.b?1:-1):0},q.l,q.d])}}
 const tp=o.air===o.segs?o.segs.filter(q=>q.rep===0).slice(0,id==='boost'?2:9):null,mx=tp&&tp.reduce((a,q)=>a+q.s,0);
 $('v').innerHTML=`<div class="fic" style="${grad(s)}"><header><a class="rond" href="#s-${s}" aria-label="Retour à la séance">${I('ret')}</a><div class="scene" id="fs"><i class="lune"></i><canvas class="lab"></canvas><p class="aide">Glisse pour tourner autour</p></div></header>
 <div class="corps"><h1>${e.n}</h1><p class="d">${[e.o,dose(id,L)].filter(Boolean).join(' · ')}</p>${seg('lx',[['Normal','N'],['Avancé','A']],L)}
 <p class="plus">${L==='A'?'<b>En avancé.</b> '+v.plus:'<b>En normal.</b> Le bon point de départ. En avancé : '+e.A.plus.charAt(0).toLowerCase()+e.A.plus.slice(1)}</p>
 ${e.alerte?`<p class="alerte">${e.alerte}</p>`:''}<p class="but">${e.but}</p>${e.zones.length&&e.zt?`<p class="leg"><i></i>${e.zt}</p>`:''}
 <h2>Le geste, étape par étape</h2><ol class="etapes">${vus.map(([,t,d],i)=>`<li class="${vus[i][0].cp?'cp':''}"><canvas class="ph" data-i="${i}"></canvas><b>${t}</b><p>${d}</p></li>`).join('')}</ol>
 ${tp&&id!=='boost'?`<h2>Le rythme</h2><div class="tempo">${tp.map(q=>`<div style="flex:${q.s/mx*100}" class="${q.b1>q.b0+.05?'mo':q.b1<q.b0-.05?'de':q.b1>.5?'ha':'ba'}"><i></i>${q.s/mx>.14?`<span>${q.l}</span>`:''}</div>`).join('')}</div><p class="d">Plus la barre est large, plus la phase est longue. La voix et la nappe te donnent le tempo.</p>`:''}
 <h2>Ce qui fait la différence</h2><dl class="det">${e.det.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
 <h2>Ce que tu dois sentir</h2><p>${e.sens}</p><h2>Erreurs fréquentes</h2><dl class="err">${e.err.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
 <nav class="sv">${ix?`<a href="#e-${ord[ix-1]}">${I('ret')}<span>${E[ord[ix-1]].n}</span></a>`:'<i></i>'}${ord[ix+1]?`<a href="#e-${ord[ix+1]}"><span>${E[ord[ix+1]].n}</span>${I('s')}</a>`:''}</nav></div>
 <div class="pied"><button class="go" data-j1="${id}">${I('play')}Essayer cet exercice</button></div></div>`;
 document.querySelectorAll('.etapes .ph').forEach(c=>photo(c,vus[c.dataset.i][0]));ex={o,t:0,cp:!!e.coupe};const b=$('fs');b.classList.toggle('cp',ex.cp);monte(b,{lab:b.querySelector('.lab')});tourne(b)}
function route(){const h=location.hash.slice(1);file.length=0;ex=null;if(!J)demonte();if(h.startsWith('e-')&&E[h.slice(2)])fiche(h.slice(2));else if(h.startsWith('s-')&&S[h.slice(2)])seance(h.slice(2));else accueil();if(route.k!==h){scrollTo(0,0);route.k=h}}
/* ---------- lecteur ---------- */
let J=null,idx={};fetch('voix/index.json').then(r=>r.json()).then(j=>idx=j).catch(()=>{});
const VX={...V,premierx:'Premier exercice.',prochainx:'Prochain exercice.',dernierx:'Dernier exercice.'},clip=t=>t?t.startsWith('*')?idx[VX[t.slice(1)]]:idx[t]:null,say=(...t)=>{const c=t.map(clip).filter(Boolean);if(c.length)son.dis(...c.map(x=>x[0]))};
let verrou;const eveil=async()=>{try{verrou=await navigator.wakeLock?.request('screen')}catch{}};
function lance(s,solo){son.ouvre();eveil();const l=solo?[solo]:ACT(s);if(!l.length)return;const it=[];l.forEach(x=>(E[x].deux?[0,1]:[0]).forEach(c=>it.push(deroule(x,niv(x),E[x].deux?c:0))));
 J={s,solo,it,i:0,on:true};son.prepare(['premierx','prochainx','dernierx','cote','fini','dernier'].map(k=>clip('*'+k)?.[0]));$('jeu').hidden=false;document.body.classList.add('plein');$('jeu').style.cssText=grad(s);$('jnom').textContent=S[s].n;
 $('jseg').innerHTML=l.map(x=>`<i style="flex:${duree(x)}"><b></b></i>`).join('');monte($('jscene'),{lab:$('jlab')});prepa(0);$('jpp').focus()}
const txtPos=o=>(o.L==='A'&&o.e.posA)||o.e.pos;
function prepa(i){const o=J.it[i],p=J.it[i-1],cot=o.cote===1&&p?.id===o.id;J.i=i;J.o=o;J.mode='prep';J.t=0;J.si=-1;J.ai=-1;J.dit=0;J.dep=0;J.cot=cot;const c=idx[o.e.n+'. '+txtPos(o)],chg=JSON.stringify(obj(o.e,o.v))!==JSON.stringify(p?obj(p.e,p.v):[]);
 J.T=cot?11:Math.max(15,(c?c[1]:txtPos(o).length/13)+8.8)+(chg&&!cot?4:0);J.demo=0;son.silence(.8);son.tais();son.annonce();son.prepare([c?.[0],...o.segs.filter(q=>q.rep===0).map(q=>clip(q.v)?.[0])]);
 $('jrep').innerHTML=o.reps>1&&o.reps<=15&&!o.loop?Array.from({length:o.reps},()=>'<i></i>').join(''):'';$('jeu').dataset.m='prep';$('jprec').disabled=i===0}
function phase(){J.mode='exo';J.t=0;J.si=-1;J.ai=-1;$('jeu').dataset.m='exo';vue.dirty=1}
function suivant(){if(J.i<J.it.length-1)prepa(J.i+1);else{J.mode='fin';J.on=false;son.silence(1.5);son.fin();setTimeout(()=>J?.mode==='fin'&&say('*fini'),2600);$('jeu').dataset.m='fin';verrou?.release?.()}}
function quitte(){son.silence(.5);son.tais();verrou?.release?.();J=null;$('jeu').hidden=true;document.body.classList.remove('plein');demonte();route()}
const met=(i,v)=>{const e=$(i);if(e.textContent!==v)e.textContent=v};
function joue(dt){const o=J.o,e=o.e;if(J.on)J.t+=dt;let etat,tv;
 if(J.mode==='prep'){const r=J.T-J.t;if(J.on){if(!J.dit&&J.t>1.5){J.dit=1;J.cot?say('*cote'):J.solo?say(e.n+'. '+txtPos(o)):say(J.i===0?'*premierx':J.i===J.it.length-1||J.it.slice(J.i).every(q=>q.id===o.id)?'*dernierx':'*prochainx',e.n+'. '+txtPos(o))}if(!J.dep&&r<2.5){J.dep=1;son.depart()}}
  J.demo+=J.on?dt:0;const cp=!!e.coupe&&J.t>J.T*.62;const T=o.loop?1e9:o.segs.filter(q=>q.rep<(e.alt?2:1)).reduce((a,q)=>a+q.s,0);etat=dessine(o,r<2.6?0:(J.demo%T),cp,dt);tv=-Math.max(0,r);
  met('jmot',J.cot?'Change de côté':'Prépare-toi');met('jtxt',J.cot?'Même exercice, de l’autre côté.':txtPos(o));$('jeu').style.setProperty('--pr',cl(J.t/J.T));if(r<=0){phase();return}}
 else if(J.mode==='exo'){etat=dessine(o,J.t,!!e.coupe,dt);tv=J.t;const {q,i}=etat;
  if(i!==J.si){const deb=q.rep!==o.segs[J.si]?.rep;J.si=i;if(J.on){if(q.rep===0&&q.v)say(q.v);else if(deb&&q.rep===o.reps-1&&o.reps>3&&o.id!=='boost')say('*dernier');else if(e.balayage&&q.v)say(q.v)}}
  const a=tr(o.air,J.t),z=o.air[a];if(a!==J.ai&&J.on){J.ai=a;son.souffle(z.l,Math.max(.3,z.t+z.s-J.t),niveau(o,J.t),z.b1)}
  if(o.loop&&J.on){const b=Math.floor(J.t/(o.loop.s/2));if(b!==J.bt){J.bt=b;if(o.loop.s<8)son.bois(b%2?440:523,.1)}}
  met('jmot',e.balayage||o.loop?(o.loop?'Souffle libre':q.l):q.l==='Repose'?'Relâche':q.l);met('jtxt',q.d||'');[...$('jrep').children].forEach((k,j)=>k.className=j<q.rep?'f':j===q.rep?'c':'');if(J.t>=o.dur){suivant();return}}
 else{met('jmot','Séance terminée');met('jtxt','Reste encore une respiration ou deux avant de reprendre.');etat=dessine(o,o.dur-.01,!!e.coupe,dt,{fl:0});tv=o.dur}
 $('jscene').style.setProperty('--air',etat.n.toFixed(3));vague(o,tv);met('jex',J.mode==='fin'?'Bien joué':e.n+(e.deux?o.cote?', deuxième côté':', premier côté':''));
 let u=-1,cur='';const B=$('jseg').children;for(let k=0;k<J.it.length;k++){const w=J.it[k];if(w.id!==cur){cur=w.id;u++}const f=J.mode==='fin'||k<J.i?1:k>J.i?0:J.mode==='exo'?J.t/o.dur:0;w.f=f;w.u=u}for(let k=0;k<B.length;k++){const l=J.it.filter(w=>w.u===k);B[k].firstChild.style.width=l.reduce((a,w)=>a+w.f,0)/l.length*100+'%'}
 const ic2=J.mode==='fin'?'x':J.on?'pause':'play';if($('jpp').dataset.i!==ic2){$('jpp').dataset.i=ic2;$('jpp').innerHTML=I(ic2==='x'?'ok':ic2);$('jpp').setAttribute('aria-label',{x:'Terminer',pause:'Mettre en pause',play:'Reprendre'}[ic2])}}
// vague de respiration : la bille suit la courbe, la suite arrive par la droite
function vague(o,t){const c=$('jvague'),w=c.clientWidth,h=c.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!w)return;if(c.width!==Math.round(w*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);
 const x0=w*.3,v=Math.min(62,w/9.5),haut=16,bas=h-34,y=n=>bas-(bas-haut)*n,f=p=>y(p>o.dur?niveau(o,o.dur):niveau(o,p)),c1=getComputedStyle($('jeu')).getPropertyValue('--c1');
 const tracé=(a,b)=>{x.beginPath();for(let q=a;q<=b;q+=3)x[q===a?'moveTo':'lineTo'](q,f(t+(q-x0)/v))};
 tracé(0,w);x.lineTo(w,bas+8);x.lineTo(0,bas+8);const g=x.createLinearGradient(0,haut,0,bas+8);g.addColorStop(0,c1+'66');g.addColorStop(1,c1+'08');x.fillStyle=g;x.fill();
 x.lineCap='round';x.lineJoin='round';x.lineWidth=4;x.strokeStyle='#ffffff40';tracé(0,x0);x.stroke();x.strokeStyle=c1;tracé(Math.floor(x0/3)*3,w);x.stroke();
 x.font='500 15px Lexend,sans-serif';x.textAlign='center';for(const q of o.air){const a=x0+(q.t-t)*v,b=a+q.s*v;if(b<0||a>w)continue;const l=q.l==='Repose'?'':q.l,m=x.measureText(l).width;if(!l||q.s*v<m+4)continue;const on=t>=q.t&&t<q.t+q.s;x.fillStyle=on?'#fff':'#ffffff8c';x.fillText(l,cl((a+b)/2,Math.min(b-m/2,m/2+4),Math.max(a+m/2,w-m/2-4)),h-8)}
 const by=f(t);x.fillStyle='#ffd15c40';x.beginPath();x.arc(x0,by,19,0,7);x.fill();x.fillStyle='#ffd15c';x.beginPath();x.arc(x0,by,10.5,0,7);x.fill()}
/* ---------- boucle ---------- */
let av=0;function pas(n){requestAnimationFrame(pas);const dt=Math.min(.1,(n-av)/1000||0);av=n;if(!sc)return;
 if(file.length&&!J){const f=performance.now();while(file.length&&performance.now()-f<24)tire(file.shift())}
 if(!vue)return;regle();if(J)joue(dt);else if(ex){const r=vue.boite.getBoundingClientRect();if(r.bottom<0)return;ex.t+=fixe?0:dt;const T=ex.o.loop?1e9:ex.o.segs.filter(q=>q.rep<(ex.o.e.alt?2:1)).reduce((a,q)=>a+q.s,0);const e=dessine(ex.o,ex.t%T,ex.cp,dt);vue.boite.style.setProperty('--air',e.n.toFixed(3))}}
/* ---------- gestes ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset,g=b.closest('.seg');
 if(D.j)lance(D.j);else if(D.j1)lance(Object.keys(S).find(k=>S[k].ex.includes(D.j1)),D.j1);
 else if(D.pre!==undefined){const s=location.hash.slice(3),q=S[s],l=q.pre[+D.pre][1]||q.ex.filter(x=>!E[x].off);for(const x of q.ex)pr.off[x]=!l.includes(x);garde();route()}
 else if(g){if(g.id==='ry')pr.ry=+D.v;if(g.id==='lv')for(const x of S[location.hash.slice(3)].ex)pr.niv[x]=D.v;if(g.id==='lx')pr.niv[location.hash.slice(3)]=D.v;garde();const y=scrollY,id=g.id;route();scrollTo(0,y);$(id)?.querySelector(`[data-v="${D.v}"]`)?.focus({preventScroll:true})}});
document.addEventListener('change',e=>{const D=e.target.dataset;if(D.o){pr.off[D.o]=!e.target.checked;garde();const y=scrollY;route();scrollTo(0,y)}if(D.r){son.opt[D.r]=e.target.checked;garde()}});
$('jpp').onclick=()=>{if(J.mode==='fin')return quitte();J.on=!J.on;if(J.on){son.reprise();J.ai=-1;eveil()}else son.pause()};
const va=d=>{son.reprise();J.on=true;const k=J.i+d;if(J.mode==='fin')return;if(d<0&&J.mode==='exo'&&J.t>4)return prepa(J.i);if(k<0)return prepa(0);k>=J.it.length?suivant():prepa(k)};
$('jprec').onclick=()=>va(-1);$('jsuiv').onclick=()=>va(1);$('jpret').onclick=()=>{if(J.mode==='prep'){son.reprise();J.on=true;son.tais();J.dit=1;J.t=Math.max(J.t,J.T-2.45)}};$('jx').onclick=quitte;
$('json').onclick=()=>{const m=son.opt.sons||son.opt.voix;if(m)son.opt.av=[son.opt.sons,son.opt.voix];const [s,v]=m?[false,false]:son.opt.av||[true,true];son.opt.sons=s;son.opt.voix=v;if(m){son.silence(.3);son.tais()}else if(J)J.ai=-1;muet();garde()};
const muet=()=>{const m=son.opt.sons||son.opt.voix;$('json').setAttribute('aria-pressed',m);$('json').textContent=m?'Son activé':'Son coupé'};muet();
addEventListener('keydown',e=>{if(!J||e.target.closest('input'))return;if(e.key==='Escape')quitte();if(e.target.closest('button'))return;if(e.code==='Space'){e.preventDefault();$('jpp').click()}if(e.key==='ArrowRight')va(1);if(e.key==='ArrowLeft')va(-1)});
document.addEventListener('visibilitychange',()=>{if(J&&document.hidden&&J.on&&J.mode!=='fin'){J.on=false;son.pause()}});
addEventListener('hashchange',()=>{if(J)quitte();else route()});let lg=innerWidth;addEventListener('resize',()=>{sale=true;if(innerWidth!==lg&&!J){lg=innerWidth;const y=scrollY;route();scrollTo(0,y)}});tourne($('jscene'));
route();requestAnimationFrame(pas);
(async()=>{try{sc=await new Scene3D(gl).charge();await document.fonts?.ready;$('att')?.remove();window.__sc=sc}catch(e){console.error(e);const a=$('att');if(a)a.textContent='Le personnage 3D n’a pas pu se charger. Vérifie ta connexion et recharge la page.'}})();
// au rechargement par une nouvelle version, on retrouve la séance en pause
window.claude?.hot?.snapshot?.(()=>J&&J.mode!=='fin'?{s:J.s,solo:J.solo,i:J.i}:{});
Object.assign(window,{__J:()=>J,__saute:t=>{J.t=t},__lance:lance});
