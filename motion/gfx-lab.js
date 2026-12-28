/* LABORATORIUM GRAFIKI (tylko dev): ?gfxlab=1. Import warunkowy w game.js, więc bez parametru nie ma ani pliku w sieci, ani pracy w klatce.
   Klawisze: F2 panel · F4 przed/po · F7 podział ekranu · F9 zamrożony świat (WASD/QE lot kamery, mysz z LPM obrót, kółko tempo) · F10 zamrożona kamera
     F6 nagraj / zatrzymaj powtórkę · Insert zrzut · Pause ukryj wszystko do nagrań
   Rejestr efektów: F.lab.add([{id,l,group,get,set,min,max,step,base,off,heavy}]).
     get()/set(v) .. bieżąca siła; set musi być tani (przy podziale wołany dwa razy na klatkę), chyba że heavy:true (efekt poza porównaniem)
     base .. wartość w obrazie „przed” (dzisiejsza „Wysoka”); domyślnie = off, czyli nowa technika jest „przed” wyłączona. off .. wartość wyłączenia (domyślnie min)
   Moduł wczytany wcześniej niż laboratorium: (window.__LABQ??=[]).push({...}) – kolejka jest wchłaniana, później push rejestruje od razu.
   API dla testów i nagrań: F.lab (= window.__LAB), zwracane na końcu pliku. */
