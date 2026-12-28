'use strict';
/* Paski kadrów bossów w prawdziwej grze: reakcja na trafienie z lewej i z prawej, śmierć.
   node tools/qa/bossy-kadry.cjs http://127.0.0.1:4173/ <katalog> <przedrostek> [--only fenrir,apep,bestia,lewiatan] [--wys 540]
   Trafienia idą drogą gry: pocisk na liście strzałów (Fenrir, Apep) albo F.hitBeast (bestie, Lewiatan). Kamera stoi obok, zegar gry idzie krokiem 1/60 s. */
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const [url0,out,pre='b']=process.argv.slice(2),opt=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1]},H=+opt('--wys',540),only=opt('--only','fenrir,apep,bestia,lewiatan').split(',');
const url=new URL(url0);if(!['127.0.0.1','localhost'].includes(url.hostname))throw Error('tylko lokalny serwer');url.searchParams.set('test','1');
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,args:['--ignore-gpu-blocklist','--use-angle=d3d11']});let bad=0;fs.mkdirSync(out,{recursive:true});
 try{for(const kto of only){
  const p=await b.newPage({viewport:{width:Math.round(H*16/9),height:H}});p.setDefaultTimeout(150000);p.on('pageerror',e=>{bad++;console.error('pageerror',e.stack)});
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
  await p.addInitScript(()=>{let a=7;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};window.__NORAF=true;window.__MUSOFF=true;try{localStorage.clear()}catch(e){}});
  await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);const fab=kto==='fenrir'||kto==='apep';
  await p.evaluate(f=>{document.body.insertAdjacentHTML('beforeend','<style>body>*:not(canvas){visibility:hidden!important}</style>');f?__M.startCamp():__M.startFree()},fab);
  if(fab)await p.waitForFunction(k=>k==='fenrir'?__M.fen.model:__M.apep.model,kto);else await p.waitForFunction(()=>window.F?.W&&G.S.running&&F.beasts?.length>0);
  const imgs=await p.evaluate(kto=>{const T=G.THREE,H=G.H,S=G.S,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),r=[];S.running=true;let trzymaj=null;
   const krok=n=>{for(let i=0;i<n;i++){S.hp=100;H.inv=9;trzymaj?.();__M.update(1/60)}};
   const zdj=(eye,at,fov,up)=>{const c=G.camera,p0=c.position.clone(),q0=c.quaternion.clone(),f0=c.fov,v=G.heroRoot.visible;c.position.copy(eye);c.up.copy(up||V(0,1,0));c.lookAt(at);c.fov=fov;c.updateProjectionMatrix();c.updateMatrixWorld(true);G.heroRoot.visible=false;G.composer.render();r.push(G.renderer.domElement.toDataURL('image/jpeg',.88));G.heroRoot.visible=v;c.position.copy(p0);c.quaternion.copy(q0);c.fov=f0;c.updateProjectionMatrix()};
   if(kto==='fenrir'||kto==='apep'){const f=kto==='fenrir',B=f?__M.fen:__M.apep,c=()=>f?B.hd:B.pos[0],n=V();
    if(f){__M.fenWake();S.seals=S.sealsTotal}else{__M.apepWake();krok(330)}
    const n0=c().clone().normalize(),bok=V(0,1,0).cross(n0).normalize();trzymaj=()=>{H.pos.copy(c()).addScaledVector(n0,330);H.gv?.setScalar(0);H.spd=0;if(f){B.vol=9;B.ring=9}else if(B.state!=='dead'){B.state='orbit';B.tele=9;B.spit=9;B.t=1}};krok(60);
    const oko=()=>c().clone().addScaledVector(n0,250).addScaledVector(bok,60).add(V(0,30,0));let e0=null;const foto=()=>zdj(e0||oko(),e0?B.k0:c(),46);
    const strzal=s=>{const m=new T.Mesh(new T.SphereGeometry(4),new T.MeshBasicMaterial({color:0xffe080}));G.scene.add(m);m.position.copy(c()).addScaledVector(bok,s*85).addScaledVector(n0,40);G.shots.push({m,v:bok.clone().multiplyScalar(-s*900).addScaledVector(n0,-300),life:3,r:7,tgt:null})};
    foto();for(const s of [1,-1]){strzal(s);krok(5);foto();krok(4);foto();krok(80)}
    if(f)B.hp=1;else B.hpHead=1;strzal(1);krok(4);e0=oko();B.k0=c().clone();for(const k of [2,22,30,36,22,12,20]){krok(k);foto()}}
   else if(kto==='bestia'){const be=F.beasts[0],P=(i)=>be.spine[i].getWorldPosition(V());const R=be.bh.Rs;H.pos.copy(be.bh.ctr).addScaledVector(be.bh.u,R*6);trzymaj=()=>{H.gv.setScalar(0);H.spd=0;H.pos.copy(be.bh.ctr).addScaledVector(be.bh.ax,R*6.5);be.rest=99};krok(330);
    const up=()=>be.bh.ax,foto=()=>zdj(be.pos.clone().addScaledVector(be.bh.ax,be.L*1.5).addScaledVector(be.bh.u,be.L*.2),be.pos,46,be.fwdv.clone());foto();
    for(const s of [1,-1]){const at=P(9),bok=V().copy(be.fwdv).cross(be.bh.ax).normalize();trzymaj=()=>{H.gv.setScalar(0);H.spd=0;H.pos.copy(be.pos).addScaledVector(bok,s*be.L*1.4);be.rest=99;if(be.state!=='dead')be.state='circle'};krok(2);F.hitBeast(be,1.2,P(9));krok(5);foto();krok(8);foto();krok(80)}
    F.hitBeast(be,99,P(9));for(const k of [10,25,30,35,35,35]){krok(k);foto()}}
   else{const key=c=>dispatchEvent(new KeyboardEvent('keydown',{code:c}));key('Digit8');krok(60);S.aim=true;S.lmbDown=S.lmb=true;krok(130);S.lmb=false;S.lmbUp=true;krok(1);S.aim=false;let i=0;while(!(F.boss?.encounter?.open&&F.boss.state==='circle')&&i++<4000)krok(1);const be=F.boss;if(!be)return r;
    const bone=k=>{let o;be.g.traverse(x=>{if(x.name==='Spine'+String(k).padStart(2,'0'))o=x});return o.getWorldPosition(V())};let e=null,at=null;const foto=()=>zdj(e,at,46);
    const ustaw=()=>{at=bone(10);const os=bone(12).sub(bone(8)).normalize(),d=at.clone().sub(H.pos);d.addScaledVector(os,-d.dot(os)).normalize();const g=V().crossVectors(os,d).normalize();e=at.clone().addScaledVector(g,be.L*1.1).addScaledVector(d,-be.L*.1)};
    ustaw();foto();F.hitBeast(be,3,bone(10));for(const k of [3,5,6]){krok(k);foto()}krok(50);be.hp=1;ustaw();F.hitBeast(be,8,bone(16));for(const k of [20,50,50,60]){krok(k);foto()}}
   return r},kto);
  imgs.forEach((s,i)=>fs.writeFileSync(path.join(out,`${pre}-${kto}-${String(i).padStart(2,'0')}.jpg`),Buffer.from(s.split(',')[1],'base64')));console.log(kto,imgs.length);await p.close()}
 }finally{await b.close()}process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
