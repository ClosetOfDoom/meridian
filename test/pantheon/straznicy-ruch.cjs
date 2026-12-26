'use strict';
/* Strażnicy konstelacji (motion/guardian.js) w prawdziwej grze, pomiar na kościach dziewięciu aktorów. node test/pantheon/straznicy-ruch.cjs http://127.0.0.1:4173/
   1. stopy podporowe nie jeżdżą, gdy tułów się obraca; obrót idzie krokami (stopa w powietrzu), siedzący na tronie nie obracają siedziska
   2. całe ciało nie kołysze się: korzeń modelu obraca się tylko wokół pionu
   3. w spoczynku ciało żyje (oddech), a dwaj strażnicy nie ruszają się identycznie
   4. słuchanie i mówienie to różne pozy; nic nie skacze między klatkami */
const {open}=require('./lib.cjs');let fail=0;
const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++};
(async()=>{const g=await open(process.argv[2]);
 try{
  await g.p.waitForFunction(()=>F.beings.length===9&&F.beings.every(b=>b.actor),null,{timeout:120000});
  const R=await g.p.evaluate(()=>{const T=G.THREE,V=()=>new T.Vector3(),wr=x=>Math.atan2(Math.sin(x),Math.cos(x)),out={};
   for(const b of F.beings){const a=b.actor,h=b.d.h,r={turns:a.turns,slip:0,lift:0,tilt:0,vmax:0,breath:0},bones=Object.values(a.bones),q=new T.Quaternion();
    const snap=()=>bones.map(x=>x.o.quaternion.clone()),diff=(x,y)=>x.reduce((m,k,i)=>Math.max(m,k.angleTo(y[i])),0),feet=()=>{b.g.updateMatrixWorld(true);return a.legs.map(l=>l.ft.o.getWorldPosition(V()))};
    const go=(sec,yaw,talk,mode,f)=>{for(let i=0;i<sec*60;i++){a.npc(1/60,1.2,talk,wr(yaw-a.yaw),0,mode);f?.(i)}};
    go(4,a.yaw,false,'talk');let s0=snap();go(3,a.yaw,false,'talk',()=>{r.breath=Math.max(r.breath,diff(s0,snap()))});
    let p0=feet(),pl0=a.legs.map(l=>a.feet[l.i].t>=1),y0=p0.map(p=>p.y),prev=snap();const goal=a.yaw+1.7,from=a.yaw;
    go(9,goal,false,'talk',()=>{const p=feet(),pl=a.legs.map(l=>{const f=a.feet[l.i];return f.t>=1&&Math.abs(f.ax)+Math.abs(f.az)+f.ay<2e-3});p.forEach((v,i)=>{if(pl[i]&&pl0[i])r.slip=Math.max(r.slip,Math.hypot(v.x-p0[i].x,v.z-p0[i].z)*60/h);r.lift=Math.max(r.lift,(v.y-y0[i])/h)});p0=p;pl0=pl;const s=snap();r.vmax=Math.max(r.vmax,diff(s,prev)*60);prev=s;q.copy(a.root.quaternion);const u=new T.Vector3(0,1,0).applyQuaternion(q);r.tilt=Math.max(r.tilt,Math.acos(Math.min(1,u.y)))});
    // najniższy punkt siatki podczas ponownego obrotu i gestów, w jednostkach gry (test kolizji sanktuarium dopuszcza 1,5)
    {const v=V(),inv=new T.Matrix4();r.low=9;const back=a.yaw-1.7;for(let k=0;k<16;k++){for(let i=0;i<18;i++)a.npc(1/30,1.2,k>9,wr(back-a.yaw),0,'talk');b.g.updateMatrixWorld(true);inv.copy(b.g.matrixWorld).invert();b.m.traverse(o=>{if(!o.isSkinnedMesh)return;o.skeleton.update();for(let i=0;i<o.geometry.attributes.position.count;i+=3)r.low=Math.min(r.low,o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld).applyMatrix4(inv).y-b.pv.position.y)})}go(4,back+1.7,false,'talk')}
    r.turned=wr(a.yaw-from);const mean=(mode)=>{go(2.5,a.yaw,true,mode);const n=bones.map(()=>[0,0,0,0]);let c=0;go(5,a.yaw,true,mode,i=>{if(i%6)return;c++;bones.forEach((x,k)=>x.o.quaternion.toArray().forEach((v,j)=>n[k][j]+=v))});return n.map(v=>new T.Quaternion(...v).normalize())};
    const L=mean('listen'),K=mean('talk');r.pose=diff(L,K);r.nan=snap().some(x=>!Number.isFinite(x.x+x.w));for(const k in r)if(typeof r[k]==='number')r[k]=+r[k].toFixed(4);out[b.d.id]=r}
   return out});
  for(const [id,r] of Object.entries(R)){
   if(r.turns)ok(r.turned>1.3&&r.lift>.008&&r.slip<.02,id+': obrót o 1,7 rad krokami, stopa podporowa stoi (poślizg w wysokościach/s)',{obrot:r.turned,uniesienie:r.lift,poslizg:r.slip});
   else ok(Math.abs(r.turned)<.01,id+': siedzi, tron się nie obraca',{obrot:r.turned});
   ok(r.tilt<.001&&r.breath>.01&&r.pose>.12&&r.vmax<32&&r.low>-1.2&&!r.nan,id+': nic nie wchodzi w podłogę, bez kołysania całego ciała, oddycha, słucha i mówi innymi pozami, bez skoków',{przechyl:r.tilt,oddech:r.breath,roznicaPoz:r.pose,maxRadS:r.vmax,najnizszyPunkt:r.low})}
  ok(new Set(Object.values(R).map(r=>r.breath)).size>6,'strażnicy nie ruszają się identycznie');
  ok(!g.errors.length,'bez błędów strony '+g.errors.slice(0,2).join(' | '))
 }finally{await g.close()}
 console.log(fail?'FAIL '+fail:'PASS');process.exit(fail?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
