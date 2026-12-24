/* Sygnały gry dla reżysera muzyki: tylko odczyt, żadnego wpływu na rozgrywkę. */
export function reader(){
 const ev={destruction:0,creation:0,aftermath:0,discovery:0,revelation:0},seen={};let hp=null,dmg=0,age=0,bossRef=null,first=true,cut=new WeakSet(),charge=0,story=null;
 const mark=(k,s)=>{ev[k]=Math.max(ev[k],s)};
 function count(F,k){try{return F.memory.count(k)}catch(e){return 0}}
 return {ev,mark,read(G,F,dt){
  const S=G?.S,H=G?.H,c={intro:!!window.__MUSOFF,running:!!S?.running,ev,speed:0,boost:0,threat:0,damage:0,hp:100};
  if(!c.running){first=true;return c}
  c.won=!!(S.won||F?.finale===2);c.hp=S.hp;c.speed=H.spd+(H.gv?.length?.()||0);c.boost=H.boost||0;c.combo=S.combo||0;
  if(hp!==null&&S.hp<hp)dmg+=hp-S.hp;hp=S.hp;dmg*=Math.exp(-dt/5);c.damage=dmg;
  for(const k in ev)ev[k]=Math.max(0,ev[k]-dt);
  if(!F||S.mode!=='free'){ /* kampania: jeden boss naraz, dotychczasowa reguła gry */
   let o=null;try{o=window.__ms()}catch(e){}if(o==='battle')c.boss={phase:1,age:9};c.threat=dmg/20;return c}
  /* boss */
  const b=F.boss&&F.boss.state!=='dead'?F.boss:null;if(b!==bossRef){bossRef=b;age=0}age+=dt;
  if(b)c.boss={fin:!!b.fin,phase:b.encounter?.phase||(b.p2?2:1),age};
  /* rozcięcie i narodziny planety: tylko całe planety, nie statki i skały */
  for(const q of F.planets){const on=q.cutT>0;if(on&&!cut.has(q)){cut.add(q);if(!first){mark('destruction',3.6);mark('aftermath',48)}}else if(!on&&cut.has(q))cut.delete(q)}
  for(const [k,e,s] of [['planet_created','creation',9],['boss_defeated','aftermath',40],['secret_found','revelation',28],['settlement_saved','discovery',14]]){const n=count(F,k);if(!first&&n>(seen[k]||0))mark(e,s);seen[k]=n}
  const g=F.beings?.filter(x=>x.ally).length||0;if(!first&&g>(seen.ally||0))mark('discovery',14);seen.ally=g;
  const st=F.story?.state;if(!first&&story==='echo'&&st==='transmission')mark('revelation',30);story=st;first=false;
  /* zagrożenie: kto naprawdę atakuje i z jak bliska */
  let th=0;const P=H.pos,near=(p,r)=>{const d=p.distanceTo(P);return d<r?1-.5*d/r:0};
  for(const e of F.ships||[]){const a=e.ai;if(!a||e.dead>0||e.dying>0||!(a.s==='counter'||a.s==='chase'||a.s==='dodge'))continue;th+=near(e.m.position,7000)*(e.tp?.key==='mother'||e.type==='mother'?3:1.1)}
  for(const q of F.beasts||[])if(q!==b&&q.pos&&!['dead','hidden','tamed','sink'].includes(q.state))th+=near(q.pos,2600)*(q.angry||['tele','lunge','recover'].includes(q.state)?2:.45);
  const z=F.landed&&F.life?.zone?.root?.visible?F.life.zone:null;
  if(z)for(const o of z.people)if(o.hostile&&o.hp>0&&o.world)th+=near(o.world,o.raid?70:34)*(o.raid?1:.7);
  if(F.dominion?.fighting&&z)th+=.6;
  c.threat=th+(th>0?dmg/25:dmg/45);
  c.hole=!!(F.nearBH&&F.dBH<F.nearBH.Rs*7);c.landed=!!F.landed;c.place=[F.landed?.n||F.near?.n||'',F.landed?'ground':'air'];c.settlement=!!(z&&z.site);
  c.entry=!F.landed&&F.near&&F.alt<1400&&c.speed>160;c.hyper=c.speed>1250;
  const W=F.W;charge=W?.ch&&W.mode===0?Math.max(W.cK||0,0):0;c.charge=charge;c.talk=!!F.talk;c.paused=!!window.__PAUSE;c.over=!!S.over;return c}}}
