/* STRUCT – destrukcja strukturalna (P5).
   Konstrukcja = elementy (pudła w lokalnym układzie budowli, y = pion planety) z grafem podpór:
   element stoi, gdy jest zakotwiczony w gruncie, gdy stoi któryś z jego podpór (sup), albo gdy stoi co najmniej `side`
   jego sąsiadów poziomych (płyty i dachy trzymane z boku). Podparcie liczone jako najmniejszy punkt stały od gruntu,
   więc elementy podpierające się nawzajem w powietrzu spadają razem.
   Trafienie niszczy elementy w punkcie uderzenia (odłamki + pył + iskry), elementy bez ścieżki do gruntu odpadają
   jako całe bryły (własna prosta fizyka sztywnych pudeł z grawitacją planety i gruntem F.heightAt), przy twardym upadku pękają.
   Odłamki gasną (skala do zera, zapadanie w grunt) i znikają; pula i pył są zwalniane, gdy nic nie jest aktywne.

   Cele w grze: posterunki Dominium przy osadach zajętych (site.occupied) – wroga konstrukcja, osada nietknięta.
   API (F.structure): build(b,dir,opt), hit(point,radius,power,opt), update(dt), remove(s), stats(), list, debris,
   save()/load(o) – stan posterunków w zapisie gry: {v:1,razed:['NEMEA/0',…]} (pole o.struct, opcjonalne w zapisie v4)
   Podpięcie: jedna linia w free.js po F.solids: F.structure=structures(G,F) – moduł sam opakowuje F.post (update),
   F.smash (promień, fale, wybuchy, uderzenie z lądowania) i F.solids.area (cięcia miecza i kombinacje). Balans gry bez zmian:
   uszkodzenia budowli nie zmieniają obrażeń, HP ani nagród. */
import * as T from 'three';
import {relief} from './relief.js';
import {gfx} from './gfx.js';
const V=(...a)=>new T.Vector3(...a),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const MAX_DEBRIS=200,MAX_DUST=320;

/* ——— plan budowli ——— */
// e(nazwa, środek[x,y,z], połowy wymiarów[x,y,z], kolor, hp, {ground, sup:[nazwy], side:[nazwy], need})
function watchtower(){
 const E=[],e=(id,c,h,col,hp,o={})=>E.push({id,c,h,col,hp,...o});
 const STEEL=0x3e3844,STONE=0x5a4e4c,CRIM=0xa8283e,ROOF=0x6e1a2a,GOLD=0xc8923e;
 const Q=[['FL',-1,1],['FR',1,1],['BL',-1,-1],['BR',1,-1]];
 for(const [q,x,z] of Q)e('leg'+q,[x*11,8,z*11],[1.5,8,1.5],STEEL,3,{ground:1});
 e('wallL',[-5.5,6.5,-11],[4.2,6.5,.7],ROOF,3,{ground:1,sup:[]});e('wallR',[5.5,6.5,-11],[4.2,6.5,.7],ROOF,3,{ground:1,sup:[]});
 const side=q=>Q.filter(([r,x,z])=>r!==q&&(x===Q.find(a=>a[0]===q)[1]||z===Q.find(a=>a[0]===q)[2])).map(a=>a[0]);
 for(const [q,x,z] of Q)e('slab'+q,[x*5.9,16.8,z*5.9],[6.3,.8,6.3],STONE,4,{sup:['leg'+q].concat(z<0?['wall'+(x<0?'L':'R')]:[]),side:side(q).map(r=>'slab'+r),need:2});
 for(const [q,x,z] of Q)e('pil'+q,[x*11,24.1,z*11],[1.2,6.5,1.2],STEEL,3,{sup:['slab'+q]});
 for(const [q,x,z] of Q){e('parZ'+q,[x*5.6,19.8,z*11.6],[5.2,2.2,.55],CRIM,2,{sup:['slab'+q]});e('parX'+q,[x*11.6,19.8,z*5.6],[.55,2.2,5.2],CRIM,2,{sup:['slab'+q]})}
 for(const [q,x,z] of Q)e('roof'+q,[x*6.1,31.5,z*6.1],[6.8,.9,6.8],ROOF,3,{sup:['pil'+q],side:side(q).map(r=>'roof'+r),need:2});
 e('crown',[0,34.4,0],[3.2,2,3.2],GOLD,3,{sup:[],side:Q.map(a=>'roof'+a[0]),need:2});
 e('mast',[0,43.4,0],[.45,7,.45],GOLD,2,{sup:['crown']});
 e('banner',[0,45.6,2.9],[.15,3,2.5],CRIM,1,{sup:['mast']});
 return E}
