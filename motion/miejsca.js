// MIEJSCA: stałe, odkrywalne bryły planet (groty, zamarznięte wodospady, szkielety, łuki...). Położenia znalazło tools/qa/miejsca-szukaj.cjs
// (równo na całej podstawie, sucho, z dala od dolin i siebie nawzajem); są stałe, więc nie zależą od drogi bohatera ani zapisu gry.
// Kształt, koła kolizji, wierzch i strop pochodzą z jednego pola odległości (tools/assets/las/bryly_lib.py, opis `miejsce` w <biom>.json):
//   kola [x,z,r,h]   walce, które zatrzymują w chodzie, kamerę i klingę
//   siatka top/strop wierzch bryły (można na nim wylądować) i spód stropu nad pustką (pod nim bohater stoi na gruncie)
//   jaskinia [x,y,z,r] kule wnętrza: cave(pos) -> 0..1 dla pogłosu
//   grunt 1          łagodna bryła (wydma): zawsze jest gruntem, wchodzi się na nią z każdej strony
// MASYWY (motion/masywy.js) to te same bryły bez nazwy, znacznika i komunikatu, rozstawione po całej planecie; `of` ich nie zwraca, `masywy(b)` tak.
import * as T from 'three';
import {forestStores,plantMaterial,shadowMaterial} from './forest-assets.js';
import {efektyMiejsca} from './miejsca-efekty.js';
import {MASYWY} from './masywy.js';
const V=(...a)=>new T.Vector3(...a),{smoothstep:sm,clamp}=T.MathUtils;
// d kierunek od środka planety, obrot wokół pionu (przód bryły = +z), r promień bez roślin, g zagłębienie w gruncie
export const MIEJSCA={
 ZIELONA:[{geo:'pramatka0',name:'PRAMATKA',sub:'Najstarsze drzewo światów. Do pustego pnia prowadzą dwie bramy',d:[.90344,.39129,.17519],obrot:1.309,r:92,g:1.2,H:138,dal:9000},
  {geo:'akwedukt0',name:'MILCZĄCY AKWEDUKT',sub:'Ci, którzy go wznieśli, odeszli. Woda wciąż płynie',d:[.84048,.02218,-.54139],obrot:2.618,r:80,g:1.2,H:50},
  {geo:'lustro0',name:'LUSTRO NIEBA',sub:'Górskie jezioro w skalnej podkowie. Za wodospadem jest grota',d:[.94886,-.13908,.28343],obrot:1.833,r:92,g:.5,H:50},
  {geo:'grod0',name:'WISZĄCY GRÓD',sub:'Leśni ludzie mieszkają w koronach, żeby nie ranić korzeni',d:[.98926,.14209,.0342],obrot:1.833,r:92,g:.8,H:76}],
 LODOWA:[{geo:'grota0',name:'BŁĘKITNA GROTA',sub:'Jaskinia w czole lodowca, w głębi świetlik',d:[.31494,.2432,-.91743],obrot:-1.836,r:92,g:1,H:51},
  {geo:'lodospad0',name:'WIECZNY WODOSPAD',sub:'Rzeka zatrzymana w skoku przez mróz',d:[.12068,.56243,-.81799],obrot:-1.495,r:92,g:1.4,H:66},
  {geo:'zebra0',name:'ŻEBRA LEWIATANA',sub:'Szkielet z czasów, gdy lód był morzem',d:[-.35724,.66704,-.65378],obrot:-1.804,r:98,g:1.6,H:37}],
 // VELIN: latarnia na brzegu najbliższym Portowi Mgieł, dlatego znacznik widać z większej odległości (dal)
 VELIN:[{geo:'latarnia0',name:'STARA LATARNIA',sub:'Pierwszy port Velina. Światło wciąż się obraca',d:[-.202765,-.080538,.97591],obrot:1.963,r:78,g:2.2,H:94,dal:13500},
  {geo:'organy0',name:'BAZALTOWE ORGANY',sub:'Lawa, która zastygła w piszczałki. Wiatr gra w grocie',d:[-.535756,-.836262,-.116756],obrot:2.332,r:94,g:1.4,H:57},
  {geo:'tarasy0',name:'PARUJĄCE TARASY',sub:'Gorące źródła budują misy z krzemionki',d:[-.19461,-.097548,-.976018],obrot:2.888,r:86,g:1.2,H:49}],
 PIASKOWA:[{geo:'oaza0',name:'STUDNIA NIEBA',sub:'Podziemna rzeka wychodzi tu na światło. Jedyny cień na dzień drogi',d:[.98154,-.17107,-.08548],obrot:2.443,r:70,g:.5,H:46,dal:7000},
  {geo:'wydmy0',name:'DŁOŃ UMARŁEGO BOGA',sub:'Piasek zasypał resztę. Dłoń wciąż sięga po słońce',d:[.09471,.53683,-.83836],obrot:4.712,r:150,g:1.2,H:78,dal:7000},
  {geo:'swiatynia0',name:'ŚWIĄTYNIA ZASYPANYCH',sub:'Wykuta w ścianie klifu. Słońce nad bramą świeci do dziś',d:[.65082,.75819,.03972],obrot:.96,r:86,g:.8,H:60},
  {geo:'luk0',name:'ŁUK PATRIARCHY',sub:'Wiatr drążył go dłużej, niż stoją góry',d:[.7215,-.2386,-.65001],obrot:3.403,r:70,g:1,H:68}],
 // SARGA: studnia w najniższej niecce, najbliżej pierwszej osady
 SARGA:[{geo:'studnia0',name:'PIERWSZA STUDNIA',sub:'Tu nauczono się liczyć wodę. Każdy karb na kolumnie to jeden suchy rok',d:[-0.0959,0.03351,0.99483],obrot:3.316,r:74,g:.5,H:36,dal:7000},
  {geo:'serce0',name:'SERCE POPIOŁU',sub:'Tunel, którym uszła lawa, prowadzi na brzeg jeziora ognia',d:[0.85569,0.07274,0.51234],obrot:3.054,r:112,g:1,H:58,dal:9000},
  {geo:'katedra0',name:'KATEDRA Z CZARNEGO SZKŁA',sub:'Iglice skrzyżowały się nad nawą. Nikt jej nie zbudował',d:[-0.3026,-0.47885,-0.8241],obrot:2.967,r:76,g:1,H:86,dal:7000}],
 // NEMEA: idol w zalanym lesie (motion/bagno.js), pień w nizinnej dżungli, wieże na płaskowyżu; idol jest najbliżej pierwszej osady
 NEMEA:[{geo:'idol0',name:'ZATOPIONY IDOL',sub:'Bagno połknęło miasto. Bóg wciąż patrzy, a w jego ustach pali się światło',d:[.186126,-.026504,.982168],obrot:1.06,r:58,g:.4,H:60,dal:9600},
  {geo:'pradziad0',name:'POWALONY PRADZIAD',sub:'Runął, zanim powstały osady. Dżungla wyrosła z niego na nowo, a środkiem prowadzi droga',d:[.98312,.11481,-.14243],obrot:1.047,r:88,g:1.2,H:42,dal:7000,sciezki:[[0,-94,0,94,5.5]]},
  {geo:'gniazdo0',name:'WIEŻE GNIAZD',sub:'Pradawni lotnicy odeszli. Na najwyższej skale zostały trzy jaja',d:[.29298,-.12976,.94727],obrot:1.571,r:70,g:1.2,H:80,dal:9000,sciezki:[[0,0,3,76,4]]}]};
