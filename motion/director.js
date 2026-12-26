/* TRYB REŻYSERSKI (tylko dev): ?dev=1. Nie ładuje się w zwykłej grze (import warunkowy w game.js).
   Klawisz ` (Backquote) otwiera panel; przy otwartym panelu klawisze reżysera mają pierwszeństwo:
     P pauza · . klatka do przodu (1/60 s) · [ ] tempo 0.25/0.5/1 · C wolna kamera (mysz: obrót z LPM, kółko: dystans, WASD/QE: przesuw)
     I kamera inspekcyjna przy bohaterze: bok, przód, tył, skos, stopy, miecz, wył. (kółko: dystans, LPM: obrót) · O pomiar stóp · N bez bloomu i cząstek
     H ukryj HUD · K szkielet · B kolizje (sfery bohatera i planet) · V wagi animacji · T pora dnia +3 h · R pogoda (0 / 1 / 2×) · X reset sceny
   API dla testów (window.__DIR): fixed(dt) stały krok, pause(on), step(n), speed(k), cam(on,{dist,yaw,pitch,target}), hud(on), skel(on), cols(on),
     weights(), perf(), hour(h), weather(k), clip(name), clips(), raid(), scenario(name) (patrz director-scenarios.js), state(). */
export function director(G){
 const {THREE:T,camera,renderer,scene,H,S}=G,F=()=>window.F;
 const VIEWS={bok:[90,8,17,.5],przod:[0,6,17,.52],tyl:[180,8,17,.52],skos:[38,14,18,.52],stopy:[84,6,6.5,.08],miecz:[62,8,9,.6]}; // kąt od przodu postaci, wzniesienie, dystans, wysokość celu (ułamek wzrostu)
 const st={view:null,vy:0,vp:0,vd:1,fx:true,sole:null,open:false,paused:false,stepN:0,speed:1,fixed:0,cam:false,hud:true,skel:null,cols:null,weights:false,weather:null,
  yaw:0,pitch:.25,dist:14,target:new T.Vector3(),pan:new T.Vector3(),ft:[],lastNow:0};
 /* — czas — */
 function dt(raw){
  let d=st.fixed>0?st.fixed:raw;
  if(st.paused){if(st.stepN>0){st.stepN--;d=st.fixed||1/60}else d=0}
  return d*st.speed;
 }
 /* — kamera swobodna (nadpisuje kamerę gry po update, przed renderem) — */
 const q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),off=new T.Vector3(),mv=new T.Vector3();
 function post(d,now){
  if(now){if(st.lastNow)st.ft.push(now-st.lastNow);st.lastNow=now;if(st.ft.length>600)st.ft.splice(0,st.ft.length-600)}
  if(st.cam){
   const k=keys,sp=st.dist*1.5*(d||1/60);mv.set((k.KeyD?1:0)-(k.KeyA?1:0),(k.KeyE?1:0)-(k.KeyQ?1:0),(k.KeyS?1:0)-(k.KeyW?1:0));
   if(mv.lengthSq()){e.set(st.pitch,st.yaw,0);mv.applyEuler(e).multiplyScalar(sp);st.pan.add(mv)}
   st.target.copy(H.pos).add(st.pan);
   e.set(-st.pitch,st.yaw,0);q.setFromEuler(e);off.set(0,0,st.dist).applyQuaternion(q);
   camera.position.copy(st.target).add(off);camera.lookAt(st.target);camera.updateMatrixWorld();
  }
  if(st.view)inspect();
  if(st.sole?.update)st.sole.update(d);
  if(!st.fx)fxOff();
  if(st.weather!=null)scene.traverse(o=>{if(o.name==='weather'&&o.material?.uniforms?.strength)o.material.uniforms.strength.value*=st.weather});
  if(st.cols)updCols();
  if(st.open)draw();
 }
 /* — kamera inspekcyjna: stały kąt względem modelu bohatera, stopy na dolnej krawędzi kadru; nie zmienia sterowania ani ruchu — */
 const vu=new T.Vector3(),vf=new T.Vector3(),vr=new T.Vector3(),vq=new T.Quaternion(),vh=new T.Vector3();
 function inspect(){
  const [a,el,dist,ht]=VIEWS[st.view],g=S.grow||1,tall=1.9*(G.hscale||4.6)*g,f=F(),b=f?.landed;
  G.heroModel.getWorldQuaternion(vq);
  if(b){vu.copy(H.pos).sub(b.ctr);const r=vu.length();vu.normalize();vf.copy(b.ctr).addScaledVector(vu,Math.max(f.floorAt(b,vu),f.ja>.2||f.swim?r-(G.hgt0||4)*g:0))}
  else{vu.set(0,1,0).applyQuaternion(vq);G.heroModel.getWorldPosition(vf)}
  if(b&&f.ja>.05){G.heroModel.getWorldPosition(vh);const up=vh.sub(vf).dot(vu);if(up>0)vf.addScaledVector(vu,up)}
  st.target.copy(vf).addScaledVector(vu,tall*ht);
  vh.set(0,0,1).applyQuaternion(vq);vh.addScaledVector(vu,-vh.dot(vu));if(vh.lengthSq()<1e-4)vh.copy(G.fwd);vh.normalize();vr.crossVectors(vh,vu).normalize();
  const y=(a*Math.PI/180)+st.vy,p=el*Math.PI/180+st.vp,D=dist*g*st.vd;
  camera.position.copy(st.target).addScaledVector(vh,Math.cos(y)*Math.cos(p)*D).addScaledVector(vr,Math.sin(y)*Math.cos(p)*D).addScaledVector(vu,Math.sin(p)*D);
  if(b){vr.copy(camera.position).sub(b.ctr);const r=vr.length(),lo=f.floorAt(b,vr.normalize())+.8;if(r<lo)camera.position.copy(b.ctr).addScaledVector(vr,lo)}
  camera.up.copy(vu);camera.lookAt(st.target);camera.up.set(0,1,0);camera.fov=40;camera.updateProjectionMatrix();camera.updateMatrixWorld();
 }
 function view(n){if(n===undefined){const k=Object.keys(VIEWS);n=k[k.indexOf(st.view)+1]||null}st.view=VIEWS[n]?n:null;st.vy=st.vp=0;st.vd=1;if(st.view)st.cam=false;return st.view}
 /* — bez efektów: sam model i jego ruch (bloom, cząstki, poświaty na sprite'ach); niebo zostaje — */
 const hid=new Set();
 function fxOff(){const sky=new Set(window.__skyAll||[]);for(const p of G.composer.passes)if(p.strength!==undefined&&p.threshold!==undefined)p.enabled=false;
  scene.traverse(o=>{if((o.isPoints||o.isSprite||o.isMesh&&/^(Nova|Solar(Wave|Slash|Veil)|SwordWake|HeatMarks)/.test(o.name))&&o.visible&&!sky.has(o)){o.visible=false;hid.add(o)}})}
 function fx(on){st.fx=!!on;if(on){for(const o of hid)o.visible=true;hid.clear();for(const p of G.composer.passes)if(p.strength!==undefined&&p.threshold!==undefined)p.enabled=true}return st.fx}
 async function sole(on=!st.sole){if(!on){st.sole?.off?.();st.sole=null;return false}if(st.sole)return true;const m=await import('./sole.js');st.sole=m.soleOverlay(G,F());return true}
 /* — wizualizacje — */
 function skel(on){
  if(on&&!st.skel){const m=G.heroModel;st.skel=new T.SkeletonHelper(m);st.skel.material.depthTest=false;st.skel.material.transparent=true;st.skel.renderOrder=999;scene.add(st.skel)}
  else if(!on&&st.skel){scene.remove(st.skel);st.skel.dispose?.();st.skel=null}
  return !!st.skel;
 }
 const colMat=new T.MeshBasicMaterial({color:0x40ffb0,wireframe:true,transparent:true,opacity:.5,depthTest:false});
 const sph=new T.SphereGeometry(1,16,10);
 function cols(on){
  if(on&&!st.cols){st.cols=new T.Group();st.cols.renderOrder=998;scene.add(st.cols)}
  else if(!on&&st.cols){scene.remove(st.cols);st.cols=null}
  return !!st.cols;
 }
 function updCols(){
  const g=st.cols;while(g.children.length)g.remove(g.children[0]);
  const hero=new T.Mesh(sph,colMat);hero.position.copy(H.pos);hero.scale.setScalar(H.rad||6);g.add(hero);
  for(const b of F()?.planets||[]){if(b.absT>0||!b.ctr)continue;const d=b.ctr.distanceTo(H.pos)-b.R;if(d>b.R*2)continue;const m=new T.Mesh(sph,colMat);m.position.copy(b.ctr);m.scale.setScalar(b.R);g.add(m)}
 }
 function weights(){const a=G.acts||{};return Object.entries(a).map(([n,x])=>[n,+x.getEffectiveWeight().toFixed(3),+x.time.toFixed(2)]).filter(r=>r[1]>.005).sort((a,b)=>b[1]-a[1])}
 function perf(){
  const f=st.ft.slice().sort((a,b)=>a-b),pick=p=>f.length?+f[Math.min(f.length-1,Math.floor(p*f.length))].toFixed(2):null;
  const i=renderer.info;
  return {frames:f.length,median:pick(.5),p95:pick(.95),p99:pick(.99),max:f.length?+f[f.length-1].toFixed(2):null,
   calls:i.render.calls,tris:i.render.triangles,geos:i.memory.geometries,tex:i.memory.textures,progs:i.programs?.length||0,
   heap:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null};
 }
 /* — HUD — */
 const css=document.createElement('style');css.textContent='body.dir-nohud>*:not(canvas):not(#dirpanel):not(#stopy){visibility:hidden!important}#dirpanel{position:fixed;left:8px;bottom:8px;z-index:99999;font:11px/1.35 ui-monospace,Consolas,monospace;color:#e8f6ff;background:rgba(6,10,24,.82);border:1px solid #3b5a7a;border-radius:6px;padding:8px 10px;max-width:360px;white-space:pre;pointer-events:none;display:none}';
 document.head.appendChild(css);
 const panel=document.createElement('div');panel.id='dirpanel';document.body.appendChild(panel);
 function hud(on){st.hud=on;document.body.classList.toggle('dir-nohud',!on);return on}
 let drawT=0;
 function draw(){
  const n=performance.now();if(n-drawT<250)return;drawT=n;
  const p=perf(),w=st.weights?weights().slice(0,8).map(r=>'  '+r[0].padEnd(16)+r[1].toFixed(2)+'  t'+r[2]).join('\n'):'';
  panel.textContent='REŻYSER (dev)  ` zamyka\n'
   +`czas: ${st.paused?'PAUZA':'gra'}  tempo ${st.speed}  ${st.fixed?'krok '+(1/st.fixed).toFixed(0)+' Hz':''}\n`
   +`klatka: med ${p.median} ms  p95 ${p.p95}  p99 ${p.p99}  max ${p.max}\n`
   +`draw ${p.calls}  tri ${(p.tris/1000).toFixed(0)}k  geo ${p.geos}  tex ${p.tex}  prog ${p.progs}${p.heap?'  heap '+p.heap+' MB':''}\n`
   +`kamera ${st.cam?'SWOBODNA':'gry'}  HUD ${st.hud?'tak':'nie'}  szkielet ${st.skel?'tak':'nie'}  kolizje ${st.cols?'tak':'nie'}  pogoda ${st.weather??'gra'}\n`
   +`H.pos ${H.pos.toArray().map(Math.round).join(' ')}  spd ${Math.round(H.spd||0)}  ${F()?.landed?'na '+F().landed.n:''}\n`
   +`widok ${st.view||'gry'}  efekty ${st.fx?'tak':'nie'}  pomiar stóp ${st.sole?'tak':'nie'}\n`+'P . [ ] C I O N H K B V T R X'+(w?'\nwagi:\n'+w:'');
 }
 /* — klawisze — */
 const keys=G.keys||{};
 addEventListener('keydown',ev=>{
  if(ev.code==='Backquote'){st.open=!st.open;panel.style.display=st.open?'block':'none';ev.preventDefault();ev.stopImmediatePropagation();return}
  if(!st.open)return;
  const h={KeyP:()=>pause(!st.paused),Period:()=>step(1),BracketLeft:()=>speed(st.speed>.5?.5:.25),BracketRight:()=>speed(st.speed<.5?.5:1),
   KeyC:()=>cam(!st.cam),KeyH:()=>hud(!st.hud),KeyI:()=>{view();return true},KeyO:()=>{sole();return true},KeyN:()=>{fx(!st.fx);return true},KeyK:()=>skel(!st.skel),KeyB:()=>cols(!st.cols),KeyV:()=>{st.weights=!st.weights},
   KeyT:()=>hour(((F()?._dirHour??12)+3)%24),KeyR:()=>weather(st.weather==null?0:st.weather===0?1:st.weather===1?2:null),KeyX:()=>location.reload()}[ev.code];
  if(h&&h()!==false){ev.preventDefault();ev.stopImmediatePropagation()}
 },true);
 let drag=null;
 addEventListener('mousedown',ev=>{if((st.cam||st.view)&&ev.button===0&&(st.cam||st.open)){drag=[ev.clientX,ev.clientY];ev.stopImmediatePropagation()}},true);
 addEventListener('mouseup',()=>{drag=null},true);
 addEventListener('mousemove',ev=>{if(!drag)return;if(st.view){st.vy-=(ev.clientX-drag[0])*.005;st.vp=Math.max(-.3,Math.min(1.2,st.vp+(ev.clientY-drag[1])*.005));drag=[ev.clientX,ev.clientY];return}st.yaw-=(ev.clientX-drag[0])*.005;st.pitch=Math.max(-1.4,Math.min(1.4,st.pitch+(ev.clientY-drag[1])*.005));drag=[ev.clientX,ev.clientY]},true);
 addEventListener('wheel',ev=>{if(st.view&&st.open){st.vd=Math.max(.3,Math.min(4,st.vd*Math.exp(ev.deltaY*.001)));ev.stopImmediatePropagation();return}if(st.cam){st.dist=Math.max(1.5,Math.min(5e4,st.dist*Math.exp(ev.deltaY*.001)));ev.stopImmediatePropagation()}},{capture:true,passive:true});
 /* — sterowanie — */
 function pause(on){st.paused=!!on;return st.paused}
 function step(n=1){st.paused=true;st.stepN+=n;return st.stepN}
 function speed(k){st.speed=[.25,.5,1].includes(k)?k:1;return st.speed}
 function fixed(d){st.fixed=d>0?d:0;return st.fixed}
 function cam(on,o={}){st.cam=!!on;if(o.dist)st.dist=o.dist;if(o.yaw!=null)st.yaw=o.yaw;if(o.pitch!=null)st.pitch=o.pitch;if(o.pan)st.pan.fromArray(o.pan);else if(on&&!o.keep)st.pan.set(0,0,0);return st.cam}
 function hour(h){const f=F();if(!f?.life?.hour)return false;f.life.hour(h);f._dirHour=h;return h}
 function weather(k){st.weather=k;return k}
 function clip(n){return G.playClip?.(n)}
 function clips(){return Object.keys(G.acts||{})}
 function raid(){const f=F();if(!f?.eco?.built)return null;const ri=f.eco.raids.findIndex(r=>r.state==='wait'),ci=f.eco.convoys.findIndex(c=>!c.hunted&&!c.lostT);return ri<0||ci<0?null:!!f.eco.forceRaid(ri,ci)}
 const api={view,views:Object.keys(VIEWS),sole,fx,inspect,dt,post,fixed,pause,step,speed,cam,hud,skel,cols,weights,perf,hour,weather,clip,clips,raid,
  open(on=true){st.open=on;panel.style.display=on?'block':'none'},
  state:()=>({paused:st.paused,speed:st.speed,fixed:st.fixed,cam:st.cam,hud:st.hud,skel:!!st.skel,cols:!!st.cols,weather:st.weather}),
  scenario:async(name,o)=>(await import('./director-scenarios.js')).run(name,G,api,o)};
 window.__DIR=api;
 return api;
}
