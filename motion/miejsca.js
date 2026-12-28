// MIEJSCA: stałe, odkrywalne bryły planet (groty, zamarznięte wodospady, szkielety, łuki...). Położenia znalazło tools/qa/miejsca-szukaj.cjs
// (równo na całej podstawie, sucho, z dala od dolin i siebie nawzajem); są stałe, więc nie zależą od drogi bohatera ani zapisu gry.
// Kształt, koła kolizji, wierzch i strop pochodzą z jednego pola odległości (tools/assets/las/bryly_lib.py, opis `miejsce` w <biom>.json):
//   kola [x,z,r,h]   walce, które zatrzymują w chodzie, kamerę i klingę
//   siatka top/strop wierzch bryły (można na nim wylądować) i spód stropu nad pustką (pod nim bohater stoi na gruncie)
//   jaskinia [x,y,z,r] kule wnętrza: cave(pos) -> 0..1 dla pogłosu
import * as T from 'three';
import {forestStores,plantMaterial,shadowMaterial} from './forest-assets.js';
import {efektyMiejsca} from './miejsca-efekty.js';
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
  {geo:'tarasy0',name:'PARUJĄCE TARASY',sub:'Gorące źródła budują misy z krzemionki',d:[-.19461,-.097548,-.976018],obrot:2.888,r:86,g:1.2,H:49}]};
