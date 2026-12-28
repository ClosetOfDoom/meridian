'use strict';
/* Koszt klatki: gatunek studia i model, który zastąpił, na przemian w tej samej grze i miejscu; potem najdłuższe klatki przy lądowaniu na świecie.
   node tools/qa/stwory-koszt.cjs http://127.0.0.1:4173/ <0 NEMEA|1 SARGA|2 VELIN> <gatunek> [n=4]
   CPU aktualizacji, sam F.cast.drive, klatka z renderem i odczytem piksela (GPU domknięte), czas GPU, wywołania i trójkąty. */
const {chromium}=require('playwright'),path=require('node:path');
const url=new URL(process.argv[2]);if(!['127.0.0.1','localhost'].includes(url.hostname))throw Error('tylko lokalny serwer');url.searchParams.set('test','1');const K=+process.argv[3],KIND=process.argv[4],N=+(process.argv[5]||4);
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,args:['--ignore-gpu-blocklist','--use-angle=d3d11']});
 try{const p=await b.newPage({viewport:{width:1920,height:1080}});p.setDefaultTimeout(180000);p.on('pageerror',e=>console.error('pageerror',e.message));
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
  await p.addInitScript(()=>{window.__NORAF=true;window.__MUSOFF=true;try{localStorage.clear()}catch(e){}});await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);await p.evaluate(()=>window.__M.startFree());
  await p.waitForFunction(()=>window.F?.W&&G.S.running&&F.cosmos?.protos?._ready&&F.shipSrc?.()&&F.cast?.ready&&F.vistaTree?.map);
  const R=await p.evaluate(async([K,KIND,N])=>{const T=G.THREE,V=(...a)=>new T.Vector3(...a),H=G.H,Z=()=>F.life.zone,gl=G.renderer.getContext(),px=new Uint8Array(4),nap=ms=>new Promise(f=>setTimeout(f,ms)),step=n=>{for(let i=0;i<n;i++){G.S.hp=100;H.inv=1e9;__M.update(1/60)}},put=(x,z)=>{const b=F.landed,q=V(x,0,z).applyMatrix4(Z().frame).sub(b.ctr).normalize();H.pos.copy(b.ctr).addScaledVector(q,F.heightAt(b,q)+1);H.gv.setScalar(0);H.spd=0;F.gy=undefined;F.ja=F.jv=0};
   const prey=/^herd/.test(KIND);F.life.travel(K);step(560);F.life.hour(11);step(60);for(const a of Z().sky.actors)a.hostile=false;put(0,100);step(2);
   // pierwsze pokazanie gatunku: najpierw to samo podejście z ukrytymi zwierzętami (pierwszy obraz świata i przebiegi grafiki), potem zwierzęta się pojawiają
   const beasts=()=>Z().people.filter(o=>!o.person&&o.rig),show=on=>{for(const o of beasts())o.rig.obj.traverse(m=>{if(m.isMesh)m.layers.mask=on?1:0})},walk=async(n,on)=>{const l=[];for(let i=0;i<n;i++){const o=Z().people.find(o=>!o.person&&!o.raid&&!!o.hostile!==prey&&o.hp>0);if(o)put(o.x+18,o.z+18);const a=performance.now();step(1);show(on);G.composer.render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);l.push(+(performance.now()-a).toFixed(1));await nap(0)}return l};
   const bez=await walk(240,false),first=await walk(120,true);
   put(0,100);step(2);for(const o of Z().people)if(!o.person)o.hp=0;
   const L=F.cast.lib,keep=L[KIND],src=Z().people.filter(o=>!o.person&&!o.raid&&!!o.hostile!==prey),q=[];for(let i=0;i<N;i++)q.push(src[i]||(Z().people.push(Object.assign(Object.create(Object.getPrototypeOf(src[0])),src[0],{id:20+i,rig:null,world:null,mind:undefined})),Z().people.at(-1)));
   const reset=()=>q.forEach((o,i)=>{Object.assign(o,{hp:1e6,x:(i-(N-1)/2)*11,z:78,yaw:0,home:{x:0,z:78},cool:0,warn:0,stun:0,scare:0,fear:0,poise:0,dth:null,down:0,mind:undefined})});
   const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2'),qs=[];let dt=0;const d0=F.cast.drive;F.cast.drive=(...a)=>{const t=performance.now();d0(...a);if(q.includes(a[0].owner))dt+=performance.now()-t};
   const z=()=>({u:[],k:[],d:[],g:[]}),out={przed:z(),po:z()},med=a=>a.sort((x,y)=>x-y)[a.length>>1],p95=a=>a[Math.floor(a.length*.95)],hold=()=>{put(0,100);if(prey)q.forEach((o,i)=>{o.x=(i-(N-1)/2)*11;o.z=78;o.fear=o.scare=0})};
   for(let r=0;r<8;r++)for(const m of r&1?['po','przed']:['przed','po']){L[KIND]=m==='po'?keep:null;reset();for(let i=0;i<50;i++){hold();step(1);G.composer.render()}
    for(let i=0;i<90;i++){hold();dt=0;const a=performance.now();step(1);const c=performance.now();G.renderer.info.autoReset=false;G.renderer.info.reset();const tq=ext&&i%3===0?gl.createQuery():null;if(tq)gl.beginQuery(ext.TIME_ELAPSED_EXT,tq);G.composer.render();if(tq){gl.endQuery(ext.TIME_ELAPSED_EXT);qs.push([m,tq])}gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const e=performance.now();out[m].u.push(c-a);out[m].k.push(e-a);out[m].d.push(dt);if(i===45){out[m].calls=G.renderer.info.render.calls;out[m].tri=G.renderer.info.render.triangles;out[m].rig=[...new Set(q.map(o=>o.rig?.key+':'+(o.rig?.level??'')))].join()}}
    await nap(0)}
   await nap(300);for(const [m,t] of qs)if(gl.getQueryParameter(t,gl.QUERY_RESULT_AVAILABLE))out[m].g.push(gl.getQueryParameter(t,gl.QUERY_RESULT)/1e6);
   for(const m of ['przed','po'])for(const k of ['u','k','d','g']){const a=out[m][k];out[m][k]=a.length?[+med(a).toFixed(2),+p95(a).toFixed(2)]:['brak']}
   out.first=[first[0],Math.max(...first.slice(1)),Math.max(...bez.slice(-120))];out.world=F.landed.n;return out},[K,KIND,N]);
  console.log(R.world,KIND,'x'+N);for(const m of ['przed','po']){const o=R[m];console.log(m.padEnd(6),'aktualizacja',o.u.join(' / '),'ms | drive',o.d.join(' / '),'ms | klatka',o.k.join(' / '),'ms | GPU',o.g.join(' / '),'ms (mediana / p95) | wywołania',o.calls,'| trójkąty',o.tri,'|',o.rig)}
  console.log('pierwsza klatka ze zwierzętami',R.first[0],'ms, najdłuższa z następnych 119:',R.first[1],'ms; najdłuższa ze 120 tuż przed pokazaniem:',R.first[2],'ms')
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
