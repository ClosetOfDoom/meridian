'use strict';
/* Wspólny początek testów chwytu grawitacyjnego: gra sterowana prawdziwymi zdarzeniami (motion klawiszy, myszy i kółka z test/chronicle/gracz.cjs).
   Q.setup(hz)      czysty stan: zawis 1,9 R nad planetą 0, pełna energia, broń 0, poziom chwytu z punktów Q.pts
   Q.rock(lo,hi,d)  istniejąca skała o promieniu lo–hi przestawiona na celownik w odległości d od kamery (orbits.adopt, spowolniona)
   (poprzednie skały z testu setup odkłada za planetę, żeby nie stały na celowniku)
   Q.ship(typ,d)    istniejący statek zakotwiczony na celowniku (ctl trzyma pozycję nominalną, odchylenie liczy ships.js) */
const {open}=require('../../chronicle/gracz.cjs');
exports.start=async(url,opt={})=>{const s=await open(url,{inv:false,...opt});await s.p.evaluate(()=>{const {H,S,camera,THREE:T}=G,g=F.grav,V=(...a)=>new T.Vector3(...a),Q=window.Q={V,g,used:new Set(),errs:[]};g.swarm.st.off=true;
  Q.run=n=>B.step(Math.max(1,Math.round(n*B.hz)));Q.look=()=>V(0,0,-1).applyQuaternion(camera.quaternion);
  Q.setup=(hz=60,pts=0)=>{B.hz=hz;for(const k of ['KeyV','KeyF','KeyW','ShiftLeft','KeyZ'])B.up(k);B.btn(0,false);B.btn(2,false);S.over=false;S.hp=100;F.landed=null;F.respawn();g.load({k:pts,pl:g.save().pl}); /* przesunięte planety zostają */F.W.wpn=0;F.W.cd=0;const b=F.planets[0];let i=0;for(const o of Q.used)if(o.p&&o.s&&o.alive&&!o.grip&&!o.mine){o.p.copy(b.ctr).add(V(-b.R*3+260*i++,-b.R*2,0));F.orbits.adopt(o)}H.pos.copy(b.ctr).add(V(b.R*.4,b.R*1.9,b.R*1.4));H.q.identity();H.gv.set(0,0,0);H.spd=0;S.hover=true;B.step(hz);H.inv=0;S.hp=100;Object.assign(F.aureola.st,{energy:100,over:false});g.st.bossCd=0;g.st.last=null};
  Q.at=(d,x=0,y=0)=>camera.position.clone().addScaledVector(Q.look(),d).addScaledVector(G.right,x).addScaledVector(G.up,y);
  Q.rock=(lo,hi,d=360,x=0,y=0)=>{const o=G.A.find(o=>o.alive&&!o.grip&&!o.fx&&o.plane&&!Q.used.has(o)&&o.s>=lo&&o.s<=hi);Q.used.add(o);o.rate*=.02;o.p.copy(Q.at(d,x,y));F.orbits.adopt(o);F.orbits.update(0);return o};
  Q.ship=(type,d,x=0,y=0)=>{const e=F.fleet.all().find(e=>e.type===type&&F.fleet.available(e)&&!g.guarded(e)&&!Q.used.has(e));if(!e)throw Error('brak statku '+type);Q.used.add(e);const at=Q.at(d,x,y);Q.ctl??=new Map();Q.ctl.set(e,e.ctl);e.ctl=()=>e.m.position.copy(at);e.off.set(0,0,0);e.ov.set(0,0,0);B.step(3);return e};
  Q.free=e=>{e.ctl=Q.ctl.get(e)};
  Q.wheel=k=>document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:k*100,bubbles:true,cancelable:true}));
  Q.click=k=>{B.btn(k,true);B.step(1);B.btn(k,false);B.step(1)};
  // celownik myszą na punkt
  Q.aim=(get,sec=1)=>{for(let i=0;i<sec*B.hz;i++){const v=get().clone().applyMatrix4(camera.matrixWorldInverse),c=x=>Math.max(-.08,Math.min(.08,x*Math.min(1,9/B.hz)))/.0021;B.mouse(c(Math.atan2(v.x,-v.z)),-c(Math.atan2(v.y,Math.hypot(v.x,v.z))));B.step(1)}};
  Q.idle=()=>{const l=g.live();return Object.values(l).every(x=>!x)&&!G.A.some(o=>o.grip||o.mine)&&!F.orbits.junk.some(o=>o.grip||o.mine)&&F.aureola.state!=='ASCENDANT_HALO'};
  Q.finite=()=>G.A.every(o=>Number.isFinite(o.p.x+o.p.y+o.p.z+o.a+o.rr))&&Number.isFinite(H.pos.x+H.pos.y+H.pos.z+S.hp+F.aureola.st.energy+F.aureola.st.store)});return s};
exports.report=(name)=>{let bad=0,n=0;return {ok:(c,m,x)=>{n++;console.log((c?'PASS ':'FAIL ')+m+(x===undefined?'':'  '+JSON.stringify(x)));if(!c)bad++},end:async s=>{if(s.errors.length){bad++;console.log('FAIL błędy strony: '+s.errors.slice(0,3).join(' | '))}else console.log('PASS 0 błędów strony');await s.close();console.log('WYNIK '+name+': '+(n+1-bad)+'/'+(n+1)+' PASS');process.exit(bad?1:0)}}};
