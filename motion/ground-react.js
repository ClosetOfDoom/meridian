// REAKCJE OTOCZENIA na bohatera: trawa i krzewy uginają się pod krokiem, lądowaniem, niskim lotem i zamachem miecza, kępy da się ściąć,
// spod stóp idzie kurz albo woda, a promień topi, zwęgla lub szkli grunt. Bez fizyki rośliny i bez nowych wywołań rysowania:
//  zaburzenia  SLOTS wpisów (miejsce, promień, kierunek, front fali) w uniformach istniejących shaderów roślin (habitat.js, sight.js);
//              kula otaczająca grB pomija pętlę w wierzchołkach, których nic nie dotyczy
//  ścięcie     mapa CUT×CUT (1 teksel = 1 j., zawijana wokół bohatera) czytana w pniu kępy: przeżywa przestawianie roślin i odrasta
//  woda        kręgi RIPS w shaderze morza (sea.js); rzeka ma własne kręgi (green.js)
//  cząstki     istniejące pule F.vfx (jedno wywołanie rysowania na warstwę)
//  odciski     ground-tracks.js: jedna partia śladów stóp i rozrzuconego materiału
//  powietrze   biome-air.js: jedna pula cząstek GPU wokół kamery (las, piasek, śnieg, kosmos)
// Siła każdej grupy: labControls (laboratorium grafiki), 0 = wyłączona.
// Wszystko tylko obraz: własne losowanie (rnd), więc przebieg gry nie zależy od ustawień grafiki (test/gfx/rownosc.cjs).
import {shaken} from './shaken.js';
import * as T from 'three';
import {gfx} from './gfx.js';
import {groundTracks} from './ground-tracks.js';
import {biomeAir} from './biome-air.js';
import {skimWake} from './skim-wake.js';
export const SLOTS=12,RIPS=8,CUT=128;
const HOLD=38,GROW=9,clamp=T.MathUtils.clamp,sm=T.MathUtils.smoothstep,V=()=>new T.Vector3(),vec4s=n=>Array.from({length:n},()=>new T.Vector4());
const map=new T.DataTexture(new Uint8Array(CUT*CUT),CUT,CUT,T.RedFormat,T.UnsignedByteType);map.wrapS=map.wrapT=T.RepeatWrapping;map.unpackAlignment=1;map.needsUpdate=true;
// uniformy wspólne dla wszystkich materiałów roślin i wody (te same obiekty, bez kopiowania)
export const PLANT={grN:{value:0},grT:{value:0},grF:{value:0},grB:{value:new T.Vector4()},grP:{value:vec4s(SLOTS)},grD:{value:vec4s(SLOTS)},grC:{value:new T.Vector3()},grCut:{value:map}};
export const WATER={uRip:{value:vec4s(RIPS)},uRipN:{value:0}};
const DECL=`uniform int grN;uniform float grT,grF;uniform vec4 grB,grP[${SLOTS}],grD[${SLOTS}];uniform vec3 grC;uniform sampler2D grCut;
vec2 grBend(vec3 b){vec2 o=vec2(0.);vec3 q=b-grB.xyz;if(grN==0||dot(q,q)>grB.w)return o;
 for(int i=0;i<${SLOTS};i++){if(i>=grN)break;vec4 P=grP[i],D=grD[i];vec2 e=b.xz-P.xz;float l=length(e),f=(l-D.z)/P.w;
  float k=D.z>0.?exp(-f*f):1.-smoothstep(P.w*.15,P.w,l);k*=1.-smoothstep(6.,12.+P.w,abs(b.y-P.y));o+=k*(D.xy+D.w*e/max(l,.3));}
 float m=length(o);o*=min(1.,1.15/max(m,1e-3));
 return o+min(m,1.)*grF*.3*vec2(sin(grT*19.+b.x*1.3+b.z),cos(grT*17.+b.z*1.1-b.x*.6));}
`;
// kind: ile ugina się dana roślina na jednostkę wysokości; cut: kępę można ściąć
export const plantKind=n=>/^(grass|bluet)/.test(n)?{k:1,cut:true}:/^(bloom|reed)/.test(n)?{k:.8}:n.startsWith('fern')?{k:.55}:n.startsWith('bush')?{k:.3}:/^leaves/.test(n)?{k:.022}:null;
export function plantBend(sh,{k,cut}){
 Object.assign(sh.uniforms,PLANT);sh.vertexShader=DECL+sh.vertexShader;
 return `{vec2 g=grBend(base);float gm=dot(g,g);
  if(gm>1e-4){float gs=inversesqrt(max(dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),1e-4));
   transformed+=transpose(mat3(instanceMatrix))*vec3(g.x,0.,g.y)*gs*max(0.,position.y)*${k.toFixed(3)};${k>.2?`transformed.y*=1.-${(.42*Math.min(1,k+.2)).toFixed(3)}*min(1.,gm);`:''}}
  ${cut?`vec2 gc=abs(base.xz-grC.xy);if(grC.z>0.&&max(gc.x,gc.y)<${CUT/2-3}.){float c=texture2D(grCut,base.xz/${CUT}.).r;
   if(c>0.){float top=mix(3.4,.42,c),y=transformed.y;if(y>top){transformed.xz*=mix(1.,.55,c*smoothstep(top,top*3.,y));transformed.y=top+.1*c*fract(position.x*7.3);}}}`:''}}
 `}
// drzewa z modeli (sight.js): liście i cienkie gałęzie drżą w podmuchu
export const treeBend=sh=>{Object.assign(sh.uniforms,PLANT);sh.vertexShader=DECL+sh.vertexShader;
 return `{vec2 g=grBend(instanceMatrix[3].xyz);if(dot(g,g)>1e-4)transformed+=transpose(mat3(instanceMatrix))*vec3(g.x,-.25*length(g),g.y)*floraWind*floraWind*1.5;}`};
