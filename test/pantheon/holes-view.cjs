'use strict';
// PANTHEON: kadry naturalnej czarnej dziury (WRATA) z kilku odległości i kątów + mikroosobliwość gracza.
// node test/pantheon/holes-view.cjs <url> <wyjście bez .jpg>
const {open,save}=require('./lib.cjs');const fs=require('fs');
const [url,out='holes']=process.argv.slice(2);
(async()=>{const g=await open(url,{w:640,h:360});try{
 const shots=await g.p.evaluate(()=>{
  const {H,S,THREE:T}=G,h=F.bhs[0],r=[];
  const put=(dir,dist)=>{F.landed=null;S.hover=true;H.spd=H.boost=0;H.gv.setScalar(0);
   H.pos.copy(h.ctr).addScaledVector(dir,dist);H.q.setFromUnitVectors(new T.Vector3(0,0,1),dir.clone().negate());tick(90,60)};
  const d1=new T.Vector3(.42,-.54,-1).normalize();
  for(const [dir,dist] of [[d1,2250],[d1,1100],[h.ax.clone().multiplyScalar(.35).add(h.u).normalize(),900],[h.u.clone().addScaledVector(h.ax,.05).normalize(),700]]){put(dir,dist);r.push(snap())}
  // mikroosobliwość gracza obok naturalnej dziury (porównanie)
  put(d1,2250);key('Digit8');tick(60,60);S.aim=true;S.lmbDown=S.lmb=true;tick(60,60);r.push(snap());
  S.lmb=false;S.lmbUp=true;tick(20,60);r.push(snap());
  return r});
 fs.writeFileSync(out+'.json',JSON.stringify(shots.map(s=>s.split(',')[1])));console.log('klatki',shots.length,'błędy',g.errors.length);
}finally{await g.close()}})();
