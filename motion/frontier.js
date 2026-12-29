import {setText} from './dom.js';
import {mineral,surface,undergrowth,forestFloor} from './mineral.js';
import {daylight} from './daylight.js';
import {SK} from './skins.js';
import {TERRA,TD} from './relief.js';
import * as T from 'three';
import {habitat,zonePrep} from './habitat.js';
import {loadForest,MIST,AIR} from './forest-assets.js';
import {loadOsady} from './osady.js';
import {FIELD,groundPath} from './forest-plan.js';
import {ZAR,zarGrunt} from './poswiata.js';
import {syncPits} from './verdure.js';
import {gruntVelina} from './biome-velin.js';
import {gruntSargi} from './biome-sarga.js';
import {bagno} from './bagno.js';
import {retessellate} from './terra.js';
const V=(...a)=>new T.Vector3(...a),tau=2*Math.PI,sm=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
// światło dnia planet fabularnych: słońce stałe, więc pora dnia = miejsce na planecie. haze .. perspektywa powietrzna (0..1), dens .. gęstość smug i mgły,
// sky / night .. światło nieba w cieniu / nocą (mnożnik), gain .. jasność całości; mała haze na LODOWEJ i PIASKOWEJ, żeby dal miała kontrast
const DAY={
 ZIELONA:{eco:1,horizon:0xb8deef},
 LODOWA:{eco:3,horizon:0xa9c6e2,haze:.30,dens:.30,sky:[.65,.75,.93],night:[.50,.82,1.32],gain:.95,story:true},
 PIASKOWA:{eco:2,horizon:0xd9a27e,haze:.38,dens:.42,sky:[.50,.47,.55],night:[.74,.84,1.16],gain:1.0,story:true}
};
export function frontier(){
 return [
 ['NEMEA',8800,[8300,1100,36400],147,96,420,0x55b9d1,0x78beb9,0x11818d,0x073850,0xe68833,[0xcaad72,0x6ea63d,0x307651,0x185140,0x424443],.38,.29,.26],
 ['SARGA',7400,[-34500,5300,20900],829,72,296,0x7f6672,0xbb9588,0x358c99,0x153753,0xff5541,[0x8f7a6c,0x74503f,0x5a3530,0x3d2a2a,0x241d20],.085,.43,.35],
 ['VELIN',9600,[38200,-2700,-3200],403,81,565,0x91bde7,0x94b9d6,0x4777ac,0x142947,0x69daff,[0x4a4f52,0x66734f,0x75607a,0x4e5660,0x8f979c],.25,.34,.31]
 ].map(([n,R,c,seed,g,period,atm,horizon,water,deep,core,pal,cover,crust,inner],i)=>{
  R*=5.25;c=c.map(x=>x*4.5);const sites=[];
  for(let j=0;j<6;j++){
   const a=j*2.399963+seed,h=j===0?0:((j-1)/4-.5)*1.62,r=Math.sqrt(1-h*h);
   const axis=j===0?V(0,0,1):V(Math.cos(a)*r,h,Math.sin(a)*r);
   if(j&&axis.z>.82)axis.z*=-1;
   const east=V(0,1,0).cross(axis).normalize(),north=axis.clone().cross(east);
   sites.push({axis,east,north,id:j,seed:seed*239+j*101,quest:0,taken:0,defeated:new Set()})
  }
  return {n,R,c,g,seed,atm,horizon,water,deep,core,pal,cover,inner,crust,period,sites,eco:i+1,sun:V(),sea:0,seg:[512,320],density:[1.1,.48,.92][i],...(n==='SARGA'?{haze:.42,sky:[.47,.46,.53]}:{})}
 })
}
export function elevation(b,d,fbm){
 const {x,y,z}=d,s=b.seed*.71;
 const r=fbm(2*x+s,2*y,2*z,4),p=fbm(x*5,y*5+s,z*5,3);
 let h=.037*r+.013*p+[0,.002,.021,.009][b.eco];
 const m=Math.max(0,1-Math.abs(p*2.7));
 h+=.029*m*m*sm(-.14,.36,r);
 if(b.eco===2)h=.6*h+.4*Math.floor(h*105)/105;
 for(const site of b.sites){
  const k=site.axis.distanceToSquared(d)*b.R*b.R;
  if(k<2850**2){
   const radius=Math.sqrt(k),ridge=Math.abs(fbm(x*43+s,y*43,z*43,3));
   const rise=sm(730,1490,radius)*(1-sm(1500,2770,radius));
   const massif=(.0023+ridge*.011)*rise;
   h=T.MathUtils.lerp(.013,h,sm(1480,2820,radius))+massif
  }
 }
 return b.bagno?b.bagno.wys(d,b.R*(1+h))/b.R-1:h
}
const noise=`
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec3 e=vec3(1.,0.,0.);
return mix(mix(mix(hash(i),hash(i+e),f.x),mix(hash(i+e.yxz),hash(i+e+e.yxz),f.x),f.y),
mix(mix(hash(i+e.zyx),hash(i+e.zyx+e),f.x),mix(hash(i+e.zyx+e.yxz),hash(i+1.),f.x),f.y),f.z);}`;
export function globe(b,G){
 const {R,sea,eco}=b,las=eco===1,sarga=b.n==='SARGA'&&new URLSearchParams(location.search).get('las')!=='0';b.ctr=V(...b.c);b.cutU={value:new T.Vector4(0,0,0,1)};
 const g=new T.SphereGeometry(R,...b.seg),p=g.attributes.position,q=V(),colors=[],pal=b.pal.map(x=>new T.Color(x));
 for(let j=0;j<p.count;j++){
  q.fromBufferAttribute(p,j).normalize();const h=elevation(b,q,G.fbm);
  const a=T.MathUtils.clamp(h*58+.34+G.fbm(q.x*10,q.y*10,q.z*10,3)*.74,0,3.999);
  colors.push(...pal[Math.floor(a)].clone().lerp(pal[Math.ceil(a)],a%1).toArray());
  q.multiplyScalar(R*(1+h));p.setXYZ(j,q.x,q.y,q.z)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 function layer(geo,body,transparent=false){
  const mat=new T.ShaderMaterial({transparent,depthWrite:!transparent,side:transparent?T.DoubleSide:T.FrontSide,
   uniforms:{...(las?AIR:{}),tdK:TD,tdG:{value:mineral()},grain:{value:mineral()},skK:SK.k,uCut:b.cutU,uSun:{value:b.sun},uT:{value:0},tint:{value:new T.Color(b.water)},deep:{value:new T.Color(b.deep)},cloud:{value:b.cover}},
   vertexShader:`attribute vec3 color;varying vec3 v,w,n,c;varying float ca;void main(){v=position;c=color;n=normal;w=(modelMatrix*vec4(v,1.)).xyz;ca=length(cameraPosition-(modelMatrix*vec4(0.,0.,0.,1.)).xyz)-length(position);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
   fragmentShader:`varying vec3 v,w,n,c;varying float ca;uniform vec4 uCut;uniform vec3 uSun,tint,deep;uniform float uT,cloud;
   ${noise}
   uniform sampler2D grain;uniform float skK;
   ${surface}
   ${TERRA}
   ${undergrowth}
   ${las?FIELD(b)+groundPath(b)+MIST+forestFloor+ZAR:b.n==='VELIN'?gruntVelina(b):sarga?gruntSargi(b):''}
   void main(){if(dot(uCut.xyz,w)+uCut.w<0.)discard;
   vec3 N=normalize(n),D=normalize(v);float day=smoothstep(-.17,.23,dot(D,uSun));
   vec3 L=mix(vec3(.073,.10,.19),vec3(.52,.56,.63)+max(0.,dot(N,uSun))*vec3(.91,.84,.64),day);
   ${body}}`});
  mat.forceSinglePass=true;return new T.Mesh(geo,mat)
 }
 const m=b.mesh=layer(g,`
 ${las?'vec3 gr0=zarost(c,v,(length(v)/LASR-1.-('+sea.toFixed(7)+'))*LASR,lasSciezka(D).y);':b.n==='VELIN'?'vec3 gr0=velin(c,D,N,length(v));':sarga?'vec3 zar,gr0=sarga(c,D,N,length(v),distance(w,cameraPosition),zar);':'vec3 gr0=c;'}
 float a=vn(v*.027),s=vn(v*.28+a);
 float blades=vn(v*1.12+vec3(uT*.05,0.,0.));
 vec3 col=gr0*(.49+.58*a+.31*s+blades*.19)*L;
 if(distance(w,cameraPosition)<900.){float nr=1.-smoothstep(530.,900.,distance(w,cameraPosition));${las?'col=mix(col,poszycie(runo(gr0,v),gr0,v,D,ca)*(.62+.5*a+.22*s)*1.35*L,nr);':''}col=mix(col,soil(col,v,N,normalize(cameraPosition-w)),nr*day);}
 col*=1.-.16*smoothstep(.54,.74,vn(v*.005+uT*.023));
 ${eco===2?'{float q=dot(col,vec3(.3,.59,.11));col*=mix(1.,.66/(1.+.9*max(0.,q-.42)),skK*(1.-smoothstep(1400.,4200.,distance(w,cameraPosition))));}':''}
 ${las?'col=korony(col,gr0,v,D,distance(w,cameraPosition),L);':''}
 col=terra(col,v,N,uSun,normalize(cameraPosition-w),distance(w,cameraPosition),day,${sarga?0:eco-1});
 ${sarga?'col+=zar*(1.15-.45*day);':las?zarGrunt:''}
 // GAIA: miękkie ramię jasności gruntu w południe (trawa nie przechodzi w bladą limonkę; rano/wieczorem bez zmian)
 col*=1./(1.+.55*max(0.,dot(col,vec3(.3,.59,.11))-.62));
 // mgła przyziemna: przy wysokiej kamerze (zejście J) gaśnie, żeby ziemia pod bohaterem nie tonęła w bieli
 float fog=smoothstep(340.,1400.,length(cameraPosition-w))*(1.-smoothstep(4800.,15600.,length(cameraPosition-w)))*(1.-smoothstep(900.,3200.,ca));
 gl_FragColor=vec4(mix(col,${sarga?'vec3(.31,.235,.235)':eco===2?'mix(vec3(.24,.38,.45),vec3(.50,.31,.20),skK)':las?'lasAir/L':'vec3(.24,.38,.45)'}*L,${las?'lasMist(length(cameraPosition-w))*(1.-smoothstep(900.,3200.,ca))':'fog*'+(sarga?'.40':eco===2?'mix(.86,.62,skK)':'.86')}),1.);`);
 b.wm=layer(new T.SphereGeometry(R*(1+sea),288,192),`
 float rip=vn(v*.06+uT*.42)+.47*vn(v*.23-uT*.52);
 vec3 E=normalize(cameraPosition-w);
 // max(0.): |dot| potrafi wyjść 1+ε (kamera w osi planety), a pow(<0,3.) na D3D daje NaN, który bloom rozlewa w czarną plamę
 float surf=pow(max(0.,1.-abs(dot(E,D))),3.);
 float glint=pow(max(0.,dot(reflect(-E,normalize(D+vec3(rip-.7,.0,rip-.69)*.15)),uSun)),90.);
 gl_FragColor=vec4(mix(deep,tint,clamp(.27+.5*rip+surf*.4,0.,1.))*L+day*glint*.81,.91);`,true);
 b.wm.renderOrder=2;m.add(b.wm);if(sarga)b.wm.visible=false; // najniższa niecka leży 390 j. nad poziomem morza: tafla tylko migotała błękitem przez grunt widziany z orbity
 b.bands=[];
 for(let j=0;j<3;j++){
  const h=.092+.014*j;
  const cl=layer(new T.SphereGeometry(R*(1+h),96,64),`
   vec3 a=D*10.+vec3(uT*.012,${j*.16},0.);
   // kłęby z orbity: brzeg strzępi drobny szum, a jasność bierze się z różnicy gęstości w stronę słońca (oświetlony stok, sinawy cień za nim)
   float d=.6*vn(a*13.)+.4*vn(a*34.),f=.58*vn(a)+.25*vn(a*2.51)+.12*vn(a*6.)+.05*vn(a*20.)+(d-.5)*.13;
   float k=smoothstep(.57-cloud*.36,.76-cloud*.32,f);
   vec3 as=a+(uSun-D*dot(uSun,D))*.21;float fs=.58*vn(as)+.25*vn(as*2.51)+.12*vn(as*6.)+.05*vn(as*20.);
   float lit=clamp(.56+(f-fs)*3.6+(d-.5)*.35,0.,1.);
   gl_FragColor=vec4(mix(${sarga?'vec3(.27,.22,.27),vec3(.80,.68,.63)':'vec3(.40,.50,.68),vec3(1.,.97,.89)'},lit)*L*.56,k*${sarga?'.50':'.62'}*smoothstep(300.,2500.,distance(w,cameraPosition)));`,true);
  cl.renderOrder=19+j;m.add(cl);b.bands.push(cl)
 }
 b.atmM=layer(new T.SphereGeometry(R*1.155,80,48),`
 float rim=pow(max(0.,1.-abs(dot(normalize(cameraPosition-w),D))),3.3);
 gl_FragColor=vec4(vec3(${sarga?'.66,.40,.44':'.31,.62,.94'})*L,rim*.62);`,true);
 b.atmM.material.side=T.FrontSide;m.add(b.atmM);m.position.copy(b.ctr);G.scene.add(m);
 b.bagno=bagno(b);if(b.bagno){b.reference=m.geometry;retessellate(b)} // zalany las: drobna siatka gruntu tylko w niecce (motion/bagno.js)
 return b
}
export function frontierLife(G,F,ground,land,box){
 zonePrep.trees=()=>F.cast?.trees;
 // lasy NEMEI i ZIELONEJ: pliki w tle od startu; F.cast.ready (na to czekają prekompilacja i testy) obejmuje także je
 if(new URLSearchParams(location.search).get('las')!=='0'){const st=Promise.all([...['nemea','zielona','lodowa','velin','piaskowa','sarga'].map(k=>loadForest(G.renderer,k)),loadOsady(G.renderer)]);let done=false;st.then(()=>done=true);
  queueMicrotask(()=>{const cast=F.cast,own=cast&&Object.getOwnPropertyDescriptor(cast,'ready');if(own?.get&&own.configurable)Object.defineProperty(cast,'ready',{configurable:true,enumerable:true,get:()=>own.get.call(cast)&&done})})}
 Object.defineProperty(F,'forest',{configurable:true,get:()=>zone?.forest||null}); // las pod nogami (motion/forest.js): fell, gone, restore, fallMaterial; null, gdy go nie ma
 const {H,S,scene,camera,keys}=G,worlds=F.planets.filter(b=>b.eco);
 const lighting=daylight(G,F),DAYFX=new URLSearchParams(location.search).get('dayfx')!=='0';
 const offsets=new Map();
 // ZIELONA2: fala cięcia, uderzenie z lądowania i wybuch płoszą ludzi i zwierzęta (samo działanie F.smash bez zmian)
 const smash=F.smash;if(smash)F.smash=function(p,r,max){const n=smash.apply(this,arguments);if(arguments.length>=3&&max>=80)zone?.scare(p,Math.max(90,Math.min(260,r*2.4)),max>=200);return n};
 function hour(h){
  if(!active?.eco)return;
  const n=H.pos.clone().sub(active.ctr).normalize();
  const noon=Math.atan2(n.x+.28*n.y*Math.cos(.92),n.z+.28*n.y*Math.sin(.92));
  offsets.set(active,noon+(h-12)*tau/24-tau*S.t/active.period+.99);
 }
 const panel=document.createElement('div');box.append(panel);
 panel.style.cssText='position:absolute;left:2%;top:26%;background:#081626cc;color:#fff4d5;padding:9px 14px;border-left:3px solid #ecb866;font:600 13px/1.6 system-ui;white-space:pre-line;pointer-events:none;max-width:29vw';
 const mist=document.createElement('div');box.prepend(mist);mist.style.cssText='position:absolute;inset:0;pointer-events:none;background:#d3e6ee;opacity:0';
 const fill=new T.HemisphereLight(0xffefd2,0xaabbdc,0),WARM=new T.Color(0xffefd2),MOON=new T.Color(0x7d9cf0);scene.add(fill); // nocą na planetach fabularnych niebo świeci chłodno (śnieg był brązowy)
 let active=null,zone=null,trip=null,index=-1,interact=false,pending=null;
 let panelBase='';const setPanel=t=>{panelBase=t};
 // programy shaderów nowej strefy zlecane od razu przy jej budowie (wysoko nad planetą), a nie w klatce zejścia do osady;
 // z KHR_parallel_shader_compile sterownik kompiluje je w tle. Klucze programów zależą od celu rysowania:
 // gra rysuje do bufora composera (liniowo, bez tone mappingu), więc ten sam cel na czas kompilacji.
 // Pass cieni dnia (daylight) rysuje strefę z tymi samymi światłami, więc używa tych samych programów.
 // PERF2: razem ze strefą postacie i zwierzęta z Meshy (F.cast: wspólne materiały toon klonów z puli), które strefa wstawia
 // dopiero, gdy staje się widoczna (wysokość < 1880) – wcześniej ich programy (i wariant cieni dnia) kompilowały się w tamtej
 // klatce (120–160 ms czekania na link programu). Tekstury strefy i obsady wysyłane na GPU po jednej w kolejnych zadaniach.
 const PERF2=(q=>q.get('perf')!=='0'&&q.get('perf2')!=='0')(new URLSearchParams(location.search));
 let texQ=[];
 function upload(){
  const t=texQ.shift();if(!t)return;
  try{G.renderer.initTexture(t)}catch(e){console.warn('[strefa] tekstura',e)}
  if(texQ.length)setTimeout(upload,0)
 }
 function compileAll(list){
  const r=G.renderer,rt=r.getRenderTarget();
  try{r.setRenderTarget(G.composer?.readBuffer||null);for(const [o,cam] of list)r.compile(o,cam,G.scene)}
  catch(e){console.warn("[strefa] prekompilacja",e)}finally{r.setRenderTarget(rt)}
 }
 // PERF2: rysowanie próbne (cel 4x4 w formacie bufora composera, poza ekranem) każdego dziecka strefy i modelu obsady:
 // ANGLE/D3D11 tworzy wykonywalne shadery i wysyła bufory (macierze instancji) dopiero przy pierwszym rysowaniu – bez tego
 // klatka, w której strefa staje się widoczna, czekała na proces GPU 70–110 ms. Te same światła sceny co w grze (te same
 // klucze programów). Po jednym obiekcie na zadanie.
 const tiny=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType}),draws=[];
 function drawNext(root){
  if(zone?.root!==root){draws.length=0;return}
  const e=draws[0];if(!e)return;
  // program jeszcze się kompiluje albo nie był użyty: rysowanie czekałoby na sterownik (motion/warmup.js touch)
  if(F.warm?.live&&F.warm.settled&&!F.warm.settled(e)&&(e.userData.czeka=(e.userData.czeka||0)+1)<240){requestAnimationFrame(()=>drawNext(root));if(draws.length>1)draws.push(draws.shift());return}
  draws.shift();
  const o=e,r=G.renderer,sc=G.scene,kids=sc.children,auto=sc.matrixWorldAutoUpdate,rt=r.getRenderTarget(),counts=[];
  try{
   o.traverse(x=>{if(x.isInstancedMesh){counts.push([x,x.count]);x.count=Math.max(1,x.count)}});
   sc.children=[...kids.filter(x=>x.isLight),o];sc.matrixWorldAutoUpdate=false;
   r.setRenderTarget(tiny);r.render(sc,G.camera)
  }catch(err){console.warn('[strefa] rysowanie próbne',err)}
  finally{sc.children=kids;sc.matrixWorldAutoUpdate=auto;for(const [x,c] of counts)x.count=c;r.setRenderTarget(rt)}
  if(draws.length)requestAnimationFrame(()=>drawNext(root)) // jeden obiekt na klatkę: rysowanie próbne wysyła też bufory
 }
 function warm(root){
  if(!PERF2){compileAll([[root,G.camera]]);return}
  // PERF2: kompilacja w kawałkach (dziecko strefy / model obsady) po ok. 5 ms w kolejnych zadaniach zamiast całej strefy
  // w jednej klatce (34 programy = 30–50 ms CPU); przerwana, gdy strefa zniknie przed końcem (bez programów dla zwolnionych materiałów)
  const extra=Object.values(F.cast?.lib||{}).filter(L=>L?.scene).map(L=>L.scene),objs=[...root.children.flatMap(o=>o.userData.las?o.children:[o]),...extra];
  const work=objs.map(o=>[o,G.camera]);
  (function slice(){
   if(zone?.root!==root)return;
   const t0=performance.now(),part=[];
   while(work.length&&performance.now()-t0<5){part.length=0;part.push(work.shift());compileAll(part)}
   if(work.length)return setTimeout(slice,0);
   draws.push(...objs);if(draws.length)setTimeout(()=>drawNext(root),0);
   const seen=new Set(texQ);
   for(const o of [root,...extra])o.traverse(x=>{for(const m of [x.material].flat())if(m)for(const k of ['map','emissiveMap','gradientMap','alphaMap'])if(m[k]?.isTexture&&!seen.has(m[k])){seen.add(m[k]);texQ.push(m[k])}});
   if(texQ.length)setTimeout(upload,0)
  })()
 }
 function travel(i,j=0,river=false){
  const b=worlds[i];
  if(!b||!b.sites[j]||trip||b.absT||b.cutT||S.over||F.dock||F.talk||window.__PAUSE||F.W.ch||F.W.swing>0||F.W.lz)return false;
  index=i;F.landed=null;F.depart=null;F.swim=F.cp=F.lift=F.windup=F.megaT=F.ja=F.jv=0;F.megaFly=false;
  S.hover=true;G.ring.visible=true;H.gv.setScalar(0);H.spd=H.boost=0;trip={b,t:0,j,river};return true
 }
 function nextWorld(){
  for(let k=1;k<=worlds.length;k++){
   const j=(index+k)%worlds.length,b=worlds[j];
   if(!b.absT&&!b.cutT)return j
  }
  return -1
 }
 addEventListener('keydown',e=>{
  if(e.repeat||!S.running||S.mode!=='free'||window.__PAUSE||F.talk||S.over)return;
  if(e.code==='KeyJ'&&!trip){if(e.shiftKey)F.dominion.respond();else travel(nextWorld())}
  if(e.code==='KeyU')travel(0,0,true);
  if(e.code==='KeyK'&&active?.eco&&F.landed===active)travel(worlds.indexOf(active),((zone.site?.id??-1)+1)%6);
  if(e.code==='Digit7'&&!trip)zone?.defend();
  if(e.code==='Digit6')interact=true
 });
 function descend(dt){
  const {b}=trip,s=b.sites[trip.j],u=Math.min(1,(trip.t+=dt)/6.5),v=1-u;
  if(b.absT||b.cutT||keys.KeyW||keys.KeyS||S.over){trip=null;return false}
  const n=s.axis.clone().addScaledVector(s.north,((trip.river?-238:-105)-b.R*.12*v*v)/b.R).addScaledVector(s.east,trip.river?-66/b.R:0).normalize();
  H.pos.copy(b.ctr).addScaledVector(n,ground(b,n)+1.1+b.R*.225*v*v);
  const f=s.north.clone().addScaledVector(n,-1.7*sm(0,.35,v)).normalize();
  H.q.setFromRotationMatrix(new T.Matrix4().makeBasis(s.east.clone().negate(),V().crossVectors(s.east,f).normalize(),f));
  H.gv.setScalar(0);H.spd=0;F.near=b;F.alt=b.R*.225*v*v;
  if(u===1){trip=null;land(b,n);F.hd.copy(s.north).addScaledVector(n,-s.north.dot(n)).normalize()}
  return true
 }
 function update(dt){
  // tekst panelu składany raz na klatkę (strefa + Dominium) i zapisywany tylko przy zmianie; wcześniej dopisywanie przebudowywało DOM co klatkę
  tickZone(dt);{const t=(panelBase+F.dominion.summary()).replace(/^\n+/,'');setText(panel,t);panel.style.display=t&&!F.talk?'block':'none'}
 }
 function tickZone(dt){
  // prekompilacja w następnej aktualizacji: oświetlenie strefy (daylight) jest już wtedy ustawione, więc klucze programów są te same co przy rysowaniu
  if(pending){if(pending===zone?.root)warm(pending);pending=null}
  if(active?.eco&&F.landed===active&&keys.KeyN&&!F.talk&&!window.__PAUSE&&!S.over){
   offsets.set(active,((offsets.get(active)||0)+dt*tau*(1/22-1/active.period))%tau)
  }
  let near=null,dist=Infinity;
  for(const b of worlds){
   const a=tau*S.t/b.period-.99+(offsets.get(b)||0);
   b.sun.set(Math.sin(a),.28*Math.sin(a+.92),Math.cos(a)).normalize();
   for(const o of [b.mesh,...b.bands,b.atmM,b.wm,b.mesh2,b.wm2])if(o){o.material.uniforms.uT.value=S.t;o.material.uniforms.uSun.value.copy(b.sun)}
   for(const o of b.bands)o.visible=!b.cutT&&!b.absT;
   if(b.cutT||b.absT)continue;
   const d=H.pos.distanceTo(b.ctr)-b.R;if(d<dist){near=b;dist=d}
  }
  for(const q of F.planets){
   if(q.eco||q.absT||q.cutT||(q.made&&q.birth<1))continue;
   const d=H.pos.distanceTo(q.ctr)-q.R;
   if(d<q.R*.24&&d<dist){near=q;dist=d}
  }
  // PERF2: geometria strefy przygotowywana w tle przy zbliżaniu (eko: 0,9 R nad powierzchnią, wejście w strefę przy 0,32 R;
  // pozostałe planety: 0,6 R, wejście przy 0,24 R), żeby klatka wejścia nie liczyła jej synchronicznie
  for(const q of F.planets){
   if(q.cutT||q.absT){if(zonePrep.has(q))zonePrep.drop(q);continue}
   if(q===active||(q.made&&q.birth<1)||zonePrep.has(q))continue;
   if(H.pos.distanceTo(q.ctr)-q.R<q.R*(q.eco?.9:.6))zonePrep.start(q)
  }
  let b=near&&dist<near.R*.32?near:null;
  // histereza: strefa zostaje do wyjścia o 25% dalej niż próg wejścia (lot przy progu nie przebudowuje jej co chwilę)
  if(b!==active&&active&&!trip&&F.planets.includes(active)&&!active.cutT&&!active.absT&&H.pos.distanceTo(active.ctr)-active.R<active.R*(active.eco?.40:.30))b=active;
  if(b&&F.grav?.sky.moving.has(b))b=null; // planeta w ruchu (chwyt grawitacyjny): macierze strefy powstają dopiero, gdy stanie
  if(b!==active){if(b?.eco&&!trip)index=worlds.indexOf(b);texQ.length=0;draws.length=0;zone?.dispose();active=b;zone=b?habitat(b,G,F,ground):null;pending=zone?.root||null}
  // ZIELONA2: światło dnia (cienie, AO, promienie, perspektywa powietrzna, cienie chmur) także na planetach fabularnych;
  // słońce fabularnych planet jest stałe (G.sunDir), pora dnia = miejsce na planecie. preset z atmosferą „prosta” albo ?dayfx=0 wyłącza
  if(!b?.eco){
   if(b&&DAY[b.n]&&DAYFX&&(G.gfx?.atmo??1)>0){syncPits(b);const nn=H.pos.clone().sub(b.ctr).normalize();lighting(b.dayView??={...DAY[b.n],n:b.n,seed:b.seed,sun:G.sunDir,sites:[{north:V(0,1,0)}],ctr:b.ctr,seaR:b.sea===undefined?0:b.R*(1+b.sea)-.15,wild:true,extra:()=>b.propLod?.group,more:()=>F.vales?.group(b)},zone,nn,H.pos.distanceTo(b.ctr)-ground(b,nn))}
   else lighting(null)
  }
  if(!b){fill.intensity=0;setPanel(F.hint?.start()&&!F.boss?'J  ·  podróż na '+(worlds[nextWorld()]?.n||'—')+'\nM  ·  mapa i cele podróży':'');mist.style.opacity=0;interact=false;return}
  if(!b.eco){
   const axis=H.pos.clone().sub(b.ctr).normalize(),a=H.pos.distanceTo(b.ctr)-ground(b,axis);
   const light=sm(-.33,.26,axis.dot(G.sunDir));
   fill.position.copy(axis);fill.intensity=.32+light*.83;fill.color.copy(WARM).lerp(MOON,SK.k.value*(1-light));mist.style.opacity=0;
   const text=zone.update(dt,axis,light,false,a);interact=false;
   setPanel(b.n+'  ·  '+text+(F.hint?.start()?'\nJ  ·  osady':''));return
  }
  const n=H.pos.clone().sub(b.ctr).normalize(),day=sm(-.2,.22,n.dot(b.sun));
  fill.position.copy(n);fill.intensity=.34+1.24*day;fill.color.copy(WARM);
  const h=camera.position.distanceTo(b.ctr)/b.R-1;
  const cloud=sm(.079,.101,h)*(1-sm(.115,.134,h));
  mist.style.opacity=cloud*(.06+b.cover*.34)*(.25+.75*day);
  const a=tau*S.t/b.period-.99+(offsets.get(b)||0);
  const x=n.x+.28*n.y*Math.cos(.92),z=n.z+.28*n.y*Math.sin(.92);
  const minutes=Math.floor((1.5+(a-Math.atan2(x,z))/tau%1)%1*1440);b.hour=minutes/60;
  const clock=[Math.floor(minutes/60),minutes%60].map(k=>String(k).padStart(2,'0')).join('∶');
  const label=h>.15?'STRATOSFERA':cloud>.1?'CHMURY':h>.046?'TROPOSFERA':day>.8?'DZIEŃ':day<.15?'NOC':Math.cos(a)*x-Math.sin(a)*z>0?'ŚWIT':'ZMIERZCH';
  lighting(b,zone,n,H.pos.distanceTo(b.ctr)-ground(b,n));
  const info=zone.update(dt,n,day,interact,H.pos.distanceTo(b.ctr)-ground(b,n));
  interact=false;
  setPanel(b.n+'   /   '+label+'  '+clock+(F.landed===b?'  ·  N ↠':'')+'\n'+(trip?'Podejście   ·   W przerywa':info+(F.hint?.start()?'\nJ   ·   planeta'+(F.landed===b?'     K   ·   osada':''):'')))
 }
 // PERF2: eko-światy (cel skoku J: zejście zaczyna się od razu w strefie) przygotowane w tle po starcie i po prekompilacji
 // (motion/warmup.js), potem co 2 s uzupełniane, gdy bank świata został zużyty przez strefę, a bohater już tam nie jest
 (function idle(){
  setTimeout(idle,2000);
  if(!S.running||S.mode!=='free'||(F.warm?.on&&F.warm.ready==null))return;
  const q=worlds.find(w=>w!==active&&!w.cutT&&!w.absT&&!zonePrep.has(w));if(q)zonePrep.start(q)
 })();
 return {hour,worlds,panel,travel,next:()=>nextWorld(),interact(){interact=true},update,descend,prep:zonePrep,get trip(){return trip},get zone(){return zone},hit(...args){return zone?.hit(...args)}}
}
