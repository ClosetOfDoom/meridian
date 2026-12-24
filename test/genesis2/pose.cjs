const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../../motion/court.js'),'utf8');
(async()=>{
 const {pose}=await import('data:text/javascript;base64,'+Buffer.from(src.replace("import {model} from './grove.js';","")).toString('base64'));
 for(const speed of [0,5,12]){
 let end;
 for(const hz of [30,60,120]){
 const o={id:1,phase:0,walk:0,activity:speed===12?'shelter':'work'};
 let parts;
 for(let f=1;f<=hz*4;f++){
  parts=[];o.walk+=speed*Math.PI/(hz*2.42);
  pose(o,(name,...v)=>parts.push(v),f/hz,1/hz,speed>0,f<=2*hz);
  assert.equal(parts.length,10);
  assert(parts.flat().every(Number.isFinite));
  for(const k of [2,6]){
   const len=i=>Math.hypot(...parts[i].slice(0,3).map((x,j)=>x-parts[i+1][j]));
   assert(Math.abs(len(k)-1.46)<1e-6);
   assert(Math.abs(len(k+2)-1.43)<1e-6)
  }
 }
 if(end)assert(parts.flat().every((v,i)=>Math.abs(v-end[i])<1e-6));
 end=parts.flat();
 console.log(speed,hz,'PASS')
 }
 }
})()
