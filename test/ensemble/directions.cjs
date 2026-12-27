// Run from game root with Node.js. No browser, Python or server required.
const {existsSync,readFileSync}=require('node:fs'),{resolve}=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const path=process.env.MERIDIAN_THREE||'three';
 const local=resolve(path,'build/three.module.js');
 const url=pathToFileURL(existsSync(local)?local:require.resolve('three')).href;
 const T=await import(url);
 const js=readFileSync(require('node:path').join(__dirname,'../../motion/footwork.js'),'utf8').replace("from 'three'",'from '+JSON.stringify(url));
 const {steering,measured}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
 const v=(...a)=>new T.Vector3(...a);
 let checks=0;
 for(const hz of [30,60,120])for(const n of [v(0,1,0),v(1,0,0),v(.7,-.3,.5).normalize(),v(0,-1,0)]){
  const dt=1/hz,b={},F={lb:1,ja:0,W:{},hd:v(0,0,1).projectOnPlane(n).normalize()},G={S:{},H:{pos:v()}};
  const move=steering(),right=v().crossVectors(n,F.hd);
  function frame(z,x){
   const mv=F.hd.clone().multiplyScalar(z).addScaledVector(right,x);
   const speed=move(F,G,b,n,mv,32,dt,false,false,true);
   const d=mv.normalize().multiplyScalar(dt*speed);G.H.pos.add(d);measured(F,d.clone(),n,dt,speed,true,false);
   return d
  }
  for(const aim of [false,true])for(const [z,x] of [[1,0],[0,1],[-1,-1],[1,-1],[-1,0],[1,1],[0,-1],[-1,1]]){
   G.S.aim=aim;
   const goal=F.hd.clone().multiplyScalar(z).addScaledVector(right,x).normalize();
   for(let j=0;j<hz*.35;j++){
    const d=frame(z,x);
    const look=F.hd.clone().applyAxisAngle(n,F.myaw);
    if(aim)assert(look.dot(F.hd)>.999);
    else if(d.length()>.00001)assert(look.dot(d.clone().normalize())>.999);
    if(j+1>=hz*.35)assert(d.normalize().dot(goal)>.999);
   }
   checks++;
  }
  G.S.aim=false;G.S.clip={n:'Sun_Dawn'};assert.equal(frame(1,1).length(),0);
  G.S.clip=null;move(F,G,b,n,F.hd.clone(),32,dt,false,false,true);
  measured(F,v(),n,dt,32,true,false);assert.equal(F.stepInfo.v,0);
  // ześlizg w bok po przeszkodzie: ciało obraca się w stronę faktycznego ruchu najwyżej 15 rad/s i dochodzi dokładnie do niego
  let was=F.myaw;for(let j=0;j<hz*.5;j++){
   move(F,G,b,n,F.hd.clone(),32,dt,false,false,true);measured(F,right.clone().multiplyScalar(32*dt),n,dt,32,true,false);
   assert(Math.abs(F.myaw-was)<=15*dt+1e-6,'skok kierunku '+(F.myaw-was));was=F.myaw}
  assert(Math.abs(F.myaw-Math.PI/2)<.0001,'kierunek ześlizgu '+F.myaw)
 }
 console.log(checks,'direction cases PASS')
})().catch(e=>{console.error(e);process.exitCode=1})