export const BIOM={ZIELONA:'zielona',LODOWA:'lodowa',PIASKOWA:'piaskowa',SARGA:'sarga',VELIN:'velin',NEMEA:'nemea'};
export function miejsca(G,F,{ground,mark}){
 const {H,S}=G,q=V(),l=V(),list=[];
 for(const b of F.planets)for(const s of MIEJSCA[b.n]||[]){const n=V(...s.d).normalize(),e=V(0,1,0).cross(n).normalize(),z=e.clone().cross(n),X=e.clone().multiplyScalar(Math.cos(s.obrot)).addScaledVector(z,-Math.sin(s.obrot)),Z=V().crossVectors(X,n);
  list.push({...s,b,n,X,Z,cos:1-((s.r+140)/b.R)**2/2,st:forestStores[BIOM[b.n]],get dane(){return this.st?.info?.[this.geo]?.miejsce}})}
 const of=b=>list.filter(m=>m.b===b),by=new Map();for(const m of list){if(!by.has(m.b))by.set(m.b,[]);by.get(m.b).push(m)}
 const base=m=>{const p=m.b.pits;if(m.R0===undefined||m.pit!==p?.length){const k=m.b.pits;m.b.pits=null;m.R0=ground(m.b,m.n)-(m.g||0);m.b.pits=k;m.pit=p?.length}return m.R0};
 // położenie kierunku d w układzie miejsca (x,z)
 const local=(m,d,o)=>{const k=m.b.R/d.dot(m.n);return o.set(d.dot(m.X)*k,0,d.dot(m.Z)*k)};
 const cell=(m,x,z)=>{const g=m.dane?.siatka;if(!g)return -1;const i=Math.round((x-g.x0)/g.krok),j=Math.round((z-g.z0)/g.krok);return i<0||j<0||i>=g.nx||j>=g.nz?-1:i*g.nz+j};
 // Wierzch bryły jest gruntem tylko dla kogoś, kto jest nad nim: pod stropem i obok ściany zostaje zwykły grunt
 function over(b,d,r){const L=by.get(b);if(!L)return r;
  for(const m of L){if(d.dot(m.n)<m.cos)continue;const g=m.dane?.siatka;if(!g||b.absT>0||b.cutT>0)return r;local(m,d,l);const i=cell(m,l.x,l.z);if(i<0)return r;const top=g.top[i];if(!top)return r;
   const stopy=H.pos.distanceTo(b.ctr)-base(m),c=g.strop[i];if(stopy<Math.max(c,top-Math.max(2.5,-(F.jv||0)/20)))return r;return Math.max(r,base(m)+top)}
  return r}
 const blocked=(b,d,zapas=0)=>{const L=by.get(b);if(L)for(const m of L)if(d.dot(m.n)>m.cos&&d.distanceTo(m.n)*b.R<m.r+zapas)return m;return null};
 function cols(b,n,out,zas=260){for(const m of by.get(b)||[]){const D=m.n.distanceTo(n)*b.R;if(D>m.r+zas||!m.dane)continue;const R=base(m);for(const [x,z,r,h] of m.dane.kola){q.copy(m.n).multiplyScalar(R).addScaledVector(m.X,x).addScaledVector(m.Z,z).add(b.ctr);out.push(q.x,q.y,q.z,r,h)}}}
 // 0 na zewnątrz .. 1 w głębi groty; w kanionie i dolinie między ścianami do 0,5
 function cave(p){let k=0;for(const m of list){q.copy(p).sub(m.b.ctr);const R=q.length();if(R>m.b.R*1.1||q.dot(m.n)<m.cos*R||!m.dane)continue;const x=q.dot(m.X),z=q.dot(m.Z),y=R-base(m);for(const [a,b,c,r] of m.dane.jaskinia||[])k=Math.max(k,1-sm(Math.hypot(x-a,y-b,z-c),r*.45,r*1.05))}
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
 return {list,of,over,blocked,cols,cave,update,base,local,woda,wodospady,mieszkancy,krok}
}
// obraz w strefie planety: trzy poziomy szczegółu, cień, ten sam materiał co las
export function widokMiejsc(G,F,b,root,las,inv,swiatlo){
 const st=forestStores[BIOM[b.n]],L=(F.miejsca?.of(b)||[]).filter(m=>st.geo[m.geo+'_l0']);if(!L.length)return null;
 const mats=[],out=[],m4=new T.Matrix4(),w=new T.Matrix4(),p=V(),B=[[-2,-1,230,262],[230,262,640,720],[640,720,5200,6000]];
 const sh=shadowMaterial(las.uniforms,st);mats.push(sh);const M=B.map(f=>{const m=plantMaterial(las.uniforms,{typ:'drzewo',fade:new T.Vector4(...f),H:1e4,st,mech:las.bio.mechMiejsc||las.bio.mech,poswiata:las.bio.poswiata,dziura:['3.2','3.','.80,.93','.80,.93']});mats.push(m);return m});
 for(const m of L){const o=[];for(let k=0;k<3;k++){const g=new T.InstancedMesh(st.geo[m.geo+'_l'+k],M[k],1);g.name='miejsce-'+m.geo+'_'+k;g.frustumCulled=false;g.matrixAutoUpdate=false;root.add(g);o.push(g)}
  const c=new T.InstancedMesh(st.geo[m.geo+'_l1'],sh,1);c.name='miejsceCien-'+m.geo;c.frustumCulled=false;c.matrixAutoUpdate=false;c.layers.set(27);root.add(c);o.push(c);out.push([m,o,efektyMiejsca(m,root,swiatlo)])}
 function place(){for(const [m,o,ef] of out){w.makeBasis(m.X,m.n,m.Z).setPosition(p.copy(m.n).multiplyScalar(F.miejsca.base(m)).add(b.ctr));m4.copy(inv).multiply(w);if(ef){ef.g.matrix.copy(m4);ef.g.matrixWorldNeedsUpdate=true}for(const g of o){g.setMatrixAt(0,m4);g.instanceMatrix.needsUpdate=true}}}
 const fr=new T.Frustum(),pm=new T.Matrix4(),k=new T.Sphere();
 function update(light,t=0,dzien=1){const c=G.camera;fr.setFromProjectionMatrix(pm.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));for(const m of M)m.color.copy(light);
  for(const [m,o,ef] of out){k.center.copy(m.n).multiplyScalar(F.miejsca.base(m)+20).add(b.ctr);k.radius=m.r*1.5+30;const d=c.position.distanceTo(p.copy(m.n).multiplyScalar(F.miejsca.base(m)).add(b.ctr)),see=fr.intersectsSphere(k);for(let i=0;i<3;i++)o[i].visible=see&&d>B[i][0]-20&&d<B[i][3]+20;o[3].visible=H0(m);ef?.update(t,dzien,d<4200)}}
 const H0=m=>G.H.pos.distanceTo(k.center)<700;
 place();return {place,update,out,dispose(){for(const [,,ef] of out)ef?.dispose();for(const [,o] of out)for(const g of o){g.removeFromParent();g.dispose()}for(const m of mats)m.dispose()}}}
