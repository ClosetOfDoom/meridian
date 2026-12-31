import {localFlora} from './local-flora.js';
import {weather,silhouette} from './wilderness.js';
import {standards} from './dominion.js';
import {horizon,bandSteps} from './horizon.js';
import {gfx} from './gfx.js';
const THIN=/^(fern|tuft)/; // drobna roślinność bez kolizji: gęstość z ustawień grafiki (wybór stały dla kępy); trawa i poszycie: q0 w scatter
import {faces,owns,thinned} from './grid.js';
import {fauna,stride,limbs} from './wild.js';
import {clearView,detailedTree,shadeOf} from './sight.js';
import {court,pose,joints} from './court.js';
import {soundscape} from './soundscape.js';
import {woodland} from './woodland.js';
import {canopy} from './canopy.js';
import {aerie} from './aerie.js';
import {channel,grow,RIVER} from './green.js';
import {pitOffset} from './terra.js';
import {forest,GONE} from './forest.js';
import {mglaDolin} from './mgla-dolin.js';
import {NEMEA} from './biome-nemea.js';
import {ZIELONA} from './biome-zielona.js';
import {LODOWA} from './biome-lodowa.js';
import {VELIN} from './biome-velin.js';
import {PIASKOWA} from './biome-piaskowa.js';
import {SARGA} from './biome-sarga.js';
import {mokro} from './weather-cycle.js';
import {widokMiejsc} from './miejsca.js';
import {zorza} from './zorza.js';
const BIOMY={ZIELONA,LODOWA,VELIN,PIASKOWA,SARGA};
import {forestStores,mossy,plantMaterial} from './forest-assets.js';
import * as T from 'three';
import {catalog,V,random,tau,model} from './grove.js';
import {dress,furnish,CAP,SWAY} from './nemea.js';
import {atmosphere} from './nemea-atmo.js';
import {snowy} from './skins.js';
import {masonry,thin} from './relief.js';
import {stage,village,SCAP,CALM,RUINED,ABANDONED} from './settlement.js';
import {herds} from './herd.js';import {karawana} from './karawana.js';
import {foeMind,brute} from './foe-mind.js';
import {ROSTER} from './species.js';
import {plantKind,plantBend} from './ground-react.js';
import {osady,osada,domowe,budulec,obrys} from './osady.js';
import {undergrowth,clearing,patch,landmarks,glen,EXTRA,VCAP,VSWAY,hashKey} from './verdure.js';
const UP=V(0,1,0),sm=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const PERF2=(q=>q.get('perf')!=='0'&&q.get('perf2')!=='0')(new URLSearchParams(location.search)); // ?perf2=0 (albo ?perf=0): poprzednia ścieżka do porównań
// PERF2: geometria strefy (bank modeli osad, drzew, zwierząt, sylwetka lasu) zależy tylko od klimatu i ziarna planety,
// więc jest przygotowywana w tle (krótkie zadania setTimeout), zanim bohater wejdzie w strefę; habitat() bierze gotowy bank.
// Bez przygotowania (albo ?perf2=0) te same kroki idą synchronicznie w klatce wejścia, jak dotąd (40-60 ms przy zimnym JIT).
const visualOf=b=>b.eco?b:{...b,eco:({ZIELONA:1,PIASKOWA:2,LODOWA:3})[b.n]||1};
function* bankSteps(b,out){
 const visual=visualOf(b),bank=out.bank=catalog(visual);yield;
 court(bank,visual);fauna(bank,visual);horizon(bank,visual);grow(bank,visual);undergrowth(bank,visual);localFlora(bank,b);out.parts=b.eco?dress(bank,visual):null;yield;
 if(b.eco){stage(bank,visual);yield}
 if(visual.eco===1)canopy(bank,b.seed);yield;
 woodland(bank,visual);yield;
 const grove=out.grove=silhouette(visual.eco);
 for(const k of ['skyline','treeFar0','treeFar1','treeFar2','treeFar3']){
  bank[k].dispose();bank[k]=grove.geo.clone()
 }
 grove.geo.dispose();osada(bank,b);
 // kolory i skala drzew szczegółowych (po jednej geometrii na krok; dotąd ok. 30 ms w klatce budowy strefy)
 const tr=zonePrep.trees?.();if(tr)for(const n of treeNames(visual)){const a=tr[n];if(!a)continue;for(const g of [a.geo,...(a.lods||[])])if(g){yield;shadeOf(g,a.scale||[23,28,23])}}
}
const treeNames=v=>v.eco===1?['tree_jungle','tree_broad']:v.eco===2?['tree_desert']:v.eco===3?['tree_ice']:['tree_broad'];
const prepared=new Map(),PREP_SLICE=4;
export const zonePrep={get size(){return prepared.size},built:0,taken:0,partial:0,maxSlice:0,
 has:b=>prepared.has(b),
 // kroki w kolejnych zadaniach (po ok. PREP_SLICE ms pracy); pojedynczy krok przy zimnym JIT 5-20 ms
 start(b){
  if(!PERF2||prepared.has(b))return false;
  const e={out:{},it:null,done:false};e.it=bankSteps(b,e.out);prepared.set(b,e);
  (function step(){
   if(e.done||prepared.get(b)!==e)return;
   const t0=performance.now();let r;
   do r=e.it.next();while(!r.done&&performance.now()-t0<PREP_SLICE);
   const dt=performance.now()-t0;if(dt>zonePrep.maxSlice)zonePrep.maxSlice=+dt.toFixed(1);
   if(r.done){e.done=true;zonePrep.built++}else setTimeout(step,0)
  })();
  return true
 },
 // planeta rozcięta / pochłonięta: przygotowany bank niepotrzebny (geometrie nie trafiły jeszcze na GPU)
 drop(b){
  const e=prepared.get(b);if(!e)return;prepared.delete(b);e.done=true;
  for(const g of Object.values(e.out.bank||{}))g?.dispose?.();for(const g of Object.values(e.out.parts||{}))g?.dispose?.();e.out.grove?.tex?.dispose()
 },
 // gotowy bank (niedokończony kończony od razu); null = brak przygotowania
 take(b){
  const e=prepared.get(b);if(!e)return null;prepared.delete(b);
  if(!e.done){zonePrep.partial++;for(let r=e.it.next();!r.done;r=e.it.next());e.done=true}
  zonePrep.taken++;return e.out
 }
};
const ESCAPE=[.4,-.4,.8,-.8,1.2,-1.2,1.6,-1.6,2.1,-2.1],ESCAPE_AT=[.5,2,5,9]; // kąty i odległości sprawdzane przy ucieczce koło przeszkody
// błysk ostrzegawczy: jedna tekstura na całą grę, na karcie już przy budowie strefy, a nie w klatce pierwszego ataku
let glintOne=null;
function glintMap(r){
  if(!glintOne){const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d');q.globalCompositeOperation='lighter';
   const g=q.createRadialGradient(32,32,0,32,32,30);g.addColorStop(0,'#fff');g.addColorStop(.16,'#ffb070');g.addColorStop(.45,'#7a1c08');g.addColorStop(1,'#000');q.fillStyle=g;q.fillRect(0,0,64,64);
   q.fillStyle='#ffd0a0';for(const [a,b] of [[30,1.5],[1.5,30]]){q.beginPath();q.moveTo(32-a,32);q.quadraticCurveTo(32,32,32,32-b);q.quadraticCurveTo(32,32,32+a,32);q.quadraticCurveTo(32,32,32,32+b);q.quadraticCurveTo(32,32,32-a,32);q.fill()}
   glintOne=new T.CanvasTexture(c);glintOne.colorSpace=T.SRGBColorSpace;r?.initTexture?.(glintOne)}
  return glintOne}
