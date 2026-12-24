/* SAGA – bryły skutków fabuły (motion/saga.js decyduje, ten plik tylko buduje i zwalnia).
   Osady: geometria scalona, wypalone cieniowanie i barwa dnia jak w habitat.js (MeshBasicMaterial). Przestrzeń: MeshToonMaterial gry.
   Każdy budowniczy zwraca {g, update?(t,dt,night), dispose()}. Materiały i tekstura poświaty są wspólne, geometrie zwalnia dispose(). */
import * as T from 'three';
import {clone as skClone} from 'three/addons/utils/SkeletonUtils.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=Math.PI*2;
const rng=seed=>{let a=seed|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
let glowTex=null;
function glow(){if(glowTex)return glowTex;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
 for(const [t,a] of [[0,1],[.16,.85],[.42,.24],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')');x.fillStyle=g;x.fillRect(0,0,64,64);return glowTex=new T.CanvasTexture(c)}
export const sprite=(color,size,opacity=1)=>{const s=new T.Sprite(new T.SpriteMaterial({map:glow(),color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}));s.scale.setScalar(size);s.userData.o=opacity;return s};
const L0=V(.45,.8,.35).normalize(),_n=V(),_c=new T.Color();
/* parts: [geometria, kolor, [x,y,z], [rx,ry,rz]?, skala?]; bake = cieniowanie w kolorze wierzchołka */
function merge(parts,bake){
 const pos=[],nor=[],col=[],o=new T.Object3D(),nm=new T.Matrix3(),p=V();
 for(const [geo,color,at,rot,sc] of parts){
  const g=geo.index?geo.toNonIndexed():geo;if(g===geo||!g.attributes.normal)g.computeVertexNormals();
  o.position.set(...at);o.rotation.set(...(rot||[0,0,0]));if(Array.isArray(sc))o.scale.set(...sc);else o.scale.setScalar(sc||1);o.updateMatrix();nm.getNormalMatrix(o.matrix);
  const P=g.attributes.position,N=g.attributes.normal;
  for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i).applyMatrix4(o.matrix);_n.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();_c.set(color);
   if(bake)_c.multiplyScalar(.5+.5*Math.max(0,_n.dot(L0)));pos.push(p.x,p.y,p.z);nor.push(_n.x,_n.y,_n.z);col.push(_c.r,_c.g,_c.b)}
  if(g!==geo)g.dispose();geo.dispose()}
 const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(pos,3));out.setAttribute('normal',new T.Float32BufferAttribute(nor,3));out.setAttribute('color',new T.Float32BufferAttribute(col,3));return out}
const box=(x,y,z)=>new T.BoxGeometry(x,y,z),cyl=(a,b,h,n=8,open=false)=>new T.CylinderGeometry(a,b,h,n,1,open);
/* namiot dwuspadowy: przekrój trójkątny, długość l wzdłuż z */
function ridge(w,h,l){const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(0,h);s.lineTo(w/2,0);s.lineTo(-w/2,0);const g=new T.ExtrudeGeometry(s,{depth:l,bevelEnabled:false});g.translate(0,0,-l/2);return g}