export const BIOM={ZIELONA:'zielona',LODOWA:'lodowa',PIASKOWA:'piaskowa',SARGA:'sarga',VELIN:'velin',NEMEA:'nemea'};
export function miejsca(G,F,{ground,mark}){
 const {H,S}=G,q=V(),l=V(),list=[];
 const ciche=[];
 for(const b of F.planets)for(const s of [...MIEJSCA[b.n]||[],...MASYWY(b.n)]){const n=V(...s.d).normalize(),e=V(0,1,0).cross(n).normalize(),z=e.clone().cross(n),X=e.clone().multiplyScalar(Math.cos(s.obrot)).addScaledVector(z,-Math.sin(s.obrot)),Z=V().crossVectors(X,n);
  (s.cichy?ciche:list).push({...s,b,n,X,Z,cos:1-((s.r+140)/b.R)**2/2,st:forestStores[BIOM[b.n]],get dane(){return this.st?.info?.[this.geo]?.miejsce}})}
 const of=b=>list.filter(m=>m.b===b),by=new Map();for(const m of [...list,...ciche]){if(!by.has(m.b))by.set(m.b,[]);by.get(m.b).push(m)}
 // przy setkach masywów szuka się tylko w komórce kierunku (bok 1/8 promienia, bryła z zapasem 280 j. wpisana do każdej komórki, której dotyka)
 const BOK=8,PUSTO=[],kom=(x,y,z)=>(Math.floor((x+1)*BOK)*20+Math.floor((y+1)*BOK))*20+Math.floor((z+1)*BOK),siatki=new Map();
 for(const [b,L] of by)if(L.length>12){const g=new Map();for(const m of L){const e=(m.r+280)/b.R,k=new Set();for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let l=-1;l<2;l++)k.add(kom(m.n.x+i*e,m.n.y+j*e,m.n.z+l*e));for(const c of k){if(!g.has(c))g.set(c,[]);g.get(c).push(m)}}siatki.set(b,g)}
 const blisko=(b,d,zapas=0)=>{const g=siatki.get(b);return g&&zapas<=280?g.get(kom(d.x,d.y,d.z))||PUSTO:by.get(b)||PUSTO};
 const base=m=>{const p=m.b.pits;if(m.R0===undefined||m.pit!==p?.length){const k=m.b.pits;m.b.pits=null;m.R0=ground(m.b,m.n)-(m.g||0);m.b.pits=k;m.pit=p?.length}return m.R0};
 // położenie kierunku d w układzie miejsca (x,z)
 const local=(m,d,o)=>{const k=m.b.R/d.dot(m.n);return o.set(d.dot(m.X)*k,0,d.dot(m.Z)*k)};
 const cell=(m,x,z)=>{const g=m.dane?.siatka;if(!g)return -1;const i=Math.round((x-g.x0)/g.krok),j=Math.round((z-g.z0)/g.krok);return i<0||j<0||i>=g.nx||j>=g.nz?-1:i*g.nz+j};
 const wysokosc=(g,x,z)=>{const u=(x-g.x0)/g.krok,v=(z-g.z0)/g.krok,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=g.nx-1||j>=g.nz-1)return 0;const c=i*g.nz+j,a=u-i,e=v-j;return (g.top[c]*(1-a)+g.top[c+g.nz]*a)*(1-e)+(g.top[c+1]*(1-a)+g.top[c+g.nz+1]*a)*e};
 // Wierzch bryły jest gruntem tylko dla kogoś, kto jest nad nim: pod stropem i obok ściany zostaje zwykły grunt
 function over(b,d,r){const L=blisko(b,d);if(!L.length)return r;
  for(const m of L){if(d.dot(m.n)<m.cos)continue;const g=m.dane?.siatka;if(!g||b.absT>0||b.cutT>0)return r;local(m,d,l);if(m.dane.grunt){const t=wysokosc(g,l.x,l.z),e=base(m)+t-r;return t>0&&e>0?r+e*Math.min(1,t/3):r} // na stoku brzeg usypiska wystaje nad grunt: wejście łagodne, bez progu do 3 j.
   const i=cell(m,l.x,l.z);if(i<0)return r;const top=g.top[i];if(!top)return r;
   const stopy=H.pos.distanceTo(b.ctr)-base(m),c=g.strop[i];if(stopy<Math.max(c,top-Math.max(2.5,-(F.jv||0)/20)))return r;return Math.max(r,base(m)+top)}
  return r}
 const blocked=(b,d,zapas=0)=>{for(const m of blisko(b,d,zapas))if(d.dot(m.n)>m.cos&&d.distanceTo(m.n)*b.R<m.r+zapas)return m;return null};
 // runo i trawa: miejsce ze ścieżkami (x0,z0,x1,z1,pół szerokości) zarasta aż do bryły, wolne zostają sama bryła i ścieżki; pozostałe miejsca mają goły krąg
 const runo=(b,d,zapas=0)=>{const m=blocked(b,d,zapas);if(!m?.sciezki||!m.dane)return m;const g=m.dane.siatka;local(m,d,l);
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const c=cell(m,l.x+i*g.krok,l.z+j*g.krok);if(c>=0&&g.top[c])return m}
  for(const [x0,z0,x1,z1,w] of m.sciezki){const X=x1-x0,Z=z1-z0,t=Math.max(0,Math.min(1,((l.x-x0)*X+(l.z-z0)*Z)/(X*X+Z*Z)));if(Math.hypot(l.x-x0-X*t,l.z-z0-Z*t)<w+.9*Math.sin(l.z*.31)+.6*Math.sin(l.z*.83+l.x))return m}
  return null};
 function cols(b,n,out,zas=260){for(const m of blisko(b,n,zas)){const D=m.n.distanceTo(n)*b.R;if(D>m.r+zas||!m.dane)continue;const R=base(m);for(const [x,z,r,h] of m.dane.kola){q.copy(m.n).multiplyScalar(R).addScaledVector(m.X,x).addScaledVector(m.Z,z).add(b.ctr);out.push(q.x,q.y,q.z,r,h)}}}
 // 0 na zewnątrz .. 1 w głębi groty; w kanionie i dolinie między ścianami do 0,5
 function cave(p){let k=0;for(const b of by.keys()){l.copy(p).sub(b.ctr);const R=l.length();if(R>b.R*1.1)continue;for(const m of blisko(b,l.divideScalar(R))){q.copy(p).sub(b.ctr);if(q.dot(m.n)<m.cos*R||!m.dane)continue;const x=q.dot(m.X),z=q.dot(m.Z),y=R-base(m);for(const [a,b,c,r] of m.dane.jaskinia||[])k=Math.max(k,1-sm(Math.hypot(x-a,y-b,z-c),r*.45,r*1.05))}}
  if(k<.5)for(const v of F.vales?.list||[])if(p.distanceTo(q.copy(v.b.ctr).addScaledVector(v.n,v.b.R))<1100&&F.vales.corridor()===v)k=Math.max(k,.5);return k}
 // płytka woda jeziora przy tym miejscu: poziom lustra od środka planety albo 0
 function woda(b,d){const L=by.get(b);if(L)for(const m of L){const t=m.dane?.tafla;if(!t||d.dot(m.n)<m.cos||b.absT>0||b.cutT>0)continue;local(m,d,l);if(Math.hypot(l.x-t[0],l.z-t[2])<t[3])return base(m)+t[1]}return 0}
 const fale=new Map(); // źródła szumu: stopy wodospadów miejsc w świecie
 function wodospady(b){if(!fale.get(b)?.length)fale.set(b,(by.get(b)||[]).filter(m=>m.dane?.woda).flatMap(m=>m.dane.woda.map(w=>({m,w,p:V()}))));const L=fale.get(b);for(const f of L)f.p.copy(f.m.n).multiplyScalar(base(f.m)+f.w[5]).addScaledVector(f.m.X,f.w[0]).addScaledVector(f.m.Z,f.w[2]).add(b.ctr);return L}
 // MIESZKAŃCY miejsca (dane.ludzie = punkty [x,z] między ogniskiem a chatami; ludzi o jedną trzecią mniej niż punktów, żeby było dokąd iść): bez osady Pogranicza, więc bez stanu w zapisie gry.
 // Strefa planety przestawia swój układ wraz z bohaterem; ludzie wracają wtedy na to samo miejsce w świecie (m.stan).
 function mieszkancy(b,n,inv){const m=(by.get(b)||[]).find(m=>m.dane?.ludzie&&m.n.distanceTo(n)*b.R<420);if(!m||b.absT>0||b.cutT>0)return [];
  const P=m.dane.ludzie,w=(x,z)=>q.copy(m.n).multiplyScalar(base(m)).addScaledVector(m.X,x).addScaledVector(m.Z,z).add(b.ctr).applyMatrix4(inv),pkt=P.map(([x,z])=>{w(x,z);return [q.x,q.z]});w(0,0);const srodek=[q.x,q.z];m.stan??=[];
  return P.slice(0,Math.ceil(P.length*2/3)).map((_,j)=>{const s=m.stan[j]??={w:null,cel:j,do:6+j*3.7};let x=pkt[j][0],z=pkt[j][1];if(s.w){const v=l.copy(s.w).applyMatrix4(inv);x=v.x;z=v.z}
   return {id:900+j,x,z,home:{x,z},person:true,osada:s,pkt,srodek,phase:j*1.86,yaw:0,walk:0,sc:.94+(j*.37%1)*.17}})}
 // krok mieszkańca: postój przy ognisku albo chacie (rozmowa z sąsiadem), potem spokojnym krokiem do innego, wolnego punktu
 function krok(o,t,dt,people){const s=o.osada;if(o.world)(s.w??=V()).copy(o.world);const c=o.pkt[s.cel],d=Math.hypot(c[0]-o.x,c[1]-o.z);o.pose=null;o.face=null;
  if(d<1.6){s.do-=dt;let k=null;for(const p of people)if(p.osada&&p!==o&&Math.hypot(p.x-o.x,p.z-o.z)<20&&(!k||p.id<k.id))k=p;const g=k&&(o.id+Math.floor(t/9))%3?[k.x,k.z]:o.srodek;o.face=Math.atan2(g[0]-o.x,g[1]-o.z);if(k)o.pose=(Math.floor(t/3.4)+o.id)%2?'talk':'listen';
   if(s.do<=0){const zaj=new Set(people.filter(p=>p.osada).map(p=>p.osada.cel));for(let i=1;i<o.pkt.length;i++){const e=(s.cel+i*3+o.id)%o.pkt.length;if(!zaj.has(e)){s.cel=e;break}}s.do=9+(o.id*7.3+t)%14}return [o.x,o.z,0]}
  return [c[0],c[1],5]}
 function update(){for(const m of list){const b=m.b,off=b.absT>0||b.cutT>0||!F.planets.includes(b)||!m.dane,D=off?1e9:H.pos.distanceTo(q.copy(b.ctr).addScaledVector(m.n,base(m)));m.D=D;
   m.mark??=mark?.(m.name,V());if(m.mark){m.mark.o.consumed=off||F.near!==b&&F.landed!==b||D<m.r+260||D>(m.dal||6000);if(!m.mark.o.consumed)m.mark.pos.copy(b.ctr).addScaledVector(m.n,base(m)+(m.H||60)+20)}
   if(off)continue;if(D>1800)m.told=false;else if(!m.told&&D<m.r+30&&S.mode==='free'&&!S.over){m.told=true;m.znane=true;G.msg(m.name,m.sub)}}}
 return {list,of,masywy:b=>ciche.filter(m=>m.b===b),over,blocked,runo,cols,cave,update,base,local,woda,wodospady,mieszkancy,krok}
}
// obraz w strefie planety: trzy poziomy szczegółu, cień, ten sam materiał co las
export function widokMiejsc(G,F,b,root,las,inv,swiatlo){
 const st=forestStores[BIOM[b.n]],L=(F.miejsca?.of(b)||[]).filter(m=>st.geo[m.geo+'_l0']),C=(F.miejsca?.masywy(b)||[]).filter(m=>st.geo[m.geo+'_l0']);if(!L.length&&!C.length)return null;
 const mats=[],out=[],m4=new T.Matrix4(),w=new T.Matrix4(),p=V(),B=[[-2,-1,230,262],[230,262,640,720],[640,720,5200,6000]];
 const sh=shadowMaterial(las.uniforms,st);mats.push(sh);const M=B.map(f=>{const m=plantMaterial(las.uniforms,{typ:'drzewo',fade:new T.Vector4(...f),H:1e4,st,mech:las.bio.mechMiejsc||las.bio.mech,poswiata:las.bio.poswiata,polysk:las.bio.polysk,nocny:!!las.bio.nocny,dziura:['3.2','3.','.80,.93','.80,.93']});mats.push(m);return m});
 for(const m of L){const o=[];for(let k=0;k<3;k++){const g=new T.InstancedMesh(st.geo[m.geo+'_l'+k],M[k],1);g.name='miejsce-'+m.geo+'_'+k;g.frustumCulled=false;g.matrixAutoUpdate=false;root.add(g);o.push(g)}
  const c=new T.InstancedMesh(st.geo[m.geo+'_l1'],sh,1);c.name='miejsceCien-'+m.geo;c.frustumCulled=false;c.matrixAutoUpdate=false;c.layers.set(27);root.add(c);o.push(c);out.push([m,o,efektyMiejsca(m,root,swiatlo)])}
 // masywy: jedna siatka na kształt i poziom; co klatkę wpisane są tylko te, które widać
 const grupy=[...new Set(C.map(m=>m.geo))].map(geo=>{const ms=C.filter(m=>m.geo===geo),s=[0,1,2,3].map(k=>{const g=new T.InstancedMesh(st.geo[geo+'_l'+(k<3?k:1)],k<3?M[k]:sh,Math.min(ms.length,k===2?64:16));g.name=(k<3?'masyw-':'masywCien-')+geo+(k<3?'_'+k:'');g.frustumCulled=false;g.matrixAutoUpdate=false;g.count=0;if(k>2)g.layers.set(27);root.add(g);return g});return {ms,s}});
 function place(){for(const g of grupy)for(const m of g.ms){w.makeBasis(m.X,m.n,m.Z).setPosition(p.copy(m.n).multiplyScalar(F.miejsca.base(m)).add(b.ctr));m.m4=(m.m4||new T.Matrix4()).copy(inv).multiply(w);m.sr=(m.sr||V()).copy(p)}
  for(const [m,o,ef] of out){w.makeBasis(m.X,m.n,m.Z).setPosition(p.copy(m.n).multiplyScalar(F.miejsca.base(m)).add(b.ctr));m4.copy(inv).multiply(w);if(ef){ef.g.matrix.copy(m4);ef.g.matrixWorldNeedsUpdate=true}for(const g of o){g.setMatrixAt(0,m4);g.instanceMatrix.needsUpdate=true}}}
 const fr=new T.Frustum(),pm=new T.Matrix4(),k=new T.Sphere();
 function update(light,t=0,dzien=1){const c=G.camera;fr.setFromProjectionMatrix(pm.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));for(const m of M)m.color.copy(light);
  for(const [m,o,ef] of out){k.center.copy(m.n).multiplyScalar(F.miejsca.base(m)+20).add(b.ctr);k.radius=m.r*1.5+30;const d=c.position.distanceTo(p.copy(m.n).multiplyScalar(F.miejsca.base(m)).add(b.ctr)),see=fr.intersectsSphere(k);for(let i=0;i<3;i++)o[i].visible=see&&d>B[i][0]-20&&d<B[i][3]+20;o[3].visible=H0(m);ef?.update(t,dzien,d<4200)}
  for(const {ms,s} of grupy){for(const g of s)g.count=0;for(const m of ms){const d=c.position.distanceTo(m.sr);if(d>B[2][3]+20)continue;k.center.copy(m.sr).addScaledVector(m.n,30);k.radius=m.r*1.2+30;
    if(fr.intersectsSphere(k))for(let i=0;i<3;i++)if(d>B[i][0]-20&&d<B[i][3]+20&&s[i].count<s[i].instanceMatrix.count)s[i].setMatrixAt(s[i].count++,m.m4);
    if(G.H.pos.distanceTo(m.sr)<700&&s[3].count<s[3].instanceMatrix.count)s[3].setMatrixAt(s[3].count++,m.m4)}
   for(const g of s){g.visible=g.count>0;if(g.count)g.instanceMatrix.needsUpdate=true}}}
 const H0=m=>G.H.pos.distanceTo(k.center)<700;
 place();return {place,update,out,dispose(){for(const [,,ef] of out)ef?.dispose();for(const {s} of grupy)for(const g of s){g.removeFromParent();g.dispose()}for(const [,o] of out)for(const g of o){g.removeFromParent();g.dispose()}for(const m of mats)m.dispose()}}}
