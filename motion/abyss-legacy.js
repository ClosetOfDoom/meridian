// Trwały skutek zwycięstwa nad Lewiatanem. Źródłem prawdy jest pamięć świata (motion/memory.js), bez nowego pola zapisu:
// wpis boss_defeated {id:'leviathan', x:{hole, pos}}. Starsze zapisy v4 bez x działają (skamielina przy WRACIE, dziury bez zmian),
// starsza wersja gry po prostu pomija x.
//  1. Skamielina: zamarznięte cielsko (jedna siatka, 1 draw call) zostaje w miejscu śmierci, także po wczytaniu zapisu.
//  2. Pokonana czarna dziura gaśnie na CLOSED s czasu gry i dopiero potem zapala się ponownie. Zgaszona może być tylko jedna:
//     druga wygrana po REOPEN s zapala poprzednią, więc cel fabuły „czarna dziura” zawsze istnieje.
import {serpentRig} from './pantheon-serpent.js';
import {skinAttributes} from './pantheon-skin.js';
export const CLOSED=1200,REOPEN=20,FALLBACK='WRATA';
// czysta decyzja (testowana w node): które dziury mają być zgaszone i gdzie leży skamielina
export function legacyState(list,now){
 const wins=list.filter(e=>e.id==='leviathan'),last=wins[wins.length-1];
 if(!last)return {last:null,closed:null,hole:null,pos:null};
 const x=last.x||{},hole=typeof x.hole==='string'?x.hole:null,pos=Array.isArray(x.pos)&&x.pos.length===3&&x.pos.every(Number.isFinite)?x.pos:null;
 return {last,hole,pos,closed:hole&&now-last.t1<CLOSED?hole:null};
}
export function remains(G,F,env){
 const {THREE:T,scene}=G,V=(...a)=>new T.Vector3(...a);
 const all=new Map(env.bhs.map(h=>[h.n,h]));
 let mesh=null,forN=null,job=null,mat=null,sealed='',seen=0;const center=V();
 function baker(sk){
  const geo=sk.geometry,n=geo.attributes.position.count,out=new Float32Array(n*3),nor=new Float32Array(n*3),ix=geo.index.array,m=ix.length,v=V(),c=V();let i=0,f=0,z=0;
  sk.skeleton.update();
  // porcjami: wierzchołki (k), potem normalne trójkątów (ważone polem, jak computeVertexNormals) i ich normalizacja – dotąd ok. 40 ms w klatce śmierci
  const tri=e=>{for(;f<e;f+=3){const a=ix[f]*3,b=ix[f+1]*3,d=ix[f+2]*3,ux=out[d]-out[b],uy=out[d+1]-out[b+1],uz=out[d+2]-out[b+2],wx=out[a]-out[b],wy=out[a+1]-out[b+1],wz=out[a+2]-out[b+2],x=uy*wz-uz*wy,y=uz*wx-ux*wz,q=ux*wy-uy*wx;
   for(const j of [a,b,d]){nor[j]+=x;nor[j+1]+=y;nor[j+2]+=q}}};
  return {get done(){return z>=n},step(k){
    if(i<n){for(const e=Math.min(n,i+k);i<e;i++){sk.getVertexPosition(i,v).applyMatrix4(sk.matrixWorld);v.toArray(out,i*3);c.add(v)}return}
    if(f<m)return tri(Math.min(m,f+9*k));
    for(const e=Math.min(n,z+4*k);z<e;z++){const j=z*3,l=Math.hypot(nor[j],nor[j+1],nor[j+2])||1;nor[j]/=l;nor[j+1]/=l;nor[j+2]/=l;if(z===0)c.divideScalar(n);out[j]-=c.x;out[j+1]-=c.y;out[j+2]-=c.z}},
   build(){while(!this.done)this.step(n);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(out,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',geo.attributes.uv.clone());g.setIndex(geo.index.clone());g.computeBoundingSphere();
    return {geo:g,center:c,map:sk.material.map}}};
 }
 function drop(){if(mesh){scene.remove(mesh);mesh.geometry.dispose();mesh=null}}
 function show(b,n){
  drop();mat??=new T.MeshStandardMaterial({color:0x8b8496,roughness:.95,metalness:.05,emissive:0x2a1408,emissiveIntensity:.35});
  if(mat.map!==b.map){mat.map=b.map;mat.needsUpdate=true}
  mesh=new T.Mesh(b.geo,mat);mesh.name='LeviathanRemains';mesh.position.copy(b.center);center.copy(b.center);forN=n;scene.add(mesh);
  env.mark?.('SZCZĄTKI LEWIATANA',center);
 }
 // po wczytaniu zapisu: ten sam model w ustalonej pozie (spirala), pieczony porcjami
 function restore(p,n){
  const tpl=env.tpl();if(!tpl)return;
  const g=env.clone(tpl.g),b={g,L:745,pos:V(...p),fwdv:V(0,0,1)};let sk=null;g.traverse(o=>{if(o.isSkinnedMesh)sk=o});if(!sk)return;
  skinAttributes(T,sk);
  const out=V(-.42,.54,1).normalize(),side=V().crossVectors(V(0,1,0),out).normalize(),up=V().crossVectors(out,side).normalize();
  const c=V(...p),rig=serpentRig(T,b,{out,side,up});if(!rig)return;
  const pts=[];for(let i=0;i<=160;i++){const a=i/160*5.2,r=720-i*1.7;pts.push(c.clone().addScaledVector(side,Math.cos(a)*r).addScaledVector(out,Math.sin(a)*r).addScaledVector(up,-260+i*3.2))}
  b.pos.copy(pts[160]);rig.seed(pts);rig.pose(1/60,{look:pts[160].clone().sub(pts[156]).normalize().addScaledVector(up,-.5),wave:70,heave:40});
  job={b:baker(sk),sk,n,p:V(...p)};
 }
 function setHole(h,open){
  h.g.visible=h.halo.visible=open;if(h.swarm)h.swarm.mesh.visible=open;h.consumed=!open;const i=env.bhs.indexOf(h);
  if(open){h.g.scale.setScalar(1);h.halo.scale.setScalar(1);if(h.disk?.userData.uB!==undefined)h.disk.material.uniforms.uB.value=h.disk.userData.uB;if(i<0)env.bhs.push(h)}
  else if(i>=0)env.bhs.splice(i,1);
 }
 return {baker,get mesh(){return mesh},get center(){return center},
  // koniec walki: cielsko w ostatniej pozie; zwraca dane wpisu pamięci
  adopt(bk,src){const b=bk.build();show(b,-1);return {hole:src.n,pos:b.center.toArray().map(Math.round)}},
  // wołane z obserwatora pamięci (co 0,5 s)
  update(mem){
   if(F.boss?.encounter)return;
   const st=legacyState(mem.list('boss_defeated'),mem.time);
   // zgaszenie wykonuje się raz na wygraną i po wczytaniu zapisu; późniejsze przywrócenie dziury przez świat zostaje
   if(mem.time<seen)sealed='';seen=mem.time;
   const key=st.last?st.last.n+':'+st.last.t1:'',seal=key!==sealed;sealed=key;
   for(const h of all.values()){
    const isOpen=env.bhs.includes(h);
    if(h.n===st.closed){if(isOpen&&seal)setHole(h,false)}
    else if(!isOpen&&h.consumed&&(!st.last||mem.time-st.last.t1>REOPEN)){setHole(h,true);G.burst(h.ctr,60,500,1.2,9,0xffd9a0);if(st.last)env.msg?.(h.n+' ŻARZY SIĘ PONOWNIE','Czarna dziura odrodziła się po Lewiatanie')}
   }
   if(!st.last){if(mesh)env.unmark?.('SZCZĄTKI LEWIATANA');drop();forN=job=null;return}
   if(job){job.b.step(4000);if(job.b.done){const b=job.b.build();b.center.copy(job.p);show(b,job.n);job.sk.material.dispose?.();job.sk.skeleton.dispose();job=null}return}
   if(forN===-1)forN=st.last.n;
   if(forN!==st.last.n)restore(st.pos||all.get(FALLBACK)?.ctr.clone().add(V(-500,600,-1100)).toArray()||[0,0,0],st.last.n);
  }};
}
