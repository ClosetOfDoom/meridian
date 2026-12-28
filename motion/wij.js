/* WIJ PRÓŻNI: dzika bestia krążąca przy czarnych dziurach (F.beasts w free.js). Osobny gatunek od Lewiatana: opancerzony wij z odnóżami, tarczą głowy
   i chwytakami. Model i klipy: tools/assets/bestia/wij.py -> assets/forge/wij/wij.glb.
   Kości Spine00..Spine25 są w spoczynku identyczne z Lewiatanem, więc kapsuły trafień (motion/abyss-hit.js), ugięcie, śmierć i szarża działają bez zmian;
   HP, obrażenia, zasięgi i czasy są w free.js i nie zależą od gatunku ani od osobnika. Bez pliku gra używa dawnego modelu.
   osobnik(ziarno): barwa pancerza i żaru, długość odnóży i czułków, ubytki starego osobnika. Tylko obraz. */
import * as T from 'three';
const ZAR=2.2; // siła mapy żaru: w krążeniu szpary płyt ledwo się tlą, w zapowiedzi szarży świecą
export function wczytaj(gl){return new Promise(res=>gl.load('assets/forge/wij/wij.glb',gt=>{const m=gt.scene;
 m.traverse(o=>{if(o.isSkinnedMesh){o.frustumCulled=false;o.material.envMapIntensity=.8;o.material.emissive.setScalar(ZAR);o.material.emissiveIntensity=0;o.skeleton.update();o.computeBoundingSphere()}});
 // skala kości należy do osobnika, a przesuwa się tylko korzeń: reszta ścieżek jest stała
 for(const c of gt.animations)c.tracks=c.tracks.filter(t=>t.name.endsWith('.quaternion')||t.name==='Spine00.position');
 const w=new T.Group();w.add(m);res({g:w,len:1,zmin:-.5,zlen:1,anims:gt.animations,skinned:true,gatunek:'wij'})},undefined,()=>res(null)))}
const rnd=(s,n)=>{const v=Math.sin((s*97.31+n*12.9898)*43.7585)*43758.5453;return v-Math.floor(v)},od=(s,n,a,b)=>a+(b-a)*rnd(s,n);
// [barwa pancerza, barwa żaru względem bursztynu z tekstury]
const BARWY=[[[1,1,1],[1,1,1]],[[1.5,1.28,1.02],[1,.55,.35]],[[.72,.95,1.12],[.55,1.15,1.3]],[[1.22,.7,.6],[1.1,.75,.4]]];
export function osobnik(be,id){
 const s=id*1.37+.4,[c,z]=BARWY[id%BARWY.length],stary=id%3===1,L={L:stary?od(s,1,.55,.8):od(s,1,.9,1.15),R:od(s,2,.9,1.15)};
 const cecha={id,stary,pancerz:c.map((v,i)=>v*od(s,3+i,.94,1.06)),zar:z.map(v=>v*ZAR),noga:od(s,7,.9,1.1),czulek:L,rog:stary?.35:1};
 be.g.traverse(o=>{
  if(o.isSkinnedMesh){o.material.color.setRGB(...cecha.pancerz);o.material.emissive.setRGB(...cecha.zar)}
  else if(o.isBone){if(o.name.startsWith('Noga')){const n=+o.name.slice(4,6)+(o.name.endsWith('L')?0:30);o.scale.setScalar(cecha.noga*od(s,20+n,.93,1.07)*(stary&&rnd(s,60+n)<.12?.5:1))} // stary wij: część odnóży odrasta po walkach
   else if(/^Czul1/.test(o.name))o.scale.setScalar(L[o.name.slice(-1)]);else if(o.name==='Widla'+(id%2?'L':'R'))o.scale.setScalar(stary?.55:1)}});
 return be.cecha=cecha}
