'use strict';
/* RING: rozmowa w sanktuarium Oriona, z tarasu (dwa miejsca) i z zawisu, na trzech ekranach. Olbrzym i bohater nad oknem dialogu,
   obiektyw nigdy w bryle ani pod posadzką w żadnej klatce (wejście, wypowiedź bohatera, odpowiedź, wyjście), bohater stoi w miejscu.
   node test/godlike/ring/taras.cjs http://127.0.0.1:4173/ */
const {run}=require('../orion/lib.cjs');
run('ring/taras',async({p,ok})=>{
 for(const [w,h] of [[1280,720],[1920,1080],[844,390]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150);
  const R=await p.evaluate(()=>{const {H,S,THREE:T}=G,V=(...a)=>new T.Vector3(...a),s=SC,o=s.be,cam=G.camera,out=[];B.hz=60;
   const px=v=>{const q=v.clone().project(cam);return {x:(q.x+1)/2*innerWidth,y:(1-q.y)/2*innerHeight,z:q.z}},boxTop=()=>document.querySelector('#dlg .box').getBoundingClientRect().top;
   const npc=()=>{cam.updateMatrixWorld();o.m.updateMatrixWorld(true);const ys=[],v=V(),bt=boxTop();let x0=0,n0=0;o.m.traverseVisible(m=>{if(!m.isMesh)return;const n=m.geometry.attributes.position.count,k=Math.max(1,Math.floor(n/900));for(let i=0;i<n;i+=k){const q=px(m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld));if(q.z<1){ys.push(q.y);n0++;if(q.x>0&&q.x<innerWidth)x0++}}});ys.sort((a,b)=>a-b);const a=ys[ys.length*.004|0],b=ys[ys.length*.996|0];return {vis:+(Math.max(0,Math.min(bt,b)-Math.max(0,a))/(b-a)).toFixed(2),top:+(a/innerHeight).toFixed(2),inX:+(x0/n0).toFixed(2),size:+((b-a)/innerHeight).toFixed(2)}};
   const bone=n=>{let r;G.heroModel.traverse(x=>{if(x.isBone&&x.name.replace(/^mixamorig:?/,'')===n)r=x});return r.getWorldPosition(V())};
   /* linie obiektyw→olbrzym (3 wysokości × środek i boki) zasłonięte przez bryły sanktuarium */
   const blocked=()=>{const g=o.g.position,h=o.d.h,up=s.up.clone(),lat=g.clone().sub(cam.position).cross(up).normalize(),q={x:0,z:0},hit=[];for(const u of [-.28,0,.28])for(const y of [.3,.6,.93]){const e=g.clone().addScaledVector(lat,u*h).addScaledVector(up,h*y),L=e.distanceTo(cam.position)-h*.45,d=e.sub(cam.position).normalize();let k='';for(let t=1;t<L&&!k;t+=1){const c=s.local(cam.position.clone().addScaledVector(d,t),V());for(const b of s.P.solids)if(c.y<b.y1&&c.y>b.y0&&s.P.side(b,c.x,c.z,q)<0){k=b.k;break}}if(k)hit.push(k)}return hit};
   const hero=()=>{cam.updateMatrixWorld();G.heroRoot.updateMatrixWorld(true);const bt=boxTop();return ['Head','Spine2','Hips'].map(n=>{const q=px(bone(n));return q.z<1&&q.x>0&&q.x<innerWidth&&q.y>0&&q.y<bt})};
   const clear=()=>{const c=s.local(cam.position,V()),q={x:0,z:0};let m=1e9;for(const b of s.P.solids)if(c.y<b.y1&&c.y>b.y0)m=Math.min(m,s.P.side(b,c.x,c.z,q));const f=s.P.floor(c.x,c.z);return Math.min(m,f>-900&&c.y>f-24?c.y-f:1e9)};
   for(const [name,set] of [['taras, miejsce rozmowy',()=>stand(0,112)],['taras z boku',()=>stand(60,95)],['zawis nad tarasem',()=>{F.restorePos({layout:F.LAYOUT,abs:W(30,55,135).toArray()});S.hover=true;H.spd=0;B.step(30)}],['zawis z dala',()=>{F.restorePos({layout:F.LAYOUT,abs:W(-70,40,150).toArray()});S.hover=true;H.spd=0;B.step(30)}]]){
    for(let i=0;i<5&&F.talk;i++)B.key('Escape');set();const r={name,landed:!!F.landed,min:1e9,jump:0};for(let i=0;i<40;i++){B.turn(W(0,60,0),.3);B.step()}
    const lp=V(),step=n=>{for(let i=0;i<n;i++){lp.copy(cam.position);B.step(1);r.min=Math.min(r.min,clear());r.jump=Math.max(r.jump,cam.position.distanceTo(lp))}};
    r.near=F.nearB?.d.id;B.key('KeyT');r.on=F.talk===o;if(!r.on){out.push(r);continue}
    step(150);const p0=H.pos.clone();r.sq=F.stage.st.sq;r.speak=npc();r.h1=hero();B.key('Space');step(120);r.pick=npc();r.h2=hero();r.block=blocked();r.dh=o.d.h;const n=F.DLG.orion.tree,k=Object.values(n).find(x=>x.t===document.querySelector('#dlg .tx').textContent)?.o.findIndex(x=>x[1]&&n[x[1]])??-1;r.k=k;
    if(k>=0){B.key('Digit'+(k+1));step(96);r.shot=F.stage.st.shot;r.h3=hero();step(150);r.again=npc()}r.drift=H.pos.distanceTo(p0);for(let i=0;i<5&&F.talk;i++)B.key('Escape');step(90);r.end=!F.talk&&!(cam.view&&cam.view.enabled);out.push(r)}
   return out});
  const t=`${w}×${h}`;
  for(const r of R){ok(r.on&&r.landed===r.name.startsWith('taras')&&(r.landed?r.sq===1:r.sq===-1),`${t} ${r.name}: rozmowa otwarta, ujęcie ${r.sq===1?'sanktuarium':'z zawisu'}`,{near:r.near});if(!r.on)continue;
   ok(r.speak.vis>=.6&&r.speak.top>=0&&r.speak.inX>.9&&r.pick.vis>=.6&&r.pick.top>=0&&(!r.again||r.again.vis>=.6),`${t} ${r.name}: Orion odsłonięty`,[r.speak,r.pick,r.again]);
   ok(r.block.length===0,`${t} ${r.name}: żadna bryła nie zasłania Oriona`,{linie:9,zasłania:r.block,h:r.dh});
   ok(r.h1[0]&&r.h1[1]&&r.h2[0]&&r.h2[1]&&r.k>=0&&r.shot==='hero'&&r.h3.every(Boolean),`${t} ${r.name}: bohater w kadrze, w swojej wypowiedzi głowa i tors nad oknem`,[r.h1,r.h2,r.h3]);
   ok(r.min>.8,`${t} ${r.name}: obiektyw poza architekturą w każdej klatce`,+r.min.toFixed(1));ok(r.drift<(r.landed?.05:12)&&r.end,`${t} ${r.name}: bohater stoi, po rozmowie kadr wraca`,{drift:+r.drift.toFixed(2),skok:+r.jump.toFixed(1)})}}
},{w:1280,h:720});
