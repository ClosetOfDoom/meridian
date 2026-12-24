'use strict';
/* Pięć prób z §5 na szarży Lewiatana (i odbicie pocisku), prawdziwe klawisze Y i F, 30/60/120 Hz:
   stoi i obrywa · unik · blok paradą na początku okna · idealna parada tuż przed kontaktem · szybki przelot. Plus kontrakt info dla G.hurt.
   node test/godlike/reach/proby.cjs <url> */
const {open}=require('../../pantheon/lib.cjs'),{runner}=require('./lib.cjs');
(async()=>{const {ok,end}=runner(),errs=[],kinds={};
 for(const hz of [30,60,120]){const g=await open(process.argv[2]),{p}=g;try{
  await p.evaluate(()=>{const h=G.hurt;window.calls=[];G.hurt=(n,src,info)=>{calls.push({n,src:!!src?.isVector3,info,t:G.S.t});return h(n,src,info)};
   window.ready=(ph,name,hz)=>{const {H,S}=G;if(!F.boss||F.boss.qaPh!==ph){F.boss?.encounter?.cancel();F.leviathan.qaFight(ph);F.boss.qaPh=ph;window.hm=H.pos.clone()}const b=F.boss,e=b.encounter;F.W.wpn=0;S.aim=false;H.inv=1e9;S.hp=100;F.style.reset();
     H.pos.copy(hm);H.gv.set(0,0,0);H.spd=0;S.hover=true;for(let i=0;i<40*hz&&!(b.state==='circle'&&b.t>.3&&!e.balls.length&&b.pos.distanceTo(hm)<2100);i++){tick(1,hz);H.inv=1e9}
     e.force(name);for(let i=0;i<9*hz&&b.state!==name;i++)tick(1,hz);if(b.state!==name)throw Error('nie ruszył '+name);H.inv=0;S.hp=100;H.gv.set(0,0,0);H.spd=0;calls.length=0};
   // do końca ataku; stop(): warunek przerwania, zwraca przebieg
   window.play=(hz,sec,each)=>{const {H,S}=G,b=F.boss;let t=0;const r={hp:100,t:null,max:0};for(let i=0;i<sec*hz;i++){const h=S.hp;if(each?.(t,b)===false)break;tick(1,hz);t+=1/hz;if(S.hp<h-.5&&r.t===null){r.t=+t.toFixed(3);r.state=b.state}}r.hp=S.hp;r.calls=calls.length;return r}});
  const windup=1.24;
  // 1. stoi
  let r=await p.evaluate(hz=>{ready(1,'tele',hz);const a=G.H.pos.clone(),r=play(hz,3.2);r.moved=G.H.pos.distanceTo(a);r.info=calls[0]?.info&&{...calls[0].info,dir:+calls[0].info.dir.length().toFixed(2),point:!!calls[0].info.point,reflect:typeof calls[0].info.reflect};r.src=calls[0]?.src;return r},hz);
  ok(r.hp===74&&r.calls===1,`${hz} Hz 1. stoi: jedno trafienie −26 HP w ${r.t} s`);ok(r.moved>60&&r.moved<400,`${hz} Hz    reakcja: odrzut o ${Math.round(r.moved)} j.`);
  ok(r.src&&r.info?.kind==='bite'&&r.info.blockable===true&&r.info.reflectable===false&&r.info.dir===1&&r.info.point&&!!r.info.id,`${hz} Hz    info: ${JSON.stringify(r.info)}`);const hitT=r.t;
  // 2. unik klawiszem Y pół sekundy po zapowiedzi
  await p.evaluate(hz=>{ready(1,'tele',hz);play(hz,.5)},hz);await p.keyboard.down('y');await p.evaluate(hz=>play(hz,.1),hz);await p.keyboard.up('y');
  r=await p.evaluate(hz=>play(hz,2.6),hz);ok(r.hp===100&&r.calls===0,`${hz} Hz 2. unik Y: bez trafienia (HP ${r.hp})`);
  // 3. i 4. parada F: na początku okna i tuż przed kontaktem. Chwila kontaktu z próby 1 (ta sama zapowiedź)
  const W=await p.evaluate(()=>{F.style.st.parryCd=0;F.style.parry();const w=F.style.st.parry;F.style.reset();return w});
  for(const [nm,lead] of [['3. blok paradą (początek okna)',W-.06],['4. idealna parada (tuż przed kontaktem)',.05]]){
   const pre=hitT-lead;await p.evaluate(([hz,pre])=>{ready(1,'tele',hz);window.hp0=F.boss.hp;window.n0=F.style.st.count.parry;play(hz,pre)},[hz,pre]);await p.keyboard.press('f');
   r=await p.evaluate(hz=>{const r=play(hz,2.4);r.parry=F.style.st.count.parry-n0;r.boss=hp0-F.boss.hp;return r},hz);ok(r.hp===100&&r.parry===1&&r.calls===1,`${hz} Hz ${nm}: HP ${r.hp}, parad ${r.parry}, boss −${r.boss}`)}
  // tarcza (gdy moduł pierścienia jest w grze): ten sam atak przechodzi przez F.aureola.onHurt i nie zabiera życia
  r=await p.evaluate(hz=>{const old=F.aureola;const seen=[];F.aureola={...(old||{}),onHurt:(n,src,info)=>{seen.push(info?.kind);return true}};const has=/aureola/.test(''+window.G.hurt)||!!old;ready(1,'tele',hz);const r=play(hz,3);F.aureola=old;return {has,seen,hp:r.hp}},hz);
  if(r.has)ok(r.hp===100&&r.seen.includes('bite'),`${hz} Hz    tarcza F.aureola pochłania ugryzienie (HP ${r.hp})`);
  // 5. szybki przelot przez tor w chwili uderzenia
  for(const v of [1500,2600]){r=await p.evaluate(([hz,v,T0])=>{ready(1,'tele',hz);const {H,THREE:T}=G,b=F.boss,ax=H.pos.clone().sub(b.pos).normalize(),l=new T.Vector3().crossVectors(ax,new T.Vector3(0,1,0)).normalize();H.pos.addScaledVector(l,-v*T0);return play(hz,2.6,()=>{H.pos.addScaledVector(l,v/hz)})},[hz,v,hitT]);
   ok(r.hp===74&&r.calls===1,`${hz} Hz 5. przelot ${v} j./s przez tor: jedno trafienie (HP ${r.hp}, ${r.t} s)`)}
  // odbicie pocisku salwy: info.reflect odsyła kulę do Lewiatana i rani go
  r=await p.evaluate(hz=>{ready(2,'volley',hz);const b=F.boss,e=b.encounter;let done=null;const r=play(hz,4,()=>{const c=calls.find(c=>c.info?.reflect);if(c&&done===null){window.b0=b.hp;const a=e.plates.reduce((s,q)=>s+q.hp,0);done=c.info.reflect();r0=a}});var r0;
    return {done,again:calls.find(c=>c.info?.reflect)?.info.reflect(),hits:calls.filter(c=>c.info.kind==='projectile').length,boss:b0-b.hp,hp:r.hp,refl:calls[0]?.info.reflectable}},hz);
  ok(r.done===true&&r.again===false&&r.boss>0&&r.refl===true&&r.hits===1,`${hz} Hz    odbita kula wraca i rani Lewiatana (−${r.boss}), salwa trafia raz (${r.hits})`);
  for(const [ph,name] of [[2,'well'],[2,'tail'],[3,'nova'],[3,'dive'],[1,'tele'],[2,'volley']]){const c=await p.evaluate(([ph,name,hz])=>{ready(ph,name,hz);if(name==='well')G.H.pos.copy(F.boss.pos).addScaledVector(hm.clone().sub(F.boss.pos).normalize(),700);play(hz,5.2,(t,b)=>!(t>1&&b.state==='circle'&&!b.encounter.balls.length&&name!=='volley'));return calls.map(c=>({n:c.n,k:c.info?.kind,b:c.info?.blockable,r:c.info?.reflectable,id:c.info?.id}))},[ph,name,hz]);for(const x of c)(kinds[x.k]??=[]).push({...x,name,hz});if(!c.length)ok(false,`${hz} Hz ${name}: brak trafienia stojącego gracza`)}
  errs.push(...g.errors)}finally{await g.close()}}
 const want={bite:[23,true,false],tail:[12,true,false],body:[12,true,false],projectile:[15,true,true],gravity:[20,false,false],aoe:[18,true,false]};
 for(const k in want){const q=(kinds[k]||[]);ok(q.length&&q.every(x=>x.b===want[k][1]&&x.r===want[k][2]&&x.id)&&q.some(x=>x.n===want[k][0]),`rodzaj ${k}: ${q.length} trafień, ${want[k][0]} HP, blok ${want[k][1]?'tak':'nie'}, odbicie ${want[k][2]?'tak':'nie'}`)}
 ok(!kinds.undefined,'każde trafienie Lewiatana ma info');ok(!errs.length,'brak błędów strony '+errs.slice(0,2));end()})().catch(e=>{console.error('FAIL',e);process.exit(1)});
