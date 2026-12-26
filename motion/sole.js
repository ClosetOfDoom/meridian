import * as T from 'three';
/* SOLE: pomiar i nakładka kontaktu podeszwy z gruntem (?dev=1&stopy=1 oraz testy test/godlike/stopy).
   Punkty to prawdziwe wierzchołki spodu buta (y < 2,2 cm w pozie wiązania), ułożone tym samym szkieletem co obraz; nie kości.
   Grunt to trójkąty narysowanej siatki planety (z kraterami), nie funkcja wysokości; różnica obu jest podawana osobno (fn).
   Odległość ze znakiem, w jednostkach gry i w procentach wzrostu: > 0 szczelina, < 0 but pod ziemią. */
const TALL=1.9; // wzrost modelu w metrach siatki
export function soleProbe(G,F){
 const V=()=>new T.Vector3(),v=V(),n=V(),o=V(),d=V(),hit=V(),a=V(),b=V(),c=V(),ray=new T.Ray(),inv=new T.Matrix4();
 let mesh=null,pts=null;
 function markers(){
  G.heroModel.traverse(m=>{if(!mesh&&m.isSkinnedMesh)mesh=m});if(!mesh)return null;
  const g=mesh.geometry,p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,K=['getX','getY','getZ','getW'],names=mesh.skeleton.bones.map(x=>x.name),out={L:{heel:[],mid:[],toe:[]},R:{heel:[],mid:[],toe:[]}},seen=new Set();
  for(let i=0;i<p.count;i++){if(p.getY(i)>.022)continue;let side=null;for(const k of K)if(sw[k](i)>.5){const q=names[si[k](i)];const m=/(Left|Right)(Foot|ToeBase)/.exec(q);if(m)side=m[1][0]}
   if(!side)continue;const z=p.getZ(i),key=side+Math.round(p.getX(i)*100)+','+Math.round(z*100);if(seen.has(key))continue;seen.add(key);
   out[side][z<-.055?'heel':z>.095?'toe':'mid'].push(i)}
  return out}
 /* trójkąty siatki planety w pobliżu bohatera (układ planety); odświeżane po 6 j. ruchu albo zmianie siatki */
 let near=null;
 function local(pl){
  const m=pl.mesh,g=m.geometry,at=G.H.pos;if(near&&near.g===g&&near.at.distanceTo(at)<6&&near.pl===pl)return near.t;
  const p=g.attributes.position,ix=g.index,t=[];m.updateWorldMatrix(true,false);inv.copy(m.matrixWorld).invert();const h=v.copy(at).applyMatrix4(inv).clone(),L=ix?ix.count:p.count,R=pl.R*.06+400,sc=m.matrixWorld.getMaxScaleOnAxis();
  for(let i=0;i<L;i+=3){const i0=ix?ix.getX(i):i;a.fromBufferAttribute(p,i0);if(Math.abs(a.x-h.x)>R/sc||Math.abs(a.y-h.y)>R/sc||Math.abs(a.z-h.z)>R/sc)continue;
   b.fromBufferAttribute(p,ix?ix.getX(i+1):i+1);c.fromBufferAttribute(p,ix?ix.getX(i+2):i+2);
   const box=new T.Box3().setFromPoints([a,b,c]).expandByScalar(14/sc);if(!box.containsPoint(h))continue;t.push([a.clone(),b.clone(),c.clone()].map(q=>q.applyMatrix4(m.matrixWorld)))}
  near={g,pl,at:at.clone(),t};return t}
 function surf(pl,q){ // promień narysowanego gruntu pod punktem q
  if(pl.sanct)return pl.floor(d.copy(q).sub(pl.ctr).normalize());
  const t=local(pl);n.copy(q).sub(pl.ctr).normalize();ray.origin.copy(pl.ctr);ray.direction.copy(n);let r=null;
  for(const [x,y,z] of t)if(ray.intersectTriangle(x,y,z,false,hit)){const l=hit.distanceTo(pl.ctr);if(r===null||l>r)r=l}
  return r}
 const feet={L:null,R:null},prev={L:null,R:null};
 const api={get ready(){return !!(pts??=markers())},get pts(){return pts},feet,surf,tris:()=>near?.t||[],
 /* wywoływać po ustawieniu szkieletu (po klatce gry) */
 measure(dt=0){
  const pl=F.landed;if(!pl||!api.ready)return null;const tall=TALL*(G.hscale||4.6)*(G.S.grow||1);
  G.heroRoot.updateWorldMatrix(true,true);if(mesh.bindMode==='attached')mesh.bindMatrixInverse.copy(mesh.matrixWorld).invert();/* updateWorldMatrix tego nie robi (robi to dopiero render) */mesh.skeleton.update();
  const ik=window.__MS?.ik,res={tall,ja:F.ja||0,swim:F.swim||0,v:F.stepInfo?.v||0};
  for(const s of ['L','R']){const f={};let low=1e9,lowP=null,sum=0,cnt=0;const cen=V();
   for(const part of ['heel','mid','toe']){let m=1e9;for(const i of pts[s][part]){mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);const q=v.clone(),r=surf(pl,q);if(r===null)continue;const h=q.distanceTo(pl.ctr)-r;cen.add(q);sum+=h;cnt++;if(h<m){m=h;f[part+'P']=q}if(h<low){low=h;lowP=q}}f[part]=m===1e9?null:m}
   f.low=low;f.lowP=lowP;f.avg=sum/Math.max(1,cnt);f.cen=cen.divideScalar(Math.max(1,cnt)).sub(pl.ctr);
   if(lowP){d.copy(lowP).sub(pl.ctr).normalize();f.fn=(F.floorAt?.(pl,d)??0)-surf(pl,lowP);f.nrm=normal(pl,lowP);f.slope=Math.acos(Math.min(1,f.nrm.dot(d)))*57.2958}
   {const now={c:f.cen.clone()};for(const k of ['heel','toe']){const q=V();for(const i of pts[s][k])q.add(mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld));now[k]=q.divideScalar(pts[s][k].length||1).sub(pl.ctr)}const w=prev[s],sp=k=>w&&dt>0?w[k].distanceTo(now[k])/dt:0;f.vel=sp('c');f.slip=Math.min(sp('heel'),sp('toe'));/* poślizg punktu podparcia: pięta albo palce, zależnie co stoi */prev[s]=now}
   const k=ik?.feet?.[s==='L'?0:1];f.lock=k?.lw??0;f.on=!!k?.on;f.step=!!k?.step;f.pct=low/tall*100;res[s]=feet[s]=f}
  res.support=res.L.on&&res.R.on?'LR':res.L.on?'L':res.R.on?'R':'-';
  res.phase=res.ja>.2?'lot':res.support==='LR'?'podwójne podparcie':res.support==='-'?'zamach obu':'podparcie '+res.support;return res}};
 function normal(pl,q){n.copy(q).sub(pl.ctr).normalize();const up=n.clone();if(pl.sanct)return up;ray.origin.copy(pl.ctr);ray.direction.copy(up);for(const [x,y,z] of near?.t||[])if(ray.intersectTriangle(x,y,z,false,hit)){const m=y.clone().sub(x).cross(z.clone().sub(x)).normalize();return m.dot(up)<0?m.negate():m}return up}
 return api}
