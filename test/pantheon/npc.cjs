'use strict';
// PANTHEON: NPC (perform.npc) – czy postacie żyją: oddech, rozglądanie, zwrot do gracza, gesty w rozmowie.
// node test/pantheon/npc.cjs <url> [outdir]  – outdir: klatki z przodu Oriona (do arkusza), bez niego tylko pomiar.
// Pomiar: średnia prędkość kątowa kości (rad/s) w trzech sytuacjach: gracz daleko (12 h), blisko (2 h), rozmowa.
const {open}=require('./lib.cjs'),fs=require('node:fs'),path=require('node:path');
const url=process.argv[2],out=process.argv[3];
(async()=>{const {browser,p,errors}=await open(url,{w:640,h:480});let fail=0;
 const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?' '+JSON.stringify(x):''));if(!c)fail++};
 try{
  await p.waitForFunction(()=>F.beings.every(b=>b.actor&&b.m),null,{timeout:120000});
  const res={};
  for(const [name,dist,talk] of [['daleko',12,false],['blisko',2,false],['rozmowa',2,true]]){
   const r=await p.evaluate(([dist,talk,shots])=>{const {H,S}=G,T=G.THREE,o=F.beings.find(b=>b.d.id==='orion'),h=o.d.h;
    o.g.updateMatrixWorld(true);const op=o.g.getWorldPosition(new T.Vector3()),q=o.g.quaternion;
    const loc=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(q).add(op);
    // gracz z boku (45°), żeby był widoczny zwrot ku niemu
    H.pos.copy(loc(h*dist*.71,h*.5,h*dist*.71));S.hover=true;H.spd=0;H.gv.setScalar(0);H.inv=1e9;
    if(F.talk)dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}));tick(20,60);
    if(talk){F.nearB=o;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT'}))}
    const bones=['Chest','Helm','Cloak','Sword','Guard'].map(n=>o.m.getObjectByName(n)).filter(Boolean);
    const prev=bones.map(b=>b.getWorldQuaternion(new T.Quaternion()));const rel=new T.Quaternion();let ang=0,n=0,yaw0=o.m.rotation.y;const frames=[];
    const look=new T.Vector3();let lookMin=9,lookMax=-9;
    for(let f=0;f<240;f++){tick(1,60);
     bones.forEach((b,i)=>{const w=b.getWorldQuaternion(new T.Quaternion());ang+=2*Math.acos(Math.min(1,Math.abs(w.dot(prev[i]))))*60;prev[i].copy(w)});n+=bones.length;
     const hq=bones[1].getWorldQuaternion(new T.Quaternion());look.set(0,0,1).applyQuaternion(hq).applyQuaternion(q.clone().invert());const a=Math.atan2(look.x,look.z);lookMin=Math.min(lookMin,a);lookMax=Math.max(lookMax,a);
     if(shots&&f%30===0){const c=G.camera,u0=c.up.clone();c.up.set(0,1,0).applyQuaternion(q);frames.push(sideSnap(loc(h*.1,h*.75,h*2.3),loc(0,h*.6,0),.8,40));c.up.copy(u0)}}
    return {w:+(ang/n).toFixed(4),turn:+(o.m.rotation.y-yaw0).toFixed(3),yaw:+o.m.rotation.y.toFixed(3),look:+(lookMax-lookMin).toFixed(3),talk:F.talk?.d?.id||null,frames}},[dist,talk,!!out]);
   if(out){fs.mkdirSync(out,{recursive:true});r.frames.forEach((d,i)=>fs.writeFileSync(path.join(out,name+'-'+String(i).padStart(2,'0')+'.jpg'),Buffer.from(d.split(',')[1],'base64')))}
   delete r.frames;res[name]=r;console.log(name,JSON.stringify(r));
  }
  ok(res.daleko.w>.02,'daleko: postać nie zamiera (średnia prędkość kątowa kości > .02 rad/s)',res.daleko.w);
  ok(res.daleko.look>.03,'daleko: rozgląda się (zakres obrotu hełmu > .03 rad)',res.daleko.look);
  ok(res.blisko.w>res.daleko.w*.9,'blisko: co najmniej tyle ruchu co w spoczynku',[res.blisko.w,res.daleko.w]);
  ok(Math.abs(res.blisko.yaw)>.3,'blisko: zwrot ku graczowi z boku',res.blisko.yaw);
  ok(res.rozmowa.talk==='orion','rozmowa otwarta',res.rozmowa.talk);
  ok(res.rozmowa.w>res.daleko.w*1.3,'rozmowa: więcej gestów niż w spoczynku',[res.rozmowa.w,res.daleko.w]);
  ok(errors.length===0,'brak błędów strony',errors.slice(0,2));
 }finally{await browser.close()}
 process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
