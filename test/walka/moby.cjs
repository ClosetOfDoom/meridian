// MERIDIAN. Moby na planecie reaguja na miecz w zwarciu (F.duel, LPM), na naladowane ciecie dystansowe (Solar Cut, fala)
// i celownik (F.sightline) podswietla moby. Prawdziwe sciezki ataku, bez wywolywania zone.hit recznie.
// node test/walka/moby.cjs http://127.0.0.1:4173/
'use strict';
const {open}=require('../flota/lib.cjs');
const fails=[];const ok=(n,c,d)=>{console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(d));if(!c)fails.push(n)};
(async()=>{
const {p,close}=await open(process.argv[2]);
try{
 await p.evaluate(()=>{
  const {S,H,THREE:T}=G;
  window.land=i=>{F.life.travel(i);step(225,30);F.life.hour(12);step(10,60);if(F.landed!==F.life.worlds[i])throw Error('ladowanie');S.hp=100;H.inv=9};
  window.mobs=()=>F.life.zone.people.filter(o=>!o.person&&!o.raid&&o.hp>0&&o.world);
  window.look=d=>{H.q.setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(),d.clone().negate(),new T.Vector3(0,1,0)))};
  // bohater r j. od moba, twarza do niego (kamera tez), mob zamrozony w miejscu na czas ustawienia
  // kierunek podejścia: pierwszy, w którym nic (pień, korzenie, dom) nie stoi między mobem a bohaterem, a grunt nie jest stromy
  window.room=(a,r)=>{const n=a.world.clone().sub(F.landed.ctr).normalize();let dir=new T.Vector3(1,0,0).projectOnPlane(n).normalize();const col=F.landed.col||[],free=d=>{const g=s=>F.heightAt(F.landed,a.world.clone().addScaledVector(d,-s).sub(F.landed.ctr).normalize());if(Math.abs(g(r)-g(0))>r*.3)return false;for(let s=r;s>4;s-=2){const q=a.world.clone().addScaledVector(d,-s);for(let k=0;k<col.length;k+=5){const x=q.x-col[k],y=q.y-col[k+1],z=q.z-col[k+2],h=x*n.x+y*n.y+z*n.z;if(Math.hypot(x-n.x*h,y-n.y*h,z-n.z*h)<col[k+3]+1.6&&h<col[k+4]+4)return false}}return true};for(let k=0;k<32&&!free(dir);k++)dir.applyAxisAngle(n,Math.PI/16);return [n,dir,free(dir)]};
  window.face=(a,r,za=0)=>{let [n,dir]=room(a,r+za);
   H.pos.copy(a.world).addScaledVector(dir,-r);look(dir);if(F.hd)F.hd.copy(dir);H.gv.set(0,0,0);H.spd=0;S.hp=100;H.inv=9;step(1,60);
   dir=a.world.clone().sub(H.pos);dir.projectOnPlane(n).normalize();look(dir);if(F.hd)F.hd.copy(dir);return H.pos.distanceTo(a.world)};
  window.sword=()=>{S.aim=false;F.W.cd=0;S.lmbDown=S.lmb=true;F.duel.down();S.lmb=false;F.duel.up();step(40,60)};
 });
 for(const i of [0,1,2]){
  const R=await p.evaluate(i=>{const {S,H}=G;
   land(i);const out={world:F.landed.n};
   const all=mobs();out.n=all.length;out.hostile=all.filter(o=>o.hostile).length;out.passive=all.length-out.hostile;
   const pick=h=>{const l=mobs().filter(o=>!!o.hostile===h);return l.find(o=>room(o,10)[2])||l[0]};
   // 1. miecz w zwarciu: wrogi mob 10 j. przed bohaterem
   const a=pick(true);if(a){const hp=a.hp;out.dh=+face(a,10).toFixed(1);sword();out.meleeHostile=a.hp<hp}
   // 2. miecz: zwierze niewrogie reaguje (obrazenia i ucieczka)
   // (drapieżnik z kroku 1 przeżywa teraz jedno cięcie, a miecz wybiera najpierw wroga, więc schodzi z pola)
   if(a)a.hp=0;const b=pick(false);if(b){const hp=b.hp;face(b,10);const p0=b.world.clone();/* spłoszone zwierzę ucieka 29 j./s, a cios sięga tyle, co widoczna fala (motion/blade-contact.js): bohater biegnie za nim i tnie w biegu */let cuts=0;const run=on=>{G.keys.KeyW=G.keys.ShiftLeft=on};run(true);for(let k=0;k<5&&b.hp>=hp;k++){const n=H.pos.clone().sub(F.landed.ctr).normalize();for(let q=0;q<45&&b.world.distanceTo(H.pos)>15;q++){F.hd.copy(b.world).sub(H.pos).projectOnPlane(n).normalize();step(1,60)}cuts++;S.aim=false;F.W.cd=0;S.lmbDown=S.lmb=true;F.duel.down();S.lmb=false;F.duel.up();for(let q=0;q<40;q++){F.hd.copy(b.world).sub(H.pos).projectOnPlane(n).normalize();step(1,60)}}run(false);out.cuts=cuts;step(60,60);out.meleePassive=b.hp<hp;out.fled=+b.world.distanceTo(H.pos).toFixed(1)}
   // 3. celownik: kamera na mobie -> lock.kind local
   // (kamera stoi za bohaterem, więc wolna musi być też droga od niej: 16 j. zapasu za plecami)
   const wolny=h=>mobs().filter(o=>!!o.hostile===h).find(o=>room(o,56)[2]),c=wolny(true)||wolny(false)||pick(true)||pick(false);if(c){face(c,40,16);step(45,60);/* kamera dogania bohatera po przeniesieniu */face(c,40,16);out.cel=c.kind||c.n;out.wolno=room(c,56)[2];step(2,60);G.camera.lookAt(c.world);G.camera.updateMatrixWorld(true);F.sightline();out.lock=G.lock.kind}
   // 4. naladowane ciecie dystansowe (Solar Cut -> fala) z 120 j.
   const d=mobs().find(o=>o!==a)||pick(true);if(d){const hp=d.hp;face(d,120);F.W.cd=0;F.W.sc=0;F.solarCut();step(90,60);out.wave=d.hp<hp}
   return out},i);
  console.log(JSON.stringify(R));
  if(R.hostile)ok(R.world+': miecz w zwarciu rani wrogiego moba z 10 j.',R.meleeHostile,R);
  if(R.passive)ok(R.world+': miecz rani i ploszy zwierze',R.meleePassive,R);
  ok(R.world+': celownik reaguje na moba',R.lock==='local',R);
  ok(R.world+': naladowane ciecie (fala) rani moba z 120 j.',R.wave,R);
 }
}finally{await close()}
console.log(fails.length?'FAILED '+fails.length:'ALL PASS');process.exit(fails.length?1:0)})();
