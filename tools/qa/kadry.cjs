'use strict';
/* Kadry porównawcze: te same miejsca i to samo ziarno w dowolnej wersji gry (produkcja, poprzednia, obecna), prawdziwy render z HUD-em.
   node tools/qa/kadry.cjs <url> <katalog> [--only nazwa,nazwa] [--w 1920 --h 1080]
   Miejsca ustawia skrypt (teleport); czego starsza wersja nie ma, jest wypisane jako BRAK. */
const fs=require('node:fs'),path=require('node:path');const {open}=require('../../test/chronicle/gracz.cjs');
const [url,dir]=process.argv.slice(2),opt=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]};
const V={
 'kosmos-slonce':async()=>{const b=P('LODOWA');place(b.ctr.clone().addScaledVector(G.sunDir,-b.R*2.6).add(v3(0,b.R*.9,0)),b.ctr.clone().add(v3(0,b.R*1.1,0)));await sec(2)},
 'lodowa':async()=>{const b=P('LODOWA');place(at(b,v3(1,.35,.3),2.3),b.ctr);await sec(2)},
 'zielona-orbita':async()=>{const b=P('ZIELONA');place(at(b,v3(.75,.45,.35),1.9),b.ctr);await sec(2)},
 'piaskowa-terminator':async()=>{const b=P('PIASKOWA');place(at(b,v3(-.2,.3,1),2.1),b.ctr);await sec(2)},
 'nemea-wejscie':async()=>{const b=P('NEMEA');if(!b)return 'BRAK';place(at(b,v3(.8,.4,-.3),1.35),b.ctr);await sec(2)},
 'nemea-grunt':async()=>{if(!await world('NEMEA'))return 'BRAK';F.life.hour?.(10);await sec(3)},
 'nemea-osada':async()=>{if(!await world('NEMEA'))return 'BRAK';F.life.hour?.(17.5);const o=F.life.zone.people.find(o=>o.person&&o.world);if(o)for(let i=0;i<420&&H.pos.distanceTo(o.world)>14;i++){B.down('KeyW');B.turn(o.world,.08);await fr()}B.up('KeyW');await sec(2)},
 'zielona-strumien':async()=>{const c=await fall();if(!c)return 'BRAK';await stand(c,-20,60,-49,-40)},
 'zielona-koniec-strumienia':async()=>{const c=await fall();if(!c)return 'BRAK';await stand(c,-36,118,-52,128)},
 'zielona-las':async()=>{const c=await fall();if(!c)return 'BRAK';await stand(c,150,180,320,300)},
 'piaskowa-grunt':async()=>{const b=P('PIASKOWA');F.restorePos({pl:b.n,rel:G.sunDir.clone().multiplyScalar(1.02).toArray(),landed:true,h:1});G.S.hover=false;await sec(5)},
 'lodowa-grunt':async()=>{const b=P('LODOWA');F.restorePos({pl:b.n,rel:G.sunDir.clone().multiplyScalar(1.02).toArray(),landed:true,h:1});G.S.hover=false;await sec(5)},
 'lewiatan':async()=>{if(!F.leviathan?.qaSpawn)return 'BRAK';H.inv=1e9;F.leviathan.qaSpawn();const e=performance.now()+9000;while(performance.now()<e){H.inv=1e9;F.boss&&aim(F.boss.pos);await fr()}},
 'lewiatan-trafiany':async()=>{if(!F.boss)return 'BRAK';B.key('Digit1');B.btn(2,true);B.btn(0,true);const e=performance.now()+4500;while(performance.now()<e){H.inv=1e9;F.boss&&aim(F.boss.pos);await fr()}},
 'miecz':async()=>{B.btn(0,false);B.btn(2,false);B.key('Digit3');const b=P('LODOWA');place(at(b,v3(-1,.25,.4),1.9),b.ctr);await sec(1.5);B.btn(0,true);await sec(1.6)}};
(async()=>{const s=await open(url,{render:true,rt:true,inv:false,w:+opt('w',1920),h:+opt('h',1080),rng:7}),p=s.p;fs.mkdirSync(dir,{recursive:true});p.setDefaultTimeout(120000);
 await p.waitForTimeout(6000);
 await p.evaluate(()=>{const T=G.THREE;window.H=G.H;window.v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);window.P=n=>F.planets.find(b=>b.n===n&&!b.made);window.fr=()=>new Promise(r=>requestAnimationFrame(r));window.sec=async t=>{const e=performance.now()+t*1000;while(performance.now()<e)await fr()};
  window.at=(b,d,k)=>b.ctr.clone().addScaledVector(d.normalize(),b.R*k);window.place=(q,l)=>{F.landed=null;H.pos.copy(q);H.gv.setScalar(0);H.spd=0;G.S.hover=true;H.q.setFromUnitVectors(v3(0,0,1),l.clone().sub(q).normalize())};
  window.aim=t=>{const v=t.clone().applyMatrix4(G.camera.matrixWorldInverse),c=x=>Math.max(-.05,Math.min(.05,x*.12))/(.0021*(G.S.aim?.55:1));B.mouse(c(Math.atan2(v.x,-v.z)),-c(Math.atan2(v.y,Math.hypot(v.x,v.z))))};
  window.world=async n=>{if(!F.life)return null;for(let k=0;k<6&&F.landed?.n!==n;k++){for(let i=0;i<900&&F.life.trip;i++)await fr();B.key('KeyJ');await sec(.4);for(let i=0;i<1500&&(F.life.trip||!F.landed);i++)await fr()}for(let i=0;i<1800&&!F.life.zone?.people?.length;i++)await fr();return F.landed?.n===n&&F.life.zone};
  window.fall=async()=>{if(window.FL!==undefined)return FL;const m=await import('./motion/verdure.js').catch(()=>null),b=P('ZIELONA');window.FL=null;if(!m?.landmarks)return null;const L=m.landmarks(b,F.heightAt);for(let i=0;i<24&&!FL;i++){const n=G.sunDir.clone().add(v3(Math.cos(i)*.09*i**.5,Math.sin(i*1.7)*.09*i**.5,Math.sin(i)*.09*i**.5)).normalize();FL=L.near(n,1500).find(c=>c.kind==='fall')||null}return FL};
  window.stand=async(c,x,z,lx,lz)=>{const b=P('ZIELONA'),W=(x,z)=>v3(x,b.R,z).transformDirection(c.frame),d=W(x,z);F.restorePos({pl:b.n,rel:d.clone().multiplyScalar(1.02).toArray(),landed:true,h:1});G.S.hover=false;await sec(6);const t=W(lx,lz).multiplyScalar(F.heightAt(b,W(lx,lz))).add(b.ctr);await (async()=>{for(let i=0;i<120;i++){B.turn(t,.12);await fr()}})()}});
 const only=opt('only','').split(',').filter(Boolean);
 for(const [n,f] of Object.entries(V)){if(only.length&&!only.includes(n))continue;const r=await p.evaluate('('+f+')()').catch(e=>'BŁĄD '+e.message.slice(0,160));if(r){console.log(n,r);continue}await p.screenshot({path:path.join(dir,n+'.jpg'),type:'jpeg',quality:90});console.log(n,'ok')}
 console.log(s.errors.length?'BŁĘDY '+s.errors.slice(0,4).join(' | '):'0 błędów strony');await s.close();process.exit(s.errors.length?1:0)})().catch(e=>{console.error(e);process.exit(1)});