export function sagaScene(G,F){
 const flat=new T.MeshBasicMaterial({vertexColors:true}),lit=new T.MeshBasicMaterial({vertexColors:true}),toon=new T.MeshToonMaterial({vertexColors:true,gradientMap:G.toonGrad});
 const stone=new T.MeshToonMaterial({color:0x8d93a6,gradientMap:G.toonGrad,emissive:0x141a2c,vertexColors:true});
 const ice=new T.MeshToonMaterial({color:0x79e6ff,gradientMap:G.toonGrad,emissive:0x1489b8,emissiveIntensity:.55,flatShading:true,transparent:true,opacity:.9});
 const free=g=>{g.removeFromParent();g.traverse(o=>{if(o.isSprite)o.material.dispose();else if(o.geometry&&!o.userData.shared)o.geometry.dispose();if(o.userData.ownMat)o.material.dispose()})};
 const day=k=>{flat.color.setRGB(.116+.98*k,.18+.89*k,.32+.61*k);lit.color.setScalar(1.1+.5*(1-k))};
 const add=(g,geo,mat)=>{const m=new T.Mesh(geo,mat);m.frustumCulled=false;g.add(m);return m};
 const lamps=(list,t,night)=>{for(const s of list){const f=.86+.14*Math.sin(t*7+s.userData.ph)+.06*Math.sin(t*17+s.userData.ph*3);s.material.opacity=s.userData.o*f*(.35+.65*night)}};
 const lamp=(g,list,c,size,x,y,z,o=.9)=>{const s=sprite(c,size,o);s.position.set(x,y,z);s.userData.ph=list.length*1.7;g.add(s);list.push(s);return s};

 /* obóz ocalałych: namioty z płacht transportowca, sznur lamp, ognisko, skrzynie; n = liczba namiotów */
 function camp(h,{n=5,x=46,z=84,seed=1,ark=false,poor=false}={}){
  const g=new T.Group(),R=rng(seed),P=[],W=[],L=[],cloth=ark?[0xd9e4e8,0xb9ccd4,0x8fb0bd]:[0xb9a37c,0x8a6f57,0x6c7c8c,0xa0574a];
  for(let i=0;i<n;i++){const a=i/n*TAU+.5,r=13+R()*3,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r,y=h(px,pz)-.3,yaw=Math.PI/2-a,s=.9+R()*.3,w=7*s,H=5.4*s,l=8.5*s;
   P.push([ridge(w,H,l),cloth[i%cloth.length],[px,y,pz],[0,yaw,0]],[ridge(w*1.06,H*1.03,l*.16),cloth[(i+1)%cloth.length],[px,y,pz],[0,yaw,0]]);
   const c=Math.cos(yaw),q=Math.sin(yaw),dz=-l*.52;
   W.push([ridge(w*.42,H*.66,.25),poor&&i%2?0x20242c:0xffb765,[px+q*dz,y+.1,pz+c*dz],[0,yaw,0]]);
   P.push([box(1.8,1.6,1.8),0x6d5136,[px+q*(dz-1.5)+c*3.4,y+1,pz+c*(dz-1.5)-q*3.4],[0,yaw+.4,0]]);
   if(!(poor&&i%2))lamp(g,L,0xffa84d,9,px+q*(dz-1),y+2.6,pz+c*(dz-1),.75)}
  const y0=h(x,z);
  for(let i=0;i<7;i++){const a=i/7*TAU;P.push([new T.DodecahedronGeometry(.9),0x5a5a62,[x+Math.cos(a)*2.4,y0+.3,z+Math.sin(a)*2.4]])}
  P.push([cyl(.3,.3,4),0x4a3322,[x,y0+.6,z],[1.3,.4,0]],[cyl(.3,.3,4),0x4a3322,[x,y0+.6,z],[1.3,2.4,0]]);
  const fire=lamp(g,L,0xff7a2c,13,x,y0+2.2,z,1);
  /* słupy z lampionami między obozem a drogą */
  const sd=x>0?-1:1,poles=[[x+22*sd,z-14],[x+19*sd,z+4],[x+15*sd,z+19]];poles.forEach(([a,b],i)=>{const y=h(a,b);P.push([cyl(.22,.3,8.5,6),0x4b3a2c,[a,y+4.2,b]]);
   if(i){const [c,d]=poles[i-1],yy=h(c,d);for(let k=1;k<5;k++){const f=k/5,sag=Math.sin(f*Math.PI)*1.5;lamp(g,L,[0xffd27a,0xff9f7a,0xbfe6ff][k%3],3.4,c+(a-c)*f,yy+(y-yy)*f+8.2-sag,d+(b-d)*f,.85)}}});
  if(ark){/* przecięta sekcja kadłuba arki jako dach wspólnej kuchni */
   const ax=x-4,az=z-27,y=h(ax,az);P.push([new T.CylinderGeometry(8,8,20,14,1,true,-Math.PI/2,Math.PI),0xc9d6dc,[ax,y-.5,az],[-Math.PI/2,0,Math.PI/2]],[new T.CylinderGeometry(8.3,8.3,1.2,14,1,true,-Math.PI/2,Math.PI),0x3b8ea6,[ax-6,y-.5,az],[-Math.PI/2,0,Math.PI/2]],[new T.CylinderGeometry(8.3,8.3,1.2,14,1,true,-Math.PI/2,Math.PI),0x3b8ea6,[ax+6,y-.5,az],[-Math.PI/2,0,Math.PI/2]]);
   for(let i=0;i<8;i++){const px=ax-10+i*2.9;P.push([new T.CapsuleGeometry(1,2.6,3,8),0xdfeef2,[px,h(px,az+13)+2,az+13],[.25,0,0]]);W.push([box(.9,1.5,.2),i<3?0x9cf2ff:0x2a4a55,[px,h(px,az+13)+2.5,az+14.05],[.25,0,0]])}
   lamp(g,L,0x8fe9ff,16,ax,y+4,az,.5)}
  for(const m of [add(g,merge(P,true),flat),add(g,merge(W,false),lit)])m.material.side=T.DoubleSide;
  return {g,update(t,dt,night){lamps(L,t,night);fire.material.opacity=.7+.2*Math.sin(t*9)+.1*Math.sin(t*23);fire.scale.setScalar(12+1.6*Math.sin(t*11));
    if(Math.random()<dt*2.2){const p=V(x,y0+3.4,z).applyMatrix4(g.matrixWorld),u=V(0,1,0).transformDirection(g.matrixWorld);G.emit(p.x,p.y,p.z,u.x*6,u.y*6,u.z*6,1.6,1.5,0x3d3a40,.6)}},dispose:()=>free(g)}}

 /* żar Słońca na Sardze: 'well' paruje w studni, 'tower' świeci na wieży, 'gone' zamarznięta cembrowina; dim = połówka */
 function ember(h,place,dim){
  const g=new T.Group(),P=[],W=[],L=[],y=h(0,0),frozen=place==='gone',hot=place==='well';
  for(let i=0;i<12;i++){const a=i/12*TAU;P.push([box(2.7,3.4,1.5),i%2?0xc98a5a:0xb5774c,[Math.cos(a)*4.7,y+1.4,Math.sin(a)*4.7],[0,Math.PI/2-a,0]])}
  P.push([cyl(5.6,6,.7,18),0x96603f,[0,y,0]]);
  for(const s of [-1,1])P.push([cyl(.38,.5,10,6),0x6a4128,[s*5.2,y+5,0]]);
  P.push([cyl(.32,.32,12,6),0x6a4128,[0,y+9.7,0],[0,0,Math.PI/2]],[cyl(.75,.75,3,8),0x8a5636,[0,y+9.7,0],[0,0,Math.PI/2]]);
  W.push([new T.CircleGeometry(4.3,20),frozen?0xcfeaff:hot?(dim?0xd98a4a:0xffb25a):0x2f8f9a,[0,y+2.5,0],[-Math.PI/2,0,0]]);
  if(frozen){for(let i=0;i<16;i++){const a=i/16*TAU,q=.7+.6*((i*7)%5)/5;P.push([new T.ConeGeometry(.34*q,2.6*q,5),0xdff4ff,[Math.cos(a)*5.6,y+2.1-1.1*q,Math.sin(a)*5.6],[Math.PI,0,0]])}
   P.push([cyl(5.1,5.1,.35,18,true),0xeaf8ff,[0,y+3.2,0]],[cyl(.9,.7,1.5,10),0x7a5a40,[2,y+3.4,1.2],[1.2,0,.4]])}
  let orb=null,beam=null,halo=null;const k=dim?.68:1;
  const ty=h(0,-121)+58.5,at=hot?V(0,y+6.6,0):V(0,ty+9,-121);
  if(!frozen){orb=new T.Mesh(new T.IcosahedronGeometry((hot?1.25:2.6)*k,2),new T.MeshBasicMaterial({color:0xfff0b8}));orb.userData.ownMat=true;orb.position.copy(at);g.add(orb);
   halo=lamp(g,[],0xffa63a,(hot?22:62)*k,at.x,at.y,at.z,1);
   if(hot)P.push([cyl(.09,.09,2.4,4),0x3a2618,[0,y+8.6,0]]);
   else{P.push([cyl(4.6,3.4,1.2,12),0x8a5636,[0,ty+5.5,-121]],[cyl(.5,.8,6,6),0x6a4128,[0,ty+2.6,-121]]);for(let i=0;i<4;i++){const a=i/4*TAU+.4;P.push([cyl(.3,.3,7,5),0x6a4128,[Math.cos(a)*3.8,ty+9,-121+Math.sin(a)*3.8]])}P.push([new T.ConeGeometry(5.4,3.4,10),0x9d4b33,[0,ty+14,-121]]);
    beam=new T.Mesh(new T.CylinderGeometry(16*k,3,420,20,1,true),new T.MeshBasicMaterial({color:0xffb04a,transparent:true,opacity:.1*k,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));beam.userData.ownMat=true;beam.position.set(0,ty+228,-121);g.add(beam)}}
  add(g,merge(P,true),flat).material.side=T.DoubleSide;add(g,merge(W,false),lit);
  return {g,update(t,dt,night){if(!orb)return;const f=.92+.08*Math.sin(t*2.3)+.04*Math.sin(t*7.7);halo.scale.setScalar((hot?22:62)*k*f);halo.material.opacity=(hot?.75:.6)+.25*night;orb.rotation.y=t*.6;if(beam)beam.material.opacity=k*(.05+.13*night)*f;
    if(hot&&Math.random()<dt*9*k){const a=Math.random()*TAU,r=Math.random()*3.4,p=V(Math.cos(a)*r,y+3,Math.sin(a)*r).applyMatrix4(g.matrixWorld),u=V(0,1,0).transformDirection(g.matrixWorld);G.emit(p.x,p.y,p.z,u.x*4.5,u.y*4.5,u.z*4.5,1.7,1.9,0xcfd8de,.42)}},dispose:()=>free(g)}}

 /* zapalone schronienie: lampa i ława przy strażniku ocalonej osady (tu budzi się bohater po porażce) */
 function shelter(h){
  const g=new T.Group(),P=[],W=[],L=[],x=-13,z=30,y=h(x,z);
  P.push([box(9,.5,3.4),0x7a5a3c,[x,y+1.6,z]],[box(.7,1.6,3),0x5f452e,[x-3.6,y+.8,z]],[box(.7,1.6,3),0x5f452e,[x+3.6,y+.8,z]],[box(8.2,.5,3),0xb8453f,[x,y+2.05,z]],[box(2,.8,2.6),0xe8dcc2,[x-2.8,y+2.6,z]],
   [cyl(.25,.3,9,6),0x4b3a2c,[x-5.6,y+4.5,z]],[cyl(.25,.3,9,6),0x4b3a2c,[x+5.6,y+4.5,z]],[ridge(6.4,2.6,13),0x2f7f78,[x,y+8.6,z],[0,Math.PI/2,0]]);
  W.push([box(1,1.3,1),0xffd68a,[x+3.9,y+7.6,z]]);lamp(g,L,0xffc46a,12,x+3.9,y+7.6,z,.9);
  add(g,merge(P,true),flat).material.side=T.DoubleSide;add(g,merge(W,false),lit);
  return {g,update(t,dt,night){lamps(L,t,night)},dispose:()=>free(g)}}

 /* kamienny Meridian: poza bohatera (klip) wypalona do bryły, twarz wybita, brak lewego przedramienia; h = wysokość */
 function heroStatue(H0){
  const src=G.heroModel.children.find(o=>{let s=false;o.traverse(q=>{if(q.isSkinnedMesh)s=true});return s});if(!src)return null;
  const m=skClone(src);m.position.set(0,0,0);m.rotation.set(0,0,0);const mix=new T.AnimationMixer(m),clip=G.acts.Walking.getClip();mix.clipAction(clip).play();mix.setTime(clip.duration*.1);m.updateMatrixWorld(true);
  let sk=null;m.traverse(o=>{if(o.isSkinnedMesh&&(!sk||o.geometry.attributes.position.count>sk.geometry.attributes.position.count))sk=o});sk.skeleton.update();
  const bone=n=>{let b=null;m.traverse(o=>{if(o.isBone&&o.name.replace(/^mixamorig:?/,'')===n)b=o});return b?b.getWorldPosition(V()):null};
  const geo=sk.geometry,A=geo.attributes.position,ix=geo.index,pts=[],p=V(),bb=new T.Box3();
  for(let i=0;i<A.count;i++){p.fromBufferAttribute(A,i);sk.applyBoneTransform(i,p);p.applyMatrix4(sk.matrixWorld);pts.push(p.x,p.y,p.z);bb.expandByPoint(p)}
  const k=H0/(bb.max.y-bb.min.y),c=bb.getCenter(V()),head=bone('Head')||V(c.x,bb.max.y,c.z),top=bone('HeadTop_End')||bone('Head_end'),hand=bone('RightHand'),wrist=bone('RightForeArm');
  const face=head.clone();if(top)face.lerp(top,.45);else face.y+=(bb.max.y-bb.min.y)*.045;const tall=bb.max.y-bb.min.y,fr=tall*.027;
  /* przód głowy: najdalszy z punktów na wysokości twarzy; misa wchodzi w głowę, nie zjada jej całej */
  let fz=-1e9;for(let i=0;i<pts.length;i+=3)if(Math.abs(pts[i+1]-face.y)<fr*.7&&Math.abs(pts[i]-face.x)<fr*.7)fz=Math.max(fz,pts[i+2]);face.z=fz-fr*.2;
  /* brak lewego przedramienia: trójkąty prowadzone przez kości za łokciem */
  const names=sk.skeleton.bones.map(b=>b.name.replace(/^mixamorig:?/,'')),off=names.map(n=>/^LeftForeArm|^LeftHand/.test(n)),SI=geo.attributes.skinIndex,SW=geo.attributes.skinWeight;
  const lost=i=>['getX','getY','getZ','getW'].reduce((w,f)=>w+(off[SI[f](i)]?SW[f](i):0),0)>.55;
  const pos=[],col=[],a=V(),b=V(),d=V(),m0=V(),n=ix?ix.count:A.count,R=rng(5);
  for(let i=0;i<n;i+=3){const I=[0,1,2].map(j=>ix?ix.getX(i+j):i+j);a.fromArray(pts,I[0]*3);b.fromArray(pts,I[1]*3);d.fromArray(pts,I[2]*3);m0.copy(a).add(b).add(d).divideScalar(3);
   if(m0.distanceTo(face)<fr)continue;if(lost(I[0])&&lost(I[1]))continue;
   const near=1-Math.min(1,Math.max(0,m0.distanceTo(face)/fr-1)/.55),q=.78+.22*Math.sin(m0.y*31+m0.x*17)*Math.sin(m0.z*23)+(R()-.5)*.1,v=q*(1-.45*near);
   for(const u of [a,b,d]){pos.push((u.x-c.x)*k,(u.y-bb.min.y)*k,(u.z-c.z)*k);col.push(v,v*.99,v*1.03)}}
  const g1=new T.BufferGeometry();g1.setAttribute('position',new T.Float32BufferAttribute(pos,3));g1.setAttribute('color',new T.Float32BufferAttribute(col,3));g1.computeVertexNormals();mix.stopAllAction();mix.uncacheRoot(m);
  const f=u=>u?V((u.x-c.x)*k,(u.y-bb.min.y)*k,(u.z-c.z)*k):null;return {geo:g1,face:f(face),fr:fr*k,hand:f(hand),wrist:f(wrist)}}
 function statue(){
  const g=new T.Group(),S=heroStatue(2400);if(!S)return null;const body=new T.Group();g.add(body);add(body,S.geo,stone);
  const P=[],c=0xb9bfcf,hand=S.hand||V(400,1200,300);
  /* wnętrze twarzy: ciemna misa i rysy na zewnątrz */
  const inner=new T.Mesh(new T.SphereGeometry(S.fr*1.06,20,14,0,TAU,0,Math.PI*.56),new T.MeshBasicMaterial({color:0x04040a,side:T.BackSide,fog:false}));inner.userData.ownMat=true;inner.rotation.x=-Math.PI/2;inner.position.copy(S.face);inner.position.z-=S.fr*.1;body.add(inner);
  /* złamane ostrze w prawej dłoni, cokół i odłamki */
  const dir=S.wrist?hand.clone().sub(S.wrist).normalize():V(0,-1,.4).normalize(),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),V(dir.x*.3,.25,.95).normalize()),e=new T.Euler().setFromQuaternion(q),y=V(0,1,0).applyQuaternion(q);
  P.push([box(70,620,16),0xd7dbe6,hand.clone().addScaledVector(y,330).toArray(),[e.x,e.y,e.z]],[box(190,34,40),c,hand.clone().addScaledVector(y,20).toArray(),[e.x,e.y,e.z]],
   [new T.CylinderGeometry(620,780,220,9),0x8a90a4,[0,-110,0]],[new T.CylinderGeometry(780,430,700,9),0x6f7589,[0,-570,0],[0,.3,0]]);
  const R=rng(9);for(let i=0;i<26;i++){const a=R()*TAU,r=900+R()*900,s=30+R()*R()*170;P.push([new T.DodecahedronGeometry(s),R()<.5?0x7f869b:0x676d80,[Math.cos(a)*r,-700+R()*1700,Math.sin(a)*r],[R()*6,R()*6,R()*6],[1,.55+R()*.4,.8]])}
  P.push([box(66,340,16),0xd7dbe6,[760,520,820],[.7,.2,1.1]]);
  add(body,merge(P),stone);
  /* lampy pomiarowe Oddy, łódka i podest przy twarzy */
  const L=[],tool=new T.Group();g.add(tool);const Q=[[box(150,14,90),0x7a5a3c,[S.face.x+300,S.face.y-170,S.face.z+330]],[box(60,40,34),0x2f7f78,[S.face.x+340,S.face.y-140,S.face.z+330]],[cyl(3,3,130,5),0x4b3a2c,[S.face.x+245,S.face.y-100,S.face.z+330]]];
  add(tool,merge(Q),toon);const work=[lamp(tool,L,0xffd68a,150,S.face.x+245,S.face.y-30,S.face.z+330),lamp(tool,L,0xffe7b8,120,S.face.x+150,S.face.y-60,S.face.z+230,.4),lamp(tool,L,0xffd68a,110,hand.x+120,hand.y+60,hand.z+110)];
  const eye=lamp(tool,[],0xffb04a,S.fr*3.4,S.face.x,S.face.y,S.face.z-S.fr*.1,.0);
  /* pielgrzymi: 60 latarni krążących spiralą */
  const N=60,pp=new Float32Array(N*3),pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));const pil=new T.Points(pg,new T.PointsMaterial({map:glow(),color:0xffc46a,size:115,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));pil.userData.ownMat=true;pil.frustumCulled=false;pil.visible=false;g.add(pil);
  const buoy=sprite(0xff4a3a,150,.9);buoy.position.set(0,2700,0);buoy.visible=false;g.add(buoy);
  let mode=null;
  return {g,face:S.face,hand,setMode(m){mode=m;tool.visible=m!=='hide'&&m!=='broken';pil.visible=m==='announce';buoy.visible=m==='hide';body.visible=m!=='broken'},
   update(t){for(const s of L)s.material.opacity=s.userData.o*(.9+.1*Math.sin(t*3+s.userData.ph));eye.material.opacity=mode==='announce'?.55+.2*Math.sin(t*1.3):0;
    if(mode==='hide')buoy.material.opacity=(t%3)<.35?1:.06;
    if(pil.visible){for(let i=0;i<N;i++){const f=(i/N+t*.004)%1,a=f*TAU*5+i*.2,r=950-420*f+60*Math.sin(t*.4+i);pp[i*3]=Math.cos(a)*r;pp[i*3+1]=-100+f*2500+18*Math.sin(t*.8+i*2);pp[i*3+2]=Math.sin(a)*r}pg.attributes.position.needsUpdate=true}},
   dispose:()=>{free(g)}}}
 /* co zostaje po przecięciu posągu: dłoń z ostrzem, odłamki, zgaszona łódka */
 function shards(){
  const g=new T.Group(),P=[],R=rng(17);for(let i=0;i<46;i++){const a=R()*TAU,r=200+R()*1500,s=40+R()*R()*260;P.push([new T.DodecahedronGeometry(s),[0x7f869b,0x676d80,0xa2a8ba][i%3],[Math.cos(a)*r,R()*2300-300,Math.sin(a)*r],[R()*6,R()*6,R()*6],[1,.5+R()*.4,.75]])}
  P.push([box(70,620,16),0xd7dbe6,[120,1250,300],[.4,.3,.9]],[box(190,34,40),0xb9bfcf,[330,990,200],[.4,.3,.9]],[box(150,14,90),0x4a3624,[520,1700,420],[.6,.2,.8]]);
  add(g,merge(P),stone);const s=sprite(0xff6a3a,60,.5);s.position.set(520,1730,420);g.add(s);
  return {g,update(t){g.rotation.y=t*.004;s.material.opacity=Math.sin(t*11)>.72?.6:.04},dispose:()=>free(g)}}

 /* kryształowa kotwa */
 function spike(len=520){const m=new T.Group(),R=rng(len|0),P=[];P.push([new T.OctahedronGeometry(1),0xffffff,[0,0,0],[0,0,0],[58,len*.5,58]]);for(let i=0;i<6;i++){const a=i/6*TAU,k=.3+R()*.35;P.push([new T.OctahedronGeometry(1),0xffffff,[Math.cos(a)*48,-len*(.12+.2*R()),Math.sin(a)*48],[Math.sin(a)*.5,0,-Math.cos(a)*.5],[26,len*.5*k,26]])}
  const o=add(m,merge(P),ice);o.frustumCulled=true;const s=sprite(0x59dcff,len*.75,.42);m.add(s);m.userData.glow=s;return m}
 /* arka: frachtowiec gry w bieli, okna śpiących i dyżurka Bolka */
 function ark(){const g=F.cosmos.make('freighter'),z=g.userData.size,k=2.3,w=new T.Group();g.scale.setScalar(k);w.add(g);g.traverse(o=>{if(o.isMesh&&o.material){o.material=o.material.clone();o.material.color?.lerp(new T.Color(0xe4f4fa),.6);o.userData.ownMat=true;o.userData.shared=true}});
  const L=[],hx=z.x*k*.5,hz=z.z*k*.5;for(let i=0;i<12;i++)for(const s of [-1,1])lamp(w,L,0x9fe9ff,34,s*hx*.72,(i%2?18:-14),-hz*.72+i*hz*.13,.8);
  const bolko=lamp(w,L,0xffc46a,95,0,z.y*k*.52,hz*.55,1);const eng=[-1,1].map(s=>{const e=sprite(0x8fe9ff,240,0);e.position.set(s*hx*.35,0,-hz);w.add(e);return e});
  let on=1,run=0;return {g:w,size:z.clone().multiplyScalar(k),set(o,r){on=o;run=r},update(t){for(const [i,s] of L.entries())s.material.opacity=s===bolko?(Math.sin(t*6)>-.2&&Math.sin(t*1.1)>-.6?1:.15)*on:s.userData.o*on*(run?1:(i%5?.35:.9))*(.9+.1*Math.sin(t*2+i));for(const e of eng)e.material.opacity=run*(.8+.2*Math.sin(t*19))},dispose:()=>free(w)}}
 /* pole kapsuł: lit = ile jeszcze świeci */
 function pods(n,litN,seed=3){const g=new T.Group(),R=rng(seed),P=[],W=[],L=[];
  for(let i=0;i<n;i++){const p=[(R()-.5)*1500,(R()-.5)*700,(R()-.5)*1700],r=[R()*6,R()*6,R()*6],e=new T.Euler(...r),f=V(0,6,17).applyEuler(e);P.push([new T.CapsuleGeometry(15,42,4,10),0xc2d3da,p,r]);W.push([box(15,24,3),i<litN?0xa8f4ff:0x0c161c,[p[0]+f.x,p[1]+f.y,p[2]+f.z],r]);if(i<litN)lamp(g,L,0x8fe9ff,80,...p,.6)}
  for(let i=0;i<14;i++)P.push([box(60+R()*140,6,40+R()*90),0x8fa3ad,[(R()-.5)*1300,(R()-.5)*600,(R()-.5)*1500],[R()*6,R()*6,R()*6]]);
  add(g,merge(P),toon);add(g,merge(W),lit);return {g,update(t){g.rotation.y=t*.006;for(const s of L)s.material.opacity=s.userData.o*(.75+.25*Math.sin(t*1.7+s.userData.ph))},dispose:()=>free(g)}}

 /* okręt Dominium pod białym znacznikiem */
 function envoy(scale=1.5){const m=F.cosmos.make('fighter'),w=new T.Group(),z=m.userData.size;m.scale.setScalar(scale);w.add(m);m.traverse(o=>{if(o.isMesh&&o.material){o.material=o.material.clone();o.material.color?.lerp(new T.Color(0x8f2438),.45);o.userData.ownMat=true;o.userData.shared=true}});
  const flag=new T.Mesh(new T.PlaneGeometry(46,30,6,1),new T.MeshBasicMaterial({color:0xf6f3e6,side:T.DoubleSide}));flag.userData.ownMat=true;flag.position.set(0,z.y*scale*.5+44,-z.z*scale*.28);w.add(flag);
  const pole=add(w,cyl(1.4,1.4,62,5).toNonIndexed(),flag.material);pole.position.set(0,z.y*scale*.5+28,-z.z*scale*.28+24);flag.rotation.y=Math.PI/2;
  const L=[];lamp(w,L,0xfff6d8,120,0,z.y*scale*.5+64,-z.z*scale*.28+24,.9);for(const s of [-1,1])lamp(w,L,0xffc65a,58,s*z.x*scale*.42,0,0,.9);lamp(w,L,0xffd890,130,0,0,-z.z*scale*.5,.8);
  w.userData.size=z.clone().multiplyScalar(scale);
  return {g:w,update(t){for(const s of L)s.material.opacity=s.userData.o*(.85+.15*Math.sin(t*2.2+s.userData.ph));const p=flag.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(t*5+p.getX(i)*.12)*3*(p.getX(i)+23)/46);p.needsUpdate=true},dispose:()=>free(w)}}
 function hulk(){const m=F.cosmos.make('fighter'),w=new T.Group();m.scale.setScalar(1.5);w.add(m);m.traverse(o=>{if(o.isMesh&&o.material){o.material=o.material.clone();o.material.color?.multiplyScalar(.13);if(o.material.emissive)o.material.emissive.setRGB(.02,.008,0);o.userData.ownMat=true;o.userData.shared=true}});
  const s=sprite(0xff5a1c,70,.8);s.position.set(12,8,-30);w.add(s);return {g:w,update(t){s.material.opacity=.35+.3*Math.sin(t*6)*Math.sin(t*2.3)},dispose:()=>free(w)}}

 /* osada na stworzonym świecie: domy ze światłem w oknach, młyn, prom; at(dx,dz) -> {p,up} punkt na powierzchni */
 function village(at,stage,seed){
  const g=new T.Group(),R=rng(seed),P=[],W=[],L=[],o=new T.Object3D(),X=V(),Z=V(),M=new T.Matrix4();
  const put=(dx,dz,yaw,parts,wins)=>{const {p,up}=at(dx,dz);X.set(Math.cos(yaw),.0,Math.sin(yaw));X.addScaledVector(up,-X.dot(up)).normalize();Z.crossVectors(X,up);M.makeBasis(X,up,Z);const q=new T.Quaternion().setFromRotationMatrix(M);
   for(const [src,dst] of [[parts,P],[wins,W]])for(const [geo,c,pos,rot] of src){o.position.set(...pos);o.rotation.set(...(rot||[0,0,0]));o.updateMatrix();geo.applyMatrix4(o.matrix);const e=new T.Euler().setFromQuaternion(q);dst.push([geo,c,p.toArray(),[e.x,e.y,e.z]])}return {p,up,q}};
  const col=[];const n=stage>=3?13:7;for(let i=0;i<n;i++){const a=i*2.4,r=i?46+i*13:0,dx=Math.cos(a)*r,dz=Math.sin(a)*r,s=1+R()*.35,w=21*s,H=15*s,l=27*s,wall=[0xd8c6a2,0xc7b08a,0xb99d7c][i%3],roof=[0x9d4b33,0x3f6f7a,0x7a5636][i%3];
   const {p,up}=put(dx,dz,R()*6.28,[[box(w,H+6,l),wall,[0,H/2-5,0]],[ridge(w*1.24,H*.8,l*1.14),roof,[0,H-2,0]],[box(3.4,H*.9,3.4),0x6b5a4c,[w*.25,H*1.45,l*.2]]],[[box(4.4,5,.6),0xffc56e,[-w*.22,H*.45,l/2+.2]],[box(4.4,5,.6),0xffc56e,[w*.22,H*.45,l/2+.2]],[box(.6,5,4.4),0xffc56e,[w/2+.2,H*.45,0]],[box(.6,5,4.4),0xffb050,[-w/2-.2,H*.45,l*.2]]]);
   col.push(p.x,p.y,p.z,w*.56,H*1.6);const s2=lamp(g,L,0xffb45a,66,...p.clone().addScaledVector(up,H*.5).toArray(),.55);s2.userData.o=.55}
  /* młyn */
  const mill=put(96,-34,.6,[[cyl(9,13,40,10),0xe2d4b4,[0,18,0]],[new T.ConeGeometry(12,13,10),0x9d4b33,[0,44,0]]],[[box(4,6,.6),0xffc56e,[0,12,12.4]]]);
  col.push(mill.p.x,mill.p.y,mill.p.z,13,46);const sails=new T.Group();const sg=merge([0,1,2,3].map(i=>[box(4.6,30,.7),0xefe6cf,[Math.sin(i*TAU/4)*16,Math.cos(i*TAU/4)*16,0],[0,0,-i*TAU/4]]));add(sails,sg,toon);sails.position.copy(mill.p).addScaledVector(mill.up,37);sails.quaternion.copy(mill.q);sails.translateZ(14);g.add(sails);const sq=sails.quaternion.clone();
  add(g,merge(P),toon);add(g,merge(W),lit);
  /* światło widoczne z orbity i prom kursujący do osady */
  const c=at(0,0),far=sprite(0xffc05a,stage>=3?760:470,.8);far.position.copy(c.p).addScaledVector(c.up,60);g.add(far);
  const boat=F.mkShip(46);boat.removeFromParent();g.add(boat);const bl=sprite(0xffe0a0,60,.9);boat.add(bl);bl.scale.setScalar(1.6);
  const side=V().crossVectors(c.up,V(0,.3,1)).normalize(),z=V();
  return {g,center:c.p.clone(),up:c.up.clone(),col,update(t,dt,night,d){for(const s of L){s.material.opacity=s.userData.o*(.25+.75*night);s.visible=d<9000}far.material.opacity=(.16+.84*night)*Math.min(1,Math.max(0,(d-900)/1600))*.85;sails.quaternion.copy(sq).multiply(new T.Quaternion().setFromAxisAngle(z.set(0,0,1),t*.5));
    const f=(t*.021+seed%7*.1)%1,h=f<.42?Math.pow(1-f/.42,2):f<.6?0:Math.pow((f-.6)/.4,2),lift=26+h*3600;boat.position.copy(c.p).addScaledVector(c.up,lift).addScaledVector(side,70+h*2600);const dir=f<.5?-1:1;z.copy(c.up).multiplyScalar(dir*h).addScaledVector(side,dir*(.4+h)).normalize();boat.quaternion.slerp(new T.Quaternion().setFromUnitVectors(V(0,0,1),z),.08);boat.visible=d<16000},
   dispose:()=>{boat.traverse(q=>{if(q.isMesh)q.userData.shared=true});free(g)}}}

 /* pies Oriona: gwiazdozbiór przy stopach olbrzyma; size = długość */
 function starDog(size){
  const g=new T.Group(),N=[[-.5,.42],[-.33,.5],[-.3,.3],[-.2,.36],[.25,.34],[.42,.56],[.3,.18],[.34,0],[.2,.0],[-.18,.17],[-.14,0],[-.26,0],[-.42,.33]],E=[[0,1],[1,3],[3,4],[4,5],[4,6],[6,7],[6,8],[3,9],[9,10],[9,11],[0,12],[12,2],[2,3]],pos=[];
  for(const [a,b] of E)pos.push(N[a][0]*size,N[a][1]*size,0,N[b][0]*size,N[b][1]*size,0);const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const ln=new T.LineSegments(lg,new T.LineBasicMaterial({color:0x9fd4ff,transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false}));ln.userData.ownMat=true;g.add(ln);
  const sh=new T.Shape();[[-.52,.41],[-.34,.53],[-.24,.5],[-.17,.38],[.02,.36],[.25,.37],[.34,.44],[.43,.58],[.39,.4],[.33,.26],[.3,.14],[.36,.0],[.3,.0],[.24,.12],[.18,.0],[.12,.02],[.18,.2],[.02,.17],[-.13,.16],[-.11,0],[-.17,0],[-.21,.13],[-.24,0],[-.3,0],[-.29,.2],[-.33,.32],[-.45,.33]].forEach(([x,y],i)=>i?sh.lineTo(x*size,y*size):sh.moveTo(x*size,y*size));
  const fur=new T.Mesh(new T.ShapeGeometry(sh),new T.MeshBasicMaterial({color:0x4f8fe0,transparent:true,opacity:.34,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));fur.userData.ownMat=true;fur.position.z=-.5;g.add(fur);
  const st=N.map(([x,y],i)=>{const s=sprite(i===2?0xffc65a:0xd8ecff,size*(i===2?.17:i===0||i===5?.12:.085),1);s.position.set(x*size,y*size,0);g.add(s);return s}),tail=st[5],ty=tail.position.y;g.traverse(o=>{o.renderOrder=4}); // po powłoce atmosfery, która inaczej zamalowuje poświatę na tle nieba
 
  return {g,update(t){st.forEach((s,i)=>s.material.opacity=.75+.25*Math.sin(t*1.9+i*2.1));const w=Math.sin(t*5)*Math.max(0,Math.sin(t*.7))*size*.035;tail.position.y=ty+w;const p=lg.attributes.position;p.setY(7,ty+w);p.needsUpdate=true},dispose:()=>free(g)}}

 /* latarnie po zniszczonym świecie: dryfują tam, gdzie były osady */
 function lanterns(R0,seed){const n=140,R=rng(seed),b=[],pos=new Float32Array(n*3),g=new T.Group(),geo=new T.BufferGeometry();for(let i=0;i<n;i++){const y=R()*2-1,a=R()*TAU,r=R0*(.3+.62*R()),q=Math.sqrt(1-y*y);b.push([Math.cos(a)*q*r,y*r,Math.sin(a)*q*r,R()*6.28])}
  geo.setAttribute('position',new T.BufferAttribute(pos,3));const p=new T.Points(geo,new T.PointsMaterial({map:glow(),color:0xffb45a,size:Math.max(120,R0*.05),transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));p.userData.ownMat=true;p.frustumCulled=false;g.add(p);let age=0;
  return {g,update(t,dt){age+=dt;p.material.opacity=Math.min(.95,age*.25)*(.85+.15*Math.sin(t*1.1));const k=1+age*.0022;for(let i=0;i<n;i++){const v=b[i];pos[i*3]=v[0]*k+Math.sin(t*.2+v[3])*R0*.01;pos[i*3+1]=v[1]*k+Math.cos(t*.17+v[3])*R0*.01;pos[i*3+2]=v[2]*k}geo.attributes.position.needsUpdate=true},dispose:()=>free(g)}}
 return {day,camp,ember,shelter,statue,shards,spike,ark,pods,envoy,hulk,village,starDog,lanterns,sprite,free}
}
