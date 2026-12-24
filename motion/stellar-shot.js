import {entry} from './helios.js';
// Lot strzały łuku stelarnego (GODLIKE §12): zasięg liczony w promieniach planety, przyspieszenie w próżni zamiast dłuższego życia,
// przecięcie odcinka lotu z rzeźbą terenu, znacznik i smuga widoczne z orbity, klasa pocisku w celowniku.
// Pochłanianie i niszczenie planet zostaje w free.js bez zmian; ten moduł tylko doprowadza pocisk do powierzchni.
export const KINDS=[{n:'MIKROOSOBLIWOŚĆ',css:'#c9a4ff',glow:0xa66bff,tail:0x7a3cff},{n:'OSOBLIWOŚĆ',css:'#ffd070',glow:0xffc261,tail:0xff8a2a},{n:'POŻERACZ PLANET',css:'#bfeaff',glow:0xd8f4ff,tail:0x4fb4ff}];
export const ARM=1,GAIN=.7,VMAX=60000,ATMO=1.16; // s lotu bez przyspieszania; 1/s; j./s; × R
const FULL=.95;
export const kindOf=k=>k<.5?0:k<FULL?1:2;
// zasięg w promieniach planety: naładowana 1,2–3 R, pełna 5,5 R i +0,5 R za każdy kolejny pochłonięty rodzaj planety (F.unl, zapisywane)
export const reachOf=(k,grown=0)=>k<.5?0:k<FULL?1.2+(k-.5)/(FULL-.5)*1.8:5.5+.5*Math.min(5,grown);
export function stellarShot(G,F,{planets,heightAt,skip}){
 const {THREE:T,scene,camera,S,H}=G,V=()=>new T.Vector3(),a=V(),b=V(),c=V(),d=V();
 const grown=()=>Math.max(0,(F.unl?.length||1)-1);
 // pierwsza planeta na linii strzału (bez ograniczenia odległości): wyznacza skalę zasięgu, nie zmienia kierunku
 function target(o,dir){let best=Infinity,p=null;for(const q of planets){if(skip(q)||q===F.landed)continue;const t=entry(o,dir,q.ctr,q.R);if(t<best){best=t;p=q}}return p?{p,d:best}:null}
 function launch(s,dir){
  s.kind=kindOf(s.k);if(!s.big)return s;
  const o=s.g.position,hit=target(o,dir),R=hit?.p.R||19200;
  // Math.max: dawny zasięg (stała prędkość × czas życia) jest dolną granicą
  s.range=Math.max(reachOf(s.k,grown())*R,s.v.length()*(9+s.k*6));s.trav=0;return s}
 // krok lotu dużego pocisku; true = zasięg wyczerpany (wybuch w przestrzeni)
 function fly(s,dt){
  const p=s.g.position;
  if(!(s.range>0)){p.addScaledVector(s.v,dt);return false}
  if(s.captured)return false;
  const v0=s.v.length();let v=v0;
  if(s.t>ARM&&!planets.some(q=>!skip(q)&&p.distanceToSquared(q.ctr)<(q.R*ATMO)**2))v=Math.min(VMAX,v0*Math.exp(GAIN*dt));
  const step=Math.min((v0+v)/2*dt,s.range-s.trav);
  p.addScaledVector(s.v,step/Math.max(1e-6,v0));s.v.multiplyScalar(v/Math.max(1e-6,v0));s.trav+=step;
  return s.trav>=s.range-1e-3}
 // parametr (j. od o), w którym kula promienia r dotyka terenu planety q; Infinity = odcinek L nie dochodzi
 function surface(o,dir,L,q,r){
  const lo=entry(o,dir,q.ctr,q.R*1.08+r);if(lo>L)return Infinity;
  const gap=t=>{a.copy(o).addScaledVector(dir,t).sub(q.ctr);const h=a.length();return h-r-heightAt(q,a.divideScalar(h||1))};
  if(gap(lo)<=0)return lo;
  // krok 1% promienia wystarcza na szczyty, potem bisekcja do ok. 1 j.
  const n=Math.max(1,Math.ceil((L-lo)/(q.R*.01)));let t0=lo;
  for(let i=1;i<=n;i++){const t1=lo+(L-lo)*i/n;if(gap(t1)<=0){let x=t0,y=t1;for(let k=0;k<14&&y-x>1;k++){const m=(x+y)/2;if(gap(m)<=0)y=m;else x=m}return y}t0=t1;
   if(t1-lo>2.4*q.R)break}
  return Infinity}
 // odległość punktu od odcinka przebytego w tej klatce
 function near(o,e,p){b.subVectors(e,o);const l=b.lengthSq();return c.subVectors(p,o).addScaledVector(b,-(l?Math.max(0,Math.min(1,c.dot(b)/l)):0)).length()}
 // --- obraz z daleka: znacznik o najmniejszym rozmiarze kątowym i smuga (pula, bez alokacji co klatkę) ---
 const cv=document.createElement('canvas');cv.width=cv.height=64;{const g=cv.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.3,'rgba(255,255,255,.9)');r.addColorStop(.42,'rgba(255,255,255,.42)');r.addColorStop(.7,'rgba(255,255,255,.12)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}
 const map=new T.CanvasTexture(cv),pool=[];
 const tailGeo=new T.BufferGeometry();tailGeo.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,-.5,1,0,.5,1,0],3));tailGeo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));tailGeo.setIndex([0,1,3,0,3,2]);
 function take(){let x=pool.find(x=>!x.on);if(x)return x;if(pool.length>=6)return null;
  const s=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  const m=new T.Mesh(tailGeo,new T.ShaderMaterial({uniforms:{col:{value:new T.Color()},k:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 q;uniform vec3 col;uniform float k;void main(){float w=1.-abs(q.x*2.-1.),y=q.y;gl_FragColor=vec4((col*w*w+vec3(1.)*pow(w,10.))*y*y*k,1.);}'}));
  m.frustumCulled=s.frustumCulled=false;m.matrixAutoUpdate=false;s.visible=m.visible=false;scene.add(s,m);pool.push(x={s,m,on:false});return x}
 const M=new T.Matrix4();
 function draw(x,s){
  const p=s.g.position,dist=camera.position.distanceTo(p),K=KINDS[s.kind],rc=(s.rc||s.r)*s.g.scale.x;
  const far=Math.min(1,Math.max(0,(dist-7000)/13000)),fade=s.captured?Math.max(0,1-(s.tCap+=x.dt)/.5):1; // z bliska pocisk wygląda jak dotąd
  x.s.position.copy(p);x.s.material.color.setHex(K.glow);x.s.material.opacity=far*fade;x.s.scale.setScalar(dist*(s.kind===2?.24:.17));x.s.visible=far*fade>.01;
  const v=s.v.length(),len=Math.min(s.trav,Math.max(500,v*.45));
  if(x.s.visible&&len>10&&v>1){
   c.copy(s.v).divideScalar(v);d.subVectors(camera.position,p);a.crossVectors(c,d);if(a.lengthSq()<1e-6)a.crossVectors(c,camera.up);a.normalize().multiplyScalar(Math.max(rc*.9,dist*.007));
   d.crossVectors(a,c).normalize();x.m.matrix.makeBasis(a,b.copy(c).multiplyScalar(len),d);x.m.matrix.setPosition(c.multiplyScalar(-len).add(p));x.m.matrixWorldNeedsUpdate=true;
   x.m.material.uniforms.col.value.setHex(K.tail);x.m.material.uniforms.k.value=far*fade;x.m.visible=true}else x.m.visible=false}
 function update(dt,sparks){
  for(const x of pool)if(x.on&&(!sparks.includes(x.of)||x.of.ph!==0)){x.on=x.s.visible=x.m.visible=false;x.of=null}
  for(const s of sparks){if(!s.big||s.ph!==0||!(s.range>0))continue;let x=pool.find(x=>x.of===s);if(!x){x=take();if(!x)continue;x.on=true;x.of=s}if(s.captured)s.tCap??=0;x.dt=dt;draw(x,s)}}
 // --- celownik: klasa pocisku i odległość do planety w jej promieniach ---
 const tag=document.createElement('div');tag.style.cssText='position:absolute;left:50%;bottom:172px;transform:translateX(-50%);font-size:12px;letter-spacing:.08em;text-align:center;white-space:nowrap;pointer-events:none;text-shadow:0 0 4px #000,0 1px 2px #000;display:none';
 document.getElementById('hud')?.appendChild(tag);let last='';
 function hud(W){
  let t='';
  if(W.ch&&W.mode===1&&W.wpn===1&&W.hold>.22&&!S.over){
   const k=W.bhK||0,q=KINDS[kindOf(k)],hit=target(camera.position,camera.getWorldDirection(d));t='<b style="color:'+q.css+'">'+q.n+'</b>';
   if(hit){const R=hit.d/hit.p.R,ok=k>=.5&&hit.d<=Math.max(reachOf(k,grown())*hit.p.R,1500*(9+k*6));
    t+='<br><span style="color:'+(ok?'#9dffb0':'#ffb39a')+'">'+hit.p.n+' · '+R.toFixed(1).replace('.',',')+' R · '+(ok?'w zasięgu':k>=FULL?'poza zasięgiem':'naciągnij mocniej')+'</span>'}}
  if(t!==last){last=t;tag.innerHTML=t;tag.style.display=t?'block':'none'}}
 return {launch,fly,surface,near,update,hud,target,kindOf,reachOf,get pool(){return pool},tag}}
