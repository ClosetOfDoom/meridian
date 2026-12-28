// GAIA: region bohaterski osad Przystani Korzeni (NEMEA, eco 1) – dopracowanie drogi, placu, rzeki i zagród.
// Dekoracje + kolidery b.col tylko dla brył. Budżet draw calls: każdy InstancedMesh strefy rysuje się ok. 3× na klatkę
// (widok + przebiegi daylight), więc statyczne elementy są przy przebudowie osady scalane w dwie siatki (bake):
//   'dirt'  – wydeptana ziemia, kamienie krawężników/brzegów/brodu, płoty z grządkami, skrzynie/drewno,
//   'roof9' – duże bryły: brama, Studnia Korzeni, stragany (nazwa roof\d: kamera gry z free.js omija tę geometrię jak budynki –
//             belka bramy nie zamyka kamery; celowo mało trójkątów, bo kamera robi na niej dwa raycasty na klatkę).
// osobno tylko to, co ma własny shader: 'lantern' (świeci nocą), 'bloom' i 'reed' (kołyszą się na wietrze).
// dress(bank,b) – modele (zwraca części do scalania); furnish(ctx) – rozmieszczenie przy przebudowie osady (rebuild w habitat.js).
// Układ osady (lokalnie): trakt x∈[-10,10], z∈[-14,142]; pierścień placu r≈38–41; chaty r 68–93; wieża (0,-121);
// rzeka x≈-49 (channel w green.js), z∈[-107,133]; posterunek Dominium x=0, z≈99–140 – na samym trakcie niczego nie stawiamy.
import * as T from 'three';
import {model,random,tau} from './grove.js';
import {gotowa,osadaNaPalach} from './osada-nemea.js';
export const KEYS=['dirt','roof9','lantern','bloom','reed'];
// pojemność instancji (domyślna w habitat.js to 160)
export const CAP={dirt:1,roof9:1,bloom:240,reed:120,lantern:64,blask:1};
// kołysanie na wietrze (ten sam shader co trawa/paprocie w habitat.js)
export const SWAY={bloom:.04,reed:.06};
export function dress(bank,b){
 if(b.eco!==1)return null;
 const bank0=bank;bank={};
 const wood=0x50342e,timber=0x7a5a42,roof=0x148b83,edge=0xf2ba5d,stone=0x8f8c7a,moss=0x4f7a3c,earth=0x9b7a50;
 const r=random(b.seed+4417);
 bank.curb=model(p=>{p('rock',stone,0,.22,0,1.3,.6,.95);p('rock',0xa39c84,.25,.42,-.15,.85,.42,.62,.3,.6);p('rock',moss,-.2,.62,.12,.82,.16,.55,0,.4)});
 // ziemia wydeptana pod kostką: trzy nakładające się płaty (nieregularna krawędź), dwa odcienie
 bank.dirt=model(p=>{for(let i=0;i<3;i++)p('1,1,1,9',i===1?earth:0xa88660,(i-1)*3.4,0,(r()-.5)*1.2,3.15+r()*.4,.07,3.25+r()*.5,0,r()*tau)});
 // brama: klucz 'roof9', bo kamera gry (free.js BLD=/^(house|villa\d|roof\d|tower)$/) omija geometrię o takich nazwach –
 // belka bramy nad traktem nie może zamknąć kamery (bez tego kamera po zejściu J stała w daszku bramy)
 bank.roof9=model(p=>{
  for(const s of [-1,1]){
   p('1,1.2,1,8',0x7d8a7a,s*13.5,.8,0,1.9,1.6,1.9);p('rock',moss,s*13.5,1.7,0,1.7,.3,1.7);
   p('.85,1.05,1,8',wood,s*13.5,8.5,0,1.15,15.5,1.15);
   for(const y of [4,9,13])p('1,1,1,8',edge,s*13.5,y,0,1.3,.32,1.3);
   p('box',wood,s*11.4,13.4,0,.22,1.9,.22,0,0,s*.75); // zastrzały
   p('box',0x3b2a22,s*6.5,11.75,0,.05,.95,.05); // sznury latarni
  }
  p('box',wood,0,15.2,0,16.6,.62,.85);p('box',wood,0,12.9,0,14.4,.36,.55);
  for(const s of [-1,1])p('box',roof,0,16.75,s*1.05,17.8,.2,1.45,s*.42);
  p('box',edge,0,17.35,0,17.9,.22,.3);
  for(const s of [-1,1])p('box',edge,s*17.9,16.9,0,.55,.42,1.2,0,0,s*.55);
  p('box',0x9a6b3f,0,10.9,0,3.9,1.45,.22);p('box',edge,0,10.9,0,4.15,1.65,.12);
  p('bud',0x37d6c4,0,10.9,.3,.75,1,.22);p('box',0x3b2a22,0,12.2,0,.05,.6,.05);
 });
 // Studnia Korzeni: kamienna cembrowina z wodą, rzeźbiony słup z daszkiem i turkusowym nasionem (motyw zadania strażnika)
 bank.well=model(p=>{
  p('1,1.12,1,14',0x878c79,0,.95,0,4.3,1.9,4.3);p('1,1,1,14',0x2aa9a6,0,1.78,0,3.75,.08,3.75);
  for(let i=0;i<14;i++){const a=i*tau/14;p('box',i%2?0xb3ab90:0xa29a80,4.02*Math.sin(a),1.98,4.02*Math.cos(a),1.02,.3,.48,0,a)}
  for(let i=0;i<5;i++){const a=i*tau/5+.3;p('rock',moss,4.4*Math.sin(a),.35,4.4*Math.cos(a),1.1,.5,.9,0,a)}
  p('.5,.65,1,6',wood,0,5.2,0,1,7.2,1);
  for(const y of [3.2,6.1,8.4])p('1,1,1,6',edge,0,y,0,.78,.26,.78);
  for(let i=0;i<4;i++){const a=i*tau/4;p('box',edge,.62*Math.sin(a),5,.62*Math.cos(a),.18,.5,.1,0,a)}
  p('1,1,1,8',edge,0,9.05,0,2.7,.22,2.7);p('.3,1,1,8',roof,0,9.85,0,2.55,1.4,2.55);
  p('0,1,1,5',0x70ffe4,0,11.9,0,.55,1.5,.55);p('1,0,1,5',0x23dbed,0,11,0,.55,.5,.55);
 });
 // stragan: lada, cztery słupki, pasiasta markiza, kosze z owocami; front w +z
 bank.stall=model(p=>{
  for(const x of [-3.2,3.2])for(const z of [-1.8,1.8])p('box',wood,x,2.7,z,.17,2.7,.17);
  p('box',0x9c7048,0,1.15,1.4,3.4,1.15,.55);p('box',edge,0,2.36,1.45,3.55,.1,.65);p('box',timber,0,.9,-1.4,3.3,.9,.45);
  for(let i=0;i<7;i++)p('box',i%2?0xd8b27a:roof,-3.05+i*1.02,5.35+.02*(i%2),.25,.53,.1,2.6,-.28);
  p('box',edge,0,4.62,2.68,3.7,.12,.08);
  for(let i=0;i<3;i++){const x=-2+i*2;p('1,.8,1,8',0xb08a52,x,2.72,1.35,.62,.42,.62);for(let k=0;k<4;k++)p('bud',[0xff7736,0xffc54a,0x8fc94a][(i+k)%3],x+(k%2-.5)*.45,3.02,1.35+(k>>1)*.3-.15,.27,.27,.27)}
  p('box',0x6e4c34,-1.7,1.3,-1.35,.65,.5,.4);p('bud',0xe9d6a4,2,1.6,-1.5,.7,.8,.6);
 });
 bank.lantern=model(p=>{p('1,1,1,8',0xffb64a,0,0,0,.52,1.05,.52);p('1,1,1,8',0xffd27a,0,0,0,.6,.5,.6);p('1,1,1,8',0x5c3a2a,0,.62,0,.42,.14,.42);p('1,1,1,8',0x5c3a2a,0,-.6,0,.36,.1,.36)});
 bank.fence=model(p=>{for(const x of [-3,3])p('box',timber,x,1.15,0,.17,1.2,.17,0,x*.03,x*.01);for(const y of [.85,1.7])p('box',0x8a6a4c,0,y,0,3.1,.1,.06,0,0,(y-1.2)*.02);
  // grządka po wewnętrznej stronie płotu (lokalnie +z)
  p('box',0x5e3f27,0,.1,2.3,2.9,.18,.8);for(let k=0;k<4;k++){const c=k%3;p('bud',[0x4f9b3a,0x6fb43f,0x3f8a4a][c],-2.2+k*1.47,.5,2.3,.55,.42+.12*c,.55);if(k%2)p('bud',0xff8a3a,-1.9+k*1.47,.72,2.4,.2,.2,.2)}});
 // skrzynie, beczka, worek, sąg drewna i pniak w jednym zestawie (obrót instancji daje różne ujęcia)
 bank.clutter=model(p=>{
  p('box',0x9c7048,0,.75,0,.75,.75,.75);p('box',0x5c3a2a,0,.75,0,.78,.1,.78);p('box',0x8a6040,.25,1.95,.1,.5,.45,.5,0,.4);
  p('.9,.9,1,10',0x7a4c30,1.9,.85,.3,.72,1.7,.72);for(const y of [.35,1.35])p('1,1,1,10',0x3d3a36,1.9,y,.3,.76,.1,.76);
  p('bud',0xe3cf9c,-1.5,.5,.6,.7,.62,.6);
  for(let row=0;row<3;row++)for(let i=0;i<4-row;i++)p('.32,.32,1,6',(i+row)%2?0x6a4630:0x7d5638,(i-(3-row)/2)*.66,.32+row*.56,-2.1,.32,2.4,.32,Math.PI/2,0,0);
  p('1,1,1,8',0x6a4630,-2.4,.45,-.6,.62,.9,.62);p('1,.85,1,8',0xb08a52,2.2,.3,-1.8,.55,.45,.55);p('bud',0xff7736,2.2,.6,-1.8,.38,.3,.38);
 });
 bank.bloom=model(p=>{
  const cols=[0xffd24a,0xb07ae0,0xf4efe0,0xff8a3a,0xffd24a,0xe25c8a];
  // niski krzew pod kwiatami (dawny osobny 'hedge' – jeden rodzaj mniej)
  for(let i=0;i<3;i++){const a=i*2.4+.5;p('bud',[0x2f7a45,0x3d8f4a,0x286b40][i],Math.cos(a)*.7-.9,.55,Math.sin(a)*.6,.95,.8,.9,i)}
  for(let i=0;i<14;i++){const a=i*2.39996,d=.3+Math.sqrt(i)*.55,x=Math.cos(a)*d,z=Math.sin(a)*d,h=.7+r()*.8;
   p('0,1,1,3',0x3f8a3c,x,h*.45,z,.12,h,.1,.2-r()*.4,i);p('bud',cols[i%6],x,h,z,.24,.17,.24);
   if(i%3===0)p('0,1,1,3',0x4f9b3a,x+.2,.3,z,.3,.65,.08,.6,i)}
 });
 // komin z kamienia z ciemną czapą (GAIA2: dym z chat); podstawa w 0, wylot na wysokości 5.1, scalany do 'dirt'
 bank.chimney=model(p=>{p('box',0x7a7466,0,2.4,0,.8,2.4,.8);p('box',0x8f8c7a,0,3.9,0,.88,.14,.88);p('box',0x4a3a30,0,4.95,0,1,.18,1)});
 bank.reed=model(p=>{for(let i=0;i<9;i++){const a=i*2.4,d=.2+i*.09,h=2.4+r()*2.2;p('0,1,1,3',i%3?0x5f8a3a:0x7aa24a,Math.cos(a)*d,h*.45,Math.sin(a)*d,.13,h,.09,(r()-.5)*.3,i,(r()-.5)*.3);if(i%3===0)p('1,1,1,5',0x6b4a2e,Math.cos(a)*d,h*.82,Math.sin(a)*d,.13,.6,.13)}});
 const parts=bank;bank=bank0;
 for(const k of ['lantern','bloom','reed','chimney']){bank[k]=parts[k];delete parts[k]}
 parts.gate=parts.roof9;delete parts.roof9;
 // zaślepki do utworzenia siatek w habitat.js; geometria podmieniana w furnish()
 bank.dirt=parts.dirt.clone();bank.roof9=parts.gate.clone();bank.blask=bank.lantern.clone();
 return parts
}
// scalenie listy [geometria,x,y,z,skala,obrót] w jedną geometrię (pozycje + kolory, bez indeksów – jak model())
const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=new T.Vector3(),S=new T.Vector3(),I=new T.Matrix4();
function bake(o,list){
 let n=0;for(const [g] of list)n+=g.attributes.position.count;
 const pos=new Float32Array(n*3),col=new Float32Array(n*3);let at=0;
 for(const [g,x,y,z,s,yaw] of list){
  // wprost na tablicach (obrót tylko wokół Y): przebudowa osady wypada w klatce gry
  const a=g.attributes.position.array,c=g.attributes.color.array,L=a.length,C=Math.cos(yaw)*s,Z=Math.sin(yaw)*s;
  for(let i=0;i<L;i+=3){const u=a[i],w=a[i+2];pos[at+i]=C*u+Z*w+x;pos[at+i+1]=a[i+1]*s+y;pos[at+i+2]=C*w-Z*u+z}
  col.set(c,at);at+=L
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(col,3));geo.computeBoundingSphere();
 geo.userData.merged=true;o.geometry.dispose();o.geometry=geo;o.setMatrixAt(0,I);o.count=1;o.instanceMatrix.needsUpdate=true
}

