'use strict';
/* Kolizje kamery: obrót o 360° (72 kierunki, bez przerw w ruchu) w trudnych miejscach: przy ścianach i między budynkami osad, w lesie, pod urwiskiem,
   w sanktuarium Oriona; trzy nachylenia, wszystkie ustawienia kamery, postój i bieg. Mierzone w każdej klatce:
   body – odległość obiektywu od kości bohatera (tułów, głowa, ręce, nogi) i od osi peleryny; min. 3,2 j. (płaszczyzna bliska sięga 1,65 j.)
   clip – róg płaszczyzny bliskiej w bryle budynku; ground – obiektyw nad gruntem; off – bohater poza kadrem; jump – skok ramienia w klatce.
   node test/kamera/kolizje.cjs http://127.0.0.1:4173/ [--json plik] */
const L=require('../kinetic/lib.cjs'),fs=require('fs');
(async()=>{
 const g=await L.open(process.argv[2]);let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++},full=process.env.FULL==='1';
 try{
  await g.p.evaluate(async()=>{
   const T=G.THREE,{H,S,camera:c,keys}=G,V=(...a)=>new T.Vector3(...a),{view}=await import('./motion/camera-view.js');
   const Q=window.Q={view},rc=new T.Raycaster(),B=K.B,SEG=[['Hips','Spine2'],['Spine2','Head'],['LeftUpLeg','LeftLeg'],['LeftLeg','LeftFoot'],['RightUpLeg','RightLeg'],['RightLeg','RightFoot'],['LeftArm','LeftForeArm'],['LeftForeArm','LeftHand'],['RightArm','RightForeArm'],['RightForeArm','RightHand']],p0=V(),p1=V(),q=V(),l=new T.Line3();
   const body=()=>{let m=1e9;for(const [a,b] of SEG){if(!B[a]||!B[b])continue;l.set(B[a].getWorldPosition(p0),B[b].getWorldPosition(p1));l.closestPointToPoint(c.position,true,q);m=Math.min(m,q.distanceTo(c.position))}
    const n=H.pos.clone().sub(F.landed.ctr).normalize(),bk=G.fwd.clone().negate();if(F.myaw)bk.applyAxisAngle(n,F.myaw);const s=B.Spine2.getWorldPosition(V());l.set(s.clone().addScaledVector(bk,1.1),s.clone().addScaledVector(bk,1.9).addScaledVector(n,-5));l.closestPointToPoint(c.position,true,q);return Math.min(m,q.distanceTo(c.position))};
   const meshes=()=>{const o=[];F.life.zone?.root.traverse(m=>{if(m.isMesh&&/^(house|villa\d|roof\d|tower)$/.test(m.name)&&(!m.isInstancedMesh||m.count>0)){if(m.isInstancedMesh)m.computeBoundingSphere();o.push(m)}});return o};
   const clip=ms=>{const h=Math.tan(c.fov*Math.PI/360),w=h*1.7778;for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const e=V(x*w,y*h,-1).applyQuaternion(c.quaternion),n=e.length();rc.set(c.position,e.clone().normalize());rc.far=n;if(rc.intersectObjects(ms,false).length)return true;rc.set(c.position.clone().add(e),e.clone().normalize().negate());if(rc.intersectObjects(ms,false).length)return true}return false};
   Q.spin=(name,{deg=5,frames=3,cp=0,move=false,hz=60}={})=>{const b=F.landed,ms=meshes(),r={name,cp,view:view.name,move,n:0,body:1e9,bad:0,clip:0,ground:1e9,off:0,jump:0,jumps:0,out:0,outs:0,snaps:0,snap:0,short:0,at:[]};if(!b)return {...r,err:'nie na ziemi'};
    F.scene;let pd=null,pa=0;const pl=V(),pr=V(),up=V();F.cp=cp;keys.KeyW=move;for(let i=0;i<20;i++){F.cp=cp;__M.update(1/hz)}
    for(let k=0;k<360/deg;k++){for(let f=0;f<frames;f++){up.copy(H.pos).sub(b.ctr).normalize();F.hd.applyAxisAngle(up,deg/frames*Math.PI/180);F.cp=cp;S.hp=100;H.inv=1e6;__M.update(1/hz);G.scene.updateMatrixWorld();r.n++;
      const d=body(),e=c.position.distanceTo(H.pos),rel=c.position.clone().sub(H.pos),arm=rel.clone().addScaledVector(up,-3).length();if(d<r.body)r.body=d;if(d<3.2){r.bad++;if(r.at.length<8)r.at.push([k*deg,+d.toFixed(2),+e.toFixed(1)])}if(e<8)r.short++;
      if(ms.length&&clip(ms))r.clip++;const v=V().subVectors(c.position,b.ctr),R=v.length();r.ground=Math.min(r.ground,R-F.heightAt(b,v.normalize()));
      const s=H.pos.clone().addScaledVector(up,3).project(c);if(s.z>1||Math.abs(s.x)>.95||Math.abs(s.y)>.95)r.off++;
      if(pd!==null){const j=Math.abs(e-pd);if(j>r.jump)r.jump=j;if(j>4)r.jumps++;r.out=Math.max(r.out,arm-pa);if(arm-pa>2.5)r.outs++;const mv=rel.distanceTo(pl);if(mv>6)r.snaps++;r.snap=Math.max(r.snap,mv);if(window.__KLOG&&(j>4||arm-pa>2.5||d<3.2||window.__KLOG>1&&Math.abs(k*deg-305)<9)){const s=F.camRig?.st;console.info('KL',name,view.name,k*deg+'.'+f,'e',pd.toFixed(1),'>',e.toFixed(1),'ciało',d.toFixed(1),s?`arm ${s.arm.toFixed(2)} f ${s.free.toFixed(1)} l ${s.lift.toFixed(2)}>${s.tl} y ${s.yaw.toFixed(2)}>${s.ty}`:'')}}pd=e;pa=arm;pl.copy(rel)}if(F.landed!==b)break}
    keys.KeyW=false;return r};
   // bohater w punkcie strefy (x,z) planety, twarzą w kierunku a
   Q.put=(pos,look)=>{const b=F.landed,n=pos.clone().sub(b.ctr).normalize();H.pos.copy(b.ctr).addScaledVector(n,(F.floorAt||F.heightAt)(b,n)+1.1);F.ja=F.jv=0;F.gy=undefined;H.gv.setScalar(0);F.hd.copy(look||V(1,0,0)).projectOnPlane(n).normalize();K.step(20)}
  });
  if(process.env.KLOG){await g.p.evaluate(v=>{window.__KLOG=+v},process.env.KLOG);g.p.on('console',m=>{if(m.text().startsWith('KL'))console.log(m.text())})}
 const R=[],run=async(name,o)=>{const r=await g.p.evaluate(([n,o])=>{Q.view.set(o.view||'zbalansowana',false);K.step(o.view?40:0);return Q.spin(n,o)},[name,o]);R.push(r);console.log((r.bad||r.clip||r.off?'! ':'  ')+name.padEnd(26),(r.view+' cp '+o.cp+(o.move?' bieg':'')).padEnd(26),'ciało '+r.body.toFixed(2)+' (za blisko '+r.bad+'/'+r.n+')','ściana '+r.clip,'grunt '+r.ground.toFixed(1),'poza '+r.off,'skok '+r.jump.toFixed(1)+' x'+r.jumps+' w dal '+r.out.toFixed(1),'przeskok '+r.snap.toFixed(1)+' x'+r.snaps,JSON.stringify(r.at.slice(0,3)))};
  const only=process.env.ONLY?new RegExp(process.env.ONLY):null,each=async(name)=>{if(only&&!only.test(name))return;for(const cp of [-.4,0,.3])await run(name,{cp});for(const view of ['kinowa','taktyczna','dawna'])await run(name,{cp:0,view});await run(name,{cp:0,move:true})};
  for(const w of ['NEMEA','SARGA','VELIN']){
   const list=await g.p.evaluate(w=>{const i=F.life.worlds.findIndex(x=>x.n===w);F.life.travel(i,0);for(let k=0;k<225;k++)__M.update(1/30);F.life.hour(12);K.step(20);const b=F.landed,c=b.col,o=[];
    for(let k=0;k<c.length;k+=5)if(c[k+3]>=6)o.push({p:[c[k],c[k+1],c[k+2]],r:c[k+3],h:c[k+4],d:G.H.pos.distanceTo(new G.THREE.Vector3(c[k],c[k+1],c[k+2]))});o.sort((a,b)=>a.d-b.d);
    // najciaśniejsza para budynków z miejscem na przejście
    let gap=null,gd=1e9;for(const x of o)for(const y of o)if(x!==y){const d=Math.hypot(x.p[0]-y.p[0],x.p[1]-y.p[1],x.p[2]-y.p[2])-x.r-y.r;if(d>5.6&&d<gd){gd=d;gap=[x,y]}}
    return {b:o.slice(0,3),gap,gd}},w);
   for(let i=0;i<(full?3:2);i++)for(const side of [0,2.1]){if(!list.b[i])continue;
    await g.p.evaluate(([o,s])=>{const T=G.THREE,p=new T.Vector3(...o.p),n=p.clone().sub(F.landed.ctr).normalize(),d=new T.Vector3(1,0,0).projectOnPlane(n).normalize().applyAxisAngle(n,s);Q.put(p.addScaledVector(d,o.r+3),d)},[list.b[i],side]);await each(w+' ściana '+(i+1)+(side?'b':'a'))}
   if(list.gap){await g.p.evaluate(([x,y])=>{const T=G.THREE,a=new T.Vector3(...x.p),b=new T.Vector3(...y.p),d=b.clone().sub(a),l=d.length();d.normalize();Q.put(a.addScaledVector(d,x.r+(l-x.r-y.r)/2),d)},list.gap);await each(w+' przejście '+list.gd.toFixed(0)+' j.')}
  }
  // las: przy najgrubszym pniu
  if(await g.p.evaluate(()=>{const i=F.life.worlds.findIndex(x=>x.n==='NEMEA');F.life.travel(i,0);for(let k=0;k<225;k++)__M.update(1/30);const c=F.landed.col,T=G.THREE;let b=null,r=0;for(let k=0;k<c.length;k+=5)if(c[k+3]<6&&c[k+3]>r){r=c[k+3];b=k}if(b===null)return false;
    const p=new T.Vector3(c[b],c[b+1],c[b+2]),n=p.clone().sub(F.landed.ctr).normalize(),d=new T.Vector3(1,0,0).projectOnPlane(n).normalize();Q.put(p.addScaledVector(d,r+2.8),d);return r}))await each('NEMEA pień');
  // urwisko: najbardziej stromy grunt PIASKOWEJ i LODOWEJ
  for(const w of ['PIASKOWA','LODOWA']){await g.p.evaluate(w=>{const T=G.THREE,b=K.planet(w);let best=null,bs=0;const d=new T.Vector3(),t=new T.Vector3();for(let i=0;i<6000;i++){d.set(Math.sin(i*1.7)*Math.cos(i*.31),Math.cos(i*1.3),Math.sin(i*.77)).normalize();if(b.sea!==undefined&&F.tH(b,d,true)<b.sea+.004)continue;t.set(d.z,d.x,d.y).projectOnPlane(d).normalize();const s=F.heightAt(b,d.clone().addScaledVector(t,14/b.R).normalize())-F.heightAt(b,d);if(s>bs&&s<40){bs=s;best=[d.toArray(),t.toArray()]}}K.land(w,best[0],best[1]);return bs},w);await each(w+' urwisko')}
  // sanktuarium Oriona: przy każdej z kilku brył
  const n=await g.p.evaluate(()=>{const l=F.sanct?.list||[];return l.map(s=>s.id)});
  if(n.length){const pts=await g.p.evaluate(()=>{const T=G.THREE,s=F.sanct.list.find(x=>/orion/i.test(x.id))||F.sanct.list[0],o=[],out=new T.Vector3();for(const k of s.P.solids){if(o.length>=(5))break;if(k.y1-k.y0<8)continue;for(let a=0;a<6.28;a+=.785){const x=k.cx+Math.sin(a)*(k.rad+3.2),z=k.cz+Math.cos(a)*(k.rad+3.2),f=s.P.floor(x,z);if(f>-1e3&&f>k.y0-3&&f<k.y1&&!s.P.solids.some(q=>f<q.y1&&f+8>q.y0&&s.P.side(q,x,z,out)<2.7)){o.push([x,f,z]);break}}}window.__san=s;return o});
   let i=0;for(const p of pts){const at=await g.p.evaluate(p=>{const s=__san,{H,S}=G;H.pos.copy(s.world(new G.THREE.Vector3(p[0],p[1]+6,p[2]),new G.THREE.Vector3()));H.gv.setScalar(0);H.spd=0;S.hover=false;F.landed=null;F.lift=0;for(let k=0;k<240&&!F.landed;k++)__M.update(1/60);K.step(30);return F.landed?.n||F.landed?.sanct&&'sanktuarium'},p);if(at)await each('sanktuarium '+(++i));else console.log('  sanktuarium: nie wylądował w punkcie',p.map(x=>x.toFixed(0)).join())}ok(i>=2,'sanktuarium: sprawdzone miejsca '+i)}
  const j=process.argv.indexOf('--json');if(j>0)fs.writeFileSync(process.argv[j+1],JSON.stringify(R));
  const sum=k=>R.reduce((a,r)=>a+r[k],0),w=(k,f)=>f(...R.map(r=>r[k]));
  console.log('razem przebiegów',R.length,'klatek',sum('n'));
  ok(sum('bad')===0,'obiektyw nigdy bliżej niż 3,2 j. od ciała i peleryny (klatek za blisko '+sum('bad')+', najbliżej '+w('body',Math.min).toFixed(2)+')');
  ok(sum('clip')===0,'płaszczyzna bliska poza ścianami budynków (klatek '+sum('clip')+')');
  ok(w('ground',Math.min)>1.6,'obiektyw nad gruntem (najniżej '+w('ground',Math.min).toFixed(2)+')');
  ok(sum('off')===0,'bohater w kadrze (klatek poza '+sum('off')+')');
  // Dojazd przez przeszkodę jest niedozwolony, więc gdy krawędź dachu albo ściana wchodzi między bohatera a obiektyw szybciej, niż ramię zdąży
  // się złożyć, zostaje jedno natychmiastowe skrócenie. Liczymy je i ograniczamy; powrót (oddalanie) musi być zawsze płynny.
  const cuts=R.reduce((a,x)=>a+x.jumps,0);ok(sum('outs')<=Math.max(2,sum('n')/8000)&&w('out',Math.max)<5,'oddalanie płynne (najszybciej '+w('out',Math.max).toFixed(2)+' j./klatkę, powyżej 2,5 j.: '+sum('outs')+'; tyle podnosi obiektyw sam grunt na urwisku albo odsuwa pień)');
  // ściana za plecami i okap nad głową: jedyne wyjście to cięcie na drugą stronę bohatera; raz na obrót, nigdy seria
  ok(R.every(r=>r.snaps<=4)&&sum('snaps')<=R.length,'cięcia kadru (przeskok ponad 6 j. względem bohatera): '+sum('snaps')+' na '+R.length+' pełnych obrotów, największy '+w('snap',Math.max).toFixed(1)+' j.');
  ok((only||cuts<=sum('n')/1000)&&w('jump',Math.max)<12,'nagłe skrócenia ramienia o ponad 4 j.: '+cuts+' na '+sum('n')+' klatek (największe '+w('jump',Math.max).toFixed(2)+' j.)');
  ok(!R.some(r=>r.err)&&(only||R.length>=60),'wszystkie miejsca sprawdzone ('+R.length+')');ok(!g.errors.length,'bez błędów strony '+g.errors.slice(0,2));
 }finally{await g.close()}
 if(fail){console.log('FAIL '+fail);process.exitCode=1}else console.log('PASS kamera/kolizje')
})().catch(e=>{console.error(e);process.exitCode=1});