export const BLUEPRINTS={watchtower};

export function structures(G,F,opt={}){
 const {scene,camera,H,S}=G,list=[],debris=[],dust=[];
 const height=(b,n)=>F.heightAt?F.heightAt(b,n):b.R;
 const grav=b=>clamp((b.g||60)*.85,25,160);
 const times=[];
 const st={hits:0,destroyed:0,fell:0,ms:0,msMax:0,msActive:0,framesActive:0,shattered:0,evicted:0};
 let res=null;
 /* ——— zasoby: jedna geometria pudła, materiał toon z teksturą płyt, pula odłamków, pył ——— */
 function plates(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
  x.fillStyle='#d9d4d0';x.fillRect(0,0,64,64);
  for(let i=0;i<260;i++){const v=180+Math.random()*60|0;x.fillStyle=`rgba(${v},${v-6},${v-10},.35)`;x.fillRect(Math.random()*64,Math.random()*64,2,2)}
  x.strokeStyle='#5b5352';x.lineWidth=3;x.strokeRect(1.5,1.5,61,61);x.lineWidth=1.5;x.beginPath();x.moveTo(0,32);x.lineTo(64,32);x.stroke();
  x.fillStyle='#6d6463';for(const [a,b] of [[7,7],[57,7],[7,57],[57,57],[7,26],[57,38]]){x.beginPath();x.arc(a,b,2,0,6.3);x.fill()}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
 function resources(){if(res)return res;
  const geo=new T.BoxGeometry(1,1,1),map=plates();
  const mat=relief(new T.MeshToonMaterial({color:0xffffff,map,gradientMap:G.toonGrad,emissive:0x3a2228,emissiveMap:map,emissiveIntensity:.55}),{amp:.012});
  return res={geo,mat,map,pool:null,dust:null}}
 function pool(){const r=resources();if(r.pool)return r.pool;
  const m=new T.InstancedMesh(r.geo,r.mat,MAX_DEBRIS);m.count=0;m.frustumCulled=false;m.name='struct-debris';
  m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(MAX_DEBRIS*3),3);m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return r.pool=m}
 function dustPts(){const r=resources();if(r.dust)return r.dust;
  const g=new T.BufferGeometry(),N=MAX_DUST;
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(N*3),3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('size',new T.BufferAttribute(new Float32Array(N),1).setUsage(T.DynamicDrawUsage));
  g.setAttribute('alpha',new T.BufferAttribute(new Float32Array(N),1).setUsage(T.DynamicDrawUsage));
  g.setDrawRange(0,0);
  // pył: zwykłe mieszanie alfa (bez białego rdzenia cząstek addytywnych), miękki krąg, wygaszanie przy kamerze
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexColors:true,uniforms:{uH:{value:720}},
   vertexShader:`uniform float uH;attribute float size;attribute float alpha;varying vec3 vC;varying float vA;
    void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float z=-mv.z;
     vA=alpha*smoothstep(3.,16.,z);if(z<.5||alpha<=0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;vA=0.;return;}
     gl_PointSize=min(220.,size*projectionMatrix[1][1]*uH*.5/z);}`,
   fragmentShader:`varying vec3 vC;varying float vA;void main(){vec2 d=gl_PointCoord-.5;float r=length(d);if(r>.5)discard;
    float a=vA*(1.-smoothstep(.12,.5,r));gl_FragColor=vec4(vC,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
  const p=new T.Points(g,m);p.frustumCulled=false;p.name='struct-dust';p.renderOrder=3;scene.add(p);return r.dust=p}
 function freeIdle(){if(!res)return;
  if(res.pool&&!debris.length){scene.remove(res.pool);res.pool.dispose();res.pool=null}
  if(res.dust&&!dust.length){scene.remove(res.dust);res.dust.geometry.dispose();res.dust.material.dispose();res.dust=null}
  if(!list.length&&!res.pool&&!res.dust){res.geo.dispose();res.mat.dispose();res.map.dispose();res=null}}

 /* ——— budowa ——— */
 const _m=new T.Matrix4(),_q=new T.Quaternion(),_s=V(),_p=V(),_c=new T.Color(),ZERO=new T.Matrix4().makeScale(0,0,0);
 // b: planeta, dir: kierunek od środka planety (środek podstawy), opt.face: punkt świata, w który ma patrzeć front (+z)
 function build(b,dir,o={}){
  const plan=(BLUEPRINTS[o.kind||'watchtower'])(),k=o.scale||1,up=dir.clone().normalize();
  const fw=o.face?o.face.clone().sub(b.ctr).addScaledVector(up,-b.R):V().crossVectors(up,Math.abs(up.y)<.9?V(0,1,0):V(1,0,0));
  fw.addScaledVector(up,-fw.dot(up));
  if(fw.lengthSq()<1e-8)fw.crossVectors(up,V(1,0,0));fw.normalize();const rt=V().crossVectors(up,fw).normalize();
  const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(rt,up,fw));
  // podstawa na najniższym punkcie śladu: nogi wchodzą w wyższy grunt zamiast wisieć nad niższym
  let low=Infinity,high=-Infinity;for(const [x,z] of [[0,0],[-1,-1],[1,-1],[-1,1],[1,1],[0,1],[1,0],[0,-1],[-1,0]]){
   const d=up.clone().multiplyScalar(b.R).addScaledVector(rt,x*12*k).addScaledVector(fw,z*12*k).normalize(),r=height(b,d);low=Math.min(low,r);high=Math.max(high,r)}
  const origin=b.ctr.clone().addScaledVector(up,low-.6*k);
  const r=resources(),mesh=new T.InstancedMesh(r.geo,r.mat,plan.length);mesh.name='struct-'+(o.kind||'watchtower');
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(plan.length*3),3);
  mesh.position.copy(origin);mesh.quaternion.copy(q);
  const ids=new Map(plan.map((p,i)=>[p.id,i]));
  const els=plan.map((p,i)=>({i,id:p.id,c:V(...p.c).multiplyScalar(k),h:V(...p.h).multiplyScalar(k),col:new T.Color(p.col),hp:p.hp,max:p.hp,ground:!!p.ground,
   sup:(p.sup||[]).map(n=>ids.get(n)),side:(p.side||[]).map(n=>ids.get(n)),need:p.need||1,alive:true}));
  for(const e of els){_m.compose(e.c,_q.identity(),_s.copy(e.h).multiplyScalar(2));mesh.setMatrixAt(e.i,_m);mesh.setColorAt(e.i,e.col)}
  mesh.computeBoundingSphere();scene.add(mesh);
  const s={b,up,q,inv:q.clone().invert(),origin,mesh,els,k,kind:o.kind||'watchtower',tag:o.tag||null,owner:o.owner||null,slope:high-low,
   center:origin.clone().addScaledVector(up,24*k),radius:34*k,alive:els.length,onGone:o.onGone||null};
  list.push(s);return s}
 function remove(s,{quiet=true}={}){const i=list.indexOf(s);if(i<0)return;list.splice(i,1);
  if(!quiet)for(const e of s.els)if(e.alive)detach(s,e,null,true);
  scene.remove(s.mesh);s.mesh.dispose();s.removed=true;freeIdle()}

 /* ——— podparcie: najmniejszy punkt stały od gruntu ——— */
 function supported(s){const E=s.els,ok=new Uint8Array(E.length);let ch=true;
  for(const e of E)if(e.alive&&e.ground)ok[e.i]=1;
  while(ch){ch=false;for(const e of E){if(!e.alive||ok[e.i])continue;
   let y=e.sup.some(j=>ok[j]);if(!y&&e.side.length){let n=0;for(const j of e.side)n+=ok[j];y=n>=e.need}
   if(y){ok[e.i]=1;ch=true}}}
  return ok}
 const wpos=(s,e,out)=>out.copy(e.c).applyQuaternion(s.q).add(s.origin);

 /* ——— odłamki ——— */
 function spawnBody(b,p,q,h,col,v,w,life,big){const m=pool();
  if(debris.length>=MAX_DEBRIS){let oi=0;for(let i=1;i<debris.length;i++)if(debris[i].age/debris[i].life>debris[oi].age/debris[oi].life)oi=i;debris.splice(oi,1);st.evicted++}
  const d={b,p:p.clone(),q:q.clone(),h:h.clone(),col:col.clone(),v:v.clone(),w:w.clone(),age:0,life,big,rest:0,sleep:false,gR:0,gT:0,r:h.length()};
  debris.push(d);m.count=debris.length;return d}
 const _u=V(),_a=V(),_b=V(),_r=V(),_t=V(),_x=V(),_y=V(),_z=V();
 // zniszczony element: kilka mniejszych brył, pył i iskry
 function shatter(s_b,center,q,h,col,from,n,noDust){
  const ax=[_x.set(1,0,0).applyQuaternion(q).clone(),_y.set(0,1,0).applyQuaternion(q).clone(),_z.set(0,0,1).applyQuaternion(q).clone()];
  const up=_u.copy(center).sub(s_b.ctr).normalize().clone(),vol=h.x*h.y*h.z;
  for(let i=0;i<n;i++){
   const off=V().addScaledVector(ax[0],rnd(-.7,.7)*h.x).addScaledVector(ax[1],rnd(-.7,.7)*h.y).addScaledVector(ax[2],rnd(-.7,.7)*h.z);
   const hh=V(Math.max(.35,h.x*rnd(.28,.5)),Math.max(.35,h.y*rnd(.22,.42)),Math.max(.35,h.z*rnd(.28,.5)));
   const away=from?off.clone().add(center).sub(from):off.clone();away.addScaledVector(up,-away.dot(up));if(away.lengthSq()<1e-6)away.copy(ax[0]);away.normalize();
   const v=away.multiplyScalar(rnd(6,16)).addScaledVector(up,rnd(4,11));
   const w=V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(rnd(1.5,5));
   const qq=q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(rnd(-.6,.6),rnd(-3,3),rnd(-.6,.6))));
   spawnBody(s_b,off.add(center),qq,hh,_c.copy(col).multiplyScalar(rnd(.75,1)),v,w,rnd(3.2,4.6),false)}
  if(!noDust)puff(s_b,center,Math.min(22,6+Math.round(Math.cbrt(vol)*2)),Math.cbrt(vol)*1.1+2,0x9a8f86);sparks(center,from,noDust?2:6)}
 function puff(b,p,n,spread,color){const D=dustPts();const up=_u.copy(p).sub(b.ctr).normalize();
  n=Math.min(n,MAX_DUST-dust.length);for(let i=0;i<n;i++){
   const d=V(rnd(-1,1),rnd(-.2,1),rnd(-1,1)).normalize();
   dust.push({p:p.clone().addScaledVector(d,rnd(0,spread*.6)),v:d.multiplyScalar(rnd(3,9)).addScaledVector(up,rnd(1,4)),up:up.clone(),age:0,life:rnd(1.2,2.2),s0:rnd(.7,1.1)*Math.max(2.5,Math.min(9,spread*.7)),c:_c.set(color).multiplyScalar(rnd(.8,1.1)).clone()})}
  D.geometry.setDrawRange(0,dust.length)}
 function sparks(p,from,n){if(!G.emit)return;const dir=from?_t.copy(p).sub(from).normalize():_t.set(0,0,0);
  for(let i=0;i<n;i++){const v=V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(rnd(14,32)).addScaledVector(dir,12);
   G.emit(p.x,p.y,p.z,v.x,v.y,v.z,rnd(.25,.5),rnd(.5,.9),i%2?0xffc060:0xffe0a0,1.4)}}
 // element bez podparcia: odpada jako cała bryła
 function detach(s,e,from,quiet){e.alive=false;s.alive--;s.mesh.setMatrixAt(e.i,ZERO);
  const p=wpos(s,e,V()),up=s.up,away=from?p.clone().sub(from):p.clone().sub(s.center);away.addScaledVector(up,-away.dot(up));
  if(away.lengthSq()<1e-6)away.set(1,0,0);away.normalize();
  const v=away.multiplyScalar(rnd(1,3.5)).addScaledVector(up,rnd(0,1.5));
  const w=V().crossVectors(up,away).normalize().multiplyScalar(rnd(.4,1.3)).addScaledVector(up,rnd(-.3,.3));
  const q=s.q.clone();spawnBody(s.b,p,q,e.h,e.col,v,w,rnd(5,6.5),true);st.fell++;if(!quiet&&Math.random()<.5)puff(s.b,p,4,Math.max(e.h.x,e.h.z),0x9a8f86)}

 /* ——— trafienie ——— */
 const _l=V(),_d=V();
 function boxDist(lp,e){const dx=Math.max(0,Math.abs(lp.x-e.c.x)-e.h.x),dy=Math.max(0,Math.abs(lp.y-e.c.y)-e.h.y),dz=Math.max(0,Math.abs(lp.z-e.c.z)-e.h.z);return Math.hypot(dx,dy,dz)}
 // point: punkt świata, radius: zasięg, power: obrażenia elementu w rdzeniu, o.core: promień rdzenia (pełne obrażenia),
 // o.nearest: najbliższy element w zasięgu dostaje pełne obrażenia, nawet gdy leży poza rdzeniem (cięcie miecza)
 function hit(point,radius,power=1,o={}){const h0=performance.now();try{return hitIn(point,radius,power,o)}finally{const ms=performance.now()-h0;if(ms>(st.hitMsMax||0)){st.hitMsMax=ms;st.hitMaxAt={radius,power,ray:!!o.ray,first:st.hits===1}}}}
 function hitIn(point,radius,power,o){let n=0;st.hits++;
  for(const s of list.slice()){if(s.removed||!s.alive)continue;if(point.distanceTo(s.center)>s.radius+radius)continue;
   _l.copy(point).sub(s.origin).applyQuaternion(s.inv);
   const core=o.core??radius*.4;const dmg=[];let from=point.clone();
   if(o.ray){// cięcie: pierwszy element na drodze ostrza (trzy równoległe tory: biodro, pierś, ponad głową), pełne obrażenia w punkcie styku
    const {dir,len,thick=2.5}=o.ray,ld=_d.copy(dir).applyQuaternion(s.inv);let hitT=Infinity,he=null,hp=null;
    for(const dy of [-2.5,1.5,6]){const a=V().copy(o.ray.from).sub(s.origin).applyQuaternion(s.inv);a.y+=dy;
     const q=V();for(let t=0;t<=len&&t<hitT;t+=1.5){q.copy(a).addScaledVector(ld,t);for(const e of s.els){if(!e.alive)continue;if(boxDist(q,e)<=thick&&t<hitT){hitT=t;he=e;hp=q.clone()}}}}
    if(he){dmg.push([he,power]);for(const e of s.els)if(e.alive&&e!==he&&boxDist(hp,e)<=thick*.6)dmg.push([e,power*.5]);from=hp.applyQuaternion(s.q).add(s.origin)}}
   else{let best=null,bd=Infinity;
    for(const e of s.els){if(!e.alive)continue;const d=boxDist(_l,e);if(d<bd){bd=d;best=e}if(d<=core)dmg.push([e,power*(1-.5*d/Math.max(core,1e-3))])}
    if(o.nearest&&best&&bd<=radius&&!dmg.some(x=>x[0]===best))dmg.push([best,power])}
   if(!dmg.length)continue;
   let killed=0;const many=dmg.filter(([e,a])=>e.hp-a<=0).length>6; // wiele elementów naraz (wybuch): mniej odłamków na element, pył wspólny
   for(const [e,a] of dmg){e.hp-=a;
    if(e.hp<=0){e.alive=false;s.alive--;killed++;s.mesh.setMatrixAt(e.i,ZERO);const p=wpos(s,e,V());shatter(s.b,p,s.q,e.h,e.col,from,many?2+(killed%2):clamp(Math.round(Math.cbrt(e.h.x*e.h.y*e.h.z)*1.6),3,6),many&&killed%3!==1)}
    else{s.mesh.setColorAt(e.i,_c.copy(e.col).multiplyScalar(.55+.45*e.hp/e.max));const p=wpos(s,e,V());puff(s.b,p.lerp(from,.4),3,2.5,0x9a8f86);sparks(p,from,3)}}
   s.mesh.instanceColor.needsUpdate=true;
   if(killed){n+=killed;st.destroyed+=killed;const ok=supported(s);for(const e of s.els)if(e.alive&&!ok[e.i])detach(s,e,from);
    s.mesh.instanceMatrix.needsUpdate=true;{const bm=()=>G.SFX?.boom?.(.25+.08*killed);G.AU?.at?G.AU.at(s.origin,bm,160):bm()}S.shake=Math.max(S.shake||0,Math.min(.35,.08+killed*.03));
    if(!s.alive){remove(s);s.onGone?.(s)}}}
  return n}

 /* ——— krok fizyki ——— */
 const _qa=new T.Quaternion(),_w=V(),_cam=V();
 function stepBody(d,dt){const b=d.b;d.age+=dt;if(d.sleep)return;
  const up=_u.copy(d.p).sub(b.ctr);const dist=up.length();up.divideScalar(dist);
  d.v.addScaledVector(up,-grav(b)*dt);d.v.multiplyScalar(Math.exp(-.08*dt));d.p.addScaledVector(d.v,dt);
  const wl=d.w.length();if(wl>1e-5){_qa.setFromAxisAngle(_w.copy(d.w).divideScalar(wl),wl*dt);d.q.premultiply(_qa).normalize()}
  if(d.gT--<=0){d.gR=height(b,up);d.gT=3}
  const alt=d.p.distanceTo(b.ctr)-d.gR;
  _x.set(1,0,0).applyQuaternion(d.q);_y.set(0,1,0).applyQuaternion(d.q);_z.set(0,0,1).applyQuaternion(d.q);
  const sx=_x.dot(up),sy=_y.dot(up),sz=_z.dot(up),ext=Math.abs(sx)*d.h.x+Math.abs(sy)*d.h.y+Math.abs(sz)*d.h.z,pen=ext-alt;
  if(pen>0){d.p.addScaledVector(up,pen);
   _r.set(0,0,0).addScaledVector(_x,-Math.sign(sx)*d.h.x).addScaledVector(_y,-Math.sign(sy)*d.h.y).addScaledVector(_z,-Math.sign(sz)*d.h.z);
   const vp=_a.crossVectors(d.w,_r).add(d.v),vn=vp.dot(up);
   if(vn<0){if(d.big&&-vn>15&&debris.length<MAX_DEBRIS-6){d.dead=true;st.shattered++;shatter(b,d.p,d.q,d.h,d.col,null,4);return}
    const invI=3/Math.max(.5,d.h.lengthSq()),rn=_b.crossVectors(_r,up),j=-(1.25)*vn/(1+rn.lengthSq()*invI);
    d.v.addScaledVector(up,j);d.w.addScaledVector(rn,j*invI*.6)}
   const vt=_t.copy(d.v).addScaledVector(up,-d.v.dot(up));d.v.addScaledVector(vt,-(1-Math.exp(-7*dt)));d.w.multiplyScalar(Math.exp(-3.5*dt));
   if(d.v.lengthSq()<2.2&&d.w.lengthSq()<.4){d.rest+=dt;if(d.rest>.45){d.sleep=true;d.v.set(0,0,0);d.w.set(0,0,0)}}else d.rest=0}}
 function updDebris(dt){if(!debris.length)return;const m=pool();camera.getWorldPosition(_cam);let i=0;
  for(const d of debris)stepBody(d,dt);
  for(let k=debris.length-1;k>=0;k--){const d=debris[k];if(d.dead||d.age>=d.life)debris.splice(k,1)}
  for(const d of debris){const f=d.age>d.life-1.1?1-sm(d.life-1.1,d.life,d.age):1;
   // gaśnięcie: skala do zera i zapadanie w grunt; przy kamerze bryła znika, zamiast przez nią przelatywać
   const near=sm(d.r*.9+1.5,d.r*2.6+5,d.p.distanceTo(_cam)),k=f*near;
   if(f<1)_p.copy(d.p).sub(d.b.ctr).normalize().multiplyScalar(-(1-f)*d.r*.6).add(d.p);else _p.copy(d.p);
   _m.compose(_p,d.q,_s.copy(d.h).multiplyScalar(2*Math.max(0,k)));m.setMatrixAt(i,_m);m.setColorAt(i,d.col);i++}
  m.count=Math.min(i,Math.round(MAX_DEBRIS*gfx.debris));m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 function updDust(dt){if(!dust.length)return;const D=dustPts(),g=D.geometry,P=g.attributes.position.array,C=g.attributes.color.array,Z=g.attributes.size.array,A=g.attributes.alpha.array;
  for(let k=dust.length-1;k>=0;k--){const q=dust[k];q.age+=dt;if(q.age>=q.life)dust.splice(k,1)}
  dust.forEach((q,i)=>{q.v.multiplyScalar(Math.exp(-2.2*dt)).addScaledVector(q.up,1.2*dt);q.p.addScaledVector(q.v,dt);const u=q.age/q.life;
   P[i*3]=q.p.x;P[i*3+1]=q.p.y;P[i*3+2]=q.p.z;C[i*3]=q.c.r;C[i*3+1]=q.c.g;C[i*3+2]=q.c.b;Z[i]=q.s0*(1+u*1.4);A[i]=.4*sm(0,.12,u)*(1-sm(.3,1,u))});
  g.setDrawRange(0,dust.length);for(const k of ['position','color','size','alpha'])g.attributes[k].needsUpdate=true;
  D.material.uniforms.uH.value=G.renderer?.domElement?.height||720}

 /* ——— bohater nie przechodzi przez stojące elementy przy gruncie ——— */
 function heroPush(){const b=F.landed;if(!b)return;const pad=1.7*(S.grow||1);
  for(const s of list){if(s.b!==b||H.pos.distanceTo(s.center)>s.radius+20)continue;_l.copy(H.pos).sub(s.origin).applyQuaternion(s.inv);
   for(const e of s.els){if(!e.alive||e.c.y-e.h.y>_l.y+2||e.c.y+e.h.y<_l.y)continue;
    const dx=_l.x-e.c.x,dz=_l.z-e.c.z,ox=e.h.x+pad-Math.abs(dx),oz=e.h.z+pad-Math.abs(dz);if(ox<=0||oz<=0)continue;
    if(ox<oz)_l.x+=Math.sign(dx||1)*ox;else _l.z+=Math.sign(dz||1)*oz}
   H.pos.copy(_l).applyQuaternion(s.q).add(s.origin)}}

 /* ——— posterunki Dominium przy zajętych osadach ——— */
 const razed=new Set();let post=null;
 // zburzony posterunek zostaje zburzony na stałe: Dominium zajmuje osadę raz (dominion.js: tylko !safe&&!occupied),
 // odbita osada jest bezpieczna na zawsze, więc fabuła nie przewiduje powrotu posterunku. Stan idzie do zapisu gry (free.js o.struct).
 function raze(key){if(razed.has(key))return;razed.add(key);F.save?.()}
 function saveState(){return {v:1,razed:[...razed]}}
 function loadState(o){razed.clear();
  if(o?.v===1&&Array.isArray(o.razed)){const known=new Set((F.life?.worlds||[]).flatMap(b=>(b.sites||[]).map(s=>b.n+'/'+s.id)));
   for(const k of o.razed)if(typeof k==='string'&&known.has(k))razed.add(k)}
  if(post&&razed.has(post.key)){if(!post.s.removed)remove(post.s);post=null}}
 function outposts(){const z=F.life?.zone,b=F.landed,site=z?.site;
  if(post&&(post.s.removed||post.root!==z?.root||post.b.cutT>0||post.b.absT>0)){if(!post.s.removed)remove(post.s);post=null}
  if(post&&site&&!site.occupied&&!post.s.removed&&post.s.alive){const s=post.s;raze(post.key);for(const e of s.els)if(e.alive)detach(s,e,null);s.mesh.instanceMatrix.needsUpdate=true;remove(s);post=null;return}
  if(post||!b?.eco||!site?.occupied||!b.sites?.includes(site)||!z.frame||b.cutT>0||b.absT>0)return;
  const key=b.n+'/'+site.id;if(razed.has(key))return;
  const at=outpostSpot(b,z.frame);if(!at)return;
  const s=build(b,at.dir,{kind:'watchtower',face:at.face,tag:'dominion',owner:key,onGone:()=>raze(key)});
  post={s,root:z.root,b,key}}
 // posterunek na trakcie do osady (lokalnie x=0, z≈135): korytarz drogi habitat.js (|x|<43, 0<z<214) jest wolny od drzew,
 // palmy dżungli są tam odsunięte na |x|>=19 dla z<160; najazd Dominium rusza spod posterunku (z 99..132). Zapasowo: pierścień r=172.
 function outpostSpot(b,frame){const sea=b.sea===undefined?-Infinity:b.R*(1+b.sea)+3,ctr=V().setFromMatrixPosition(frame);let best=null;
  const C=[[0,135,-1],[0,122,-1],[0,148,-1]];for(let i=0;i<24;i++){const a=i/24*Math.PI*2;C.push([Math.sin(a)*172,Math.cos(a)*172,0])}
  for(const [x,z,pref] of C){if(best&&best.pref<0&&pref===0)break;
   const p=V(x,0,z).applyMatrix4(frame),dir=p.sub(b.ctr).normalize();const up=dir,t1=V().crossVectors(up,Math.abs(up.y)<.9?V(0,1,0):V(1,0,0)).normalize(),t2=V().crossVectors(up,t1);
   let lo=Infinity,hi=-Infinity;for(const [u,v] of [[0,0],[-1,-1],[1,-1],[-1,1],[1,1]]){const r2=height(b,up.clone().multiplyScalar(b.R).addScaledVector(t1,u*13).addScaledVector(t2,v*13).normalize());lo=Math.min(lo,r2);hi=Math.max(hi,r2)}
   if(lo<=sea||(pref<0&&hi-lo>8))continue;const score=hi-lo;if(!best||score<best.score)best={score,pref,dir:dir.clone(),face:ctr}}
  return best}

 function update(dt){const t0=performance.now();dt=Math.min(dt,1/20);
  for(const s of list.slice())if(s.b.cutT>0||s.b.absT>0||(s.b.made&&!F.planets.includes(s.b)))remove(s);
  for(const s of list)s.mesh.visible=camera.position.distanceTo(s.b.ctr)<s.b.R*2.6;
  if(opt.outposts!==false)outposts();const t1=performance.now();
  updDebris(dt);const t2=performance.now();updDust(dt);const t3=performance.now();heroPush();if(!debris.length&&!dust.length)freeIdle();
  const ms=performance.now()-t0;st.ms=ms;if(debris.length||dust.length){st.framesActive++;st.msActive+=ms;if(times.length<4096)times.push(ms);if(ms>st.msMax){st.msMax=ms;st.maxAt={debris:debris.length,dust:dust.length,outposts:+(t1-t0).toFixed(2),debrisMs:+(t2-t1).toFixed(2),dustMs:+(t3-t2).toFixed(2)}}}}
 function pct(q){if(!times.length)return 0;const a=times.slice().sort((x,y)=>x-y);return a[Math.min(a.length-1,Math.floor(q*a.length))]}
 function stats(){return {p50:pct(.5),p99:pct(.99),over:times.filter(t=>t>1.5).length,top:times.slice().sort((x,y)=>y-x).slice(0,5).map(x=>+x.toFixed(2)),structures:list.length,standing:list.reduce((a,s)=>a+s.alive,0),debris:debris.length,dust:dust.length,pool:!!res?.pool,dustOn:!!res?.dust,res:!!res,
  ...st,msAvg:st.framesActive?st.msActive/st.framesActive:0,post:post?{key:post.key,alive:post.s.alive}:null,razed:[...razed]}}

 /* ——— podpięcie do istniejących trafień gry (bez zmiany ich działania) ——— */
 const api={build,remove,hit,update,stats,list,debris,dust,supported,BLUEPRINTS,save:saveState,load:loadState,get outpost(){return post?.s||null}};
 const smash=F.smash;
 if(smash)F.smash=function(pos,rad,maxN){const n=smash.apply(this,arguments);
  // cięcie miecza ('cut') pomijane: ten sam cios trafia budowlę wzdłuż drogi fali (motion/blade-contact.js)
  if(arguments.length>=3&&arguments[5]!=='cut'&&list.length){
   if(maxN>=200)hit(pos,rad,12,{core:rad*.8});            // wybuch (czarna dziura / kula)
   else if(maxN>=120)hit(pos,rad,.8*(arguments[4]>0?arguments[4]*60:1),{core:rad}); // fala naładowanego cięcia: co klatkę wzdłuż drogi fali; COMBAT2: 5. argument = dt, wartość jak przy 60 Hz niezależnie od liczby klatek; .8, bo dawne .35 uzupełniały dwa zwykłe cięcia trafiające budowlę niewidocznym zasięgiem z 70 j.
   else if(maxN>=80)hit(pos,rad,2,{core:rad*.45});         // uderzenie przy lądowaniu
   else hit(pos,rad,1.2,{core:Math.min(rad,24)})}          // promień słoneczny (co 0,2 s wzdłuż wiązki)
  return n};
 const so=F.solids;
 if(so?.area){const area=so.area;so.area=function(p,r,d,set){const out=area.apply(this,arguments);
  // cięcie miecza: p = środek zasięgu ostrza przed bohaterem; obrażenia trafiają pierwszy element na drodze od bohatera
  if(d<99&&list.length){const dir=V().copy(p).sub(H.pos),L=dir.length();if(L>1e-3){dir.divideScalar(L);hit(p,r,d,{ray:{from:H.pos,dir,len:Math.min(L+r*.45,L*2+10)}})}}return out}}
 const fp=F.post;if(fp)F.post=function(dt){const out=fp.apply(this,arguments);update(dt);return out};
 return api}
