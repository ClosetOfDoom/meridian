'use strict';
/* Kadry drapieżnika w prawdziwej grze (composer z bloomem i światłem dnia), te same miejsca przed i po zmianie modelu.
   node tools/qa/drapieznik-kadry.cjs http://127.0.0.1:4173/ <katalog> <przedrostek> [--only bok,przod,...] [--swiat 0] [--godz 11]
   Kadry: bok, przod, tyl34, gora (z bliska), d30, d60 (sylwetka z 30 i 60 j.), noc, stado4 (kamera gry, czwórka krąży), zapowiedz, skok, cios, odskok, bieg, smierc, stok.
   Ujęcia ruchu są robione w prawdziwej walce (motion/foe-mind.js), bez podstawiania póz. */
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const [url0,out,pre='po']=process.argv.slice(2),opt=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1]};
const url=new URL(url0);if(!['127.0.0.1','localhost'].includes(url.hostname))throw Error('tylko lokalny serwer');url.searchParams.set('test','1');
const only=opt('--only')?.split(','),WORLD=+opt('--swiat',0),HOUR=+opt('--godz',11);
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,args:['--ignore-gpu-blocklist','--use-angle=d3d11']});let bad=0;
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}});p.setDefaultTimeout(180000);
  p.on('pageerror',e=>{bad++;console.error('pageerror',e.stack)});p.on('console',m=>{if(m.type()==='error'&&!/404|403/.test(m.text())){bad++;console.error(m.text().slice(0,300))}});
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
  await p.addInitScript(()=>{let a=7;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};window.__NORAF=true;window.__MUSOFF=true;try{localStorage.clear()}catch(e){}});
  await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await p.evaluate(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&F.cosmos?.protos?._ready&&F.shipSrc?.()&&F.cast?.ready&&F.vistaTree?.map);
  await p.evaluate(([w,hour])=>{
   document.body.insertAdjacentHTML('beforeend','<style>body.nohud>*:not(canvas){visibility:hidden!important}</style>');document.body.classList.add('nohud');
   const T=G.THREE,V=(...a)=>new T.Vector3(...a),H=G.H,Z=()=>F.life.zone;window.V3=V;
   window.stepG=(n,hz=60)=>{for(let i=0;i<n;i++){G.S.hp=100;H.inv=1e9;__M.update(1/hz)}};
   window.snap=cam=>{const c=G.camera,R=G.renderer,p0=c.position.clone(),q0=c.quaternion.clone(),f0=c.fov,hv=G.heroRoot.visible;if(cam){c.position.copy(cam.p);c.up.copy(cam.up);c.lookAt(cam.t);if(cam.fov){c.fov=cam.fov;c.updateProjectionMatrix()}c.updateMatrixWorld(true);G.heroRoot.visible=!cam.solo;for(const o of Z().people)if(o.rig?.lod){const d=o.world.distanceTo(cam.p),k=d<46?0:d<120?1:2;o.rig.lod.forEach((m,j)=>m.visible=j===k)}/* poziom szczegółów dla tej kamery, nie dla kamery gry */}
    G.composer.render();const img=R.domElement.toDataURL('image/jpeg',.92);if(cam){c.position.copy(p0);c.quaternion.copy(q0);c.fov=f0;c.updateProjectionMatrix();G.heroRoot.visible=hv}return img};
   const put=(x,z)=>{const b=F.landed,q=V(x,0,z).applyMatrix4(Z().frame).sub(b.ctr).normalize();H.pos.copy(b.ctr).addScaledVector(q,F.heightAt(b,q)+1);H.gv.setScalar(0);H.spd=0;F.gy=undefined;F.ja=F.jv=0};
   F.life.travel(w);stepG(260,30);F.life.hour?.(hour);stepG(30,30);
   window.BX=0;window.BZ=100; // trakt przed bramą: otwarty teren
   window.set=(n,at,raw)=>{const z=Z();for(const o of z.people)if(!o.person)o.hp=0;for(const a of z.sky.actors)a.hostile=false;put(BX,BZ);stepG(1);const r=z.people.filter(o=>o.hostile&&!o.raid).slice(0,n);r.forEach((o,i)=>{const q=at(i);Object.assign(o,{hp:3,x:q[0],z:q[1],yaw:q[2]??Math.atan2(BX-q[0],BZ-q[1]),home:{x:q[0],z:q[1]},cool:q[3]??0,warn:0,stun:0,scare:0,fear:0,poise:0,dth:null,mode:'rest',mt:1e9,down:0});o.mind=undefined});return r};
   window.camAt=(o,d,az,el,h=1,fov)=>{const z=Z(),R=new T.Matrix4().extractRotation(z.frame),up=V(0,1,0).applyMatrix4(R),a=o.yaw+az,f=V(Math.sin(a)*Math.cos(el),Math.sin(el),Math.cos(a)*Math.cos(el)).applyMatrix4(R),hb=h>2&&o.rig?.own&&(o.rig.obj.updateMatrixWorld(true),o.rig.obj.getObjectByName('Head').getWorldPosition(V())),c=hb||o.world.clone().addScaledVector(up,h);return {p:c.clone().addScaledVector(f,d),t:c,up,fov,solo:true}};
   window.keep=()=>put(BX,BZ);
  },[WORLD,HOUR]);
  const calm=(n,d,az,el,h,fov)=>p.evaluate(([n,d,az,el,h,fov])=>{const o=set(1,()=>[BX+40,BZ+60,.6])[0];if(n)Object.defineProperty(o,'pose',{get:()=>null,set(){},configurable:true}); // n=1: stoi, n=0: leży
    for(let i=0;i<90;i++){keep();o.fear=0;stepG(1);o.x=BX+40;o.z=BZ+60;o.yaw=.6}stepG(1);const img=snap(camAt(o,d,az,el,h,fov));if(n){delete o.pose;o.pose=null}return img},[n,d,az,el,h,fov]);
  const fight=(want,n=1,az=1.2,el=.16,d=+opt('--d',20))=>p.evaluate(([want,n,az,el,d])=>{const q=set(n,i=>[BX+(i-(n-1)/2)*14,BZ+30]);let o=q[0];for(let i=0;i<60*25;i++){keep();stepG(1);const a=o.mind?.act,u=o.warn>0?1-o.warn/(o.wind||.95):-1;
     if(want==='zapowiedz'?u>.55&&u<.62:want==='skok'?u>.86:want==='cios'?a==='recover':want==='odskok'?a==='back'&&o.mind.at<.3:want==='krazy'?i>200&&!o.warn&&o.low>.5:false)break}
    return snap(camAt(o,d,az,el))},[want,n,az,el,d]);
  const shots={
   bok:()=>calm(1,15,Math.PI/2,.06,0),przod:()=>calm(1,13,.32,.05,0),tyl34:()=>calm(1,16,2.5,.3,0),gora:()=>calm(1,20,.9,.9,0),glowa:()=>calm(1,7.5,.7,.1,2.4),d30:()=>calm(1,30,1.1,.12,0),d60:()=>calm(1,60,1.1,.12,0),lezy:()=>calm(0,15,1.2,.14,0),
   krazy:()=>fight('krazy'),zapowiedz:()=>fight('zapowiedz'),skok:()=>fight('skok'),cios:()=>fight('cios'),odskok:()=>fight('odskok'),
   stado4:()=>p.evaluate(()=>{const q=set(3,i=>[BX+(i-1)*16,BZ-34]);for(let i=0;i<150;i++){keep();stepG(1)}return snap(null)}),
   bieg:()=>p.evaluate(()=>{const o=set(1,()=>[BX+20,BZ+30])[0];let g=null;for(let i=0;i<50;i++){keep();o.fear=2;o.fx=BX;o.fz=BZ;stepG(1)}return snap(camAt(o,20,1.4,.14,0))}),
   smierc:()=>p.evaluate(()=>{const o=set(1,()=>[BX+6,BZ+14])[0];keep();stepG(20);F.damage.apply(o,{amount:99,type:'blade',dir:o.world.clone().sub(G.H.pos).normalize()});for(let i=0;i<150;i++){keep();stepG(1)}return snap(camAt(o,16,1.1,.35,-2))}),
   stok:()=>p.evaluate(()=>{const z=F.life.zone,inv=z.frame.clone().invert(),h=(x,q)=>{const b=F.landed,v=V3(x,0,q).applyMatrix4(z.frame).sub(b.ctr).normalize();return v.clone().multiplyScalar(F.heightAt(b,v)).add(b.ctr).applyMatrix4(inv).y};let best=null,bs=0;for(let i=0;i<900;i++){const a=i*2.4,r=170+i*.1,x=r*Math.sin(a),q=r*Math.cos(a),gx=(h(x+2,q)-h(x-2,q))/4,gz=(h(x,q+2)-h(x,q-2))/4,s=Math.hypot(gx,gz);if(s>bs&&s<.62){bs=s;best=[x,q,Math.atan2(gx,gz)]}}
     const o=set(1,()=>[best[0],best[1],best[2]])[0];for(let i=0;i<60;i++){keep();stepG(1);o.x=best[0];o.z=best[1];o.yaw=best[2];o.mode='rest'}stepG(1);return snap(camAt(o,17,1.5,.12,0))}),
   noc:()=>p.evaluate(()=>{F.life.hour(23);stepG(20);const o=set(1,()=>[BX+40,BZ+60,.6])[0];for(let i=0;i<60;i++){keep();stepG(1);o.x=BX+40;o.z=BZ+60;o.yaw=.6}stepG(1);const r=snap(camAt(o,18,1.1,.12,0));return r}),
  };
  // serie klatek ruchu w prawdziwej walce (--only seria): co 1/10 s, kamera z boku pary bohater–drapieżnik
  const serie=async()=>{const imgs=await p.evaluate(()=>{const o=set(1,()=>[BX-4,BZ+34])[0],r=[],Zr=()=>F.life.zone;let go=0;for(let i=0;i<60*30&&r.length<32;i++){keep();stepG(1);if(!go&&o.warn>0)go=i;if(go&&(i-go)%5===0){const z=Zr(),R=new G.THREE.Matrix4().extractRotation(z.frame),up=V3(0,1,0).applyMatrix4(R),m=V3(BX,0,BZ+11).setY(o.gy+4).applyMatrix4(z.frame);r.push(snap({p:V3(BX-34,o.gy+9,BZ+11).applyMatrix4(z.frame),t:m,up,fov:44}))}}return r});
   imgs.forEach((s,i)=>fs.writeFileSync(path.join(out,pre+'-seria'+String(i).padStart(2,'0')+'.jpg'),Buffer.from(s.split(',')[1],'base64')));console.log('seria',imgs.length)};
  // reakcje na trafienie (--only reakcje): lekkie z lewej, zgięcie od przodu, utrata równowagi, powalenie; sześć chwil każdej
  const reakcje=async()=>{const imgs=await p.evaluate(()=>{const o=set(1,()=>[BX+4,BZ+22])[0],r=[];for(let i=0;i<60;i++){keep();o.cool=9;stepG(1)}
    for(const [kind,fx,sx,dur,stun,v] of [[1,-.3,-1,.34,.13,7],[2,-1,.1,.46,.13,9],[3,-.7,.7,.62,.42,17],[4,-.8,-.6,1.25,1.25,26]]){for(let i=0;i<60;i++){keep();o.cool=9;stepG(1)}const s=Math.sin(o.yaw),c=Math.cos(o.yaw);Object.assign(o,{warn:0,stun,kx:(fx*s+sx*c)*v,kz:(fx*c-sx*s)*v,rx:{t:0,kind,fx,sx,amp:kind>1?1:.72,dur,hold:kind>2?.072:.03,up:0,twist:.6,side:1}});
     let n=0;for(const t of kind>2?[4,10,20,36,54,72]:[3,6,10,16,22,30]){while(n<t){keep();o.cool=9;stepG(1);n++}r.push(snap(camAt(o,15,1.25,.14,0)))}}return r});
   imgs.forEach((s,i)=>fs.writeFileSync(path.join(out,pre+'-reakcja'+String(i).padStart(2,'0')+'.jpg'),Buffer.from(s.split(',')[1],'base64')));console.log('reakcje',imgs.length)};
  fs.mkdirSync(out,{recursive:true});if(only?.includes('seria'))await serie();if(only?.includes('reakcje'))await reakcje();
  for(const [n,f] of Object.entries(shots)){if(only&&!only.includes(n))continue;try{fs.writeFileSync(path.join(out,pre+'-'+n+'.jpg'),Buffer.from((await f()).split(',')[1],'base64'));console.log(n)}catch(e){bad++;console.error('BLAD',n,e.message.slice(0,500))}}
 }finally{await b.close()}
 process.exit(bad?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