export function habitat(b,G,F,ground){
 const visual=visualOf(b);
 const tide=b.sea===undefined?-Infinity:b.R*(1+b.sea);
 const baseCols=b.eco?[]:(b.col||[]),wild=b.wildlife??={id:-1,seed:b.seed,defeated:new Set()};
 const pre=zonePrep.take(b)||(()=>{const out={};for(const _ of bankSteps(b,out));return out})();
 const {scene,S,H}=G,root=new T.Group(),bank=pre.bank,mats=[],clock={value:0},grow={value:1},light={value:new T.Color()},groups={},offset=new T.Object3D();
 const ambience=soundscape(G,visual);scene.add(root);const parts=pre.parts;const walker={value:V()},gale={value:1}; // gale: siła wiatru w roślinach (pogoda)

 const J=visual.eco===1,D=visual.eco===2;
 // ZIELONA2: dzika dżungla (bez osad) – polany/gęstwina, poszycie, punkty orientacyjne (motion/verdure.js)
 const Zw=J&&!b.eco,lm=Zw?landmarks(b,ground):null,LODR={value:new T.Vector4(-2,-1,186,216)},FAR=J?[398,441]:D?[706,749]:[508,551]; // FAR: drzewa z siatki gasną przed krawędzią zasięgu rozstawiania (dalej skyline)
 // zasięgi (j. od bohatera) płynnego wygaszania roślin w shaderze: nic nie pojawia się skokiem przy rozstawianiu co 42 j.
 const GRASS_LIM=46,fadeOf=n=>/^(grass|bluet)/.test(n)?[96,127]:/^(bush|shroom|log)/.test(n)?[112,146]:n.startsWith('fern')&&!D?[138,176]:n==='shade'?[104,135]:n==='tuft'?[-122,-92]:/^stone/.test(n)?[400,441]:null;
 // GAIA2: mgiełka wodospadu, poświata, dym z kominów (motion/nemea-atmo.js); ?atmo=0 wyłącza (porównania wydajności)
 const atmo=J&&parts&&new URLSearchParams(location.search).get('atmo')!=='0'?atmosphere(G,root):null;
 const grove=pre.grove,climate=weather(root,b,mokro(b)?1:visual.eco);
 // zapowiedź ciosu: błysk nad głową rośnie do chwili uderzenia (dawniej bryła światła z latarni, czyli żółta kostka)
 const glints=[];glints.n=0;const glintTex=glintMap(G.renderer);
 function glint(x,y,z,k){
  let s=glints[glints.n];if(!s){s=new T.Sprite(new T.SpriteMaterial({map:glintTex,color:0xff6a3c,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));s.name='zapowiedz-ciosu';root.add(s);glints.push(s)}
  glints.n++;s.visible=true;s.position.set(x,y,z);s.scale.setScalar(3+6.5*k*k);s.material.rotation=k*1.2;s.material.opacity=Math.min(1,.35+k)
 }
 let site=null,center=null,people=[],tokens=[],colliders=[],chief,fall,refresh=0,frame=new T.Matrix4(),inv=new T.Matrix4();
 bank.shade=bank.shadow.clone();
 const sky=aerie(G,F,visual,root,frame,{height:(x,z)=>height(x,z),free:(x,z)=>!obstacle(x,z)&&!kepa(x,z,5),on:()=>F.landed===b,r:()=>site?145:74});
 function batch(name,count,anim=0){
  const glow=['flame','lights','gem','beacon','lantern','rune','blaze','blask'].includes(name);
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:name==='shadow'||name==='shade'||name==='smoke',depthWrite:name!=='shadow'&&name!=='shade'&&name!=='smoke',opacity:name==='shade'?.25:name==='smoke'?.62:.5});
  if(/^(grass|leaves|fern|bush|bluet)/.test(name))mat.side=T.DoubleSide;
  if(name==='skyline'||name.startsWith('treeFar')){
   mat.map=grove.tex;mat.alphaTest=.29;mat.vertexColors=false;mat.side=T.DoubleSide
  }
  if(!mat.transparent)mat.opacity=1;
  const fd=fadeOf(name),lod=/^(tree\d|leaves)/.test(name)?1:name.startsWith('treeFar')?2:0,rise=/^(skyline|scree|tree|leaves|palm)/.test(name),mist=!!b.eco&&/^(skyline|scree)/.test(name),plant=plantKind(name);
  mat.onBeforeCompile=sh=>{
   if(lod){sh.uniforms.lodR=LODR;sh.vertexShader='uniform vec4 lodR;varying vec2 vLod;\n'+sh.vertexShader;
    sh.fragmentShader='varying vec2 vLod;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    {float lg=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(lg<1.-vLod.x||lg>=1.-vLod.y)discard;}`)}
   // cień pod postacią i zwierzęciem gaśnie ku brzegowi (był dwunastokątem z ostrą krawędzią)
   if(name==='shadow'){sh.vertexShader='varying vec2 vKrag;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vKrag=position.xz;');sh.fragmentShader='varying vec2 vKrag;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=1.-smoothstep(.15,.94,length(vKrag));\n#include <opaque_fragment>')}
   // daleki las tonie w tej samej mgle przyziemnej co grunt (frontier.js), inaczej z góry był jaskrawą kropką na szarym stoku
   if(mist)sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`{float hd=1./gl_FragCoord.w;outgoingLight=mix(outgoingLight,vec3(.27,.42,.44)*diffuse,.68*smoothstep(340.,1700.,hd)*(1.-smoothstep(4800.,15600.,hd)));}
   #include <opaque_fragment>`);
   sh.uniforms.clock=clock;sh.uniforms.walker=walker;sh.uniforms.grow=grow;sh.uniforms.gale=gale;sh.vertexShader='uniform float clock,grow,gale;uniform vec3 walker;\n'+sh.vertexShader;const react=plant?plantBend(sh,plant):'';sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 base=instanceMatrix[3].xyz;
   float gust=.65+.35*sin(clock*.81+base.z*.027+base.x*.038);
   float flow=clock*1.93+base.x*.065+base.z*.11;
   ${/^(grass|fern)/.test(name)?`
   vec2 delta=base.xz-walker.xz;
   float len=length(delta);
   float weight=(1.-smoothstep(.6,5.1,len))*(1.-smoothstep(3.,10.,abs(base.y-walker.y)));
   vec3 pushed=vec3(delta.x,0.,delta.y)/max(.1,len);
   transformed+=transpose(mat3(instanceMatrix))*pushed*weight*max(0.,position.y)*.65;
   transformed.y*=1.-weight*.49;`:""}
   ${react}
   transformed.x+=${anim.toFixed(3)}*gale*max(0.,position.y)*gust*(sin(flow)+.44*sin(flow*1.77));
   transformed.z+=${anim.toFixed(3)}*gale*max(0.,position.y)*gust*.56*cos(flow*.74);
   ${rise?'transformed*=smoothstep(0.,1.,grow*1.6-.6*fract(base.x*.137+base.z*.071));':''}
   ${fd?`transformed*=${fd[0]<0?`smoothstep(${-fd[1]}.,${-fd[0]}.,distance(base,walker))`:`1.-smoothstep(${fd[0]}.,${fd[1]}.,distance(base,walker))`};`:''}
   ${lod?`{float ld=distance(base,walker);vLod=vec2(${lod===1?'smoothstep(lodR.x,lodR.y,ld)':'smoothstep(lodR.z,lodR.w,ld)'},${lod===1?'smoothstep(lodR.z,lodR.w,ld)':`smoothstep(${FAR[0]}.,${FAR[1]}.,ld)`});if(vLod.x<=0.||vLod.y>=1.)transformed*=0.;}`:''}
   `)
  };
  // PERF2: klucz programu = wariant kodu wstrzykniętego wyżej (trawa/paproć z odpychaniem + amplituda wiatru), nie nazwa partii:
  // te same shadery dzieliły dotąd ok. 70 programów na strefę (x2 z przebiegiem cieni) kompilowanych w klatce wejścia w strefę.
  // Parametry materiału (mapa, alphaTest, strona, przezroczystość, instancing) three.js i tak dokłada do klucza sam.
  const variant=(/^(grass|fern)/.test(name)?'push':'sway')+anim.toFixed(3)+(fd?'f'+fd:'')+(lod?'l'+lod:'')+(rise?'r':'')+(mist?'m':'')+(name==='shadow'?'k':'')+(plant?'g'+plant.k+(plant.cut?'c':''):'');mat.customProgramCacheKey=PERF2?()=>'hab-'+variant:()=>name+variant;
  if(domowe(name,bank[name]))budulec(mat,bank[name],name);else if(/^(house|villa|roof|tower|cliff|stone|paver|ruin|wreck|scaffold|plank|crate|chimney|stool|log|scree)/.test(name))masonry(mat);if(name==='ruin'&&Zw&&b.n==='ZIELONA'&&new URLSearchParams(location.search).get('las')!=='0')mossy(mat);
  if(/^(leaves|fern|bush|palm|grass|bluet|tuft|reed|treeFar)/.test(name))thin(mat,/^(leaves|palm|fern)/.test(name)?1:.7,b.eco===3?'both':'leaf');
  if(/^(skyline|tree|leaves|fern|palm|grass|shade|tuft|bush|bluet|stone|lamp|flame)/.test(name))clearView(mat,H,/^(tree|leaves|palm)/.test(name)?24:/^(fern|bush)/.test(name)?7:/^(lamp|flame)/.test(name)?11:0,/^(lamp|flame|stone)/.test(name)?18:/^(tree|leaves|palm|bush|fern)/.test(name)?14:0);
  if(name==='dirt'){mat.polygonOffset=true;mat.polygonOffsetFactor=-1;mat.polygonOffsetUnits=-2}
  mats.push(mat);
  const o=groups[name]=new T.InstancedMesh(bank[name],mat,count);o.frustumCulled=false;o.count=0;o.userData.smallGrass=/^(grass|bluet)/.test(name);o.name=name;o.userData.glow=glow;o.userData.lanterns=name==='flame';
  obrys(o);if(PERF2)o.matrixAutoUpdate=false; // PERF2: partia instancji stoi w początku układu strefy (ruch: root), macierz lokalna = jednostkowa
  root.add(o)
 }
 for(const k in bank)batch(k,CAP[k]??VCAP[k]??(b.eco?SCAP[k]:undefined)??(k==='skyline'?26000:['scree','tuft'].includes(k)?16000:k==='shade'?400:k==='paver'?390:k.startsWith('grass')?2100:k.startsWith('tree')?320:k.startsWith('fern')||k.startsWith('leaves')?320:160),SWAY[k]??VSWAY[k]??(k.startsWith('grass')?.13:k.startsWith('fern')?.048:(k.startsWith('tree')||k.startsWith('leaves')||k==='palm')?.017:0));
 // LAS (motion/forest.js) NEMEI i ZIELONEJ: drzewa, podszyt, głazy i dalekie gaje; ?las=0 albo brak plików = dawny las
 let las=null;const BIO=J&&b.eco?NEMEA:BIOMY[b.n]||null,LAS=BIO&&new URLSearchParams(location.search).get('las')!=='0';
 function plantForest(){if(las||!LAS||!forestStores[BIO.id].ready)return;las=forest(G,b,root,ground,{frame,inv,bio:BIO,lm});const o=groups.skyline,m=o.material;o.geometry.dispose();o.geometry=las.skyGeo.clone();o.material=las.skyMat;mats.push(las.skyMat);m.dispose();if(BIO.podmiany)podmien(BIO.podmiany,forestStores[BIO.id]);if(Zw||b.bagno)mgla=mglaDolin(G,b,root,ground,inv);if(Zw)vale?.las();miejsca=widokMiejsc(G,F,b,root,las,inv,light);if(center){job=null;again=true}}
 // rośliny i głazy rozstawiane jeszcze dawnym planem (osada, brzegi rzeki): te same miejsca i liczba sztuk, bryła i materiał z atlasu lasu
 function podmien(P,st){for(const k in P){const [geo,typ,H,b0,b1]=P[k],o=groups[k];if(!o||!st.geo[geo])continue;const m=plantMaterial(las.uniforms,{typ,fade:new T.Vector4(-2,-1,b0,b1),H,st,poswiata:BIO.poswiata,nocny:!!BIO.nocny});mats.splice(mats.indexOf(o.material),1,m);o.material.dispose();o.geometry.dispose();o.geometry=st.geo[geo].clone();o.material=m}}
 // budynki wczytane dopiero po wejściu w strefę: te same partie z nową bryłą, osada układa się od nowa (kominy liczą wysokość z dachu)
 let podmiana=false; // modele osady doszły później niż strefa: przebudowa miejsca bez podmiany żywych postaci
 function postawDomy(){if(raid||!b.eco||!osady[b.eco]||bank.house.userData.osada)return;for(const k of osada(bank,b)){const o=groups[k];if(!o)continue;const cap=o.instanceMatrix.count;o.removeFromParent();mats.splice(mats.indexOf(o.material),1);o.material.dispose();o.dispose();batch(k,cap)}if(center)podmiana=true;center=null}
 const vale=lm?glen(G,root,b,bank,clock,light,()=>las):null;let mgla=null,miejsca=null;const swit=BIO?.zorza?zorza(root,BIO.zorza===true?{}:BIO.zorza):null;
 // czego nie obrasta roślinność spoza lasu: dolina i odkrywalne miejsca
 const zajete=b.dolina||F.miejsca?.of(b).length?(b,d,grass)=>!!(b.dolina&&F.vales.taken(b,d,grass)||(grass?F.miejsca?.runo(b,d,-6):F.miejsca?.blocked(b,d,14))):undefined;
 function add(k,x,y,z,s=1,yaw=0,rx=0,rz=0){
  const o=groups[k];if(gfx.veg<1&&THIN.test(k)&&Math.abs(yaw*17.13)%1>=gfx.veg){if(into&&k!=='tuft'){const q='~'+k;let l=into.get(q);if(!l)into.set(q,l=[]);l.push(x,y,z,s)}return}
  if(into){const q=staged(k);if(q.n>=o.instanceMatrix.count){o.userData.over=(o.userData.over||0)+1;return}
   offset.position.set(x,y,z);offset.rotation.set(rx,yaw,rz,'YXZ');offset.scale.setScalar(s);offset.updateMatrix();offset.matrix.toArray(q.a,q.n++*16);return}
  if(o.count>=o.instanceMatrix.count){o.userData.over=(o.userData.over||0)+1;return}
  offset.position.set(x,y,z);offset.rotation.set(rx,yaw,rz,'YXZ');offset.scale.setScalar(s);offset.updateMatrix();o.setMatrixAt(o.count++,offset.matrix)
 }
 function flush(){for(const o of Object.values(groups)){o.instanceMatrix.clearUpdateRanges();o.instanceMatrix.needsUpdate=true}}
 // Rozstawianie roślin (scatter) trwa ok. 100 ms: jest rozłożone na klatki. Nowy układ powstaje w buforach zapasowych (into),
 // a na ekranie stoi poprzedni, kompletny; zamiana następuje jednym ruchem, gdy nowy jest gotowy.
 let into=null,job=null,leafCols=[];const was=V();const SPARE=new Map();
 function staged(k){let q=into.get(k);if(!q){let a=SPARE.get(k);if(!a)SPARE.set(k,a=new Float32Array(groups[k].instanceMatrix.array.length));into.set(k,q={a,n:0})}return q}
 const placed=k=>into?.get(k)?.n||0;
 // rośliny pominięte w obrazie przez gęstość z ustawień [x,y,z,skala]: zwierzęta omijają te same kępy w każdym presecie (kepa)
 const niewidoczne=new Map();
 let bare=false; // budowa osady liczy grunt sprzed kraterów, potem całość osiada w sink(): tak samo na żywo i po powrocie
 function height(x,z){
  const d=V(x,b.R*(site?1.013:1),z).transformDirection(frame);let r=ground(b,d);if(bare)for(const p of b.pits||[])r-=pitOffset(p,d,b.R);
  return V().copy(d).multiplyScalar(r).add(b.ctr).applyMatrix4(inv).y
 }
 const grunt=(x,z)=>{const y=height(x,z),m=root.userData.most?.(x,z);return m==null?y:Math.max(y,m)}; // mieszkaniec na moście idzie po deskach
 function solid(x,y,z,r,h){
  const p=V(x,y,z).applyMatrix4(frame);colliders.push(p.x,p.y,p.z,r,h)
 }
 const flags=b.eco?standards(root,height):null;
 // krater w osadzie: bruk, latarnie, domy, płoty i kolizje osiadają razem z gruntem i pochylają się na zboczu (dawniej wisiały nad dołem,
 // a bohater stał pod brukiem). Mieszkańcy, stragan ognia i chorągwie liczą wysokość na bieżąco; rzeka zachowuje poziom wody.
 const pitKey=()=>(b.pitRev||0)+'/'+(b.pits?.length||0);let settled=[];
 const LIVE=/^(grass|leaves|fern|stone|tree|palm|shade|bush|bluet|log|shroom|ruin|rune|tuft|skyline|scree|cliff)/;
 function sink(){
  const now=b.pits||[],fresh=now.filter(p=>!settled.includes(p)),gone=settled.filter(p=>!now.includes(p));settled=now.slice();
  if(!site||!fresh.length&&!gone.length)return;
  // koło krateru w płaszczyźnie osady, z zapasem na jej krzywiznę: wierzchołki poza nim nie liczą kierunku ani wpływu (cały wystrój to 20 ms)
  const Q=b.R*1.013,zone=fresh.concat(gone).map(p=>{const c=V().copy(p.n).transformDirection(inv);return [c.x*Q/c.y,c.z*Q/c.y,(p.r*1.6)**2,c.y]}).filter(z=>z[3]>.9);if(!zone.length)return;
  const d=V(),shift=(x,z)=>{if(!zone.some(c=>(c[0]-x)**2+(c[1]-z)**2<c[2]))return 0;d.set(x,Q,z).transformDirection(frame);let y=0;for(const p of fresh)y+=pitOffset(p,d,b.R);for(const p of gone)y-=pitOffset(p,d,b.R);return y};
  const skip=new Set([...actorKeys,...(vill?.dynamic||[])]),m=new T.Matrix4(),r=new T.Matrix4(),q=new T.Quaternion(),up=V(),arm=V();
  for(const [k,o] of Object.entries(groups)){
   if(LIVE.test(k)||skip.has(k)||!o.isInstancedMesh)continue;
   if(o.geometry.userData.merged){ // scalony wystrój NEMEI: wierzchołek po wierzchołku
    const a=o.geometry.attributes.position;let moved=false;for(let i=0;i<a.count;i++){const y=shift(a.getX(i),a.getZ(i));if(y){a.setY(i,a.getY(i)+y);moved=true}}
    if(!moved)continue;a.needsUpdate=true;o.geometry.computeBoundingSphere();continue}
   for(let i=0,n=k==='flame'?8:o.count;i<n;i++){
    o.getMatrixAt(i,m);const e=m.elements,x=e[12],z=e[14],y=shift(x,z);
    if(Math.abs(y)<.02)continue;
    const g=height(x,z);up.set(shift(x-2,z)-shift(x+2,z),0,shift(x,z-2)-shift(x,z+2)).multiplyScalar(.25);if(up.length()>.36)up.setLength(.36);up.y=1;
    q.setFromUnitVectors(UP,up.normalize());arm.set(0,e[13]+y-g,0).applyQuaternion(q);
    m.setPosition(0,0,0).premultiply(r.makeRotationFromQuaternion(q)).setPosition(x+arm.x,g+arm.y,z+arm.z);o.setMatrixAt(i,m)}
   o.instanceMatrix.needsUpdate=true}
  const w=V(0,1,0).transformDirection(frame);
  for(let i=0;i<colliders.length;i+=5){up.set(colliders[i],colliders[i+1],colliders[i+2]).applyMatrix4(inv);const y=shift(up.x,up.z);colliders[i]+=w.x*y;colliders[i+1]+=w.y*y;colliders[i+2]+=w.z*y}
  for(const t of tokens)t.y+=shift(t.x,t.z);
  for(const h of vill?.homes||[]){const y=shift(h.x,h.z);if(h.chim)h.chim[1]+=y;if(h.top)h.top[1]+=y}
  vill?.lay(true)
 }
 let raid=null;
 // ZIELONA2: mieszkańcy i stan osady (motion/settlement.js), stada i drapieżniki (motion/herd.js)
 const vill=b.eco?village({G,F,b,add,groups,height,frame,toLocal:p=>p.clone().applyMatrix4(inv)}):null,herd=herds((x,z,r)=>kepa(x,z,r)+(obstacle(x,z)||koryto(x,z,r)||F.miejsca?.blocked(b,V(x,b.R,z).transformDirection(frame),1)?2:0)),rzad=b.n==='PIASKOWA'&&F.miejsca?karawana(G,F,{b,ground:d=>ground(b,d),inv:()=>inv,kepa,obstacle,wersja:()=>stats.razy}):null;let frameNo=0,watchT=0;
 const foes=foeMind(G,F,{b,frame,inv,height,cols:()=>colliders,obstacle});
 function defend(){
  if(!b.eco||F.landed!==b||raid||!site||site.safe||F.life.trip||!chief?.world||chief.world.distanceTo(H.pos)>19)return;
  F.dominion.begin(site);raid={time:45,breach:0,total:site.occupied?4:3};
  for(let i=0;i<raid.total;i++){
   const x=(i-1)*9,z=99+i*11;
   people.push({raid:true,x,z,id:100+i,home:{x,z},hostile:true,phase:i,yaw:Math.PI,sc:1.55,walk:0,hp:4,cool:0,warn:0})
  }
  G.msg(site.occupied?'Odbij osadę':'Obrona osady',raid.total+' bestie na trakcie · osłoń strażnika')
 }
 const reframe=new T.Matrix4(),_ri=new T.Matrix4();
 function rebuild(s,n){
  job=null;const keep=refresh&&last.distanceTo(n)*b.R<60; // przejście obok (nie przeniesienie): rośliny zostają, nowy układ dojrzewa w tle
  if(raid)F.dominion.finish(site,false);
  raid=null;settled=s?[]:(b.pits||[]).slice();bare=!!s;b.podest=null;root.userData.most=null;
  if(root.userData.river){const m=root.userData.river;m.removeFromParent();m.geometry.dispose();m.material.dispose();root.userData.river=null}const zywi=podmiana&&site===s?people:null,szef=chief;podmiana=false;site=s;center=n.clone();colliders=[];people=[];tokens=[];chief=null;fall=null;
  const axis=s?s.axis:n,e=s?s.east:V(0,1,0).cross(axis);
  if(e.lengthSq()<.001)e.set(1,0,0).cross(axis);e.normalize();
  const south=e.clone().cross(axis),r=ground(b,axis);
  reframe.copy(frame);frame.makeBasis(e,axis,south).setPosition(axis.clone().multiplyScalar(r).add(b.ctr));inv.copy(frame).invert();
  // daleki las zostaje: scatter rozstawia go od nowa dopiero co 130 j., więc wyzerowany znikał na ok. 0,5 s przy każdym przeniesieniu strefy
  reframe.premultiply(inv);const kept=(keep?Object.keys(groups).filter(k=>SCATTERED.test(k)||k==='tuft'):[]).concat('skyline','scree').map(k=>{const o=groups[k],m=o.instanceMatrix.array,all=o.userData.all?.();if(all){m.set(all.a.subarray(0,all.n*16));o.count=all.n}for(let i=0;i<o.count;i++)_ri.fromArray(m,i*16).premultiply(reframe).toArray(m,i*16);return [o,o.count]});
  if(keep)for(const l of niewidoczne.values())for(let i=0;i<l.length;i+=4){kp.set(l[i],l[i+1],l[i+2]).applyMatrix4(reframe);l[i]=kp.x;l[i+1]=kp.y;l[i+2]=kp.z}else niewidoczne.clear();
  root.position.setFromMatrixPosition(frame);root.quaternion.setFromRotationMatrix(frame);
  las?.reframe();miejsca?.place();mgla?.reset();for(const o of Object.values(groups))o.count=0;for(const [o,c] of kept)o.count=c;vale?.place();
  const rand=random(s?s.seed:b.seed);
  const homes=[];
  if(s){
   for(let j=0;j<10;j++){
    const a=1.02+j*.462+rand()*.07,r=(j%2&&D?92:68)+rand()*25;
    const z=Math.cos(a)*r,px=Math.sin(a)*r;
    const x=!D&&px<-24?(-88-(j%2)*18):px,y=height(x,z),sc=.75+rand()*.52;
    homes.push({x,z,a,sc,k:(j+site.id)%3}); // chata, dach i okna: village.lay (stan osady)
    add('shadow',x,y+.05,z,15*sc);solid(x,y,z,11.86*sc,27*sc)
   }
   const h=height(0,-121);
   add('tower',0,h,-121);solid(0,h,-121,11,54);
   if(!J)add('beacon',0,h+50,-121);
   const klad=J&&!!bank.paver.userData.osada; // NEMEA: droga z desek leży równo, segment przy segmencie (motion/osada-nemea.js)
   for(let i=0;i<34;i++)for(let j=-2;j<3;j++){
    const u=rand(),v=rand(),w=rand(),x=j*4.8+(klad?0:u),z=142-i*4.74;
    add('paver',x,height(x,z)-.06+(klad?.07*v:0),z,klad?1:.88+.25*v,klad?(w<.5?0:Math.PI):w*.44)
   }
   for(let i=0;i<114;i++){
    const a=i/114*tau,r=klad?39.6:38+rand()*3,x=Math.sin(a)*r,z=Math.cos(a)*r;
    if(!D&&x< -31||klad&&(i%3||z>0&&Math.abs(x)<13))continue;add('paver',x,height(x,z)-.08,z,klad?1.36:1.28,a)
   }
   for(let j=0;j<8;j++){
    const x=j%2?14:-14,z=17+Math.floor(j/2)*30,y=height(x,z);
    add('lamp',x,y,z);add('flame',x,y,z);solid(x,y,z,.51,9)
   }
   for(let j=0;j<11;j++){
    const h=homes[j%10];
    people.push({id:j,x:j?h.x*.59:0,z:j?h.z*.59:21,home:h,person:true,phase:j*1.86,yaw:0,walk:0,sc:.94+rand()*.19,guard:j===1||j===8})
   }
   chief=people[0];
   for(const [x,z] of [[-117,48],[76,133],[39,-136]])tokens.push(V(x,height(x,z)+3,z));
   if(!D)fall=waterfall(add,solid,height,b);
   const chimneys=parts?furnish({add,solid,height,fall,homes,seed:s.seed,parts,mesh:k=>groups[k],b,root}):null;
   atmo?.place({fall,height,chimneys});vill?.settle(s,homes,chimneys)
  }else{atmo?.place(null);vill?.settle(null,[],null);for(const o of F.miejsca?.mieszkancy(b,n,inv)||[])people.push(o)}
  const grod=!s&&people.length>0; // leśny gród: drapieżniki trzymają się z dala
  for(let i=0;i<16;i++){
   const a=tau*i/16,d=s?125+rand()*92:42+rand()*124;
   const x=d*Math.sin(a),z=d*Math.cos(a),hostile=!grod&&i>0&&i<=(D?5:J?2:3);
   if((s||wild).defeated.has(i)||(!s&&ground(b,V(x,b.R,z).transformDirection(frame))<=tide+.65))continue;
   people.push({x,z,id:i,home:{x,z},hostile,phase:a,yaw:a,sc:hostile?1.4:1,walk:0,hp:3,cool:0,warn:0})
  }
  // ta sama strefa z nowymi domami: zostają te same postacie (miejsce, zdrowie, walka), zmienia się tylko ich dom
  if(zywi){const nowe=people;people=zywi.filter(o=>!o.rzad);for(const o of people){kp.set(o.x,0,o.z).applyMatrix4(reframe);o.x=kp.x;o.z=kp.z;const p=nowe.find(p=>p.id===o.id&&!!p.person===!!o.person);if(p)o.home=p.home}if(people.includes(szef))chief=szef}
  herd.init(people,s,s&&fall?{x:-57,z:125,r:16}:null);rzad?.przestaw(people);bare=false;sink();
  b.col=keep?colliders.concat(leafCols):colliders;if(keep)again=true;else refresh=0;flush()
 }
 // Cache only sampled elevations. Site masks and transforms are always evaluated afresh.
 const heights=new Map();
 let pitVersion;
 function heightAtCell(grass,axis,side,x,y,dir){
  const key=(((axis*2+(side>0))*2+Number(grass))*65536+x+32768)*65536+y+32768;
  if(heights.has(key))return heights.get(key);
  const h=ground(b,dir);heights.set(key,h);return h
 }
 const nearH=new Map(),dv=V();
 // teren pod stałym punktem siatki (ten sam przy każdym rozstawianiu)
 function cellGround(grass,sg,ax,x,y,d){const key=(((ax*2+(sg>0))*2+Number(grass))*65536+x+32768)*65536+y+32768;let h=nearH.get(key);if(h===undefined)nearH.set(key,h=ground(b,d));return h}
 const farAt=V();
 const SCATTERED=/^(grass|leaves|fern|stone|tree|palm|shade|bush|bluet|log|shroom|ruin|rune)/;
 function* scatterSteps(n){
  const rev=pitKey(),ver=gfx.ver;
  if(rev!==pitVersion)sink();
  if(rev!==pitVersion||heights.size>60000){heights.clear();pitVersion=rev;nearH.clear();farAt.setScalar(9)}
  if(nearH.size>60000)nearH.clear();
  const wipe=new Set(['tuft']);for(const key in groups)if(SCATTERED.test(key))wipe.add(key);
  // b.meadow: polana (motion/saga.js, osada na stworzonym świecie): bez drzew i głazów, z kolizjami domów
  const cols=colliders.slice().concat(b.meadow?.col||[]),origin=H.pos.clone().applyMatrix4(inv);
  // Stałe kierunki na siatce sześcianu (motion/grid.js): okrągły zasięg, wszystkie ściany w zasięgu.
  // pas daleki (sylwetki do 4500 j., od 305 j.) co 130 j., kępki trawy przy każdym rozstawianiu
  const goly=las&&(Zw||BIO.bezTrawy); // runo lasu zastępuje dawne kępy
  if(!goly)yield* bandSteps({n,b,inv,origin,ground,tide,add,J,D,heightAtCell,only:'tuft',taken:zajete});
  const farRev=rev+':'+gfx.ver,far=farAt.distanceTo(n)*b.R>130||root.userData.farRev!==farRev;
  if(far){wipe.add('skyline');wipe.add('scree');yield* bandSteps({n,b,inv,origin,ground,tide,add,J,D,heightAtCell,only:'far',las,taken:zajete})}
  const spots=lm?lm.near(n,1050):[],q0=gfx.veg,open=[];
  if(vale){vale.select(spots,n,lm);vale.cols(cols)}
  const d=V(),pos=V();let tact=0;
  if(las)las.cols(cols,origin,rev);
  F.miejsca?.cols(b,n,cols);
  for(const grass of las?(goly?[]:[true]):[false,true]){
   const step=grass?3.7:D?36:J?22:27,N=b.R/step,lim=grass?GRASS_LIM:22;
   for(const f of faces(n,step*lim+2,b.R,N))for(let x=f.x0;x<=f.x1;x++)for(let y=f.y0;y<=f.y1;y++){
    if(!(++tact&15))yield;
    if(thinned(x,y,N,b.seed))continue;const {ax,i,j,sign}=f;
    const rand=random(Math.imul(x,73856093)^Math.imul(y,19349663)^b.seed);
    if(rand()<(grass?(D?.78:.19):.21))continue;
    if(grass&&q0<1&&(Math.imul(x*7+y*131,2654435761)>>>0)/4294967296>q0)continue; // gfx.veg: tylko gęstość trawy (obraz)
    d.setComponent(ax,sign).setComponent(i,(x+rand())/N).setComponent(j,(y+rand())/N).normalize();
    if(d.distanceTo(n)*b.R>step*lim+2||!owns(f,d))continue;
    const r=cellGround(grass,sign,ax,x,y,d);if(r<tide+.6||zajete?.(b,d,grass)||b.pits?.some(p=>d.distanceTo(p.n)*b.R<p.r*1.05)||!grass&&b.meadow&&d.distanceTo(b.meadow.n)*b.R<b.meadow.r)continue;
    pos.copy(d).multiplyScalar(r).add(b.ctr).applyMatrix4(inv);
    const X0=pos.x,Z0=pos.z,dist=Math.hypot(X0-origin.x,Z0-origin.z);
    if(dist>step*lim)continue;
    if(site&&((Math.abs(Math.hypot(X0,Z0)-39)<6)||(Math.abs(X0)<(grass?13:43)&&Z0>0&&Z0<214)||Math.hypot(X0,Z0)<(grass?21:110)||(!D&&Math.abs(X0+49)<(grass?15:23)&&Z0<274&&Z0> -156)||(J&&Math.abs(X0+66)<(grass?3:12)&&Z0>110&&Z0<305)))continue;
    const air=Zw?clearing(b,d):0,pt=Zw&&grass?patch(b,d):0;
    if(Zw&&lm.blocked(spots,d,grass))continue;
    if(Zw&&grass&&rand()<.52*(1-air))continue; // dno gęstwiny: mniej trawy, więcej paproci i krzewów
    let k=rand()*4|0;if(J&&grass&&k===3&&(Zw?air<.35&&pt<.62:rand()<.45))k=x&1;
    const tree=!grass&&rand()<(J?.9:D?.23:.68),scale=(.74+rand()*.82)*(tree&&J?1.43:1);
    // Thin the extra wild layer by stable grid cell, never by frame.
    if(tree&&J&&!b.eco&&random(Math.imul(x,133681)^Math.imul(y,828553)^b.seed)()<.5+.5*air)continue;
    const tg=groups.treeMeshyB&&(k&1)?groups.treeMeshyB:groups.treeMeshy,detailed=tree&&tg&&dist<LODR.value.y+43&&placed(tg.name)<tg.instanceMatrix.count-6;
    // Smaller wild groves leave room for the actor, with colliders scaled to match.
    const treeScale=tree&&J&&!b.eco?scale*.81:scale;
    const spin=rand()*tau,L=LODR.value;
    if(!tree)add(grass?(k===3&&pt>.54?'bluet':'grass'+k):'stone'+k,X0,pos.y-.06,Z0,treeScale,spin);
    else{ // sąsiednie poziomy szczegółu stoją razem w pasie przejścia (dithering wg bieżącej odległości, bez skoku)
     if(detailed)add(tg.name,X0,pos.y-.85,Z0,treeScale,spin);
     if(L.z>L.y&&dist<L.w+43&&(dist>L.x-43||!detailed)){add('tree'+k,X0,pos.y-.85,Z0,treeScale,spin);add('leaves'+k,X0,pos.y-.85,Z0,treeScale,spin)}
     if(dist>L.z-43)add('treeFar'+k,X0,pos.y-.85,Z0,treeScale,spin)
    }
    if(Zw&&!grass&&dist<256)open.push(f,x,y,air);
    if(!grass&&J){
     if(dist<220)add('fern'+k,X0+5,pos.y-.24,Z0+2,.65+rand()*.78,rand()*tau);
     if(tree&&!detailed&&dist<280)add('fern'+k,X0,pos.y+scale*14,Z0,scale*1.38,rand()*tau)
    }
    if(grass&&!D&&site&&Math.abs(X0+49)<31&&rand()<.081)add('fern'+k,X0,pos.y,Z0,.49+rand()*.59,rand()*tau);
    if(tree&&dist<179)add('shade',X0+scale*1.6,pos.y+.093,Z0,scale*(D?5:9),rand()*tau);
    if(tree&&dist<204){const q=pos.applyMatrix4(frame);cols.push(q.x,q.y,q.z,treeScale*(detailed&&tg.userData.trunk||1.43),treeScale*18)}
   }
  }
  if(Zw){
   // poszycie: 2–5 sztuk na oczko siatki drzew, własny teren pod każdą
   const N=b.R/(J?22:27),span=22/b.R,e1=V(),e2=V();
   for(let o=0;o<open.length;o+=4){
    if(!(o&12))yield;
    const {ax,i,j,sign}=open[o],x=open[o+1],y=open[o+2],air=open[o+3],rnd=random(Math.imul(x,83492791)^Math.imul(y,297121507)^b.seed);rnd();
    const cnt=2+(rnd()*(air>.6?1.5:4)|0);
    for(let q=0;q<cnt;q++){
     d.setComponent(ax,sign).setComponent(i,(x+rnd())/N).setComponent(j,(y+rnd())/N).normalize();
     const u=rnd(),sc=rnd(),yaw=rnd()*tau,key=q*7+1,r=cellGround(false,sign,ax,x*8+key-20000,y,d);
     if(r<tide+1.4||q0<1&&rnd()>q0+.25||pos.copy(d).multiplyScalar(r).add(b.ctr).applyMatrix4(inv).distanceTo(origin)>220||lm.blocked(spots,d,true))continue;
     const kind=air>.6?(u<.55?'bush0':u<.8?'bush1':'fern1'):u<.34?'fern1':u<.62?'fern3':u<.8?'bush0':u<.87?'bush1':u<.95?'shroom':'log';
     add(kind,pos.x,pos.y-(kind==='log'?.5:.12),pos.z,kind==='log'?.85+sc*.5:kind==='shroom'?1.1+sc*1.3:kind[0]==='f'?.62+sc*.75:.75+sc*1.05,yaw)
    }
   }
   for(const c of spots){
    yield;pos.setFromMatrixPosition(c.frame);const w=pos.clone(),far=c.n.distanceTo(n)*b.R;pos.applyMatrix4(inv);
    if(c.kind==='ruin'&&far<1000){
     const yaw=yawIn(c.frame);add('ruin',pos.x,pos.y-.5,pos.z,1,yaw);add('rune',pos.x,pos.y-.5,pos.z,1,yaw);
     if(far<330){const h=c.h??=lm.heightIn(c.frame),at=(x,z,r,hh)=>{const p=V(x,h(x,z),z).applyMatrix4(c.frame);cols.push(p.x,p.y,p.z,r,hh)};for(let k=0;k<8;k++)at(22*Math.sin(k*tau/8),22*Math.cos(k*tau/8),2.2,14);at(0,0,3.9,14)}
    }else if(c.kind==='giant'&&far<1000&&!las){
     const g=c.which&&groups.treeMeshyB||groups.treeMeshy;if(!g)continue;
     add(g.name,pos.x,pos.y-2.4,pos.z,c.scale,yawIn(c.frame));if(far<330)cols.push(w.x,w.y,w.z,(g.userData.trunk||1.6)*c.scale*.92,c.scale*18);
     const rnd=random(hashKey(c.key));
     for(let k=0;k<14&&far<330;k++){const a=k*2.4+rnd(),r=c.scale*(3.4+rnd()*3.5),p=V(Math.sin(a)*r,0,Math.cos(a)*r),h=(c.h??=lm.heightIn(c.frame))(p.x,p.z);p.y=h;p.applyMatrix4(c.frame).applyMatrix4(inv);add(k%4===3?'shroom':k%2?'fern1':'fern3',p.x,p.y-.2,p.z,1+rnd()*.8,rnd()*tau)}
    }
   }
  }
  if(site&&fall){
   const rng=random(site.seed+675);
   for(let q=0;q<170;q++){
    if(!(q&7))yield;
    const f=(q+.5)/170,z=-107+240*f,[mid,width]=fall.cross(f);
    for(const side of [-1,1]){
     const x=mid+side*(width+rng()*2.2),sc=.48+rng()*.56;
     if(Math.abs(x)<20)continue;
     add('grass'+(q%3),x,height(x,z),z,sc,rng()*tau);
     if(q%13===0)add('stone'+(q%4),x,height(x,z)-.39,z,.36,rng()*tau)
    }
   }
  }
  if(!site&&J&&b.eco&&!las){for(let j=0;j<90;j+=2){if(!(j&7))yield;const a=j*2.39996,r=30+1.9*j,x=Math.cos(a)*r,z=Math.sin(a)*r,y=height(x,z);if(ground(b,V(x,b.R,z).transformDirection(frame))>tide+.9)add("palm",x,y-.35,z,1.1+.63*Math.sin(j),a)}}
  if(site&&J&&!las){
   const rnd=random(site.seed+839);
   for(let j=0;j<120;j++){
    if(!(j&7))yield;
    const side=j%2?1:-1,z=110+rnd()*245,rx=-59+side*(23+rnd()*72),x=(Math.abs(rx)<17&&z<240)?(rx<0?-19:19):rx,y=height(x,z);
    if(Math.hypot(x-origin.x,z-origin.z)>265)continue;
    add('fern'+(j%4),x,y-.25,z,.87+rnd()*1.1,rnd()*tau);
    if(j%3===0){
     const sc=1.18+rnd()*.55;
     add('palm',x,y-.25,z,sc,rnd()*tau);
     rnd(); // preserve the seeded layout after switching to integrated palm fronds
     const q=V(x,y,z).applyMatrix4(frame);cols.push(q.x,q.y,q.z,sc*1.1,sc*18)
    }
   }
  }
  // opuszczona osada zarasta: paprocie i trawa na trakcie i placu
  if(site&&vill?.st===ABANDONED){const r=random(site.seed+51);for(let i=0;i<150;i++){if(!(i&7))yield;const a=r()*tau,q=8+34*r(),x=i%2?(r()-.5)*24:q*Math.sin(a),z=i%2?24+r()*118:q*Math.cos(a),s=r();if(x<-33)continue;add(i%5===0&&!D?'fern'+(i%4):'grass'+(i%3),x,height(x,z)-.05,z,i%5?1.1+s*.9:.6+s*.6,s*tau)}}
  if(far){farAt.copy(n);root.userData.farRev=farRev}
  return {n,cols,wipe,rev,ver}
 }
 // zamiana: bufor zapasowy staje się rysowanym (na kartę idzie tylko zajęta część)
 function commit(r){
  for(const k of r.wipe){const l=into.get('~'+k);if(l)niewidoczne.set(k,l);else niewidoczne.delete(k);const o=groups[k],q=into.get(k),m=o.instanceMatrix;m.clearUpdateRanges();
   if(!q||!q.n){o.count=0;if(o.children.length)m.needsUpdate=true;continue}
   SPARE.set(k,m.array);m.array=q.a;o.count=q.n;m.addUpdateRange(0,q.n*16);m.needsUpdate=true}
  planted=r.ver;if(las)r.cols=las.bezKol(r.cols);leafCols=r.cols.slice(colliders.length);root.userData.pits=r.rev;b.col=baseCols.concat(r.cols);refresh=1;last.copy(r.n)
 }
 // ms: ile czasu wolno zużyć w tej klatce (Infinity = od razu do końca); part: jaka część pracy ma być za nami niezależnie od zegara.
 // Sam zegar nie wystarcza: na wolnym komputerze bohater dochodził do krawędzi zasięgu przed końcem i rośliny wyskakiwały.
 function scatter(n,ms,part=0){
  if(!job){into=new Map();if(las)las.cut.length=0;job={it:scatterSteps(n.clone()),into,at:n.clone(),rev:pitKey(),ver:gfx.ver,klatek:0,krok:0,ms:0}}
  into=job.into;job.klatek++;const t0=performance.now(),goal=part>=1?Infinity:part*stats.kroki;let r;
  try{do{r=job.it.next();job.krok++}while(!r.done&&(job.krok<goal||performance.now()-t0<ms));job.ms+=performance.now()-t0;if(r.done){stats.klatek=job.klatek;stats.kroki=job.krok;stats.koszt=job.ms;commit(r.value);job=null;stats.razy++}}finally{into=null}
  const dt=performance.now()-t0;if(dt>stats.maxMs)stats.maxMs=+dt.toFixed(1);return !job
 }
 const stats={razy:0,klatek:0,maxMs:0,naraz:0,kroki:0,koszt:0};let start=26;const EDGE=39; // EDGE: od tylu j. od środka układu rośliny z jego brzegu mogłyby być widoczne
 const _yf=new T.Matrix4(),_yv=V();
 function yawIn(f){_yv.set(0,0,1).transformDirection(_yf.multiplyMatrices(inv,f));return Math.atan2(_yv.x,_yv.z)}
 const used=new Set(),live=new Set();
 const kin=ROSTER[b.n]||ROSTER[['','NEMEA','SARGA','VELIN'][visual.eco]]||{};
 // model z Meshy dla postaci: mieszkancy wedlug klimatu, straznik, moby (na przemian), zwierzeta
 function castKind(o){
  if(o.person)return o===chief||o.guard?'npc_guard':F.cast.key(['npc_nemea','npc_sarga','npc_velin'][(visual.eco||1)-1]||'npc_nemea',[0,1,2,0,1][o.id%5]); // sylwetki: zwykly, tragarz, starszyzna
  if(!o.raid){const k=kin[o.hostile?'wild':'herd'];if(k&&F.cast.lib[k]){o.land=b.n;return k}} // własne gatunki świata (motion/species.js); bez nich dotychczasowe moby i zwierzęta
  if(o.hostile)return brute(o)?'mob_brute':'mob_raider'; // najazd: brutale z przodu i na końcu, między nimi zbiry
  return F.cast.key('animal_grazer',o.id===0?2:o.id>5&&o.id%4===2?1:0) // stado: jeden przywodca, trzy mlode, reszta dorosla
 }
 let again=false,planted=gfx.ver; // planted: wersja ustawień grafiki, z którą stoją rośliny; po zmianie w panelu nowy układ od razu
 const last=V(),actorKeys=[...limbs,...joints,'body0','body1','body2','arm','leg','beast0','beast1','shadow','gem'];
 // Trafienie: wrogowie i zwierzeta (nie mieszkancy). Kierunek ciosu liczony od bohatera, zeby mob tuz przy nim tez obrywal.
 // seen: zbior juz trafionych (fala ciecia trafia wiele celow, kazdy raz).
 // Cios w jeden cel: najpierw najeźdźca, potem drapieżnik, na końcu zwierzę, a wśród równych najbliższy (dawniej pierwszy z listy:
 // cios w bestię przed bohaterem potrafił trafić pasącą się sztukę 50 j. dalej). Obrażenia i zasięg bez zmian.
 // opt: {type,id} = dmg w punktach broni; bez opt dmg w HP (moce specjalne). Obie drogi przechodzą przez F.damage.
 function hit(p,r,dmg=1,dir=null,seen=null,opt=null){
  let any=false,one=null,rank=Infinity;
  const reach=o=>{
   if(!root.visible||o.person||o.hp<=0||!o.world||seen?.has(o)||o.world.distanceTo(p)>r+6)return false;
   if(dir){const w=o.world.clone().sub(H.pos);if(w.length()>8&&w.normalize().dot(dir)<.12)return false}
   return true};
  if(!seen)for(const o of people)if(reach(o)){const q=(o.raid?0:o.hostile?1e4:2e4)+o.world.distanceTo(p);if(q<rank){rank=q;one=o}}
  for(const o of seen?people:one?[one]:[]){
   if(seen&&!reach(o))continue;
   seen?.add(o);F.damage.apply(o,{amount:dmg,hp:!opt,type:opt?.type||'wave',id:opt?.id||0,dir});any=true;if(!seen)return true
  }
  return any
 }
 // trafienie konkretnego celu (dmg w HP); woła je wyłącznie F.damage
 function strike(o,dmg,dir=null){
   const h0=o.hp;o.hp-=dmg;F.combat?.mobHit(o,dmg,h0);F.deaths?.stagger(o,Math.min(h0,dmg),dir,inv);o.scare=4;if(o.pack)herd.alarm(o,H.pos.clone().applyMatrix4(inv).x,H.pos.clone().applyMatrix4(inv).z,3);G.burst(o.world,5,21,.23,1.3,0xff8844);
   if(o.hp<=0){if(!o.raid){(site||wild).defeated.add(o.id);if(o.hostile)F.res+=6}G.AU?.at?G.AU.at(o.world,()=>G.SFX.hit(),90):G.SFX.hit?.()}
 }
 function update(dt,n,day,use,alt){
  clock.value=S.t;
  const s=b.sites?.reduce((a,x)=>x.axis.distanceToSquared(n)<a.axis.distanceToSquared(n)?x:a);
  const distance=s?n.distanceTo(s.axis)*b.R:Infinity,here=distance<590?s:null;
  root.visible=alt<1880;grow.value=1-T.MathUtils.smoothstep(alt,1150,1860); // las wyrasta przy zniżaniu, zamiast pojawić się w jednej klatce
  const toward=(s?.axis||n).clone().sub(n);
  const bearing=Math.atan2(-toward.dot(G.right),toward.dot(G.fwd));
  const hint=!s?'Dzika kraina': 'Osada  '+['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(bearing*4/Math.PI)+8)%8]+' '+Math.round(Math.acos(Math.min(1,n.dot(s.axis)))*b.R)+' m';
  // PERF2: grupy drzew Meshy tworzone już przy budowie strefy (wysoko nad planetą), a nie w klatce, w której strefa staje się
  // widoczna: ich programy kompiluje prekompilacja strefy (frontier.js warm) z kilkusekundowym wyprzedzeniem
  plantForest();postawDomy();
  if(!las&&!groups.treeMeshy&&(PERF2||root.visible)){
   // drzewa z Meshy wedlug klimatu (dzungla: dwa gatunki na przemian); bez nich stare drzewo vista na dzungli
   const tr=F.cast?.trees,names=treeNames(visual),got=names.map(n=>tr?.[n]);
   if(got.every(Boolean)){got.forEach((a,i)=>{const nm=i?'treeMeshyB':'treeMeshy';groups[nm]=detailedTree(a,H,260,nm,{walker,lodR:LODR});if(visual.eco===3)snowy(groups[nm].material);thin(groups[nm].material,1,visual.eco===3?'both':'leaf');root.add(groups[nm])});job=null;again=true;LODR.value.set(...(J?[226,256,226,256]:b.eco?[130,154,186,216]:[130,154,186,216]))}
   else if(J&&F.vistaTree?.map&&(!F.cast||F.cast.ready)){groups.treeMeshy=detailedTree(F.vistaTree,H,180,'treeMeshy',{walker,lodR:LODR});LODR.value.set(130,154,186,216);root.add(groups.treeMeshy);job=null;again=true}
  }
  // Skok na planetę (J, K): osada celu jest znana, więc powstaje raz, jeszcze wysoko i niewidoczna, a nie dwa razy w klatkach nad ziemią
  // (najpierw dzicz pod torem lotu, potem osada). W tym samym czasie po trochu rosną rośliny wokół miejsca, nad którym leci bohater.
  const trip=F.life?.trip,goal=trip?.b===b&&b.sites?b.sites[trip.j]:here;
  if(!root.visible){b.col=baseCols;refresh=0;
   if(goal!==here&&alt<6500&&goal!==site){rebuild(goal,goal.axis);b.col=baseCols}
   return hint}
  if(!center||goal!==site||(!site&&n.distanceTo(center)*b.R>215))rebuild(goal,n);
  flags?.(site,S.t,F.dominion);
  {const rev=pitKey(),off=last.distanceTo(n)*b.R,skok=was.distanceTo(n)*b.R;was.copy(n);
   if(root.userData.pits!==rev&&rev!==pitVersion)sink();
   if(root.userData.pits!==rev||root.userData.gfx!==gfx.ver)again=true;
   if(job&&(job.rev!==rev||job.ver!==gfx.ver||skok>60))job=null;
   // bez roślin na ziemi (nowe miejsce) nie ma czego pokazywać: nisko od razu do końca, przy zniżaniu las i tak dopiero wyrasta (grow)
   if(!refresh){const ms=alt>1250?6:Infinity;if(ms===Infinity)stats.naraz++;if(scatter(n,ms))root.userData.gfx=gfx.ver}
   // start tym wcześniej, im szybciej idzie bohater i im wolniejszy komputer (koszt poprzedniego układu / 3 ms na klatkę); przelot > 6 j. na klatkę: zegar
   else if(job||again||off>T.MathUtils.clamp(EDGE-stats.koszt/3*skok,10,26)){const nowy=!job;if(nowy){again=false;root.userData.gfx=gfx.ver;start=Math.min(off,EDGE-2);if(las&&off>60){leafCols=[];las.cols(leafCols,H.pos.clone().applyMatrix4(inv),rev);b.col=baseCols.concat(colliders,leafCols)}} // przeniesienie: pnie stoją od razu, więc kolizje też

    // poprzedni układ wystarcza do ok. 42 j. od swojego środka; im bliżej tej granicy, tym większy przydział. Przeniesienie bohatera: 14 ms na klatkę
    scatter(n,planted!==gfx.ver?Infinity:off>120?14:off>42?9:off>34?6:nowy?1:2.5,skok>6||off>120?0:T.MathUtils.clamp((off+skok-start)/(EDGE-start),0,1))}
  }
  light.value.setRGB(.116+.98*day,.18+.89*day,.32+.61*day);
  for(const o of Object.values(groups)){
   if(o.userData.glow)o.material.color.setScalar(o.name==='lights'&&vill?vill.windows(b.hour??12,day):1.37+1.6*(1-day));else o.material.color.copy(light.value)
  }
  if(las){las.light.copy(light.value);las.update(dt,S.t,day,n,alt,grow.value,pitKey())}
  miejsca?.update(light.value,S.t,day);swit?.update(S.t,G.camera.position.clone().applyMatrix4(inv),day,F.weather?.on(b));
  mgla?.update(S.t,n,n.dot(G.sunDir),day,alt,F.weather?.on(b));
  vill?.scene(S.t,dt,day,b.hour??12);
  for(const k of actorKeys)groups[k].count=0;groups.flame.count=site&&!vill?.dark?8:0;
  const local=H.pos.clone().applyMatrix4(inv),t=S.t;walker.value.copy(local);used.clear();climate(t,local,day,alt);{const w=F.weather?.on(b);gale.value=w?1+.95*(w.wind-.7):1;RIVER.sun.value=w?Math.max(0,1-Math.max(w.cloud,w.fog)*1.15):1}if(vale?.now){vale.update(dt,t,H.pos,day,n.dot(G.sunDir),F.landed===b);ambience.update(t,day,vale.local,vale.water,raid,alt,vale.now.frame)}else ambience.update(t,day,local,fall,raid,alt,frame);let warn=false;
  // wąż wodny: strumień osady NEMEI albo strumień z wodospadem ZIELONEJ
  F.cast?.serpent?.update(dt,!J?null:vale?.now?{parent:vale.grp,key:b.n+vale.now.key,land:b.n,height:vale.height,cross:vale.water.cross,sip:F.react?.sip}:fall&&site?{parent:root,key:b.n+site.id,land:b.n,height,cross:fall.cross,sip:F.react?.sip}:null,vale?.now?vale.local:local,T.MathUtils.clamp(1-day*1.6,0,1),F.landed===b);
  F.cast?.debris(false);const night=day<.3;frameNo++;vill?.tick(dt,b.hour??(day*12),people,local,F.landed===b);if(vill&&root.userData.osada!==vill.st){root.userData.osada=vill.st;job=null;again=true}herd.tick(dt,t,night,F.weather?.on(b),F.weather?.strikes,F.landed===b?local:null);rzad?.update(dt,t,night,F.weather?.on(b),people,F.landed===b?local:null);foes.begin(dt,people,local);
  // drapieżnik na placu: alarm całej osady (kontrola co 0,5 s)
  if(site&&(watchT-=dt)<=0){watchT=.5;if(people.some(q=>q.hostile&&!q.raid&&q.hp>0&&Math.hypot(q.x,q.z)<62))F.osady?.threat(site,6)}
  for(const o of people){
   if(o.hp<=0&&!(o.down>0)){if(F.deaths?.corpse(o,dt,root,height)){used.add(o.rig);live.add(o.rig);add('shadow',o.x,height(o.x,o.z)+.12,o.z,3.64*o.sc)}continue} // ciało zostaje na ziemi (motion/deaths.js)
   const h=o.home,dx=local.x-o.x,dz=local.z-o.z,L=Math.hypot(dx,dz),close=L<83&&F.landed===b;
   if(o.down>0){ // upolowane zwierzę
    const q=herd.fallen(o,dt,L);if(!q)o.hp=3;
    else{if(q===1&&F.cast&&o.rig){used.add(o.rig);live.add(o.rig);F.cast.drive(o.rig,root,o.x,height(o.x,o.z),o.z,o.yaw,o.sc,0,dt,0,'down')}continue}
   }
   // dalsze postacie co trzecią klatkę z zaległym krokiem (te same decyzje, tańsza symulacja)
   o.acc=(o.acc||0)+dt;
   if(L>105&&o.rig&&!o.raid&&o.world&&!o.inside&&!o.away&&(frameNo+o.id)%3){used.add(o.rig);live.add(o.rig);add('shadow',o.x,o.gy+.12,o.z,o.person?2.54:3.64*o.sc);if(o.person&&o.carry)vill?.props(o,o.gy,day,t);continue}
   const sd=o.acc;o.acc=0;
   let tx=h.x*(o.person?.53:1)+Math.sin(t*.21+o.phase)*17,tz=h.z*(o.person?.53:1)+Math.cos(t*.17+o.phase)*14,speed=o.person?5:7;
   if(o.person&&vill&&o!==chief){
    o.face=null;o.torch=false;const near=people.find(q=>q.hostile&&q.hp>0&&Math.hypot(q.x-o.x,q.z-o.z)<34);
    if(near&&!(o.fear>0)&&!o.inside&&!o.guard){o.fear=1.4;o.fx=near.x;o.fz=near.z}
    const p=vill.think(o,t,sd,people,local,L,day);tx=p[0];tz=p[1];speed=p[2]
   }else if(!o.person&&!o.raid){const p=o.rzad?rzad.think(o,t,sd):herd.think(o,t,sd,night);tx=p[0];tz=p[1];speed=p[2];if(o.pose&&!o.hostile&&L<54&&F.landed===b)o.pose='look'} // czujność: przestaje się paść i patrzy na bohatera, zanim ucieknie
   if(o.osada){const p=F.miejsca.krok(o,t,sd,people);tx=p[0];tz=p[1];speed=p[2]}
   if(o.raid){tx=0;tz=21;speed=8.5}
   if(o===chief){tx=0;tz=21;o.activity=raid?'alarm':'watch'}
   if(o.scare>0)o.scare-=sd;
   const act=o.hostile&&!o.person?foes.step(o,sd,L,close):null; // drapieżnik i najeźdźca wobec bohatera: motion/foe-mind.js
   if(act){tx=act.x;tz=act.z;speed=act.v;if(o.warn>0)warn=true}
   else if(!o.person&&!o.hostile&&(close&&L<37||o.scare>0)){tx=o.x-dx;tz=o.z-dz;speed=29}
   else o.warn=0;
   if(o.stun>0){F.deaths.reel(o,sd);speed=0}
   else if(speed<9&&!o.hostile&&o!==chief)speed*=.93+(o.id*.618%1)*.14; // każdy chodzi własnym tempem
   const len=Math.hypot(tx-o.x,tz-o.z);let yaw=Math.atan2(tx-o.x,tz-o.z);if(o.det>0){o.det-=sd;if(!act||act.steer)yaw+=(o.arc||1.3)*o.side}const ds=Math.min(speed*sd,len);
   const angle=act?act.yaw:o===chief&&L<48?Math.atan2(dx,dz):ds<.01&&o.face!=null?o.face:len>.25&&speed>0?yaw:o.yaw;
   o.yaw+=Math.atan2(Math.sin(angle-o.yaw),Math.cos(angle-o.yaw))*(1-Math.exp(-7*sd));
   const strideSpeed=act?1:Math.max(0,Math.cos(yaw-o.yaw)),way=act?yaw:o.yaw; // w walce krok w dowolną stronę, przodem do bohatera
   const travel=ds*strideSpeed;
   const x=o.x+Math.sin(way)*travel,z=o.z+Math.cos(way)*travel;
   const look=Math.atan2(dx,dz)-o.yaw;
   o.gaze=T.MathUtils.damp(o.gaze||0,L<(o.person||o.hostile?32:60)?T.MathUtils.clamp(Math.atan2(Math.sin(look),Math.cos(look)),-.62,.62):0,8,sd);
   const flee=o.person&&o.fear>0,wall=obstacle(x,z),blocked=wall>0&&!(flee&&wall<obstacle(o.x,o.z)); // uciekający, który stoi już przy samej ścianie, może z niej wyjść
   if(!blocked){o.x=x;o.z=z;o.walk+=travel*(o.person?Math.PI/(2.42*o.sc):Math.PI/(2.48*o.sc))}
   else if(ds>0&&flee){ // ucieczka: najbliższy wolny kierunek (sprawdzony na 0,5, 2, 5 i 9 j.) zamiast dreptania przy ścianie
    if(!(o.det>0)||Math.cos(yaw-o.yaw)>.9){const base=Math.atan2(tx-o.x,tz-o.z),s0=o.id&1?1:-1;
     let best=Infinity,turn=0;for(const a of ESCAPE){const g=base+a*s0;let c=0;for(const r of ESCAPE_AT)c+=obstacle(o.x+Math.sin(g)*r,o.z+Math.cos(g)*r);if(c<best){best=c;turn=a*s0;if(!c)break}}
     o.arc=Math.abs(turn);o.side=Math.sign(turn);o.det=.6}
   }else if(ds>0){if(act)o.mind.wall=true;if(o.det>0){if(o.hostile)o.arc=Math.min(2.5,(o.arc||1.3)+4*sd)}else{o.stuck=(o.stuck|0)+1;o.side=o.stuck&(o.hostile?2:1)?(o.hostile?-1:1):o.hostile?1:-1;o.det=act?.4:.7+.5*(o.stuck%3);o.arc=1.3}} // obejście bokiem; gdy dalej napiera na przeszkodę (płot, ściana), drapieżnik odchodzi szerszym łukiem (mieszkańcy: trasy bez zmian)
   if(o.person&&(o.inside||o.away)){o.world=(o.world||V()).set(o.x,height(o.x,o.z)+4,o.z).applyMatrix4(frame);continue}
   const gy=o.gy=grunt(o.x,o.z),sc=o.sc,y=gy+(act&&o.hop||0);
   o.world=V(o.x,y+4,o.z).applyMatrix4(frame);
   if(o.sip&&o.pose==='graze'&&L<110&&(o.drip=(o.drip||0)-sd)<=0){o.drip=.32+.3*Math.random();const u=V(o.x+Math.sin(o.yaw)*4.4*sc,y+.5,o.z+Math.cos(o.yaw)*4.4*sc).applyMatrix4(frame);F.react?.sip?.(u)}
   const put=(name,a,h,z,rx=0,rz=0,turn=0)=>add(name,o.x+sc*(a*Math.cos(o.yaw)+z*Math.sin(o.yaw)),y+h*sc,o.z+sc*(z*Math.cos(o.yaw)-a*Math.sin(o.yaw)),sc,o.yaw+turn,rx,rz);
   const kind=F.cast&&castKind(o),inst=kind&&(o.rig?.key===kind?o.rig:(F.cast.give(o.rig),o.rig=F.cast.take(kind)));
   if(inst){
    // warstwa życia (motion/cast.js): daleko tylko klip; strażnik osady stoi nieruchomo, dopóki nikt do niego nie podejdzie
    o.far=L>90;o.quiet=o===chief&&L>=26;
    if(!o.person&&inst.act.idle&&L<70){const c=1.7*sc,u=Math.sin(o.yaw)*c,v=Math.cos(o.yaw)*c;o.slope=T.MathUtils.clamp(Math.atan2(height(o.x+u,o.z+v)-height(o.x-u,o.z-v),2*c),-.5,.5)}else o.slope=0;
    inst.owner=o;if(inst.own)inst.gnd=height;used.add(inst);live.add(inst);const sp=blocked?0:travel/Math.max(sd,1e-4),gait=Math.min(1,sp/6);
    // zwierze bez szkieletu: podskok i kolysanie w rytmie kroku
    const bob=inst.act.walk?0:Math.abs(Math.sin(o.walk))*.55*gait,tilt=o.stun>0&&!(o.rx&&inst.act.stand)?-(inst.act.walk?.2:.34)*Math.min(1,o.stun*5):inst.act.walk?0:.05*Math.sin(2*o.walk)*gait;
    F.cast.drive(inst,root,o.x,y+bob,o.z,o.yaw,sc,sp,sd,tilt,o.warn||o.scare>0?null:o===chief&&L<20&&F.stage?.gesture||o.pose);if(o.person)vill?.props(o,y,day,t)
   }
   else if(o.person)pose(o,put,t,sd,travel>.001&&!blocked,o===chief&&L<34);
   else{
    const c=Math.cos(o.yaw),s=Math.sin(o.yaw);
    const floor=(x,z)=>(grunt(o.x+sc*(x*c+z*s),o.z+sc*(z*c-x*s))-y)/sc;
    stride(o,put,t,sd,blocked?0:travel,floor)
   }
   add('shadow',o.x,gy+.12,o.z,o.person?2.54:3.64*sc*(o.rig?.vs||1));
   if(o.warn)glint(o.x,y+9.4*sc,o.z,Math.max(0,1-o.warn/(o.wind||.74)));
  }
  // egzemplarze, ktorych nikt nie uzyl w tej klatce (zabici, po przebudowie, po obronie), wracaja do puli
  for(const i of live)if(!used.has(i)){live.delete(i);if(i.owner?.rig===i)i.owner.rig=null;F.cast.give(i)}
  groups.sails.count=groups.wing.count=0;
  if(site&&D)add('sails',0,height(0,-121)+36,-110,1,0,0,t*.53);
  const warning=sky.update(site||wild,dt,day);
  groups.sails.instanceMatrix.needsUpdate=true;
  if(fall){
   const f=stream(H.pos);
   if(f&&Math.random()<dt*28)G.emit(...H.pos.toArray(),...site.axis.clone().multiplyScalar(5).toArray(),.42,.8,0xb4ffff);
   if(Math.random()<dt*36){const p=V(-49+Math.sin(t*41)*6,height(-49,-104)+1,-104).applyMatrix4(frame);G.emit(...p.toArray(),...site.axis.clone().multiplyScalar(9).toArray(),.66,1.1,0xb4ffff)}
  }
  atmo?.update(dt,t,local,day,light.value,!!site&&F.landed===b,b.sun?n.dot(b.sun):day);
  let text=hint;
  const wet=stream(H.pos);
  if(site&&F.landed===b){
   const count=site.taken.toString(2).split('1').length-1,near=chief.world.distanceTo(H.pos)<19;
   text=['','Przystań Korzeni','Studnie Ochry','Port Mgieł'][b.eco]+'  ·  '+(site.id+1)+(vill.st!==CALM?'  ·  '+vill.state+(vill.st===5?' '+Math.round(100*(1-vill.rec.dmg))+'%':''):'');
   if(site.safe&&near&&!S.over&&S.hp>0)S.hp=Math.min(100,S.hp+dt*5);
   text+='\n'+(site.safe?'Sojusz · leczenie przy strażniku':site.occupied?'Okupacja · odbij osadę':F.dominion.target===site?'Alarm · broń osady':'Niezależna');
   if(use&&near){
    if(!site.quest){site.quest=1;G.msg('Strażnik osady','Odszukaj trzy turkusowe nasiona i wróć do mnie')}
    else if(count===3&&site.quest===1){site.quest=2;F.res+=55;F.save();S.hp=Math.min(100,S.hp+30);G.SFX.win?.();G.msg('Osada wdzięczna','+55 materii   ·   +30 zdrowia')}
   }
   let dest=chief.world.clone().applyMatrix4(inv),best=Infinity;
   if(site.quest===1)tokens.forEach((v,i)=>{
    if(site.taken&(1<<i))return;
    const d=v.distanceTo(local);
    if(d<9){site.taken|=1<<i;F.save();G.SFX.seal?.();return}
    if(d<best){best=d;dest=v}
    add('gem',v.x,v.y+Math.sin(3*t+i),v.z,1.5,t);
   });
   const vec=dest.clone().applyMatrix4(frame).sub(H.pos),a=Math.atan2(-vec.dot(G.right),vec.dot(G.fwd));
   const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(a*4/Math.PI)+8)%8];
   const dist=arrow+' '+Math.round(vec.length())+' m';
   text+='\n'+(site.quest===2?'Szlak odnowiony':site.quest&&count<3?'Nasiona '+count+'/3   '+dist:near?'T  ·  Porozmawiaj':'Strażnik   '+dist)
  }
  if(raid){
   const live=people.filter(o=>o.raid&&o.hp>0);
   raid.time-=dt;
   // Słoneczna Kopuła nad strażnikiem zatrzymuje ciosy; każdy napastnik kosztuje energię pierścienia
   {const foes=live.filter(o=>!(o.stun>0)&&Math.hypot(o.x,o.z-21)<12).length;if(foes&&chief?.world&&F.aureola?.covers(chief.world))F.aureola.tax(foes*3*dt);else raid.breach+=dt*foes}
   text+='\nObrona · '+live.length+'/'+raid.total+'   '+Math.ceil(raid.time)+' s   Strażnik '+Math.max(0,Math.ceil(100-raid.breach*10))+'%';
   const failed=raid.breach>=10||raid.time<=0||S.over||F.landed!==b||F.life.trip||Math.hypot(local.x,local.z)>205;
   if(failed||live.length===0){
    people=people.filter(o=>!o.raid||F.deaths?.lying(o));raid=null;
    F.dominion.finish(site,!failed);
    if(failed&&!S.over&&!F.life.trip)G.msg('Obrona przerwana','Wróć do strażnika, żeby spróbować ponownie')
   }
  }else if(site&&b.eco&&F.landed===b&&chief?.world?.distanceTo(H.pos)<19)text+=site.safe?'\nOsada ocalona':'';
  if(wet)text+='\nBród  ·  prąd wody';
  if(warning)text+='\n'+warning;
  if(warn)text+='\n⚠  Atak! Odskocz';
  for(let i=glints.n;i<glints.length;i++)glints[i].visible=false;glints.n=0;
  for(const k of [...actorKeys,'flame'])groups[k].instanceMatrix.needsUpdate=true;
  // pusta grupa nie kosztuje: three.js ustawia program i uniformy także dla 0 egzemplarzy, w obrazie i w mapie cienia
  for(const k in groups){const o=groups[k];o.visible=o.count>0||o.children.length>0}
  return text
 }
 function stream(pos){
  if(F.miejsca&&root.visible&&F.landed===b&&F.ja<=.55){const w=F.miejsca.woda(b,kp.subVectors(pos,b.ctr).normalize());if(w&&pos.distanceTo(b.ctr)-w<1.2)return V()} // płytkie jezioro miejsca: brodzenie bez nurtu
  if(vale?.now&&root.visible&&F.landed===b&&F.ja<=.55)return vale.flow(pos);
  if(!fall||!site||!root.visible||F.landed!==b||F.ja>.55)return;
  const q=pos.clone().applyMatrix4(inv),v=fall.flow(q);
  if(!v||root.userData.most?.(q.x,q.z)!=null)return;
  const len=v.length();return v.transformDirection(frame).multiplyScalar(len)
 }
 // punkt w strumieniu (osady NEMEI i VELIN albo wodospadu ZIELONEJ): zwierzę nie zatrzymuje się w nurcie
 const kp=V();
 function koryto(x,z,r){let w=fall;if(vale?.now){kp.set(x,height(x,z),z).applyMatrix4(frame).applyMatrix4(vale.inv);x=kp.x;z=kp.z;w=vale.water}if(!w?.cross||z<-107||z>133)return false;const [mid,p]=w.cross((z+107)/240);return Math.abs(x-mid)<p+r}
 // liczba wysokich roślin i kamieni zachodzących na koło (x,z,r): zwierzęta nie stają w kępach, płaszczki w nich nie siadają.
 // Siatka z pozycji narysowanych roślin, budowana raz po każdym rozstawieniu; las NEMEI i ZIELONEJ liczy sam (forest.js)
 let siatka=null,siatkaV=-1;const OKO=10,klucz=(x,z)=>Math.floor(x/OKO)*4096+Math.floor(z/OKO);
 function kepa(x,z,r){
  if(siatkaV!==stats.razy){siatkaV=stats.razy;siatka=new Map();for(const n in groups){if(!/^(fern|bush|palm|stone|log|shroom|ruin|leaves|bluet)/.test(n))continue; // bez 'tuft': to obraz z daleka (poniżej 92 j. znika), a jego zasięg zależy od ustawień
   const g=groups[n],cale=g.userData.all?.(),a=cale?cale.a:g.instanceMatrix?.array,ile=cale?cale.n:g.count;const nie=niewidoczne.get(n);if((!a||!ile)&&!nie)continue; // all(): wszystkie egzemplarze, nie tylko bliski poziom szczegółu (ten zależy od kamery i ustawień grafiki)
   g.geometry.boundingBox||g.geometry.computeBoundingBox();const B=g.geometry.boundingBox,w=Math.max(B.max.x-B.min.x,B.max.z-B.min.z)/2;
   for(let i=0;i<ile;i++){const o=i*16,s=Math.hypot(a[o+4],a[o+5],a[o+6]);if(B.max.y*s<1.7)continue;const k=klucz(a[o+12],a[o+14]);let l=siatka.get(k);if(!l)siatka.set(k,l=[]);l.push(a[o+12],a[o+14],Math.min(6,w*s*.7))}
   if(nie)for(let i=0;i<nie.length;i+=4){const s=nie[i+3];if(B.max.y*s<1.7)continue;const k=klucz(nie[i],nie[i+2]);let l=siatka.get(k);if(!l)siatka.set(k,l=[]);l.push(nie[i],nie[i+2],Math.min(6,w*s*.7))}}}
  let n=las?las.gaszcz(x,z,r,1.7):0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=siatka.get(klucz(x+i*OKO,z+j*OKO));if(l)for(let k=0;k<l.length;k+=3)if(Math.hypot(l[k]-x,l[k+1]-z)<r+l[k+2])n++}
  return n}
 // głębokość w przeszkodzie lub wodzie (0 = wolne)
 function obstacle(x,z){const p=V(x,0,z).applyMatrix4(frame);let deep=0;
  for(let k=0;k<colliders.length;k+=5){const r=colliders[k+3]+2,q=(p.x-colliders[k])**2+(p.y-colliders[k+1])**2+(p.z-colliders[k+2])**2;if(q<r*r)deep=Math.max(deep,r-Math.sqrt(q))}
  if(b.dolina)deep=Math.max(deep,F.vales.deep(p));
  return deep||(!site&&ground(b,V(x,b.R,z).transformDirection(frame))<tide+.6?1:0)}
 // silny atak w pobliżu (fala, lądowanie, wybuch): panika ludzi i stad
 function scare(p,r,strong){if(!root.visible)return;F.cast?.serpent?.scare(p,r);const q=p.clone().applyMatrix4(inv);if(vill?.scare)vill.scare(p,r,people,strong);else for(const o of people)if(o.hp>0&&(!o.hostile||strong)&&Math.hypot(o.x-q.x,o.z-q.z)<r){o.fear=4;o.fx=q.x;o.fz=q.z}}
 // F.forest (frontier.js): las dla modułu łamania
 const forestApi={fell(p,rad,n){const out=las.fell(p,rad,n);if(out.length){b.col=las.bezKol(b.col);leafCols=las.bezKol(leafCols)}return out},gone:GONE,rodzaje:()=>las.rodzaje(),fallMaterial:g=>las.fallMaterial(g),restore(){las.restore();job=null;again=true},scinka:()=>las.scinka(),cofnij(s){if(las.cofnij(s)){job=null;again=true}}};
 return {get las(){return las},get miejsca(){return miejsca},zorza:swit,cave:p=>F.miejsca?.cave(p)||0,mgla:()=>mgla,get forest(){return las&&root.visible?forestApi:null},update,hit,strike,foes,sky,scare,vill,herd,rzad,get breach(){return raid?.breach||0},get raid(){return raid},stream,defend,atmo,vale,lm,kepa,koryto,clearing:d=>Zw?clearing(b,d):0,get rozstawianie(){return {...stats,trwa:!!job}},LODR,FAR,fadeOf,groups,get people(){return people},get site(){return site},get tokens(){return tokens},frame,root,dispose(){
  if(raid)F.dominion.finish(site,false);
  for(const s of glints)s.material.dispose();grove.tex.dispose();las?.dispose();miejsca?.dispose();swit?.dispose();mgla?.dispose();ambience.dispose();vale?.dispose();if(parts)for(const g of Object.values(parts))g.dispose();sky.dispose();if(J)F.cast?.serpent?.off();F.cast?.debris(true);b.col=baseCols;b.podest=null;root.removeFromParent();for(const i of live){if(i.owner?.rig===i)i.owner.rig=null;F.cast.give(i)}live.clear();const old=[];for(const o of [...root.children]){if(!o.geometry)continue;o.geometry.dispose();old.push(...[].concat(o.material));o.dispose?.();if(/^treeMeshy/.test(o.name))for(const k of o.children)if(k.geometry){k.geometry.dispose();k.dispose?.()}}
  // PERF2: dzieci LOD drzew Meshy (sight.js detailedTree: własne kopie geometrii, ten sam materiał) też zwalniane – wcześniej zostawały
  // materiały zwalniane po tym zadaniu: nowa strefa (frontier: dispose -> habitat -> warm) przejmuje te same programy shaderów zamiast kompilować je od nowa
  setTimeout(()=>{for(const m of old)m.dispose()},0)
 }}
 function waterfall(add,solid,height,b){
  const x=-49,z=-129,y=height(x,z);
  add('cliff',x,y,z);
  solid(x,y,z,24,39);for(const d of [-19,19])solid(x+d,y,z-4,12,31);
  const water=channel(),m=water.mesh(height,y,clock,light,walker,b.sun);root.add(m);root.userData.river=m;
  return water
 }
}
