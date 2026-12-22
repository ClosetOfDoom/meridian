const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(process.argv[2]||'.','motion/dominion.js'),'utf8');
(async()=>{
 const {dominion}=await import('data:text/javascript;base64,'+Buffer.from(src.replace("import * as T from 'three';","")).toString('base64'));
 global.window={};
 for(const hz of [30,60,120]){
 const worlds=['NEMEA','SARGA','VELIN'].map(n=>({n,sites:Array.from({length:6},(_,id)=>({id,quest:0,taken:0}))}));
 const F={life:{worlds},res:0,loaded:true,save(){}},G={S:{},msg(){},SFX:{}};
 const d=dominion(G,F),a=worlds[0].sites[0];d.load();d.update(200);assert(!d.target);
 d.begin(a);d.finish(a,true);d.finish(a,true);assert.equal(F.res,90);
 const b=d.target;window.__PAUSE=true;d.update(221);window.__PAUSE=false;assert.equal(d.save().left,180);
 d.begin(b);d.update(222);assert(!b.occupied);d.finish(b,false);assert(b.occupied);
 const c=d.target;a.taken=7;a.quest=2;const save=JSON.parse(JSON.stringify(d.save()));a.safe=false;a.quest=0;d.load(save);
 assert(a.safe&&a.quest===2&&a.taken===7&&d.target===c);
 for(let i=0;i<180*hz-1;i++)d.update(1/hz);
 assert(!c.occupied);d.update(1/hz);assert(c.occupied);
 worlds[0].cutT=1;d.update(.1);assert.equal(d.target,worlds[1].sites[0]);
 for(const w of worlds.slice(1))for(const s of w.sites){d.begin(s);d.finish(s,true)}
 assert(!d.target);assert.equal(F.res,1170);
 console.log(hz,'Hz PASS')
 }
})().catch(e=>{console.error(e);process.exitCode=1})