import {SK,setSkins} from './skins.js';
import {MSAA} from './gfx.js';
import {RL,TD} from './relief.js';
import {SKY} from './skylight.js';
const STORE='mer_gfxlab_v1';
export function gfxLab(G){
 const {THREE:T,renderer:R,composer,camera,scene,S,H,keys,gfx,comic,bloom,skyU}=G,F=()=>window.F;
 const real=performance.now.bind(performance),rand=Math.random;
 const items=new Map(),errors=[];
 const fail=(w,e)=>{if(errors.length<20)errors.push(w+': '+(e?.message||e));console.warn('[gfx-lab]',w,e)};

 /* — rejestr — */
 function add(list){
  for(const o of [].concat(list||[])){
   if(!o?.id||typeof o.set!=='function')continue;
   const it={l:o.id,group:'Inne',min:0,max:1,step:.05,...o};it.off??=it.min;it.base??=it.off;
   try{it.val=it.get?+it.get():it.base}catch(e){fail(it.id,e);it.val=it.base}
   it.last=it.val!==it.off?it.val:it.base!==it.off?it.base:it.max;it.now=it.val;items.set(it.id,it)
  }
  ui.dirty=true;return items.size
 }
 const put=(it,v)=>{if(it.now===v)return;it.now=v;try{it.set(v)}catch(e){fail(it.id,e)}};
 function set(id,v){const it=items.get(id);if(!it||!Number.isFinite(+v))return false;v=Math.min(it.max,Math.max(it.min,+v));it.val=v;if(v!==it.off)it.last=v;if(it.heavy||cmp.shown==='po')put(it,v);ui.dirty=true;return it.val}
 const on=id=>{const it=items.get(id);return !!it&&it.val!==it.off};
 const toggle=(id,v)=>{const it=items.get(id);return it?set(id,(v??!on(id))?it.last:it.off):false};
 const get=id=>items.get(id)?.val;

 /* — porównanie: „przed” = wartości base (albo tylko wskazany efekt wyłączony), „po” = suwaki — */
 const cmp={mode:'po',focus:null,x:.5,shown:'po'};
 const before=it=>cmp.focus?it.id===cmp.focus?it.off:it.val:it.base;
 function show(w){for(const it of items.values())if(!it.heavy)put(it,w==='przed'?before(it):it.val);cmp.shown=w}
 function compare(mode,focus){if(focus!==undefined)cmp.focus=focus&&items.has(focus)?focus:null;if(mode)cmp.mode=['po','przed','podzial'].includes(mode)?mode:'po';show(cmp.mode==='przed'?'przed':'po');ui.dirty=true;return {...cmp}}
 const split=(x=.5,focus)=>{cmp.x=Math.min(.98,Math.max(.02,x));return compare('podzial',focus)};

 /* — zegar: gra dostaje zegar laboratorium (krok = wielokrotność 1/8 ms), więc zamrożenie, krok i powtórka nie zależą od czasu maszyny — */
 let c=0,seen=0,prev=0,inside=false,exact=false;
 performance.now=()=>!c?real():inside&&exact?c:c+Math.min(50,Math.max(0,real()-seen));
 const st={world:false,steps:0,seed:null,hidden:false,panel:true,calls:0};
 function seed(n){
  if(n==null){st.seed=null;Math.random=rand;return null}
  st.seed=n>>>0;let a=st.seed;st.calls=0;
  Math.random=()=>{st.calls++;a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};ui.dirty=true;return st.seed}

 /* — kamera: przypięcie, wolny lot przy zamrożonym świecie, nazwane miejsca — */
 let pin=null,speed=30;const fly={},V=new T.Vector3(),Q=new T.Quaternion(),X=new T.Vector3(1,0,0);
 const grabCam=()=>({p:camera.position.clone(),q:camera.quaternion.clone(),fov:camera.fov});
 function useCam(k){camera.position.copy(k.p);camera.quaternion.copy(k.q);if(camera.fov!==k.fov){camera.fov=k.fov;camera.updateProjectionMatrix()}camera.updateMatrixWorld(true)}
 const freezeCam=(v=!pin)=>{pin=v?pin||grabCam():null;ui.dirty=true;return !!pin};
 const freezeWorld=(v=!st.world)=>{v=!!v;if(v===st.world)return v;st.world=v;st.steps=0;if(v){st.mine=!pin;freezeCam(true)}else{for(const k in fly)fly[k]=false;S.dx=S.dy=0;if(st.mine)freezeCam(false)}ui.dirty=true;return v};
 function moveCam(d){
  if(!pin)return;V.set((fly.KeyD?1:0)-(fly.KeyA?1:0),(fly.KeyE?1:0)-(fly.KeyQ?1:0),(fly.KeyS?1:0)-(fly.KeyW?1:0));
  if(V.lengthSq())pin.p.addScaledVector(V.normalize().applyQuaternion(pin.q),speed*d*(fly.ShiftLeft?4:1))}
 function turnCam(dx,dy){if(!pin)return;const b=F()?.landed||F()?.near;V.set(0,1,0);if(b?.ctr)V.copy(pin.p).sub(b.ctr).normalize();pin.q.premultiply(Q.setFromAxisAngle(V,-dx*.0035)).multiply(Q.setFromAxisAngle(X,-dy*.0035)).normalize()}
 const slots=()=>{try{return JSON.parse(localStorage.getItem(STORE))?.slots||{}}catch(_){return {}}};
 const keep=s=>{try{localStorage.setItem(STORE,JSON.stringify({v:1,slots:s}))}catch(e){fail('zapis',e)}};
 let pend=null;
 function saveSlot(name='A'){
  const f=F(),k=pin||grabCam(),pos=f?.capturePos?.()||null,b=f?.planets?.find(b=>b.n===pos?.pl);
  const o=slots();o[name]={pos,cam:{pl:b?.n||null,p:(b?k.p.clone().sub(b.ctr):k.p).toArray(),q:k.q.toArray(),fov:k.fov},hour:b?.eco?b.hour??null:null,
   foot:b&&f.landed===b?{p:H.pos.clone().sub(b.ctr).toArray(),hd:f.hd?.toArray()||null}:null};keep(o);ui.dirty=true;return o[name]}
 function loadSlot(name='A'){
  const o=slots()[name],f=F();if(!o)return false;freezeWorld(false);
  const b=f?.planets?.find(b=>b.n===o.cam.pl);if(o.cam.pl&&!b)return false;
  if(o.pos&&f?.restorePos&&!f.restorePos(o.pos))return false;
  // wczytanie zapisu stawia bohatera nad planetą (stamtąd ląduje gracz); laboratorium stawia go od razu tam, gdzie stał
  if(o.foot&&b){f.landed=b;f.gy=undefined;f.lb=1;f.dock=null;f.ja=f.jv=0;f.jcOn=false;S.hover=false;H.pos.fromArray(o.foot.p).add(b.ctr);if(o.foot.hd)f.hd=new T.Vector3(...o.foot.hd)}
  const p=new T.Vector3(...o.cam.p);if(b)p.add(b.ctr);pin={p,q:new T.Quaternion(...o.cam.q),fov:o.cam.fov};
  pend=o.hour!=null?{n:30,hour:o.hour}:null;ui.dirty=true;return true}
 const dropSlot=n=>{const o=slots();delete o[n];keep(o);ui.dirty=true};

 /* — migawka stanu: zwykłe pola (liczby, flagi, napisy, wektory) obiektów gry. Stany prywatne modułów wyrównuje bieg bez wejścia (settle) — */
 const plain=v=>v===null||v===undefined||typeof v==='number'||typeof v==='boolean'||typeof v==='string';
 function take(o,refs=[]){const r=[];for(const k of Object.keys(o)){const d=Object.getOwnPropertyDescriptor(o,k);if(d.get||d.set||!d.writable)continue;const v=d.value;
   if(plain(v)||refs.includes(k))r.push([k,v,0]);else if(v.isVector3||v.isQuaternion||v.isColor)r.push([k,v.clone(),1]);else if(Array.isArray(v)&&v.length<9&&v.every(x=>typeof x==='number'))r.push([k,v.slice(),2])}return r}
 function give(o,r){for(const [k,v,m] of r)try{if(m===1&&o[k]?.copy)o[k].copy(v);else if(m===2&&Array.isArray(o[k]))o[k].splice(0,o[k].length,...v);else o[k]=m===1?v.clone():m===2?v.slice():v}catch(e){fail('pole '+k,e)}}
 function parts(){
  const f=F(),l=[[S],[H],[window.__MS]];
  if(f){l.push([f,['landed','near','dock']],[f.W],[f.pose],[f.boss],[f.camRig?.st]);
   for(const o of [...(f.life?.zone?.people||[]),...(f.ships||[])]){l.push([o]);const m=o.m||o.mesh||o.g;if(m?.isObject3D)l.push([{position:m.position,quaternion:m.quaternion}])}}
  for(const a of Object.values(G.acts||{}))l.push([a]);if(G.mixer)l.push([G.mixer]);return l.filter(x=>x[0])}
 const snap=()=>({cam:grabCam(),las:F()?.forest?.scinka?.()||null, // drzewa ścięte w nagraniu wracają przed powtórką: inaczej cios trafia w pustkę
  parts:parts().map(([o,refs])=>[o,take(o,refs)])});
 function restore(s){F()?.forest?.cofnij?.(s.las);for(const [o,r] of s.parts)give(o,r);useCam(s.cam)}

 /* — powtórka: wejście i krok każdej klatki + stan początkowy i ziarno — */
 const IN=['dx','dy','fdx','fdy','mx','my','lmb','lmbDown','lmbUp','aim'],MINE=new Set(['F2','F4','F6','F7','F9','F10','Insert','Pause']);
 const rep={rec:null,play:null,tape:null,last:null,i:0,ev:[]};
 let core=null,pinned=null;
 const clear=()=>{for(const k in keys)keys[k]=false;for(const k of IN)S[k]=typeof S[k]==='number'?0:false};
 function tick(ms,strict){c+=ms;seen=real();inside=true;exact=!!strict;try{core(c)}finally{inside=exact=false}}
 function settle(n){const nr=window.__NOREN;window.__NOREN=true;try{for(let i=0;i<n;i++){clear();tick(1000/64,true)}}finally{window.__NOREN=nr}}
 function level(s,sd){restore(s);seed(sd);settle(90);restore(s);clear();seed(sd)} // to samo wyrównanie przed nagraniem i przed każdą powtórką
 function record(v=!rep.rec,sd=7){
  if(v){if(rep.play||rep.rec)return !!rep.rec;freezeWorld(false);const s=snap(),kept=st.seed;level(s,sd);rep.tape=rep.rec={snap:s,seed:sd,f:[],path:[],kept};rep.ev.length=0}
  else if(rep.rec){const k=rep.rec.kept;rep.rec=null;seed(k)}
  ui.dirty=true;return !!rep.rec}
 const pose=()=>({h:H.pos.toArray(),p:camera.position.toArray(),q:camera.quaternion.toArray(),fov:camera.fov,hp:S.hp,r:st.calls});
 // opt: mode 'po'|'przed'|'podzial', focus = id efektu, pin:false = własna kamera zamiast nagranej (rozjazd zawsze liczony z własnej), onFrame(i) po klatce
 function play(opt={}){
  if(!rep.tape?.f.length||rep.rec||rep.play)return Promise.resolve(null);freezeWorld(false);const back={lock:S.lockAs,mode:cmp.mode,focus:cmp.focus,pin,seed:st.seed};pin=null;
  if(opt.mode||opt.focus!==undefined)compare(opt.mode||cmp.mode,opt.focus);
  level(rep.tape.snap,rep.tape.seed);rep.i=0;ui.dirty=true;
  return new Promise(ok=>{rep.play={...opt,back,ok,d:[],cam:[],rng:-1}})}
 function endPlay(){
  const p=rep.play;rep.play=null;clear();S.lockAs=p.back.lock;seed(p.back.seed);pin=p.back.pin;if(p.mode||p.focus!==undefined)compare(p.back.mode,p.back.focus);
  const stat=a=>{const s=a.slice().sort((x,y)=>x-y);return {med:+s[s.length>>1].toFixed(5),max:+s.at(-1).toFixed(5)}};
  rep.last={frames:p.d.length,hero:stat(p.d),camera:stat(p.cam),firstOff:p.d.findIndex(x=>x>.5),rngOff:p.rng,hp:[rep.tape.path[p.d.length-1].hp,p.hp]};ui.dirty=true;p.ok(rep.last)}
 function feed(f){
  for(const e of f.ev){const o={bubbles:true,cancelable:true,...e.o},t=e.canvas?R.domElement:document.body;
   t.dispatchEvent(e.t==='wheel'?new WheelEvent(e.t,o):e.t[0]==='k'?new KeyboardEvent(e.t,o):new MouseEvent(e.t,o))}
  for(const k in keys)keys[k]=false;for(const k of f.k)keys[k]=true;IN.forEach((k,i)=>S[k]=f.s[i]);S.lockAs=f.l}

 /* — pomiary — */
 const N=600,ring=()=>({a:new Float32Array(N),n:0,push(v){this.a[this.n++%N]=v},clear(){this.n=0},sorted(){return Array.from(this.a.subarray(0,Math.min(N,this.n))).sort((x,y)=>x-y)}});
 const pick=(s,p)=>s.length?+s[Math.min(s.length-1,Math.floor(p*s.length))].toFixed(2):null;
 const ft=ring(),cpu=ring(),gpu=ring(),info={calls:0,tris:0};R.info.autoReset=false;
 const gl=R.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
 const tq={on:!!ext,detail:false,free:[],q:[],fid:0,open:null,frames:new Map(),pass:{},arm:null};
 function qBegin(name){if(!tq.on||tq.open||tq.q.length>400)return;const q=tq.free.pop()||gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q);tq.open={q,name,f:tq.fid,arm:tq.arm}}
 function qEnd(){if(!tq.open)return;gl.endQuery(ext.TIME_ELAPSED_EXT);tq.q.push(tq.open);tq.open=null}
 function qPoll(){
  if(!tq.q.length&&!tq.frames.size)return;const bad=gl.getParameter(ext.GPU_DISJOINT_EXT);
  while(tq.q.length){const x=tq.q[0];if(!gl.getQueryParameter(x.q,gl.QUERY_RESULT_AVAILABLE))break;
   const ms=gl.getQueryParameter(x.q,gl.QUERY_RESULT)/1e6;tq.q.shift();tq.free.push(x.q);
   const f=tq.frames.get(x.f)||{sum:0,arm:x.arm,bad:false,by:{}};f.sum+=ms;f.by[x.name]=(f.by[x.name]||0)+ms;f.bad||=bad;tq.frames.set(x.f,f)}
  const low=tq.q[0]?.f??tq.fid+1;
  for(const [id,f] of tq.frames)if(id<low){tq.frames.delete(id);if(f.bad)continue;gpu.push(f.sum);
   if(tq.detail)for(const k in f.by)(tq.pass[k]??=ring()).push(f.by[k])
   if(f.arm&&ab)ab.take(f.arm,f.sum)}
 }
 // nazwa przebiegu w trybie szczegółowym (osobne zapytanie na każde renderer.render)
 let passName='';const draw=R.render;
 const label=(s,cam)=>{if(s===scene)return cam.isOrthographicCamera?'mapa cieni':'scena';const u=s.material?.uniforms;if(u?.shadowTex)return s.material.fragmentShader.includes('sceneTex')?'światło, AO, mgła':'smugi światła';return passName||'inne'};
 R.render=function(s,cam){if(!tq.detail||!tq.on)return draw.call(this,s,cam);qBegin(label(s,cam));try{return draw.call(this,s,cam)}finally{qEnd()}};
 const named=new WeakSet();
 function namePasses(){for(const p of composer.passes)if(!named.has(p)){named.add(p);const r=p.render,n=p===bloom?'bloom':p===comic?'obraz końcowy':p.uniforms?.uAsp?'soczewka':p.uniforms?.toneMappingExposure||p.material?.name==='OutputShader'||p.isOutputPass?'tone mapping':'';p.render=function(){passName=n;return r.apply(this,arguments)}}}
 function stats(){const a=ft.sorted(),b=cpu.sorted(),g=gpu.sorted(),avg=a.reduce((x,y)=>x+y,0)/(a.length||1);
  return {frames:a.length,fps:avg?+(1000/avg).toFixed(1):0,frame:pick(a,.5),p95:pick(a,.95),p99:pick(a,.99),cpu:pick(b,.5),cpuP95:pick(b,.95),gpu:tq.on?pick(g,.5):null,gpuP95:tq.on?pick(g,.95):null,
   calls:info.calls,tris:info.tris,textures:R.info.memory.textures,geometries:R.info.memory.geometries,programs:R.info.programs?.length||0,
   passes:tq.detail?Object.fromEntries(Object.entries(tq.pass).map(([k,o])=>[k,+(o.sorted()[Math.min(N,o.n)>>1]).toFixed(3)])):null}}
 const resetStats=()=>{ft.clear();cpu.clear();gpu.clear();tq.pass={}};
 // pomiar parami: efekt włączony / wyłączony na przemian przy zamrożonym świecie (blok 12 klatek, pierwsze 4 po zmianie odrzucone; dolny kwartyl, bo obce obciążenie karty tylko wydłuża czasy)
 let ab=null;
 function abTest(id,blocks=16){
  const it=items.get(id);if(!it||ab)return Promise.resolve(null);const was=st.world,val=it.val,hi=val!==it.off?val:it.last;freezeWorld(true);
  return new Promise(ok=>{const g={on:[],off:[]},p={on:[],off:[]},len=12,skip=4;let n=0;
   ab={take(arm,ms){g[arm].push(ms)},cpu(arm,ms){p[arm].push(ms)},
    next(){
     if(n>=blocks*len){tq.arm=null;if(n++<blocks*len+30&&tq.on)return;ab=null;set(id,val);freezeWorld(was);
      const m=a=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[a.length>>2]:null},d=o=>{const x=m(o.on),y=m(o.off);return x==null||y==null?null:{on:+x.toFixed(3),off:+y.toFixed(3),d:+(x-y).toFixed(3),n:[o.on.length,o.off.length]}};ok({id,gpu:d(g),cpu:d(p)});return}
     const arm=Math.floor(n/len)%2?'off':'on';if(n%len===0)set(id,arm==='on'?hi:it.off);tq.arm=n%len>=skip?arm:null;n++}}})}

 /* — rysowanie: przechwycone composer.render — */
 const render0=composer.render,size=new T.Vector2();
 let streak=1; // mnożnik smug prędkości (wartość uniformu liczy gra co klatkę)
 function paint(){const u=comic.uniforms.uStr,v=u.value;u.value=v*streak;try{render0.call(composer)}finally{u.value=v}}
 composer.render=function(){
  if((rep.rec||rep.play)&&inside)pinned=pose(); // własna kamera gry, zanim nadpisze ją nagrana
  const k=rep.play&&rep.play.pin!==false&&rep.tape.path[rep.i];
  if(k)useCam({p:V.fromArray(k.p),q:Q.fromArray(k.q),fov:k.fov});else if(pin)useCam(pin);
  tq.fid++;if(tq.detail)namePasses();else qBegin('klatka');
  try{
   if(cmp.mode!=='podzial')paint();
   else{ // dwa rysowania tej samej klatki gry; wycięcie dotyczy tylko ostatniego przebiegu na ekran (cele pośrednie mają własne)
    R.getSize(size);const x=Math.round(size.x*cmp.x);
    try{show('przed');R.setScissorTest(true);R.setScissor(0,0,x,size.y);paint();show('po');if(gfx.light)gfx.light.twin=true;R.setScissor(x,0,size.x-x,size.y);paint()}
    finally{if(gfx.light)gfx.light.twin=false;R.setScissorTest(false);R.setScissor(0,0,size.x,size.y)}
   }
  }finally{qEnd()}
 };
 /* — zrzut: odczyt w tym samym zadaniu co rysowanie — */
 const shot=(type='image/png',q=.92)=>{const u=inside,e=exact;inside=exact=true;try{composer.render()}finally{inside=u;exact=e}return R.domElement.toDataURL(type,q)};
 function pair(focus,type='image/jpeg'){const b={...cmp};let a,z;try{compare('przed',focus??null);a=shot(type);if(gfx.light)gfx.light.twin=true;compare('po');z=shot(type)}finally{if(gfx.light)gfx.light.twin=false;compare(b.mode,b.focus)}return {przed:a,po:z}}
 const save=()=>{const a=document.createElement('a');a.href=shot();a.download='meridian-'+(F()?.landed?.n||'kosmos').toLowerCase()+'-'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+(cmp.mode==='po'?'':'-'+cmp.mode)+'.png';a.click();return a.download};

 /* — klatka — */
 G.wrapFrame(orig=>{core=orig;return now=>{
  const raw=prev?now-prev:16;prev=now;if(!c)c=Math.round(now*8)/8;if(raw>0&&raw<2000)ft.push(raw);
  if(F()&&F().lab!==api)F().lab=api;
  if(tq.on)qPoll();ab?.next();R.info.reset();const t0=real();
  if(st.world&&!st.steps){ // świat stoi: tylko kamera i obraz; zegar shaderów też stoi
   moveCam(Math.min(.05,raw/1000));S.dx=S.dy=0;S.lmbDown=S.lmbUp=false;seen=real();
   if(!window.__NOREN){inside=exact=true;try{comic.uniforms.uTime.value=skyU.uT.value=c*.001;composer.render()}finally{inside=exact=false}}
  }else if(rep.play){
   const P=rep.play,f=rep.tape.f[rep.i],k=rep.tape.path[rep.i];feed(f);pinned=null;tick(f.d,true);const me=pinned||pose();
   P.d.push(Math.hypot(...me.h.map((v,i)=>v-k.h[i])));P.cam.push(Math.hypot(...me.p.map((v,i)=>v-k.p[i])));P.hp=me.hp;if(P.rng<0&&me.r!==k.r)P.rng=rep.i;
   P.onFrame?.(rep.i);if(++rep.i>=rep.tape.f.length)endPlay()
  }else if(rep.rec){
   const r=rep.rec,f={d:Math.min(50,Math.max(1,Math.round(raw*8)/8)),k:Object.keys(keys).filter(k=>keys[k]),s:IN.map(k=>S[k]),l:G.locked(),ev:rep.ev.splice(0)};r.f.push(f);pinned=null;tick(f.d,true);r.path.push(pinned||pose());if(r.f.length>=7200)record(false)
  }else{
   if(st.steps)st.steps--;tick(st.world?1000/64:Math.min(50,Math.max(0,Math.round(raw*8)/8)));
   if(pend&&--pend.n<=0){F()?.life?.hour?.(pend.hour);pend=null}
  }
  if(dust.off&&(c-dust.t>500||c<dust.t))dustOff(); // nowe cząstki gasną razem ze starymi
  const t=real()-t0;cpu.push(t);if(ab&&tq.arm)ab.cpu(tq.arm,t);info.calls=R.info.render.calls;info.tris=R.info.render.triangles;
  if(!st.hidden&&st.panel)ui.draw(now)
 }});
 const step=(n=1)=>{freezeWorld(true);st.steps+=n;return st.steps};

 /* — wejście: zapis zdarzeń do powtórki, blokada prawdziwych podczas odtwarzania, klawisze laboratorium — */
 const note=e=>{const k=e.type[0]==='k';return {t:e.type,canvas:!k&&e.target===R.domElement,o:k?{code:e.code,key:e.key,repeat:e.repeat,shiftKey:e.shiftKey}:{button:e.button,buttons:e.buttons,clientX:e.clientX,clientY:e.clientY,deltaY:e.deltaY||0}}};
 let drag=false;
 for(const t of ['keydown','keyup','mousedown','mouseup','wheel','mousemove'])addEventListener(t,e=>{
  if(!e.isTrusted&&rep.play)return; // zdarzenie z taśmy
  if(MINE.has(e.code)){if(t==='keydown'&&!e.repeat)KEY[e.code]();e.preventDefault();e.stopImmediatePropagation();return}
  if(e.target instanceof Node&&(box.contains(e.target)||line.contains(e.target))&&!drag)return;
  if(rep.play){if(t==='keydown'&&e.code==='Escape')rep.i=rep.tape.f.length-1;e.stopImmediatePropagation();return}
  if(st.world&&t[0]==='k'&&/^(Key[WASDQE]|ShiftLeft)$/.test(e.code)){fly[e.code]=t==='keydown';e.stopImmediatePropagation();return}
  if(st.world&&t[0]!=='k'){
   if(t==='mousedown'&&e.button===0)drag=true;if(t==='mouseup')drag=false;if(t==='wheel')speed=Math.min(2e4,Math.max(1,speed*Math.exp(-e.deltaY*.0015)));
   if(t==='mousemove'&&(drag||document.pointerLockElement))turnCam(e.movementX,e.movementY);
   e.stopImmediatePropagation();return}
  if(rep.rec&&t!=='mousemove')rep.ev.push(note(e))
 },{capture:true,passive:true});
 const hide=(v=!st.hidden)=>{st.hidden=!!v;ui.draw(0,true);return st.hidden};
 const KEY={F2:()=>{st.panel=!st.panel;ui.draw(0,true)},F4:()=>compare(cmp.mode==='przed'?'po':'przed'),F7:()=>cmp.mode==='podzial'?compare('po'):split(cmp.x),F9:()=>freezeWorld(),F10:()=>freezeCam(),F6:()=>record(),Insert:save,Pause:()=>hide()};

 /* — panel — */
 const css=document.createElement('style');css.textContent=`#gfxlab{position:fixed;right:8px;top:8px;width:330px;max-height:calc(100vh - 16px);overflow:auto;z-index:99998;background:#0b1020ee;color:#e6edf8;border:1px solid #41557a;border-radius:6px;padding:8px 10px;font:12px/1.35 system-ui;text-align:left;text-shadow:none;letter-spacing:0;user-select:none;cursor:default}
#gfxlab pre{margin:0 0 6px;font:11px/1.4 ui-monospace,Consolas,monospace;color:#cfe0f5;white-space:pre-wrap}#gfxlab h5{margin:8px 0 2px;font:700 11px system-ui;color:#ffcf5a}
#gfxlab .r{display:grid;grid-template-columns:16px 1fr 92px 34px 20px;gap:5px;align-items:center;min-height:20px}#gfxlab .r input{margin:0}#gfxlab .r input[type=range]{width:100%;accent-color:#ffc928}#gfxlab .r b{font-weight:500;text-align:right;color:#ffe9bd}
#gfxlab .h span::after{content:' ·';color:#ff9c5a}#gfxlab .b{display:flex;flex-wrap:wrap;gap:4px;margin:5px 0}#gfxlab button{font:600 11px system-ui;background:#1a2440;color:#e6edf8;border:1px solid #41557a;border-radius:4px;padding:3px 7px;cursor:pointer}
#gfxlab button.on{background:#ffcf5a;color:#17122e;border-color:#ffcf5a}#gfxlab .r button{padding:0 3px}#gfxlab-line{position:fixed;top:0;bottom:0;width:14px;margin-left:-7px;z-index:99997;cursor:ew-resize;display:none}
#gfxlab-line::before{content:'';position:absolute;left:6px;top:0;bottom:0;width:2px;background:#fff;box-shadow:0 0 0 1px #0008}#gfxlab-line i{position:absolute;bottom:14px;font:700 12px system-ui;color:#fff;background:#000a;padding:3px 7px;border-radius:3px;white-space:nowrap}`;document.head.append(css);
 const box=document.createElement('div');box.id='gfxlab';box.innerHTML='<pre></pre><div class="b" data-a></div><div class="b" data-s></div><div data-l></div>';
 const line=document.createElement('div');line.id='gfxlab-line';line.innerHTML='<i style="right:14px">PRZED</i><i style="left:14px">PO</i>';document.body.append(line,box);
 line.onpointerdown=e=>{line.setPointerCapture(e.pointerId);line.onpointermove=m=>{cmp.x=Math.min(.98,Math.max(.02,m.clientX/innerWidth));line.style.left=cmp.x*100+'%'};e.stopPropagation()};line.onpointerup=()=>{line.onpointermove=null};
 const B=(p,t,fn,act)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>{b.blur();fn();ui.dirty=true;ui.draw(0,true)};b._on=act;p.append(b);return b};
 const A=box.querySelector('[data-a]'),btn=[
  B(A,'Przed (F4)',()=>KEY.F4(),()=>cmp.mode==='przed'),B(A,'Podział (F7)',()=>KEY.F7(),()=>cmp.mode==='podzial'),B(A,'Świat stoi (F9)',()=>freezeWorld(),()=>st.world),B(A,'+1 klatka',()=>step(1)),B(A,'Kamera stoi (F10)',()=>freezeCam(),()=>!!pin),
  B(A,'Ziarno 7',()=>seed(st.seed==null?7:null),()=>st.seed!=null),B(A,'Nagraj (F6)',()=>record(),()=>!!rep.rec),B(A,'Odtwórz',()=>play(),()=>!!rep.play),B(A,'Zrzut (Ins)',save),B(A,'GPU: przebiegi',()=>{tq.detail=!tq.detail;resetStats()},()=>tq.detail),
  B(A,'Zeruj pomiar',resetStats),B(A,'Preset Wysoka',()=>{gfx.setPreset('high',false);for(const it of items.values())set(it.id,it.base)}),B(A,'Ukryj (Pause)',()=>hide(true))];
 const ui={dirty:true,t:0,draw(now,force){
  box.style.display=st.hidden||!st.panel?'none':'block';line.style.display=!st.hidden&&cmp.mode==='podzial'?'block':'none';line.style.left=cmp.x*100+'%';
  if(st.hidden||!st.panel||!force&&!ui.dirty&&now-ui.t<250)return;ui.t=now||ui.t;
  const s=stats(),L=rep.last;box.firstChild.textContent=`FPS ${s.fps}   klatka ${s.frame} ms   p95 ${s.p95}   p99 ${s.p99}\nCPU ${s.cpu} (p95 ${s.cpuP95})   GPU ${tq.on?(s.gpu??'…')+' (p95 '+(s.gpuP95??'…')+')':'brak pomiaru'} ms\nrysowania ${s.calls}   trójkąty ${(s.tris/1e6).toFixed(2)} mln\ntekstury ${s.textures}   geometrie ${s.geometries}   programy ${s.programs}`
   +(s.passes?'\n'+Object.entries(s.passes).sort((a,b)=>b[1]-a[1]).map(([k,v])=>'  '+k.padEnd(20)+v.toFixed(2)).join('\n'):'')+(rep.rec?`\nNAGRYWANIE ${rep.rec.f.length} kl.`:rep.play?`\nPOWTÓRKA ${rep.i}/${rep.tape.f.length} (Esc kończy)`:rep.tape?`\ntaśma ${rep.tape.f.length} kl.`:'')+(L?`   rozjazd: bohater ${L.hero.max}, kamera ${L.camera.max}`:'')+(errors.length?'\nbłąd: '+errors.at(-1):'');
  if(!ui.dirty)return;ui.dirty=false;for(const b of btn)b.classList.toggle('on',!!b._on?.());
  const sl=box.querySelector('[data-s]');sl.textContent='';B(sl,'+ miejsce',()=>saveSlot(String(1+Math.max(0,...Object.keys(slots()).map(Number).filter(Number.isFinite)))));
  for(const n of Object.keys(slots())){const b=B(sl,n,()=>loadSlot(n));b.title='Prawy przycisk usuwa';b.oncontextmenu=e=>{e.preventDefault();dropSlot(n);ui.draw(0,true)}}
  const list=box.querySelector('[data-l]');if(list.contains(document.activeElement))return;list.textContent='';let g='';
  for(const it of [...items.values()].sort((a,b)=>a.group<b.group?-1:a.group>b.group?1:0)){
   if(it.group!==g){g=it.group;const h=document.createElement('h5');h.textContent=g;list.append(h)}
   const r=document.createElement('div');r.className='r'+(it.heavy?' h':'');r.innerHTML='<input type="checkbox"><span></span><input type="range"><b></b><button type="button" title="Porównuj tylko ten efekt">◐</button>';const [ck,nm,sd,vl,fo]=r.children;
   nm.textContent=it.l;nm.title=it.id+(it.heavy?' (zmiana przebudowuje zasoby; poza porównaniem)':'');ck.checked=on(it.id);ck.setAttribute('aria-label',it.l);sd.setAttribute('aria-label',it.l+': siła');Object.assign(sd,{min:it.min,max:it.max,step:it.step});sd.value=it.val;vl.textContent=+(+it.val).toFixed(2);
   ck.onchange=()=>{ck.blur();toggle(it.id,ck.checked)};const mv=()=>{set(it.id,+sd.value);vl.textContent=+(+it.val).toFixed(2);ck.checked=on(it.id)};if(!it.heavy)sd.oninput=mv;sd.onchange=()=>{mv();sd.blur();ui.dirty=true};
   if(it.heavy)fo.style.visibility='hidden';fo.className=cmp.focus===it.id?'on':'';fo.onclick=()=>{fo.blur();compare(cmp.mode==='po'?'podzial':cmp.mode,cmp.focus===it.id?null:it.id)};list.append(r)}
 }};

 const api={add,set,get,toggle,on,items:()=>[...items.values()].map(({id,l,group,min,max,step,base,off,heavy,val,now})=>({id,l,group,min,max,step,base,off,heavy:!!heavy,val,now})),
  compare,split,get cmp(){return {...cmp}},freezeWorld,freezeCam,step,seed,slots,saveSlot,loadSlot,dropSlot,record,play,replay:rep,shot,pair,save,hide,stats,resetStats,ab:abTest,settle,
  detail(v){tq.detail=!!v;resetStats();return tq.detail},gpu:tq.on,state:st,errors,get cam(){return pin},set cam(k){pin=k?{p:new T.Vector3().copy(k.p),q:new T.Quaternion().copy(k.q),fov:k.fov||camera.fov}:null}};
 window.__LAB=api;

 /* — istniejące efekty — */
 const uni=k=>({get:()=>comic.uniforms[k].value,set:v=>{comic.uniforms[k].value=v}});
 const L0={}; // gfx.light powstaje z trybem wolnym; wcześniejsze ustawienia czekają tutaj
 const light=(k,l)=>({id:k,l,group:'Światło planet',max:1.5,base:1,get:()=>gfx.light?.[k]??L0[k]??1,set:v=>{const g=gfx.light;if(g){g[k]=v;g.relight()}else L0[k]=v}});
 // cząstki i poświaty: gaszone warstwą, bo widocznością steruje gra
 const dust={off:false,l:[],t:0},isDust=o=>o.isPoints||o.isSprite||o.isMesh&&/^(Nova|Solar(Wave|Slash|Veil)|SwordWake|HeatMarks)/.test(o.name);
 const dustBack=()=>{for(const [o,m] of dust.l)o.layers.mask=m};
 function dustOff(){dustBack();const sky=new Set(window.__skyAll||[]);dust.l.length=0;scene.traverse(o=>{if(isDust(o)&&!sky.has(o)){dust.l.push([o,o.layers.mask]);o.layers.mask=0}});dust.t=c}
 const lens=()=>composer.passes.find(p=>p.uniforms?.uAsp),sea=()=>scene.getObjectByName('seaPatch')?.material;
 add([
  {id:'bloom',l:'Poświata (bloom)',group:'Obraz',max:2,base:1,get:()=>bloom.enabled?bloom.strength/.65:0,set:v=>{bloom.enabled=v>0;bloom.strength=.65*v}},
  {id:'exposure',l:'Ekspozycja',group:'Obraz',min:.4,max:2,off:1,base:1.05,step:.01,get:()=>R.toneMappingExposure,set:v=>{R.toneMappingExposure=v}},
  {id:'ink',l:'Raster i posteryzacja',group:'Obraz',base:1,...uni('uInk')},
  {id:'vignette',l:'Winieta',group:'Obraz',max:1.5,base:1,...uni('uVig')},
  {id:'speedlines',l:'Smugi prędkości',group:'Obraz',max:2,base:1,get:()=>streak,set:v=>{streak=v}},
  {id:'lens',l:'Soczewka czarnych dziur',group:'Obraz',step:1,base:1,get:()=>+!lens()?.off,set:v=>{const p=lens();if(p){p.off=v<=0;p.enabled=!p.off&&p.uniforms.uR.value.some(r=>r>0)}}},
  {id:'outline',l:'Obrys komiksowy',group:'Obraz',step:1,base:1,get:()=>+G.inkMat.visible,set:v=>{G.inkMat.visible=v>0}},
  light('ao','Zagłębienia (AO)'),light('shadows','Cienie'),light('rays','Smugi światła'),light('fog','Mgła i dal'),
  {...light('story','Światło dnia: LODOWA i PIASKOWA'),group:'Nowe techniki',max:1,step:1,base:0},{...light('aoSky','AO tylko na świetle nieba'),group:'Nowe techniki',max:1,base:0},
  {id:'skins',l:'Barwy gruntu i śniegu',group:'Nowe techniki',max:1,base:0,get:()=>SK.k.value,set:setSkins},
  {...light('leaf','Przeświecanie liści, śniegu i lodu'),group:'Nowe techniki',base:0},
  {...light('soft','Półcień zależny od odległości'),group:'Nowe techniki',base:0},
  {...light('air','Śnieg i pył w powietrzu: LODOWA, PIASKOWA'),group:'Nowe techniki',max:1,step:1,base:0},
  {id:'grunt',l:'Mikrorzeźba gruntu',group:'Nowe techniki',max:1.5,base:0,get:()=>TD.value,set:v=>{TD.value=v}},
  {id:'relief',l:'Relief i połysk materiałów',group:'Nowe techniki',max:1.5,base:0,get:()=>RL.k.value,set:v=>{RL.k.value=v}},
  {id:'env',l:'Światło otoczenia (IBL)',group:'Światło planet',step:1,base:1,get:()=>+!!scene.environment,set:v=>{SKY.env=+(v>0);SKY.apply()}},
  {id:'sky',l:'IBL z nieba planety',group:'Nowe techniki',step:1,base:0,get:()=>+(SKY.on&&SKY.k>0),set:v=>{SKY.k=v;SKY.apply()}},
  {id:'water',l:'Woda (jakość)',group:'Świat',max:2,step:1,base:1,get:()=>sea()?.defines.WATER??gfx.water,set:v=>{const m=sea();if(m&&m.defines.WATER!==v){m.defines.WATER=v;m.needsUpdate=true}}},
  {id:'particles',l:'Cząstki, iskry, pył',group:'Świat',step:1,base:1,get:()=>+!dust.off,set:v=>{dust.off=v<=0;if(!dust.off)dustBack();else if(!dust.l.length||c-dust.t>500)dustOff();else for(const [o] of dust.l)o.layers.mask=0}},
  ...[['scale','Rozdzielczość renderu',.5,1.5],['veg','Gęstość roślin',.2,1],['far','Zasięg rysowania',.5,1.5]].map(([k,l,min,max])=>({id:k,l,group:'Świat',min,max,base:1,heavy:true,get:()=>gfx[k],set:v=>gfx.peek(k,v)})),
  // zmiana liczby próbek odtwarza bufor sceny
  {id:'msaa',l:'Wygładzanie krawędzi (MSAA)',group:'Nowe techniki',max:8,step:2,base:0,heavy:true,get:()=>gfx.light?.color.samples??MSAA[gfx.msaa],set:v=>gfx.light?.msaa(v)}
 ]);
 // zmiana w zwykłym panelu grafiki ma być widoczna w suwakach laboratorium
 gfx.on(()=>{if(cmp.shown==='po')for(const it of items.values())try{const v=it.get?+it.get():it.now;if(v!==it.now){it.now=it.val=v;ui.dirty=true}}catch(_){}});
 {const t=setInterval(()=>{const g=gfx.light;if(!g)return;clearInterval(t);if(Object.keys(L0).length){Object.assign(g,L0);g.relight()}},200)}
 {const q=window.__LABQ;window.__LABQ={push:(...a)=>add(a.flat())};if(Array.isArray(q))add(q.flat())}
 if(F())F().lab=api;
 return api
}
