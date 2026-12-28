// ŁAMANIE LASU (F.breakage.fell na F.forest): drzewa NEMEI i ZIELONEJ po ciosie leżą na ziemi w jego kierunku, bez nagrody, z limitem.
// node test/walka/lamanie-las.cjs http://127.0.0.1:4173/ [NEMEA|ZIELONA]
'use strict';
const {launch,errors,chromium}=require('../sunblade/lib.cjs');const fails=[];let n=0;
const ok=(name,c,d)=>{n++;console.log((c?'PASS ':'FAIL ')+name+'  '+JSON.stringify(d));if(!c)fails.push(name)};
const jeden=async pl=>{const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--no-proxy-server','--enable-unsafe-swiftshader']});
try{const p=await launch(browser);await p.waitForFunction(()=>F.planets.filter(b=>b.propSrc&&b.pcol).length>=3&&F.life&&F.cast?.ready,null,{timeout:90000});
 const r=await p.evaluate(async pl=>{await F.solReady;await F.breakage.load();const {S,H,THREE:T}=G,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),br=F.breakage,b=F.planets.find(b=>b.n===pl&&!b.made);S.hp=100;H.inv=1e9;
  meridianProbe.step(2,60);const d=(b.sun?.lengthSq()>.5?b.sun:G.sunDir).clone().applyAxisAngle(V(0,1,0),.75).normalize();if(!F.restorePos({layout:F.LAYOUT,pl:b.n,rel:d.clone().multiplyScalar(F.heightAt(b,d)/b.R).toArray(),landed:true,h:1})){F.landed=b;F.gy=undefined;F.lb=1;H.pos.copy(b.ctr).addScaledVector(d,F.heightAt(b,d)+1);H.gv.setScalar(0);H.spd=0;F.hd=V(0,1,0).projectOnPlane(d).normalize()}S.hover=false;
  for(let i=0;i<300&&!(F.forest&&F.life.zone.las?.trees.size);i++){meridianProbe.step(10,60);await new Promise(r=>setTimeout(r,30))}if(!F.forest||!F.life.zone.las?.trees.size)return {brak:1,strefa:!!F.life.zone,las:!!F.forest,kafle:F.life.zone?.las?.trees.size,ld:F.landed?.n,warm:F.warm?.ready};meridianProbe.step(60,60);
  for(let i=0;i<20;i++)meridianProbe.step(60,60);
  const L=F.life.zone.las,K=L.bio,o={drzewa:[],koszt:[]},home=H.pos.clone(),krok=s=>meridianProbe.step(Math.round(s*60),60);
  const items=L.items(330,false).map(e=>({k:e[0],i:K.K[e[0]],p:V(e[1],e[2],e[3]).add(b.ctr),s:e[4],d:e[5]})).sort((x,y)=>x.d-y.d),seen=new Set(),cel=[];
  for(const e of items){const g=e.i<3?'olbrzym':e.i<K.mlode?'srednie':null;if(!g||cel.filter(c=>c.g===g).length>=(g==='olbrzym'?1:4)||seen.has(e.k)&&g==='srednie'&&items.some(x=>!seen.has(x.k)&&x.i>=3&&x.i<K.mlode))continue;seen.add(e.k);cel.push({...e,g})}
  for(const e of cel){br.reset();const u=e.p.clone().sub(b.ctr).normalize(),t=V(.3,.5,.8).cross(u).normalize(),res=F.res||0,k0=br.kits.size;H.pos.copy(home);G.camera.position.copy(e.p).addScaledVector(t,-60).addScaledVector(u,20);
   br.update(0);br.from(t,.5,'blade');const t0=performance.now(),ile=br.fell(e.p.clone().addScaledVector(u,4),1,1),ms=performance.now()-t0,x=br.live.find(x=>x.kind==='tree');if(!x){o.drzewa.push({k:e.k,ile,brak:1});continue}
   krok(15);const a=V(0,1,0).applyQuaternion(x.q),tip=x.p.clone().addScaledVector(a,x.tip),q=tip.clone().sub(b.ctr);
   o.drzewa.push({k:e.k,h:Math.round(x.e.s.y),fiz:!br.st.simple,pion:+a.dot(u).toFixed(2),kier:+a.clone().addScaledVector(u,-a.dot(u)).normalize().dot(t).toFixed(2),czubek:+((q.length()-F.heightAt(b,q.clone().normalize()))/x.e.s.y).toFixed(2),t:+x.t.toFixed(1),done:!!x.done,ms:+ms.toFixed(1),nowe:br.kits.size-k0,korony:x.k.crowns.length,nagroda:(F.res||0)-res})}
  o.porcja=+(br.st.prepMax||0).toFixed(1);o.kity=[...br.kits.values()].map(k=>+k.ms.toFixed(0)).sort((a,b)=>b-a).slice(0,8);
  // prawdziwe F.smash: limit na jedno wywołanie i brak nagród za las
  br.reset();const c=items.find(e=>e.i>=3&&e.i<K.mlode&&e.d>40),g0=F.forest.gone.get(pl).size,r0=F.res||0;br.from(null,1,'blast');const props=F.smash(c.p.clone(),60,60);o.fala={las:F.forest.gone.get(pl).size-g0,nagroda:(F.res||0)-r0,props};krok(1);br.reset();o.koniec=br.live.length+br.stumps.length;return o},pl);
 console.log(pl,JSON.stringify(r));
 ok(pl+': las jest i drzewa dają się ściąć',!r.brak&&r.drzewa.length>=4&&r.drzewa.every(x=>!x.brak),r.drzewa?.length);if(r.brak)return;
 ok(pl+': każde drzewo leży w kierunku ciosu',r.drzewa.every(x=>x.pion<.5&&x.kier>.75&&x.czubek<.5&&x.done),r.drzewa.map(x=>[x.k,x.h,x.pion,x.kier,x.czubek,x.done]));
 ok(pl+': za las nie ma materii, najwyżej 6 drzew na uderzenie',r.drzewa.every(x=>x.nagroda===0)&&r.fala.las>0&&r.fala.las<=6&&r.fala.nagroda<=r.fala.props*3,r.fala);
 // czas z zegara ściennego: przy zajętym procesorze pojedynczy pomiar rośnie o 15–30 ms, dlatego rozstrzyga liczba nowych brył i najkrótszy czas
 const ms=r.drzewa.map(x=>x.ms).sort((a,b)=>a-b);ok(pl+': bryły gotowe przed ciosem, najszybsze z pięciu ścięć najwyżej 12 ms',r.drzewa.every(x=>x.nowe===0)&&ms[0]<=12,{ms,nowe:r.drzewa.map(x=>x.nowe)});
 ok(pl+': reset sprząta',r.koniec===0,r.koniec);
}catch(e){ok(pl+' wyjątek '+e.message.slice(0,700),false,'')}finally{await browser.close()}};
(async()=>{const w=process.argv[3];await Promise.all((w?[w]:['NEMEA','ZIELONA']).map(jeden));
ok('0 błędów strony',!errors.length,errors.slice(0,3));console.log('WYNIK lamanie-las: '+(n-fails.length)+'/'+n+(fails.length?' FAIL':' PASS'));process.exit(fails.length?1:0)})();