// ctx: {add,solid,height,fall,homes,seed,parts,mesh}
export function furnish(ctx){
 const {add:addI,solid:solid0,height,fall,homes,seed,parts,mesh,root}=ctx,pale=gotowa(); // pale: osada na palach z Blendera, tu zostają ziemia, kwiaty, trzciny i kominy
 const rnd=random(seed+9127),H=(x,z)=>height(x,z),solid=pale?()=>{}:solid0,flat=[],solidL=[];
 const add=(k,x,y,z,s=1,yaw=0)=>{if(pale&&/^(curb|gate|well|stall|fence|clutter|paver|lantern)$/.test(k))return;const g=parts[k];if(!g)return addI(k,x,y,z,s,yaw);(k==='gate'||k==='well'||k==='stall'?solidL:flat).push([g,x,y,z,s,yaw])};
 if(pale)root.userData.most=osadaNaPalach(ctx).most;
 // 1. trakt: wydeptana ziemia pod kostką + krawężniki z mchem; przedłużenie traktu w dżunglę (z 146–236) jako ścieżka
 for(let i=0;i<34;i++){const z=142-i*4.74;for(const x of [-5.9,5.9])if(!pale)add('dirt',x,H(x,z)+.05,z,1,rnd()<.5?0:Math.PI)}
 for(let z=146;z<238;z+=4.4){const f=(z-146)/92,w=1-.35*f;for(const x of [-3.6*w,3.6*w])add('dirt',x,H(x,z)+.05,z,.8*w+.1,rnd()*.3);
  for(let j=-1;j<2;j++)if(rnd()<.55-.4*f){const x=j*3.9*w+rnd()-.5;add('paver',x,H(x,z)-.07,z,.8+.2*rnd(),rnd()*.6)}}
 for(const s of [-1,1]){
  for(let z=44;z<146;z+=2.25)add('curb',s*(12.7+rnd()*.5),H(s*12.7,z)-.12,z,.85+rnd()*.4,rnd()*tau);
  for(let z=148;z<236;z+=3.1)if(rnd()<.62){const x=s*(8.2+rnd()*1.4-(z-148)*.012);add('curb',x,H(x,z)-.15,z,.7+rnd()*.5,rnd()*tau)}
 }
 // 2. pierścień placu: ziemia i kamienie po obu krawędziach (bez strony rzeki i bez wejścia traktu)
 for(let i=0;i<96;i++){const a=i/96*tau,x=Math.sin(a)*39.5,z=Math.cos(a)*39.5;if(x<-31)continue;add('dirt',x,H(x,z)+.05,z,.5,a+Math.PI/2)}
 for(const R of [35.2,43.9]){const n=Math.round(tau*R/2.7);for(let i=0;i<n;i++){const a=(i+rnd()*.3)/n*tau,x=Math.sin(a)*R,z=Math.cos(a)*R;if(x<-31||(Math.abs(x)<13.5&&z>0))continue;add('curb',x,H(x,z)-.12,z,.62+rnd()*.32,rnd()*tau)}}
 // 3. brama na granicy dżungli i osady (z=186, za miejscem lądowania J ok. z=106 i kamerą ok. z=152) z latarniami i znakiem nasiona –
 //    rama dla widoku traktu na plac i wieżę
 const GZ=186,gy=H(0,GZ);add('gate',0,gy-.1,GZ,.82);for(const s of [-1,1]){solid(s*11.1,H(s*11.1,GZ),GZ,1.4,15);add('lantern',s*5.3,gy+8.8,GZ,1)}
 for(const s of [-1,1])for(const dz of [-3,3])add('bloom',s*(13.5+rnd()*2),H(s*14,GZ+dz),GZ+dz,1.1+rnd()*.4,rnd()*tau);
 // 4. Studnia Korzeni na środku placu (punkt centralny osi traktu, przed wieżą)
 const wy=H(0,0);add('well',0,wy-.15,0);for(const s of [-1,1])add('lantern',s*1.95,wy-.15+8.2,0,.7);solid(0,wy,0,4.7,12);
 for(let i=0;i<8;i++){const a=i*tau/8+.2,x=Math.sin(a)*6.6,z=Math.cos(a)*6.6;if(Math.abs(x)<4&&z>0)continue;add('bloom',x,H(x,z),z,.9+rnd()*.3,rnd()*tau)}
 // 5. targ: stragany za handlarzami (handel w habitat.js: x≈±14, z 31–80), front do traktu
 for(const s of [-1,1])for(const z of [46,70]){const x=s*23.6,y=H(x,z);add('stall',x,y,z,1,-s*Math.PI/2);solid(x,y,z-1.7,2.2,6);solid(x,y,z+1.7,2.2,6);add('lantern',x-s*2.3,y+4.2,z+3.3,.75);add('clutter',x+s*1.5,y,z+5.6,.9,rnd()*tau);solid(x+s*1.5,y,z+5.6,2.2,2)}
 // 6. ogród warzywny w płocie po prawej stronie traktu (x 27–41, z 92–128), furtka od traktu
 const fx0=27,fx1=41,fz0=92,fz1=128;
 const seg=(x,z,yaw)=>{add('fence',x,H(x,z),z,1,yaw);solid(x,H(x,z),z,2.6,3)};
 for(let z=fz0+3;z<fz1;z+=6){if(Math.abs(z-110)>2)seg(fx0,z,Math.PI/2);seg(fx1,z,-Math.PI/2)}
 for(let x=fx0+3;x<fx1;x+=6.9){seg(x,fz0,0);seg(x,fz1,Math.PI)}
 add('clutter',fx0-3.5,H(fx0-3.5,96),96,.9,.4);solid(fx0-3.5,H(fx0-3.5,96),96,2.2,2);
 // 7. obejścia chat: krzewy z kwiatami po bokach drzwi, skrzynie/drewno z boku, rabaty
 for(const [j,h] of homes.entries()){
  const t=h.a+Math.PI,c=Math.cos(t),s=Math.sin(t),at=(lx,lz)=>[h.x+h.sc*(lx*c+lz*s),h.z+h.sc*(lz*c-lx*s)];
  for(const lx of [-4.6,4.6]){const [x,z]=at(lx,13.6);add('bloom',x,H(x,z)-.1,z,h.sc*(1.25+.2*rnd()),rnd()*tau)}
  {const [x,z]=at(j%2?-9.5:9.5,12.4);add('clutter',x,H(x,z),z,h.sc*.95,t+(rnd()-.5)+(j%2)*Math.PI);solid(x,H(x,z),z,2.2*h.sc,2)}
  for(const lx of [-7.4,7.4]){const [x,z]=at(lx,15.6);add('bloom',x,H(x,z),z,h.sc*(1+.3*rnd()),rnd()*tau)}
 }
 // 8. kwiaty wzdłuż traktu za krawężnikami (dalej niż latarnie x=±14), nie w ogrodzie
 for(let i=0;i<46;i++){const s=i%2?1:-1,z=48+rnd()*96,x=s*(15.8+rnd()*7);if(x>fx0-1&&z>fz0-2&&z<fz1+2)continue;add('bloom',x,H(x,z),z,.85+rnd()*.5,rnd()*tau)}
 // 9. rzeka: kamienie brzegowe, trzciny, bród z kamieni (z≈35, przejście od chat za rzeką na plac)
 if(fall){
  for(let z=-96;z<132;z+=4.2){
   const f=(z+107)/240,[mid,w]=fall.cross(f);
   for(const s of [-1,1]){
    const x=mid+s*(w+.6+rnd()*1.2);
    if(rnd()<.7)add('curb',x,H(x,z)-.2,z,.8+rnd()*.7,rnd()*tau);
    if(rnd()<.42&&!(Math.abs(z-35)<5)){const xr=mid+s*(w-.4+rnd()*1.4);add('reed',xr,H(xr,z)-.2,z,.8+rnd()*.5,rnd()*tau)}
   }
  }
  const zf=35,[mid,w]=fall.cross((zf+107)/240);
  for(let x=mid-w+1.4;x<mid+w;x+=2.6){const z=zf+(rnd()-.5)*1.1;add('curb',x,H(x,z)+.05,z,1.05+rnd()*.25,rnd()*tau)}
  // pomost i skrzynie przy rzece po stronie placu
  add('clutter',-28,H(-28,76),76,1,.7);solid(-28,H(-28,76),76,2.2,2);add('clutter',-26,H(-26,84),84,1,2.2);solid(-26,H(-26,84),84,2.2,2);
 }
 // 10. kominy (GAIA2): wylot dymu dla każdej chaty. Typ 1 (roof1) ma już dwa wysokie słupy jak kominy – dym z jednego z nich;
 //     pozostałe dostają kamienny komin na połaci dachu (wysokość dachu z promienia w geometrii modelu, raz przy przebudowie).
 const tops=[];
 for(const [j,h] of homes.entries()){
  const k=h.k??0,geos=[mesh(k?'villa'+k:'house')?.geometry,mesh('roof'+k)?.geometry].filter(Boolean),y0=H(h.x,h.z)-.35;
  let lx,lz,top;
  if(k===1){lx=j%2?6:-6;lz=0;top=roofAt(geos,lx,lz)}
  else{lx=j%2?4.6:-4.6;lz=-4.4;const ry=roofAt(geos,lx,lz);if(!(ry>0))continue;
   M.compose(P.set(0,0,0),Q.setFromEuler(E.set(0,h.a+Math.PI,0,'YXZ')),S.setScalar(h.sc));
   const o=P.set(lx,0,lz).applyMatrix4(M);h.chim=[h.x+o.x,y0+(ry-2.3)*h.sc,h.z+o.z,h.sc,h.a+Math.PI]; // rysuje village.lay (zniszczona chata nie ma komina)
   top=ry-2.3+5.1}
  if(!(top>0))continue;
  M.compose(P.set(h.x,y0,h.z),Q.setFromEuler(E.set(0,h.a+Math.PI,0,'YXZ')),S.setScalar(h.sc));
  const w=P.set(lx,top,lz).applyMatrix4(M);tops.push(h.top=[w.x,w.y,w.z])
 }
 bake(mesh('dirt'),flat);if(!pale)bake(mesh('roof9'),solidL);
 return tops
}
// wysokość dachu modelu (układ modelu) w punkcie (x,z): promień w dół na geometrii chaty i jej ozdoby dachu
const RC=new T.Raycaster(),DOWN=new T.Vector3(0,-1,0),probe=new T.Mesh(undefined,new T.MeshBasicMaterial({side:T.DoubleSide}));
function roofAt(geos,x,z){
 let top=-Infinity;RC.set(new T.Vector3(x,300,z),DOWN);
 for(const g of geos){probe.geometry=g;const hit=RC.intersectObject(probe,false)[0];if(hit&&hit.point.y>top)top=hit.point.y}
 return top
}