/* nakładka: grunt pod stopami, znaczniki pięty i palców, normalna, korzeń modelu i punkt kolizji, tabela liczb */
export function soleOverlay(G,F){
 const P=soleProbe(G,F),g=new T.Group();g.renderOrder=999;G.scene.add(g);const mat=c=>new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:.95}),ball=new T.SphereGeometry(.07,8,6),M={};
 for(const [k,c] of [['LheelP',0x33ddff],['LtoeP',0x3377ff],['RheelP',0xffcc33],['RtoeP',0xff6633],['root',0xffffff],['col',0xff33ff]]){M[k]=new T.Mesh(ball,mat(c));g.add(M[k])}
 const wire=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x66ff88,transparent:true,opacity:.7})),nor=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffffff,depthTest:false,transparent:true}));for(const m of [wire,nor])m.frustumCulled=false;g.add(wire,nor);
 const el=document.createElement('pre');el.id='stopy';el.style.cssText='position:fixed;left:12px;top:150px;z-index:60;margin:0;padding:8px 10px;background:#000b;color:#dff;font:12px/1.35 monospace;pointer-events:none';document.body.appendChild(el);let was=null;
 return {probe:P,off(){G.scene.remove(g);el.remove()},update(dt){const r=P.measure(dt);g.visible=!!r;if(!r){el.textContent='stopy: brak gruntu';return}
  for(const s of ['L','R'])for(const k of ['heelP','toeP'])if(r[s][k])M[s+k].position.copy(r[s][k]);M.root.position.copy(G.heroModel.getWorldPosition(new T.Vector3()));M.col.position.copy(G.H.pos);
  const t=P.tris();if(t!==was){was=t;const q=[];for(const [a,b,c] of t)for(const x of [a,b,b,c,c,a])q.push(x.x,x.y,x.z);wire.geometry.dispose();wire.geometry=new T.BufferGeometry();wire.geometry.setAttribute('position',new T.Float32BufferAttribute(q,3))}
  const l=[];for(const s of ['L','R'])if(r[s].lowP&&r[s].nrm){const e=r[s].lowP;l.push(...e.toArray(),...e.clone().addScaledVector(r[s].nrm,1.6).toArray())}nor.geometry.dispose();nor.geometry=new T.BufferGeometry();nor.geometry.setAttribute('position',new T.Float32BufferAttribute(l,3));
  const f=x=>x==null?'  –  ':(x>=0?'+':'')+x.toFixed(3),row=s=>`${s}  pięta ${f(r[s].heel)}  palce ${f(r[s].toe)}  najniżej ${f(r[s].low)} j. (${f(r[s].pct)}%)  blokada ${r[s].lock.toFixed(2)}${r[s].step?' krok':''}`;
  const w=Object.entries(window.__MS?.ground?.weights||{}).filter(x=>x[1]>.03).map(x=>x[0]+' '+x[1].toFixed(2)).join('  ');
  el.textContent=`${F.landed.n}  ${r.phase}  podpora: ${r.support}  na gruncie: ${r.ja<.2&&!r.swim?'tak':'nie'}\n${row('L')}\n${row('R')}\nstok ${r.L.slope?.toFixed(1)}° / ${r.R.slope?.toFixed(1)}°   wzrost ${r.tall.toFixed(2)} j.   prędkość ${r.v.toFixed(1)}\nklipy: ${w}`}}}
