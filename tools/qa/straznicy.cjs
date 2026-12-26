#!/usr/bin/env node
'use strict';
/* Podgląd aktora strażnika (motion/guardian.js) bez całej gry: arkusz kolejnych klatek + pomiar stóp i ciągłości ruchu.
   node tools/qa/straznicy.cjs http://localhost:4197/ --out katalog [--id orion,leo] [--scena rozmowa|spoczynek|obrot|sluchanie] [--dt 0.4] [--n 24] [--widok az,el,k]
   Sceny: rozmowa (podejście, powitanie, słucha 6 s, mówi), obrot (bohater 100° z boku, potem za plecami), spoczynek (nikogo w pobliżu).
   Pomiar: poślizg stopy podporowej (jedn. modelu 1,9 = wysokość), odchyłka podeszwy od podłoża, największa prędkość kątowa kości. */
const path=require('node:path'),fs=require('node:fs');const {chromium}=require('playwright');
const a=process.argv.slice(2),url=a[0],o=(k,d)=>{const i=a.indexOf('--'+k);return i<0?d:a[i+1]};
const ids=o('id','orion,polaris,crux,cygnus,leo,rider,ursa,cassio,lyra').split(','),out=o('out','.'),scena=o('scena','rozmowa'),dt=+o('dt',.4),n=+o('n',24),widok=o('widok','25,8,1').split(',').map(Number),S=+o('px',300);
(async()=>{fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,args:['--ignore-gpu-blocklist','--use-angle=d3d11']}),p=await b.newPage();let bad=0;
 p.on('pageerror',e=>{bad++;console.error('pageerror',e.message,e.stack)});p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))console.error(m.text())});
 if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>r.fulfill({path:path.join(process.env.MERIDIAN_THREE,r.request().url().split('@0.160.0/')[1]),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}}));
 const C='https://cdn.jsdelivr.net/npm/three@0.160.0/';
 await p.route('**/podglad.html',r=>r.fulfill({contentType:'text/html',body:`<script type=importmap>{"imports":{"three":"${C}build/three.module.js","three/addons/":"${C}examples/jsm/"}}</script><script type=module>import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';import {guardian} from '/motion/guardian.js';window.X={T,GLTFLoader,MeshoptDecoder,guardian}</script>`}));
 await p.goto(new URL('podglad.html',url).href);await p.waitForFunction(()=>window.X);
 for(const id of ids){
  const r=await p.evaluate(async({id,scena,dt,n,widok,S})=>{
   const {T,GLTFLoader,MeshoptDecoder,guardian}=X,gl=new GLTFLoader();gl.setMeshoptDecoder(MeshoptDecoder);const g=await gl.loadAsync('/assets/forge/guardians/'+id+'.glb'),m=g.scene;
   const R=window.R||(window.R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}));R.setSize(S,S);R.shadowMap.enabled=true;R.toneMapping=T.ACESFilmicToneMapping;
   const sc=new T.Scene();sc.background=new T.Color(0x59606c);sc.add(new T.HemisphereLight(0xffffff,0x555566,1.6));const L=new T.DirectionalLight(0xfff0dd,2.6);L.position.set(2,4,3);L.castShadow=true;L.shadow.mapSize.set(1024,1024);L.shadow.camera.left=L.shadow.camera.bottom=-2;L.shadow.camera.right=L.shadow.camera.top=2;sc.add(L);
   const fl=new T.GridHelper(4,20,0x222222,0x3b3f48);sc.add(fl);const pl=new T.Mesh(new T.PlaneGeometry(6,6),new T.MeshStandardMaterial({color:0x6d7480}));pl.rotation.x=-Math.PI/2;pl.position.y=-.002;pl.receiveShadow=true;sc.add(pl);
   m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=true}});
   const w=new T.Group();w.add(m);sc.add(w);const ac=guardian(g,id);ac.mount(w,m);w.scale.setScalar(1);ac.pivot.multiplyScalar(1/ac.fit);w.updateMatrixWorld(true);const sz=new T.Vector3(1,1.9,1);
   const cam=new T.PerspectiveCamera(30,1,.05,40),az=widok[0]*Math.PI/180,el=widok[1]*Math.PI/180,k=widok[2],D=Math.max(sz.y,.8*Math.hypot(sz.x,sz.z))*2.05/k;cam.position.set(Math.sin(az)*Math.cos(el)*D,sz.y*.5+Math.sin(el)*D,Math.cos(az)*Math.cos(el)*D);cam.lookAt(0,sz.y*.48,0);
   const hero=new T.Mesh(new T.ConeGeometry(.03,.13,8),new T.MeshStandardMaterial({color:0xff4422}));sc.add(hero);
   const plan=t=>scena==='spoczynek'?{d:20,y:0}:scena==='obrot'?{d:1.2,y:t<4?0:t<11?1.75:-2.6,talk:t>15,mode:'talk'}:scena==='sluchanie'?{d:1.2,y:.35,talk:t>2,mode:'listen'}:{d:t<1?6:1.2,y:.35,talk:t>4,mode:t<9?'listen':'talk'};
   const cv=document.createElement('canvas'),cols=8;cv.width=S*cols;cv.height=S*Math.ceil(n/cols);const cx=cv.getContext('2d');cx.font='15px sans-serif';
   const wr=x=>Math.atan2(Math.sin(x),Math.cos(x)),h=1/60;let slipAt='',t=0,slip=0,air=0,maxW=0,maxB='',maxT=0,steps=0,ms=0,fr=0;const prev=new Map(),pq=new Map(),v=new T.Vector3(),jerk=[];
   for(let i=0;i<n;i++){
    for(let e=0;e<dt-1e-6;e+=h){t+=h;const P=plan(t),a0=performance.now();ac.npc(h,P.d,!!P.talk,wr(P.y-ac.yaw),.0,P.mode);ms+=performance.now()-a0;fr++;w.updateMatrixWorld(true);
     for(const L of ac.legs){const f=ac.feet[L.i];L.ft.o.getWorldPosition(v);const plant=f.t>=1&&f.ay<2e-4&&Math.abs(f.ax)+Math.abs(f.az)<2e-3;const q=prev.get(L.i);if(plant&&q&&q.plant&&t>.1){const sl=Math.hypot(v.x-q.x,v.z-q.z)*60;if(sl>slip){slip=sl;slipAt=L.b[2]+' '+t.toFixed(2)};air=Math.max(air,Math.abs(v.y-q.y0))}prev.set(L.i,{x:v.x,z:v.z,y0:q&&q.plant?q.y0:v.y,plant})}
     for(const n in ac.bones){const b=ac.bones[n],q=pq.get(n);if(q){const w=q.angleTo(b.o.quaternion)*60;if(t>.3&&w>maxW){maxW=w;maxB=n;maxT=t}q.copy(b.o.quaternion)}else pq.set(n,b.o.quaternion.clone())}}
    const P=plan(t);hero.visible=P.d<5;hero.position.set(Math.sin(P.y)*1.3,.065,Math.cos(P.y)*1.3);R.render(sc,cam);cx.drawImage(R.domElement,(i%cols)*S,Math.floor(i/cols)*S);cx.fillStyle='#ffd34a';cx.fillText(t.toFixed(1)+' s '+(P.talk?P.mode:'')+(ac.stepping?' krok':'')+(ac.act?' *':''),(i%cols)*S+8,Math.floor(i/cols)*S+20)}
   // podeszwa względem podłoża (najniższy wierzchołek w ostatniej klatce)
   let mn=9;m.traverse(o=>{if(o.isSkinnedMesh)for(let i=0;i<o.geometry.attributes.position.count;i+=3)mn=Math.min(mn,o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld).y)});
   return {img:cv.toDataURL('image/jpeg',.82),id,poslizg:[+slip.toFixed(4),slipAt],stopaY:+air.toFixed(4),podeszwa:+mn.toFixed(4),maxObrot:[+maxW.toFixed(2),maxB,+maxT.toFixed(2)],ms:+(ms/fr).toFixed(3)}
  },{id,scena,dt,n,widok,S});
  const f=path.join(out,`${id}_${scena}.jpg`);fs.writeFileSync(f,Buffer.from(r.img.split(',')[1],'base64'));delete r.img;console.log(JSON.stringify(r),f)}
 await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
