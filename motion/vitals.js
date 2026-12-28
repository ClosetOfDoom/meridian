/* GODLIKE/COMBAT: paski życia (F.vitals). Pokazują dokładnie stan z F.damage.state (punkty: życie, pancerz, tarcza), bez własnych liczb.
   Pasek dostają: cel pod celownikiem lub na lock-onie, ranni w ostatnich RECENT s i ci, którzy właśnie atakują. Bierne zwierzęta nigdy.
   Stała pula POOL elementów; wybór celów i test zasłonięcia co 0,1 s, co klatkę tylko rzut na ekran i zmiana transform/opacity.
   Boss ma duży pasek #boss: ślad ubytku, progi faz, płyty pancerza i stan rdzenia Lewiatana. */
import {setText} from './dom.js';
export const POOL=8,RECENT=5;
const KEY='mer_vitals_v1',clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),NAME={beast:'BESTIA PUSTKI',manta:'PŁASZCZKA',raid:'NAJEŹDŹCA',hostile:'DRAPIEŻNIK',solid:'STACJA'};
export function vitals(G,F,X){
 const T=G.THREE,{S,H,camera,lock}=G,V=()=>new T.Vector3(),v=V(),top=V(),pos=V(),opts={bars:true,nums:true};
 try{Object.assign(opts,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
 const css=document.createElement('style');css.textContent=`
#vit{position:absolute;inset:0;pointer-events:none;overflow:hidden;contain:strict;z-index:1}
#vit .v{position:absolute;left:0;top:0;width:92px;margin-left:-46px;opacity:0;transform-origin:50% 100%;will-change:transform,opacity}
#vit .n{font:800 9px/11px system-ui;letter-spacing:.1em;color:#fff2c4;text-align:center;text-shadow:0 0 2px #000,0 1px 2px #000;white-space:nowrap}
#vit .b{position:relative;height:5px;background:#0a0818d9;border:1.5px solid #000;box-shadow:0 0 0 1px #ffc92899;border-radius:2px;overflow:hidden}
#vit .b i,#vit .a i{position:absolute;inset:0;transform-origin:0 50%;display:block}
#vit .t{background:#fff4d6}#vit .h{background:#e8361f;border-top:1px solid #ff8a4a}
#vit .a{position:relative;height:3px;margin-bottom:2px;background:#0a0818d9;border:1px solid #000;border-radius:2px;overflow:hidden;display:none}
#vit .a i{background:#9cc4e8}#vit .a.s i{background:#5fe0ff}
#vit .k{position:absolute;left:0;top:0;width:92px;height:92px;margin:-46px 0 0 -46px;opacity:0;will-change:transform,opacity;color:#ffe08a}
#vit .k i{position:absolute;width:17.4%;height:17.4%;border:0 solid currentColor}#vit .k .lt{left:0;top:0;border-width:3px 0 0 3px}#vit .k .rt{right:0;top:0;border-width:3px 3px 0 0}#vit .k .rb{right:0;bottom:0;border-width:0 3px 3px 0}#vit .k .lb{left:0;bottom:0;border-width:0 0 3px 3px}
#vit .k.on{color:#ffb21c}
#ret.manual.blocked{background:transparent!important;box-shadow:0 0 0 1.5px #ff5a3c,0 0 3px 2px #000a;border-radius:1px;transform:translate(-50%,-50%) rotate(45deg)!important}
#boss .bar{position:relative}#boss .bar i{position:absolute;inset:0;z-index:1}#boss .bar i.tr{background:#fff4d6;z-index:0;transition:none;transform-origin:0 50%}
#boss .bar u{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:#000c;z-index:2}
#boss .pl{display:flex;gap:4px;justify-content:center;margin-top:7px}#boss .pl s{width:34px;height:5px;background:#0a0818d9;border:1px solid #000;position:relative;overflow:hidden}
#boss .pl s i{position:absolute;inset:0;background:#b98cff;transform-origin:0 50%}#boss .pl s.x{background:#ff8a2a;box-shadow:0 0 5px #ff8a2a}
#boss .st{font:700 11px/1.3 system-ui;letter-spacing:.12em;color:#ffe9bd;margin-top:5px;text-shadow:0 1px 2px #000}`;document.head.append(css);
 const root=document.createElement('div');root.id='vit';document.getElementById('hud').append(root);
 const pool=Array.from({length:POOL},()=>{const el=document.createElement('div');el.className='v';el.innerHTML='<div class="n"></div><div class="a"><i></i></div><div class="b"><i class="t"></i><i class="h"></i></div>';root.append(el);
  return {el,name:el.children[0],arm:el.children[1],armI:el.children[1].firstChild,tr:el.querySelector('.t'),hp:el.querySelector('.h'),o:null,k:'',pr:0,op:0,opT:0,seen:true,h:1,trail:1,wait:0,sH:-1,sT:-1,sA:-1,die:0,at:V()}});
 // narożniki wokół celu: słabe = potencjalny cel pod celownikiem, pełne = lock-on (nie jest to drugi celownik)
 const mark0=document.createElement('div');mark0.className='k';for(const c of ['lt','rt','rb','lb'])mark0.append(Object.assign(document.createElement('i'),{className:c})); // rogi z prostokątów: obrys SVG w tej skali kompilował osobny potok karty (118 ms w chwili namierzenia)
 const reach=(el,x,y,k)=>{const w=Math.round(92*k);if(el._w!==w){el._w=w;el.style.width=el.style.height=w+'px';el.style.margin=-w/2+'px 0 0 '+-w/2+'px'}el.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)'};root.append(mark0);
 const recent=new Map();
 const mark=o=>{recent.set(o,S.t);if(recent.size>40)for(const [k,t] of recent)if(S.t-t>RECENT)recent.delete(k)};
 F.combat?.on(r=>{if(r.kind!=='mob')mark(r.o)});
 const D=F.damage,passive=(k,o)=>k==='mob'&&!o.hostile;
 const radius=(k,o)=>k==='ship'?X.FS.rad(o):k==='beast'?o.L*.24:k==='solid'?o.parts[0].radius:k==='manta'?5:5.5*(o.sc||1);
 const isBoss=(k,o)=>k==='beast'&&(o.boss||o.encounter);
 /* ——— wybór: priorytet lock-on > pod celownikiem > atakujący > ranny ——— */
 const cand=[];let cn=0;
 function add(o,pr){if(!o)return;const k=D.kindOf(o);if(passive(k,o)||isBoss(k,o)||!D.alive(o))return;const p=D.posOf(k,o);if(!p)return;const d=p.distanceTo(H.pos);if(d>(k==='mob'||k==='manta'?220:7000))return;
  for(let i=0;i<cn;i++)if(cand[i].o===o){cand[i].pr=Math.max(cand[i].pr,pr);return}
  const c=cand[cn]||(cand[cn]={});c.o=o;c.k=k;c.pr=pr-d*1e-5;cn++}
 function choose(){
  cn=0;add(F.aim?.lock.o,5);add(F.aim?.focus?.()?.o,4);if(lock.p&&lock.o&&lock.kind!=='ast')add(lock.o,4);
  for(const e of X.ships()){const a=e.ai;if(a&&e.m.visible&&(a.s==='counter'||a.s==='chase')&&e.m.position.distanceToSquared(H.pos)<9e6)add(e,3)}
  for(const be of X.beasts)if(!be.boss&&!be.encounter&&(be.state==='tele'||be.state==='lunge')&&X.beastOK(be))add(be,3);
  const z=F.life?.zone;if(z?.root.visible){for(const o of z.people)if(o.hostile&&o.hp>0&&o.world&&(o.warn>0||o.raid&&o.world.distanceTo(H.pos)<45))add(o,3);for(const o of z.sky.actors)if(o.hostile&&o.hp>0&&(o.mode==='warn'||o.mode==='dive'))add(o,3)}
  for(const [o,t] of recent)if(S.t-t<RECENT)add(o,2);
  for(let i=1;i<cn;i++)for(let j=i;j>0&&cand[j].pr>cand[j-1].pr;j--){const t=cand[j];cand[j]=cand[j-1];cand[j-1]=t}
  const n=opts.bars?Math.min(cn,POOL):0;
  for(const e of pool)if(e.o&&!e.die){let keep=false;for(let i=0;i<n;i++)if(cand[i].o===e.o){keep=true;e.pr=cand[i].pr;break}if(!keep){if(D.alive(e.o))e.gone=true;else e.die=.7}else e.gone=false}
  for(let i=0;i<n;i++){const c=cand[i];if(pool.some(e=>e.o===c.o))continue;const e=pool.find(e=>!e.o);if(!e)break;take(e,c)}}
 function take(e,c){const s=D.state(c.o);e.o=c.o;e.k=c.k;e.pr=c.pr;e.gone=false;e.die=0;e.h=e.trail=clamp(s.hp/s.hpMax,0,1);e.wait=0;e.seen=true;e.opT=0;
  setText(e.name,c.k==='ship'?c.o.tp?.n||'':c.k==='mob'?NAME[c.o.raid?'raid':'hostile']:NAME[c.k]||'')}
 const scale=(el,key,e,x)=>{x=Math.round(x*200)/200;if(e[key]!==x){e[key]=x;el.style.transform='scaleX('+x+')'}};
 const fade=(e,x,dt)=>{e.op+=clamp(x-e.op,-dt*6,dt*9);const o=Math.round(e.op*20)/20;if(e.opS!==o){e.opS=o;e.el.style.opacity=o}};
 /* Pierwsze malowanie paska i znacznika każe przeglądarce skompilować ich efekty (120–240 ms stania klatki w środku walki).
    Dlatego zaraz po starcie próbny pasek z pancerzem i znacznik są przez WARM s rysowane z niewidocznym kryciem .01. */
 const WARM=.6;let warm=WARM;
 const probe=pool[0].el.cloneNode(true),probeK=mark0.cloneNode(true);probe.children[0].textContent='PRÓBA';probe.children[1].style.display='block';
 probe.style.cssText='opacity:.01;transform:translate(300.4px,200.3px) translateY(-100%) scale(.9)';probeK.style.cssText='opacity:.01;transform:translate(400.4px,300.3px)';
 for(const q of probe.querySelectorAll('.t,.h'))q.style.transform='scaleX(.7)';root.append(probe,probeK);
 let pickT=0,losI=0,losT=0;const mk={el:mark0,op:0,o:null};
 function update(dt){
  if(warm>0&&(warm-=dt)<=0){probe.remove();probeK.remove()}
  const hide=!!(F.talk||S.over||window.__PAUSE||F.life?.trip);
  if((pickT-=dt)<=0){pickT=.1;choose()}
  if((losT-=dt)<=0){losT=.025;const e=pool[losI++%POOL];if(e.o&&!e.die){const p=D.posOf(e.k,e.o);e.seen=!p||!F.aim||F.aim.clear(camera.position,p,e.o,Math.max(3,radius(e.k,e.o)))}}
  const w=innerWidth,h=innerHeight;
  for(const e of pool){if(!e.o)continue;
   if(e.die){if(e.die>0&&(e.die-=dt)<=0)e.die=-1;e.h=0}else{const s=D.state(e.o),x=D.alive(e.o)?clamp(s.hp/s.hpMax,0,1):0;if(x<=0)e.die=.7;
    if(x<e.h-1e-4)e.wait=.38;e.h=x;const am=s.shieldMax||s.armorMax,a=s.shieldMax?s.shield:s.armor;
    if(e.am!==am){e.am=am;e.arm.style.display=am?'block':'none';e.arm.className=s.shieldMax?'a s':'a'}if(am)scale(e.armI,'sA',e,a/am);
    const p=D.posOf(e.k,e.o);if(p)e.at.copy(p)}
   if(e.wait>0)e.wait-=dt;else if(e.trail>e.h)e.trail=Math.max(e.h,e.trail-dt*Math.max(.55,(e.trail-e.h)*2.4));else e.trail=e.h;
   scale(e.hp,'sH',e,e.h);scale(e.tr,'sT',e,e.trail);
   const r=radius(e.k,e.o);top.copy(e.at).addScaledVector(v.set(0,1,0).applyQuaternion(camera.quaternion),r*1.12+(e.k==='mob'?1:0));const dist=top.distanceTo(camera.position);v.copy(top).project(camera);
   const on=v.z<1&&Math.abs(v.x)<1.02&&v.y>-1.02&&v.y<1.6,want=!hide&&opts.bars&&on&&e.seen&&!e.gone?(e.die?clamp(e.die*2.5,0,1):1):0;
   fade(e,want,dt);if((e.gone||e.die<0)&&e.op<=0){e.o=null;continue}
   if(e.op>0&&on){const ref=e.k==='mob'||e.k==='manta'?70:900,k=clamp(Math.pow(ref/Math.max(dist,1),.35),.62,1.25);
    e.el.style.transform='translate('+((v.x*.5+.5)*w).toFixed(1)+'px,'+Math.max(34,(.5-v.y*.5)*h-4).toFixed(1)+'px) translateY(-100%) scale('+k.toFixed(2)+')'}}
  marker(dt,hide,w,h);boss(dt)}
 function marker(dt,hide,w,h){
  const L=F.aim?.lock,on=!!L?.o,o=on?L.o:F.aim?.focus?.()?.o||(lock.p&&lock.o&&lock.kind!=='ast'?lock.o:null) /* w locie z mieczem: dokładnie ten cel, do którego doleci cios */,k=o?D.kindOf(o):'';
  let want=0;if(o&&!hide&&D.alive(o)&&!(!on&&passive(k,o))){const p=D.posOf(k,o),r=radius(k,o);pos.copy(p);const d=pos.distanceTo(camera.position);v.copy(pos).project(camera);
   if(v.z<1&&Math.abs(v.x)<1.1&&Math.abs(v.y)<1.1){const px=clamp(r*1.15/d*camera.projectionMatrix.elements[5]*h*.5,13,h*.42);want=on?.95:.38;reach(mark0,(v.x*.5+.5)*w,(.5-v.y*.5)*h,px/46)}}
  if(mk.on!==on){mk.on=on;mark0.classList.toggle('on',on)}fade(mk,want,dt)}
 /* ——— boss ——— */
 const bossEl=document.getElementById('boss'),bar=bossEl?.querySelector('.bar'),B={trail:1,wait:0,h:1,o:null,sT:-1};let tr,pl,stt;
 if(bar){tr=document.createElement('i');tr.className='tr';bar.prepend(tr);pl=document.createElement('div');pl.className='pl';stt=document.createElement('div');stt.className='st';bossEl.append(pl,stt)}
 function boss(dt){
  const b=F.boss;if(!bar)return;if(!b||b.state==='dead'){B.o=null;return}
  if(B.o!==b){B.o=b;B.max=0;B.h=B.trail=clamp(b.hp/b.max,0,1);for(const u of bar.querySelectorAll('u'))u.remove();for(const f of b.encounter?[.6,.3]:b.fin?[.5]:[]){const u=document.createElement('u');u.style.left=f*100+'%';bar.append(u)}
   pl.textContent='';B.pl=(b.encounter?.plates||[]).map(q=>{const s=document.createElement('s'),i=document.createElement('i');s.append(i);pl.append(s);return {s,i,v:-1}})}
  const x=clamp(b.hp/b.max,0,1);if(x<B.h-1e-4)B.wait=.45;B.h=x;if(B.wait>0)B.wait-=dt;else if(B.trail>x)B.trail=Math.max(x,B.trail-dt*Math.max(.25,(B.trail-x)*2));else B.trail=x;scale(tr,'sT',B,B.trail);
  const E=b.encounter;let t='';
  if(E){const P=E.plates||[];if(B.pl.length!==P.length){B.o=null;return}const ph=E.phase??(x>.6?1:x>.3?2:3);let up=0;P.forEach((q,i)=>{B.max=Math.max(B.max||0,q.hp);const c=B.pl[i],k=clamp(q.hp/(q.max||B.max||1),0,1);if(q.hp>0)up++;if(c.v!==k){c.v=k;c.i.style.transform='scaleX('+k+')';c.s.className=k<=0?'x':''}});
   const show=ph>=2;if(B.show!==show){B.show=show;pl.style.display=show?'flex':'none'}
   t=!E.open?'NIETYKALNY':ph>=2&&P.length?(up<P.length?'RDZEŃ ODSŁONIĘTY · PŁYTY '+up+'/'+P.length:'PANCERZ · PŁYTY '+up+'/'+P.length):b.state==='recover'?'ODSŁONIĘTY':'';t='FAZA '+['I','II','III'][clamp(ph,1,3)-1]+(t?' · '+t:'')}
  else{pl.style.display='none';if(b.fin)t='FAZA '+(b.p2?'II':'I')}
  setText(stt,t)}
 /* ——— przełączniki w panelu pauzy ——— */
 function set(k,x){opts[k]=x;try{localStorage.setItem(KEY,JSON.stringify(opts))}catch{}for(const b of btns)b.setAttribute('aria-pressed',String(opts[b.dataset.vit]))}
 const btns=[];if(X.panel){const el=document.createElement('div');el.className='gfx';el.innerHTML='<h4>Walka</h4><div class="ps" role="group" aria-label="Informacje w walce"></div>';for(const [k,l] of [['bars','Paski życia'],['nums','Liczby obrażeń']]){const b=document.createElement('button');b.type='button';b.textContent=l;b.dataset.vit=k;b.onclick=()=>set(k,!opts[k]);b.setAttribute('aria-pressed',String(opts[k]));el.lastChild.append(b);btns.push(b)}X.panel.after(el)}
 return {update,mark,opts,set,pool,root,marker:mark0,has:o=>pool.some(e=>e.o===o&&e.op>.1),visible:()=>pool.filter(e=>e.o&&e.op>.5).map(e=>({o:e.o,k:e.k,h:e.h,trail:e.trail,name:e.name.textContent}))}}
