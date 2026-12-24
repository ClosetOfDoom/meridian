'use strict';
/* LARIAT: splot rzucony prawdziwym V na wrogów różnej wielkości, bestię, Lewiatana i podporę; zasłony, napięcie, energia, ochrona statków fabuły.
   node test/godlike/grawitacja/lariat.cjs http://127.0.0.1:4173/ */
const {start,report}=require('./lib.cjs');
(async()=>{const s=await start(process.argv[2]),{ok,end}=report('lariat'),R={hz:{}};
 const part=async(fn,name)=>{const t=Date.now();Object.assign(R,await s.p.evaluate(fn));if(process.env.CZASY)console.log('… '+name,Date.now()-t,'ms')};
 // myśliwiec: leci do bohatera, zaczep zostaje w dłoni, koniec włókna na celu; potem ciśnięcie
 await part(()=>{const {H,S}=G,{g,V}=Q,hz={};for(const h of [30,60,120]){Q.setup(h);const e=Q.ship('fighter',430,-40,20),d0=e.m.position.distanceTo(H.pos);Q.aim(()=>e.m.position,.7);B.down('KeyV');const r=hz[h]={cls:g.rope?.cls};let gapA=0,gapB=0,seen=0;Q.palm??=(()=>{let b=null;G.heroModel.traverse(x=>{if(x.isBone&&/LeftHand$/.test(x.name))b=x});return b})();const hb=V(),u=g.fx.grips[0].u;for(let i=0;i<2*h;i++){B.step(1);if(g.rope?.k>=1){G.scene.updateMatrixWorld(true);Q.palm.getWorldPosition(hb);seen+=g.fx.grips[0].strands.visible?1:0;gapA=Math.max(gapA,u.uA.value.distanceTo(hb));gapB=Math.max(gapB,u.uB.value.distanceTo(e.m.position))}}
   r.d0=d0;r.d=e.m.position.distanceTo(H.pos);r.gap=[gapA,gapB,seen/h];r.ten=g.rope?.ten;r.halo=F.aureola.state;r.en=F.aureola.st.energy;const hp=e.hp??e.tp.hp;Q.click(0);B.step(2);r.hurl=[e.ov.length(),hp-(e.hp??hp),g.live().rope];B.up('KeyV');Q.free(e);Q.run(1);r.idle=Q.idle()}return {hz}},'myśliwiec');
 await part(()=>{const {H,S}=G,{g,V}=Q,o={};
  // krótkie V: szarpnięcie
  Q.setup(60,12);{const e=Q.ship('fighter',420,40,-10),d0=e.m.position.distanceTo(H.pos),y=g.st.count.yank;Q.aim(()=>e.m.position,.6);B.down('KeyV');B.step(5);B.up('KeyV');let m=1e9;for(let i=0;i<150;i++){B.step(1);m=Math.min(m,e.m.position.distanceTo(H.pos))}o.tap=[d0,m,g.st.count.yank-y,g.live().rope];Q.free(e)}
  // średni statek: mysz zmienia jego tor; poziom I nie wystarcza
  Q.setup(60,0);{const e=Q.ship('transport',430);Q.aim(()=>e.m.position,.6);B.down('KeyV');B.step(3);o.mid1=[g.live().rope,g.st.note];B.up('KeyV');Q.free(e)}
  Q.setup(60,12);{const e=Q.ship('transport',430);Q.aim(()=>e.m.position,.6);const p0=e.m.position.clone();B.down('KeyV');Q.run(.6);for(let i=0;i<60;i++){B.mouse(5,0);B.step(1)}Q.run(.6);o.mid=[g.rope?.cls,e.m.position.distanceTo(p0),e.off.length()];B.up('KeyV');Q.free(e);Q.run(1)}
  // duży statek: leci bohater, zatrzymuje się przed kadłubem
  Q.setup(60,12);{const e=Q.ship('mother',1870);Q.aim(()=>e.m.position,.6);const h0=H.pos.clone(),d0=e.m.position.distanceTo(h0),p0=e.m.position.clone();B.down('KeyV');B.step(2);const cls=g.rope?.cls;let vmax=0,l=H.pos.clone();for(let i=0;i<240;i++){B.step(1);vmax=Math.max(vmax,H.pos.distanceTo(l)*60);l.copy(H.pos)}o.big=[cls,H.pos.distanceTo(h0),e.m.position.distanceTo(p0),d0,e.m.position.distanceTo(H.pos),vmax,S.hp];B.up('KeyV');Q.free(e);Q.run(1)}
  // napięcie: cel uciekający szybciej, niż pozwala siła, zrywa splot
  Q.setup(60,12);{const e=Q.ship('transport',430);Q.aim(()=>e.m.position,.5);const q=e.m.position.clone(),dir=G.fwd.clone();const n0=g.st.count.snap;let t=0;e.ctl=()=>e.m.position.copy(q).addScaledVector(dir,t*t*500);B.down('KeyV');let n=0;while(n++<600){t+=1/60;B.step(1);if(!g.rope&&n>5)break}o.snap=[g.st.count.snap-n0,g.st.last,n/60];B.up('KeyV');Q.free(e);Q.run(1)}
  // zasłona: statek schodzi za grzbiet, grunt przecina odcinek dłoń → cel
  Q.setup(60,12);{const w=F.planets[0],up=V(.3,.9,.3).normalize(),h=F.heightAt(w,up);H.pos.copy(w.ctr).addScaledVector(up,h+420);H.q.identity();S.hover=true;Q.run(.5);const e=Q.ship('fighter',420);Q.aim(()=>e.m.position,.5);B.down('KeyV');Q.run(.35);const on=!!g.rope,n0=g.st.count.snap,u=H.pos.clone().sub(w.ctr).normalize(),side=V().crossVectors(u,G.right).normalize(),low=H.pos.clone().addScaledVector(side,300);{const v=low.clone().sub(w.ctr).normalize();low.copy(w.ctr).addScaledVector(v,F.heightAt(w,v)-160)}
   e.off.set(0,0,0);e.ov.set(0,0,0);e.ctl=()=>e.m.position.copy(low);Q.run(.5);o.block=[on,g.live().rope,g.st.last,g.st.count.snap-n0,low.distanceTo(H.pos)];B.up('KeyV');Q.free(e)}
  // energia
  Q.setup(60,12);{const e=Q.ship('fighter',430);Q.aim(()=>e.m.position,.5);F.aureola.st.energy=9;B.down('KeyV');Q.run(2);o.dry=[g.live().rope,g.st.last];B.up('KeyV');Q.free(e);Q.run(1)}
  // cel znika w pętli
  Q.setup(60,12);{const e=Q.ship('fighter',430);Q.aim(()=>e.m.position,.5);B.down('KeyV');Q.run(.6);const on=!!g.rope;F.killShip(e);Q.run(.4);o.dead=[on,g.live().rope];B.up('KeyV');Q.free(e);Q.run(1);o.deadIdle=Q.idle()}
  // ochrona: dok, uchodźcy, Arka, konwój z misji
  Q.setup(60,40);{const e=Q.ship('fighter',300);Q.aim(()=>e.m.position,.5);const seen=g.pick()?.o===e;e.noLock=true;const hid=g.pick()?.o!==e;e.noLock=false;const d=F.dock;F.dock=e;const dock=g.pick()?.o!==e;F.dock=d;
   const k={units:[e],refugees:true};F.eco.convoys.push(k);const ref=g.pick()?.o!==e;k.refugees=false;k.hunted=true;const hunt=g.pick()?.o!==e;F.eco.convoys.pop();const ark=F.saga?.dbg?.ark?.e;
   // rzucona skała też nie rani statku chronionego
   e.noLock=true;const h=e.hp??e.tp.hp,r=Q.rock(18,24,220,60);Q.aim(()=>r.p,.6);B.down('KeyV');Q.run(1);Q.aim(()=>e.m.position,1.2);Q.click(0);Q.run(3);const hurt=h-(e.hp??h);e.noLock=false;B.up('KeyV');o.safe={seen,hid,dock,ref,hunt,ark:ark?g.guarded(ark):null,hurt,dying:e.dying>0};Q.free(e);Q.run(4)}
  o.finite=Q.finite();return o},'statki');
 // osada: przeciwnik na ziemi i podpora posterunku
 await part(()=>{const {H,S,THREE:T}=G,{g,V}=Q,o={};Q.setup(30,40);const w=F.life.worlds.find(w=>w.n==='NEMEA'),i=F.life.worlds.indexOf(w);w.sites[0].occupied=true;F.osady.update=()=>{};F.life.travel(i,0);B.step(225);S.hp=100;B.hz=60;
  const z=F.life.zone,m=(z.people||[]).find(q=>q.hostile&&!q.person&&q.hp>0&&q.world);o.land=!!F.landed;
  const eye=(p,back)=>{const up=p.clone().sub(F.landed.ctr).normalize();H.pos.copy(p).addScaledVector(back,1);const u=H.pos.clone().sub(F.landed.ctr).normalize();H.pos.copy(F.landed.ctr).addScaledVector(u,F.heightAt(F.landed,u)+2);B.step(20)};
  if(m){m.cool=9;const t=V().crossVectors(m.world.clone().sub(F.landed.ctr).normalize(),V(0,1,0)).normalize().multiplyScalar(55);eye(m.world,t);H.inv=1e9;Q.aim(()=>m.world.clone().addScaledVector(m.world.clone().sub(F.landed.ctr).normalize(),2),1.5);const d0=m.world.distanceTo(H.pos),hp=m.hp,k=g.pick();B.down('KeyV');B.step(3);const cls=g.rope?.kind;let n=0;while(g.rope&&n++<300)B.step(1);B.up('KeyV');o.mob={pick:k?.kind,cls,d0,d:m.world.distanceTo(H.pos),hp:hp-m.hp,rope:g.live().rope,note:g.st.note}}
  const st=F.structure.outpost;if(st){const legs=st.els.filter(e=>e.alive);const at=e=>e.c.clone().applyQuaternion(st.q).add(st.origin);const fw=V(0,0,1).applyQuaternion(st.q);eye(st.origin,fw.multiplyScalar(48));H.inv=1e9;F.aureola.st.energy=100;
   Q.aim(()=>at(legs.find(e=>/leg|noga/i.test(e.id))||legs[0]),1.5);const k=g.pick();o.sup={ids:st.els.slice(0,6).map(e=>e.id),kind:k?.kind,id:k?.o?.el?.id};if(k?.kind==='support'){const el=k.o.el,n0=st.els.filter(e=>e.alive).length;o.sup.hp=[el.hp,el.max];
     if(el.hp/el.max>.72)el.hp=el.max*.6;B.down('KeyV');let n=0;while(n++<240&&!(n>3&&!g.rope))B.step(1);B.up('KeyV');o.sup.t=n/60;o.sup.tear=g.st.count.tear;o.sup.alive=el.alive;Q.run(3);o.sup.fell=n0-st.els.filter(e=>e.alive).length;o.sup.note=g.st.note}}
  H.inv=0;return o},'osada');
 // Lewiatan: związanie odsłoniętego miejsca trwa krótko, potem przerwa
 await part(()=>{const {H,S}=G,{g,V}=Q,o={};F.landed=null;Q.setup(60,40);const e=F.leviathan.qaFight(3),b=F.boss;o.boss={};H.inv=1e9;let n=0;const hold=()=>{H.inv=1e9;S.hp=100};
  const tick=k=>{for(let i=0;i<k;i++){hold();B.step(1)}};
  const J=V(),near=()=>{let q=null,d=1e18;for(let i=9;i<19;i+=3){b.encounter.rig.joint(i,J);const x=J.distanceToSquared(H.pos);if(x<d){d=x;q=J.clone()}}return q};
  while(n++<3600&&!(b.state==='recover'))tick(1);o.boss.state=b.state;const base=b.t;
  // stań blisko i mierz czas odsłonięcia bez splotu i ze splotem
  const run=grab=>{b.state='recover';b.t=0;const q=near();H.pos.copy(q).add(H.pos.clone().sub(q).normalize().multiplyScalar(330));Object.assign(F.aureola.st,{energy:100,over:false});g.st.bossCd=0;for(let i=0;i<240&&(i<30||g.pick()?.kind!=='beast');i++){b.t=.75;Q.aim(near,1/60);hold();if(H.pos.distanceTo(near())>380)H.pos.lerp(near(),.05)}b.t=.75;if(grab)B.down('KeyV');let t=0,cls=null,mx=0;while(b.state==='recover'&&t<12){tick(1);cls=cls||g.rope?.cls;mx=Math.max(mx,g.rope?.bind||0);t+=1/60}let left=0;while(g.rope&&left<6){tick(1);left+=1/60}B.up('KeyV');return {t,cls,mx,left,cd:g.st.bossCd,rope:g.live().rope}};
  o.boss.free=run(false);o.boss.held=run(true);for(let i=0;i<240&&(i<30||g.pick()?.kind!=='beast');i++){b.state='recover';b.t=.75;Q.aim(near,1/60);hold();if(H.pos.distanceTo(near())>380)H.pos.lerp(near(),.05)}B.down('KeyV');tick(1);o.boss.again=[g.live().rope,g.st.note,g.st.bossCd];B.up('KeyV');tick(30);o.boss.live=g.live();o.finite2=Q.finite();return o},'Lewiatan');
 console.log(JSON.stringify(R));
 for(const h of [30,60,120]){const r=R.hz[h];ok(r.cls==='small'&&r.d<r.d0*.45&&r.halo==='ASCENDANT_HALO',h+' Hz: myśliwiec leci do bohatera',[+r.d0.toFixed(0),+r.d.toFixed(0),+r.en.toFixed(1)]);ok(r.gap[0]<3&&r.gap[1]<12&&r.gap[2]>1.2,h+' Hz: włókna zaczynają się w dłoni i kończą na celu',r.gap);ok(r.hurl[0]>300&&r.hurl[1]>0&&r.hurl[2]===0&&r.idle,h+' Hz: LPM ciska wrogiem, nic nie zostaje',r.hurl)}
 ok(Math.abs(R.hz[30].d-R.hz[120].d)<25,'położenie celu nie zależy od Hz',[R.hz[30].d,R.hz[120].d]);
 ok(R.tap[1]<R.tap[0]*.5&&R.tap[2]===1&&R.tap[3]===0,'krótkie V: szarpnięcie małego wroga',R.tap);ok(R.mid1[0]===0&&/POZIOM|poziom/.test(R.mid1[1])&&R.mid[0]==='mid'&&R.mid[1]>60,'średni statek: od poziomu II, mysz zmienia tor',[R.mid1,R.mid]);
 ok(R.big[0]==='large'&&R.big[1]>110&&R.big[2]<2&&R.big[4]<R.big[3]&&R.big[5]<340&&R.big[6]===100,'okręt: leci bohater, zatrzymuje się przed kadłubem bez obrażeń',R.big);
 ok(R.snap[0]===1&&R.snap[2]<9,'uciekający cel zrywa splot',R.snap);ok(R.block[0]&&R.block[1]===0&&R.block[2]==='zasłona'&&R.block[3]===1,'splot nie przechodzi przez planetę',R.block);ok(R.dry[0]===0&&R.dry[1]==='energia','brak energii puszcza splot',R.dry);ok(R.dead[0]&&R.dead[1]===0&&R.deadIdle,'zniszczenie celu w pętli zwalnia splot',R.dead);
 {const q=R.safe;ok(q.seen&&q.hid&&q.dock&&q.ref&&q.hunt&&q.ark!==false&&q.hurt===0&&!q.dying,'statki fabuły, dok, uchodźcy i Arka nietykalne',q)}
 ok(R.land&&R.mob&&R.mob.cls==='mob'&&R.mob.d<12&&R.mob.d0>30&&R.mob.rope===0,'na ziemi: wróg przyciągnięty do bohatera',R.mob);ok(R.sup?.kind==='support'&&R.sup.tear===1&&!R.sup.alive&&R.sup.fell>=1,'nadwątlona podpora wyrwana, budowla traci elementy',R.sup);
 {const q=R.boss;ok(q.held.cls==='boss'&&q.held.t-q.free.t>.8&&q.held.t-q.free.t<=1.75&&q.held.mx<=1.6001,'Lewiatan: odsłonięcie dłuższe o najwyżej 1,6 s',q);ok(q.held.rope===0&&q.again[0]===0&&q.again[2]>5&&/WYMYKA/.test(q.again[1]),'Lewiatan zrywa splot, potem przerwa',q.again)}
 ok(R.finite&&R.finite2,'liczby skończone');await end(s)})().catch(e=>{console.error(e);process.exit(1)});