export const RIPPLE=`uniform vec4 uRip[${RIPS}];uniform int uRipN;
vec3 ripples(vec2 p){vec3 o=vec3(0.);for(int i=0;i<${RIPS};i++){if(i>=uRipN)break;vec4 r=uRip[i];vec2 e=p-r.xy;float l=length(e),q=l-r.z,w=.7+.07*r.z;if(abs(q)>w*5.)continue;
 float k=r.w*exp(-q*q/(w*w*3.));o.xy+=e/max(l,.2)*k*sin(q*2.6/w);o.z+=r.w*(exp(-q*q/(w*w*.22))+.55*exp(-pow(q+w*2.4,2.)/(w*w*.18)));}return o;}
`;
// siła grup (laboratorium grafiki); 1 = gra
export const LAB={bend:1,cut:1,dust:1,water:1,land:1,flight:1,heat:1,tracks:1,shock:1,airForest:1,airSand:1,airSnow:1,airSpace:1};
const NAME={bend:'Uginanie roślin',cut:'Ścinanie trawy',dust:'Pył i odłamki spod stóp',water:'Rozbryzgi i kręgi na wodzie',land:'Lądowanie: fala i odłamki',flight:'Podmuch niskiego lotu',heat:'Ślad promienia na gruncie',tracks:'Odciski stóp',shock:'Fala uderzeniowa w roślinach',airForest:'Powietrze: las (liście, owady, zarodniki)',airSand:'Powietrze: piasek i wiry',airSnow:'Powietrze: nawiewany śnieg i lód',airSpace:'Pył kosmiczny'};
export const labControls=Object.keys(LAB).map(k=>({id:'react.'+k,l:NAME[k],min:0,max:k==='cut'||k==='heat'?1:2,get:()=>LAB[k],set(v){LAB[k]=Math.min(this.max,Math.max(0,+v||0))}}));
/* ——— grunt ——— */
const COL={foliage:[.40,.33,.20],sand:[.80,.60,.36],snow:[.90,.95,1],rock:[.46,.41,.37],water:[.84,.94,.98]},CHIP={foliage:[.23,.16,.09],sand:[.62,.42,.22],snow:[.82,.91,.98],rock:[.30,.26,.23],water:[.8,.93,1]};
const LEAF=[[.10,.30,.06],[.20,.42,.09],[.05,.22,.07],[.36,.50,.13]],DRY=[[.50,.36,.12],[.62,.46,.17],[.36,.25,.09],[.68,.54,.24]],FROST=[[.20,.40,.34],[.32,.52,.46],[.12,.30,.27],[.55,.68,.70]];
// pył i odłamki planety pustynnej biorą barwę z jej palety (pal), rozjaśnione jak zawiesina w słońcu
const dyes=new Map(),dye=b=>{let o=dyes.get(b.n);if(!o){const p=(b.pal||[]).map(x=>new T.Color(x)),m=p.length>2?p[1].clone().lerp(p[2],.45):null;o=m?{dust:m.clone().lerp(new T.Color(.95,.80,.62),.22).toArray(),chip:m.clone().multiplyScalar(.75).toArray()}:{dust:COL.sand,chip:CHIP.sand};dyes.set(b.n,o)}return o};
const biome=b=>b.eco||(/ZIEL|GREEN/.test(b.n)?1:/PIASK|DESERT/.test(b.n)?2:/LOD|ICE/.test(b.n)||b.water&&b.rock?3:0);
export function groundKind(b,r){ // r: promień powierzchni w tym miejscu
 if(b.sea!==undefined){const h=r-b.R*(1+b.sea);if(h<.12)return 'water';if(h<4&&biome(b)===1)return 'sand'}
 if(b.n==='VELIN')return r-b.R*(1+(b.sea||0))<9?'rock':'foliage'; // czarny żwir u brzegu, wyżej mech i wrzos
 return ['rock','foliage','sand','snow'][biome(b)]
}
export function groundReact(G,F){
 const {H,S}=G,W=F.W,slots=Array.from({length:SLOTS},()=>({on:false,p:V(),d:V(),r:1,s:0,t:0,life:1,front:0,speed:0,kind:''})),rips=Array.from({length:RIPS},()=>({on:false,p:V(),t:0,life:1,speed:0,amp:0}));
 const st={trail:0,land:0,slash:0,flow:0,cuts:0,plants:0,dust:0,puffs:0,splash:0,rips:0,steps:0,sizzle:0,shock:0,blasts:0};
 const tracks=groundTracks(G.scene),wind=biomeAir(G,F,LAB),wake=skimWake(G.scene),air=V(),nrm=V(),tp=V();let spl=0,swam=false;
 let seed=20261;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,rs=()=>rnd()*2-1;
 const up=V(),vel=V(),was=V(),foot=V(),a=V(),q=V(),e1=V(),e2=V(),c=V(),mv=V(),inv=new T.Matrix4(),seen=new T.Matrix4(),old=new T.Matrix4(),im=new T.Matrix4();
 let now=0,world=null,root=null,ready=false,trail=0,flowD=0,wasLanded=null,ja=0,wakeS=0,jv=0,lit=1,kind='rock',gr=0,feet=[false,false],flow=null,heatT=0,acc=0,gust=0;
 const low=()=>gfx.particles<.55; // tańszy wariant: mniej zaburzeń, bez drżenia i kręgów pobocznych
 /* ——— zaburzenia ——— */
 // front>0: pierścień biegnący od środka z prędkością speed; r = szerokość pierścienia albo promień tarczy
 function push(kind,p,dir,r,s,life,speed=0){
  const max=low()?6:SLOTS;let o=null,w=1e9;
  for(let i=0;i<max;i++){const x=slots[i];if(!x.on){o=x;break}const v=x.held?1e9:x.s*(1-x.t/x.life);if(v<w){w=v;o=x}}
  o.on=true;o.held=false;o.kind=kind;o.p.copy(p);if(dir)o.d.copy(dir);else o.d.setScalar(0);o.r=r;o.s=s;o.t=0;o.life=life;o.speed=speed;o.front=speed?.01:0;st[kind]=(st[kind]||0)+1;return o}
 function drop(p,amp,life,speed){ // krąg na wodzie
  let o=rips[0];for(const x of rips){if(!x.on){o=x;break}if(x.t/x.life>o.t/o.life)o=x}
  o.on=true;o.p.copy(p);o.t=0;o.life=life;o.speed=speed;o.amp=amp;st.rips++}
 function upload(dt){
  let n=0,R=0;const amp=LAB.bend*(.4+.6*gfx.motion);
  if(!ready){for(const o of slots)if(o.on&&!o.held&&(o.t+=dt)>=o.life)o.on=false;PLANT.grN.value=0;return}
  c.copy(H.pos).applyMatrix4(inv);
  for(const o of slots){if(!o.on)continue;
   if(!o.held&&(o.t+=dt)>=o.life){o.on=false;continue}
   // sprężysty powrót: ugięcie gaśnie i raz lekko odbija
   const u=o.held?0:o.t/o.life,k=o.s*amp*(o.held?1:Math.min(1,o.t/.05)*(o.speed?(1-u)*(1-u):(1-sm(u,0,1))*(.8+.2*Math.cos(o.t*9))));
   o.front=o.speed?o.speed*o.t*(1-.35*u):0;if(k<.004)continue;
   a.copy(o.p).applyMatrix4(inv);q.copy(o.d).transformDirection(inv).multiplyScalar(o.d.length()*k);
   PLANT.grP.value[n].set(a.x,a.y,a.z,o.r);PLANT.grD.value[n].set(q.x,q.z,o.front?Math.max(o.front,.01):0,k*(o.radial??1));n++;
   R=Math.max(R,a.distanceTo(c)+(o.speed?o.front+o.r*2.4:o.r))}
  PLANT.grN.value=n;PLANT.grB.value.set(c.x,c.y,c.z,R*R);PLANT.grT.value=now%600;
  PLANT.grF.value=low()?0:gust*gfx.motion}
 function ripTick(dt){
  const m=F.sea?.mesh;let n=0;
  for(const o of rips){if(!o.on)continue;if((o.t+=dt)>=o.life){o.on=false;continue}
   if(!m?.visible||low()&&n>=3)continue;if(!n)im.copy(m.matrixWorld).invert();
   const u=o.t/o.life;a.copy(o.p).applyMatrix4(im);WATER.uRip.value[n++].set(a.x,a.z,.3+o.speed*o.t*(1-.4*u),o.amp*LAB.water*(1-u)*(1-u)*Math.min(1,o.t*12))}
  WATER.uRipN.value=n}
 /* ——— ścięte kępy ——— */
 const born=new Float32Array(CUT*CUT).fill(-1),cx=new Int32Array(CUT*CUT),cz=new Int32Array(CUT*CUT),stamp=new Int32Array(CUT*CUT),px=map.image.data;let cells=0,cutT=0,frame=0;
 const at=(x,z)=>(z&CUT-1)*CUT+(x&CUT-1);
 // zwraca liczbę świeżo ściętych pól (układ strefy)
 function paint(x,z,r){let k=0;
  for(let i=Math.floor(x-r);i<=x+r;i++)for(let j=Math.floor(z-r);j<=z+r;j++){if(Math.hypot(i+.5-x,j+.5-z)>r+.35)continue;
   const o=at(i,j),same=born[o]>=0&&cx[o]===i&&cz[o]===j;if(same&&now-born[o]<HOLD){born[o]=now;continue}
   if(born[o]<0)cells++;born[o]=now;cx[o]=i;cz[o]=j;stamp[o]=frame;px[o]=255;k++}
  if(k){map.needsUpdate=true;PLANT.grC.value.set(c.copy(H.pos).applyMatrix4(inv).x,c.z,1);st.cuts+=k}return k}
 function clearCuts(){if(cells){born.fill(-1);px.fill(0);cells=0;map.needsUpdate=true}PLANT.grC.value.z=0}
 function cutTick(){ // co 0,2 s: odrastanie i pola poza oknem
  c.copy(H.pos).applyMatrix4(inv);PLANT.grC.value.set(c.x,c.z,1);let ch=false;
  for(let o=0;o<born.length;o++){if(born[o]<0)continue;const g=now-born[o]-HOLD;let v=g<0?255:Math.round(255*(1-sm(g,0,GROW)));
   if(Math.abs(cx[o]+.5-c.x)>CUT/2-2||Math.abs(cz[o]+.5-c.z)>CUT/2-2)v=0;
   if(v<=0){born[o]=-1;cells--}if(px[o]!==v){px[o]=Math.max(0,v);ch=true}}
  if(ch)map.needsUpdate=true;if(!cells)PLANT.grC.value.z=0}
 // przebudowa układu strefy: ścięte pola zostają w tym samym miejscu świata
 function moveCuts(from,to){
  const list=[];for(let o=0;o<born.length;o++)if(born[o]>=0)list.push(cx[o]+.5,cz[o]+.5,born[o]);
  const y=c.copy(H.pos).applyMatrix4(im.copy(from).invert()).y;born.fill(-1);px.fill(0);cells=0;
  for(let i=0;i<list.length;i+=3){a.set(list[i],y,list[i+1]).applyMatrix4(from).applyMatrix4(to);const x=Math.floor(a.x),z=Math.floor(a.z),o=at(x,z);if(born[o]<0)cells++;born[o]=list[i+2];cx[o]=x;cz[o]=z}
  map.needsUpdate=true;cutTick()}
 // kępy stojące na polach ściętych w tej klatce: stąd lecą źdźbła (tylko tam, gdzie coś rosło)
 function clippings(dir){
  const z=F.life?.zone,g=z?.groups;let n=0;if(!g)return;
  for(const o of [...GRASS.map(k=>g[k]),...(z.las?.grass||[])]){if(!o?.count)continue;const m=o.instanceMatrix.array;
   for(let i=0,e=o.count*16;i<e;i+=16){const x=Math.floor(m[i+12]),z=Math.floor(m[i+14]),w=at(x,z);if(stamp[w]!==frame||cx[w]!==x||cz[w]!==z)continue;st.plants++;
    if(n++<7){a.set(m[i+12],m[i+13]+1,m[i+14]).applyMatrix4(root.matrixWorld);leaves(a,dir,6,24,o===g.grass3||o===g.bluet)}}}}
 const GRASS=['grass0','grass1','grass2','grass3','bluet'];
 /* ——— cząstki ——— */
 const cnt=(n,p,m=0)=>F.vfx?F.vfx.count(n*LAB.dust,p,LAB.dust>0?m:0):0;
 // kłęby pyłu: dir = wspólny kierunek, spread = rozrzut na boki
 function puffs(p,k,n,{dir=null,push=0,spread=10,rise=8,size=1.3,life=.9,alpha=.42,end=2.8,grav=0}={}){
  const L=F.vfx?.dust,q0=k==='sand'&&biome(world)===2?dye(world).dust:COL[k];if(!L)return;
  for(let i=0;i<n;i++){const v=(.8+.35*rnd())*lit,x=rs()*spread,z=rs()*spread,y=rise*(.4+rnd()),d=dir?push*(.5+rnd()):0;st.dust++;st.puffs++;
   L.emit(p.x+e1.x*x*.06+e2.x*z*.06,p.y+e1.y*x*.06+e2.y*z*.06,p.z+e1.z*x*.06+e2.z*z*.06,e1.x*x+e2.x*z+up.x*y+(d?dir.x*d:0),e1.y*x+e2.y*z+up.y*y+(d?dir.y*d:0),e1.z*x+e2.z*z+up.z*y+(d?dir.z*d:0),life*(.7+.6*rnd()),size*(.7+.6*rnd()),end,q0[0]*v,q0[1]*v,q0[2]*v,alpha,0,1,-up.x*grav,-up.y*grav,-up.z*grav,2.6)}}
 // odłamki gruntu / krople (shape 3 = odłamek, 1 = kropla rozciągnięta ruchem)
 function chips(p,k,n,{dir=null,push=0,spread=30,rise=45,size=.35,life=.8,grav=150,shape=3}={}){
  const L=F.vfx?.dust,q0=k==='sand'&&biome(world)===2?dye(world).chip:CHIP[k];if(!L)return;
  for(let i=0;i<n;i++){const v=(.7+.6*rnd())*lit,x=rs()*spread,z=rs()*spread,y=rise*(.35+.9*rnd()),d=dir?push*(.4+.8*rnd()):0;st.dust++;
   L.emit(p.x,p.y,p.z,e1.x*x+e2.x*z+up.x*y+(d?dir.x*d:0),e1.y*x+e2.y*z+up.y*y+(d?dir.y*d:0),e1.z*x+e2.z*z+up.z*y+(d?dir.z*d:0),life*(.7+.6*rnd()),size*(.5+rnd()),.8,q0[0]*v,q0[1]*v,q0[2]*v,shape===1?.9:1,shape,shape===1?1.8:1,-up.x*grav,-up.y*grav,-up.z*grav,.5)}}
 const petal=[.62,.56,.40];
 function leaves(p,dir,n,sp,flower=false){
  const L=F.vfx?.dust,set=[LEAF,LEAF,DRY,FROST][biome(world)];if(!L)return;n=cnt(n,p,1);
  for(let i=0;i<n;i++){const q0=flower&&i%3===0?petal:set[rnd()*4|0],v=(.8+.4*rnd())*lit,x=rs()*sp*.6,z=rs()*sp*.6,y=sp*(.3+.7*rnd()),d=dir?sp*(.5+.8*rnd()):0;st.dust++;
   L.emit(p.x,p.y,p.z,e1.x*x+e2.x*z+up.x*y+(d?dir.x*d:0),e1.y*x+e2.y*z+up.y*y+(d?dir.y*d:0),e1.z*x+e2.z*z+up.z*y+(d?dir.z*d:0),.9+.8*rnd(),.24+.2*rnd(),.9,q0[0]*v,q0[1]*v,q0[2]*v,1,2,1,-up.x*20,-up.y*20,-up.z*20,2.2)}}
 function splash(p,k,dir,sp){ // rozbryzg: krople w kierunku ruchu i na boki, krąg
  st.splash++;const g=Math.max(1,S.grow||1);
  chips(p,'water',cnt(12*k,p,2)*LAB.water|0,{dir,push:sp*.75,spread:13+9*k,rise:30+22*k,size:.26*g,life:.6,grav:130,shape:1});
  puffs(p,'water',cnt(3*k,p,1)*LAB.water|0,{dir,push:sp*.4,spread:9,rise:9,size:.8*g,life:.45,alpha:.3,end:2});
  drop(p,.75*Math.min(1.4,k),1.5,9+5*k)}
 /* ——— zdarzenia ——— */
 const base=(o,r=gr)=>o.copy(world.ctr).addScaledVector(up,r);
 // głębokość wody w kierunku n: poziom morza z falą, która jest teraz przy bohaterze (sea.js), minus teren; suchy piasek w dolinie fali nie pryska
 const depth=n=>{if(world.sea===undefined)return -1;const d=(world.sea-F.tH(world,n,true))*world.R;if(d<-4)return d;const h=F.sea?.heightAt?.();return h==null?d:d+a.copy(H.pos).sub(world.ctr).length()-world.R*(1+world.sea)-h};
 // postawienie stopy (motion/foot-ik.js: blokada stopy na gruncie)
 function step(p,v,i,s){
  st.steps++;const run=v>38,g=Math.max(1,S.grow||1);c.copy(p).sub(world.ctr);const r=c.length();c.divideScalar(r);
  const d=depth(c),wet=d>.12?1:F.life?.zone?.stream?.(H.pos)?2:0;
  if(wet){a.copy(p).addScaledVector(up,wet===1?Math.min(d,3.4):.7);splash(a,run?1.5:v>14?1:.45,mv,v);return}
  const k=groundKind(world,r);if(k==='water')return;print(k,p,c,s?.nt||up,i?1:-1,.95*g,r);if(v<12)return;
  const loose=k==='sand'||k==='snow';q.copy(mv).negate();
  // mokry grunt: zamiast kurzu krople spod podeszwy
  const damp=loose?0:F.weather?.on(world)?.wet||0;if(damp>.4){st.damp=(st.damp||0)+1;chips(p,'water',cnt((run?9:4)*damp,p,2)*LAB.water|0,{dir:q,push:run?16:6,spread:run?15:8,rise:run?30:17,size:.17*g,life:.42,grav:130,shape:1});if(run)puffs(p,'water',cnt(2,p,1)*LAB.water|0,{dir:q,push:9,spread:6,rise:6,size:.6*g,life:.35,alpha:.22,end:2});return}
  if(run){puffs(p,k,cnt(loose?6:4,p,2),{dir:q,push:14,spread:9,rise:loose?13:9,size:(loose?1.6:1.35)*g,life:.95,alpha:loose?.62:.5,end:3.2});
   chips(p,k,cnt(loose?6:5,p,2),{dir:q,push:18,spread:10,rise:30,size:.2*g,life:.5,grav:120});if(k==='foliage')leaves(p,q,2,17)}
  else if(loose||k==='rock')puffs(p,k,cnt(loose?2:1,p,1),{dir:q,push:7,spread:5,rise:6,size:.75*g,life:.55,alpha:.3})}
 // odcisk: but albo (shape 2) rozrzucony materiał; na trawie tylko błotnisty brzeg wody
 function print(k,p,n,no,shape,size,r,o){
  if(LAB.tracks<=0)return;const t=k==='sand'?(biome(world)===2?'sand':'beach'):k==='snow'?'snow':k==='foliage'&&world.sea!==undefined&&r-world.R*(1+world.sea)<10?'mud':'';if(!t)return;
  tp.copy(world.ctr).addScaledVector(n,F.floorAt(world,n));tracks.put(tp,no,F.hd,size,size,t,shape,lit,{seed:rnd(),...o})}
 // normalna rzeźby pod większym śladem
 function slope(n,e){const o=F.floorAt(world,n);nrm.copy(up);q.copy(n).addScaledVector(e1,e/world.R).normalize();nrm.addScaledVector(e1,-(F.floorAt(world,q)-o)/e);q.copy(n).addScaledVector(e2,e/world.R).normalize();return nrm.addScaledVector(e2,-(F.floorAt(world,q)-o)/e).normalize()}
 // przyziemienie; vin: prędkość w grunt (j./s)
 function land(vin){
  const k=Math.pow(sm(vin,12,200),.8)*LAB.land;if(k<.02)return;base(foot);const m=groundKind(world,gr),g=Math.max(1,S.grow||1);st.landK=+k.toFixed(2);st.landKind=m;
  if(m==='water'){for(let i=0;i<2;i++)drop(foot,.8+.5*k,2.2+.5*i,12+14*k+7*i);st.land++;return}
  const o=push('land',foot,null,(4+5*k)*g,.55+.75*k,.7+.6*k,(34+40*k)*g);o.radial=1;
  const loose=m==='sand'||m==='snow';if(loose||m==='foliage')print(m,foot,up,slope(up,2.5),2,(3.4+6.5*k)*g,gr,{life:34,alpha:.55+.45*k});
  // prędkość pozioma tuż przed przyziemieniem: odłamki lecą dalej w tę stronę
  mvB.copy(air).addScaledVector(up,-air.dot(up));const sl=Math.min(46,mvB.length()*.6);if(sl>4)mvB.normalize();else mvB.setScalar(0);
  // kurz rozchodzi się przy ziemi pierścieniem, odłamki w górę i na boki
  for(let i=0,n=cnt((loose?26:15)*(.25+k),foot,4);i<n;i++){const t=(i+rnd())/n*6.2832;q.copy(e1).multiplyScalar(Math.cos(t)).addScaledVector(e2,Math.sin(t));a.copy(foot).addScaledVector(q,2.2*g);
   puffs(a,m,1,{dir:q,push:(20+46*k)*g,spread:3,rise:loose?9+8*k:5+5*k,size:(1.1+1.5*k)*g,life:.9+.8*k,alpha:loose?.62:.56,end:3.2})}
  if(k>.12)chips(foot,m,cnt((m==='snow'||m==='sand'?16:20)*k,foot,3),{dir:sl>4?mvB:null,push:sl,spread:(20+44*k)*g,rise:(26+50*k)*g,size:(loose?.24:.42)*(.7+.7*k)*g,life:.7+.5*k});
  if(m==='foliage')leaves(foot,null,10+16*k,26+26*k)}
 /* ——— fala uderzeniowa: start z gruntu, impuls tarczy, naładowana fala miecza, wybuch przy ziemi ——— */
 // reach: zasięg fali (j.), k: siła 0..1, dir: kierunek uderzenia (odłamki), n: mnożnik cząstek
 // hot: gorący promień albo pocisk słoneczny (woda paruje)
 const quake=shaken({puffs,chips,cnt});
 function shock(p,reach,k=.6,dir=null,n=1,hot=false){
  const b=F.landed||F.near;if(!b?.ctr||b.sanct||LAB.shock<=0||S.mode!=='free')return false;
  c.copy(p).sub(b.ctr);const r=c.length();c.divideScalar(r);const g=F.heightAt(b,c),h=Math.max(0,r-g);if(h>reach*.8||r<g-40)return false;
  const pw=world;world=b;frameAt(b,c);sp.copy(b.ctr).addScaledVector(up,g);k*=LAB.shock*(1-.6*h/reach);const m=groundKind(b,g),far=sp.distanceTo(H.pos);st.blasts++;st.shockKind=m;
  if(m==='water'){if(far<190)for(let i=0;i<3;i++)drop(sp,.55+.6*k,1.6+.4*i,reach*(.45+.25*i));chips(sp,m,cnt(14*k*n,sp),{dir,push:34*k,spread:20+26*k,rise:36+40*k,size:.34,life:.8,grav:110,shape:1});
   if(hot)puffs(sp,m,cnt(7*k*n,sp),{spread:9+reach*.1,rise:26,size:2.1+k,life:1.7,alpha:.5,end:3.6})}
  else{if(far<190){const o=push('shock',sp,null,3+reach*.09,.45+.75*Math.min(1.4,k),.75+reach/220,reach/.62);o.radial=1}
   for(let i=0,N=cnt(16*k*n,sp);i<N;i++){const t=(i+rnd())/N*6.2832;q.copy(e1).multiplyScalar(Math.cos(t)).addScaledVector(e2,Math.sin(t));a.copy(sp).addScaledVector(q,3);if(dir)q.addScaledVector(dir,.7);puffs(a,m,1,{dir:q,push:24+reach*.3,spread:4,rise:7,size:1.2+1.1*k,life:1,alpha:.46,end:3.2})}
   chips(sp,m,cnt(12*k*n,sp),{dir,push:dir?52*k:0,spread:16+30*k,rise:30+40*k,size:.4,life:.9});if(m==='foliage'&&n>=1)leaves(sp,dir,8*k,34)}
  if(ready&&F.landed===b)quake.hit(F.life?.zone,q.copy(sp).applyMatrix4(inv),reach,k);
  world=pw;if(pw)frameAt(pw,c.copy(H.pos).sub(pw.ctr).normalize());return true}
 const sp=V();
 {const f=F.combat?.explode;if(f)F.combat.explode=e=>{f(e);const r=e.hr||e.m.scale.x;shock(e.m.position,Math.min(170,r*3.2),.9)}} // wybuch statku nisko nad ziemią
 /* ——— miecz ——— */
 const own={active:false,a:V(),b:V(),pa:V(),pb:V()};let had=false,swingT=0;
 function sweep(){ // F.bladeSweep (integrator) albo klinga z F.blade()
  const s=F.bladeSweep;if(s)return s.active?s:null;
  const bl=F.blade?.();if(!bl?.visible||!(W.swing>0)||W.blade<.6){had=false;return null}
  own.pa.copy(own.a);own.pb.copy(own.b);bl.updateWorldMatrix(true,false);
  own.a.set(0,bl.userData.root??3.6,0).applyMatrix4(bl.matrixWorld);own.b.set(0,2.9+(bl.userData.L||9.5),0).applyMatrix4(bl.matrixWorld);
  const ok=had&&own.pb.distanceToSquared(own.b)<6400;had=true;return ok?own:null}
 function sword(dt){
  const s=sweep();swingT-=dt;if(!s||!ready)return;
  q.subVectors(s.b,s.pb);const way=q.length(),sp=way/Math.max(dt,1e-3);if(sp<35)return;q.addScaledVector(up,-q.dot(up));if(q.lengthSq()<1e-6)return;q.normalize();mvB.copy(q);
  a.lerpVectors(s.a,s.b,.62);const dh=a.distanceTo(world.ctr)-gr;
  if(swingT<=0&&dh<17*Math.max(1,S.grow||1)){swingT=.055;foot.copy(a).addScaledVector(up,-dh);const o=push('slash',foot,q,8.5*Math.max(1,S.grow||1),.95*(1-.5*sm(dh,6,17)),.6);o.radial=.25}
  // klinga nisko nad gruntem: pola wzdłuż jej drogi; rozżarzona krawędź ścina też źdźbła do metra (4,6 j.) pod klingą
  const tip=F.floorAt(world,c.copy(s.b).sub(world.ctr).normalize()),steps=Math.min(14,1+Math.ceil(way/1.6)),REACH=4.6;let cut=0,scrape=0;
  if(LAB.cut>0)for(let i=1;i<=steps;i++)for(let j=0;j<6;j++){const f=.25+.15*j,u=i/steps;
   a.lerpVectors(s.a,s.b,f);foot.lerpVectors(s.pa,s.pb,f);a.lerpVectors(foot,a,u);const h=a.distanceTo(world.ctr)-T.MathUtils.lerp(gr,tip,f);if(h>REACH||h<-3.5)continue;
   if(h<.5&&f>.7&&scrape<2){scrape++;foot.copy(a).addScaledVector(up,.3-h);const m=groundKind(world,tip);if(m!=='water'){puffs(foot,m,cnt(1,foot,1),{dir:mvB,push:22,spread:6,rise:9,size:.8,life:.6,alpha:.4});chips(foot,m,cnt(2,foot,1),{dir:mvB,push:40,spread:9,rise:26,size:.22,life:.5})}}
   a.applyMatrix4(inv);cut+=paint(a.x,a.z,1.6)}
  if(cut)clippings(mvB)}
 const mvB=V();
 /* ——— niski lot ——— */
 function lowFlight(dt,b,v){
  const alt=F.alt,k=b&&!F.landed&&!F.dock&&alt>0&&alt<58?Math.pow(1-alt/58,1.2)*(.4+.6*Math.min(1,v/190))*LAB.flight:0;
  if(k<.02||!b){wake.feed(dt,foot,up,q,0,0,'')}
  if(k<.02){if(flow){flow.on=flow.held=false;flow=null}gust=Math.max(0,gust-dt*2);return}
  gust=Math.min(1,gust+dt*3)*1;base(foot);const m=groundKind(b,gr),fly=v>25;q.copy(vel).addScaledVector(up,-vel.dot(up));if(q.lengthSq()>1)q.normalize();else q.setScalar(0);
  wakeS=sm(k,.06,.5)*sm(v,90,300);wake.feed(dt,foot,up,q,v,wakeS,m,m==='sand'?dye(b).dust:null,clamp(H.bank||0,-.7,.7)/.7);
  if(m!=='water'&&!flow){flow=push('flow',foot,null,12,0,1);flow.held=true}
  if(flow){flow.p.copy(foot);flow.d.copy(q).multiplyScalar(.7);flow.r=11+alt*.32;flow.s=1.05*k;flow.radial=.9}
  flowD+=(m==='water'?Math.max(v,16):v)*dt;const every=low()?20:11;
  if(flowD>every){flowD%=every;if(m==='water')drop(foot,.42+.6*k,1.9,15);else{const o=push('trail',foot,q,9+alt*.2,.95*k,1);o.radial=.35}}
  acc+=dt*k*(m==='water'?85:m==='sand'||m==='snow'?52:26);
  for(let n=Math.min(6,Math.floor(acc));n>0;n--){acc--;const t=rnd()*6.2832,r=(3+rnd()*9);a.copy(foot).addScaledVector(e1,Math.cos(t)*r).addScaledVector(e2,Math.sin(t)*r);c.copy(e1).multiplyScalar(Math.cos(t)).addScaledVector(e2,Math.sin(t));
   if(m==='water'){if(!fly&&rnd()<.12)drop(a,.3,1.2,8);chips(a,m,cnt(1,a)*LAB.water|0,{dir:c,push:30,spread:6,rise:22,size:.3,life:.6,grav:80,shape:1})}
   else{puffs(a,m,cnt(1,a),{dir:c,push:26+18*k,spread:5,rise:6,size:1.5,life:.9,alpha:m==='foliage'?.2:.42,end:3});if(m==='foliage'&&rnd()<.6){c.addScaledVector(q,1.2);leaves(a,c,1,26)}}}
  acc=Math.min(acc,5)}
 /* ——— promień na gruncie ——— */
 const MAT={foliage:3,sand:1,snow:2,rock:0};
 // wołane z vfx/heat.js przy każdym śladzie na planecie: para, dym albo iskry zależnie od materiału; zwraca numer materiału (-1 = woda, bez śladu)
 function scorch(b,p,size){
  c.copy(p).sub(b.ctr);c.normalize();const m=groundKind(b,F.heightAt(b,c));if(LAB.heat<=0)return m==='water'?-1:MAT[m];
  if(now-heatT>.05){heatT=now;st.sizzle++;const pw=world;frameAt(b,c);world=b;a.copy(p).addScaledVector(c,.5);
   const s=Math.min(3,size*.3);
   if(m==='water'){a.copy(b.ctr).addScaledVector(c,b.R*(1+b.sea)+.5);puffs(a,'water',cnt(4,a,1),{spread:14,rise:26,size:1.6*s,life:1.3,alpha:.34,end:3.2});drop(a,.8,1.4,16)}
   else if(m==='snow'){puffs(a,'water',cnt(4,a,1),{spread:9,rise:22,size:1.3*s,life:1.2,alpha:.36,end:3.2});chips(a,'water',cnt(3,a),{spread:18,rise:26,size:.25,life:.5,shape:1})}
   else if(m==='foliage'){const l0=lit;lit*=.32;puffs(a,'rock',cnt(3,a,1),{spread:7,rise:20,size:1.2*s,life:1.4,alpha:.42,end:3.2});lit=l0;embers(a,5)}
   else if(m==='sand'){embers(a,6);puffs(a,'sand',cnt(1.5,a,1),{spread:9,rise:14,size:s,life:.8,alpha:.3})}
   else{embers(a,4);chips(a,'rock',cnt(2,a),{spread:22,rise:36,size:.3,life:.7})}
   world=pw;if(pw)frameAt(pw,up.copy(H.pos).sub(pw.ctr).normalize())
   if(m==='foliage'&&b===world&&ready&&LAB.cut>0){a.copy(p).applyMatrix4(inv);paint(a.x,a.z,Math.min(6,size*.55))}} // zwęglona trawa
  return m==='water'?-1:MAT[m]}
 function embers(p,n){const L=F.vfx?.add;if(!L)return;for(let i=cnt(n,p,1);i>0;i--){const x=rs()*16,z=rs()*16,y=16+30*rnd();L.emit(p.x,p.y,p.z,e1.x*x+e2.x*z+up.x*y,e1.y*x+e2.y*z+up.y*y,e1.z*x+e2.z*z+up.z*y,.4+.7*rnd(),.16+.12*rnd(),.3,1,.45+.3*rnd(),.1,.9,1,1.6,-up.x*26,-up.y*26,-up.z*26,1.2)}}
 function frameAt(b,n){up.copy(n);e1.set(Math.abs(n.y)<.9?0:1,Math.abs(n.y)<.9?1:0,0).cross(n).normalize();e2.crossVectors(n,e1);lit=.24+.76*sm(n.dot(b.sun||G.sunDir),-.2,.25)}
 /* ——— bestie w walce ———
  rośliny rozstępują się wokół trzech najbliższych napastników: w gęstym runie widać całe ciało, łapy i zapowiedź skoku */
 const kin=[],SEE=62;
 function beasts(dt){
  const max=low()?1:3;for(const k of kin)k.near=false;
  if(ready&&F.landed)for(const o of F.life?.zone?.people||[]){if(!o.hostile||o.person||!(o.hp>0)||!o.world)continue;const d=o.world.distanceTo(H.pos);if(d>SEE)continue;
   let k=kin.find(k=>k.o===o);if(!k){if(kin.length>=max)continue;const e=push('beast',o.world,null,7,0,1);e.held=true;e.radial=1;kin.push(k={o,e})}
   k.near=true;k.e.p.copy(o.world);k.e.r=8.5*(o.vs||1)}
  for(let i=kin.length;i--;){const k=kin[i],to=k.near?.95:0;k.e.s+=(to-k.e.s)*(1-Math.exp(-dt*(k.near?5:2.2)));if(!k.near&&k.e.s<.02||!k.e.held){if(k.e.held)k.e.on=k.e.held=false;kin.splice(i,1)}}}
 /* ——— klatka ——— */
 function update(dt){
  if(!(dt>0))return;now+=dt;frame++;
  const b=S.mode==='free'?F.landed||F.near:null,z=F.life?.zone;vel.subVectors(H.pos,was).divideScalar(dt);if(vel.lengthSq()>9e6)vel.setScalar(0);was.copy(H.pos);
  if(b!==world){world=b;clearCuts();tracks.clear();if(flow){flow.on=flow.held=false;flow=null}wasLanded=F.landed;ja=0}
  const zr=b&&z?.root.visible?z.root:null;zr?.updateWorldMatrix(true,false); // strefa mogła się przestawić w tej klatce, przed rysowaniem
  if(!zr){ready=false;if(!z)clearCuts();root=null}
  else if(!ready||root!==zr||!seen.equals(zr.matrixWorld)){const moved=ready&&root===zr;if(root!==zr&&cells)clearCuts();old.copy(seen);root=zr;seen.copy(zr.matrixWorld);inv.copy(seen).invert();ready=true;if(moved&&cells)moveCuts(old,inv)}
  if(b?.ctr&&!b.sanct){
   up.copy(H.pos).sub(b.ctr);const r=up.length();up.divideScalar(r);
   if(r-b.R<b.R*.5+400){
    frameAt(b,up);const on=F.landed===b;gr=on?r-1.1-(F.ja||0):r-(F.alt||0);
    mv.copy(vel).addScaledVector(up,-vel.dot(up));const v=mv.length();if(v>.5)mv.divideScalar(v);else mv.setScalar(0);
    if(on){
     if(wasLanded!==b&&F.lb<.5){gr=F.heightAt(b,up);land(F.impact||0)}else if(ja>.3&&!(F.ja>0))land(-jv);
     else if(!(ja>0)&&F.ja>0&&!F.swim){base(foot);const m=groundKind(b,gr);if(m!=='water'){const o=push('land',foot,null,3.4,.3*LAB.land,.5,26);o.radial=1;puffs(foot,m,cnt(4,foot,1),{spread:16,rise:6,size:.9,life:.6,alpha:.4})}}
     // wejście do głębszej wody piechotą (wpadnięcie z lotu rozbryzguje sea.js)
     if(F.swim&&!swam&&(F.splashes||0)===spl&&v>3){foot.copy(b.ctr).addScaledVector(up,b.R*(1+b.sea)+.6);splash(foot,1.7,mv,v);drop(foot,.9,2.2,18)}swam=!!F.swim;spl=F.splashes||0;
     ja=F.ja||0;if(ja>0)jv=F.jv;
     if(ja<.4&&!F.swim){
      // ślad za bohaterem: rośliny podnoszą się dopiero po chwili, w sprincie kładą się mocniej i szerzej
      const run=sm(v,34,48);trail+=v*dt;const gap=Math.max(3,v*(low()?.3:.17));
      if(v>5&&trail>gap){trail%=gap;base(foot);const o=push('trail',foot,mv,(4.4+2.2*run)*Math.max(1,S.grow||1),.42+.55*run,.8+.35*run);o.d.multiplyScalar(.25+.65*run);o.radial=.8}
      const ft=window.__MS?.ik?.feet;if(ft)for(let i=0;i<2;i++){const s=ft[i],o=!!(s.on&&s.disp);if(o&&!feet[i]&&v>4)step(foot.copy(s.disp).add(b.ctr),v,i,s);feet[i]=o}
     }else feet[0]=feet[1]=true;
     if(F.swim&&(trail+=v*dt)>7){trail=0;foot.copy(b.ctr).addScaledVector(up,b.R*(1+b.sea));drop(foot,.6,1.8,10)}
     if(flow||gust>0)lowFlight(dt,null,0)
    }else{lowFlight(dt,b,vel.length());ja=0;air.copy(vel);swam=false}
    sword(dt)
   }else if(flow||gust>0)lowFlight(dt,null,0)
  }else if(flow||gust>0)lowFlight(dt,null,0);
  wasLanded=F.landed;
  if(cells&&ready&&(cutT-=dt)<=0){cutT=.2;cutTick()}
  beasts(dt);quake.tick(ready?F.life?.zone:null,dt);upload(dt);ripTick(dt);tracks.update(dt,Math.min(1,LAB.tracks));wind.update(dt);wake.tick(dt,lit,LAB.flight)}
 function reset(){for(const o of slots)o.on=o.held=false;kin.length=0;for(const o of rips)o.on=false;flow=null;gust=0;clearCuts();tracks.clear();wake.reset();PLANT.grN.value=0;WATER.uRipN.value=0}
 for(const c of labControls)(window.__LABQ??=[]).push(Object.assign(c,{group:'Reakcje otoczenia'})); // laboratorium grafiki wczytuje się później i wchłania kolejkę
 const post=F.post,api={update,reset,scorch,shock,quake,tracks,wake,sip(p){puffs(p,'water',1,{spread:1.5,rise:2,size:.4,life:.8,alpha:.5,end:3});chips(p,'water',2,{spread:3,rise:5,size:.16,life:.5,grav:26,shape:1})},air:wind,controls:labControls,st,slots,rips,get cells(){return cells},get active(){return slots.filter(o=>o.on).length},get ripples(){return rips.filter(o=>o.on).length},get gust(){return gust},HOLD,GROW};F.post=dt=>{post(dt);api.update(dt)};return api
}
