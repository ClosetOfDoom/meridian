'use strict';
/* Kadry porównawcze: te same miejsca i to samo ziarno w dowolnej wersji gry (produkcja, poprzednia, obecna), prawdziwy render z HUD-em.
   node tools/qa/kadry.cjs <url> <katalog> [--only nazwa,nazwa] [--w 1920 --h 1080] [--presety high,ultra]  (presety: to samo miejsce, kolejne ustawienia grafiki)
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
 // las ZIELONEJ: te same punkty z ?las=0 i bez (pola z motion/verdure.js i motion/biome-zielona.js)
 'zielona-starodrzew':async()=>{const m=await miejsce('starodrzew');if(!m)return 'BRAK';await stoj(P('ZIELONA'),m[0],m[1])},
 'zielona-gestwina':async()=>{const m=await miejsce('gestwina');if(!m)return 'BRAK';await stoj(P('ZIELONA'),m[0],m[1])},
 'zielona-polana':async()=>{const m=await miejsce('polana');if(!m)return 'BRAK';await stoj(P('ZIELONA'),m[0],m[1])},
 'zielona-ruiny':async()=>{const c=await punkt('ruin');if(!c)return 'BRAK';await stand(c,18,58,0,0)},
 'zielona-ruiny-blisko':async()=>{const c=await punkt('ruin');if(!c)return 'BRAK';await stand(c,13,30,14,8)},
 'zielona-dab':async()=>{const c=await punkt('giant');if(!c)return 'BRAK';await stand(c,30,95,0,0)},
 'zielona-wodospad':async()=>{const c=await fall();if(!c)return 'BRAK';await stand(c,-30,-72,-49,-129)},
 'zielona-wodospad-blisko':async()=>{const c=await fall();if(!c)return 'BRAK';await stand(c,-44,-92,-49,-129)},
 'zielona-mgla':async()=>{const m=await miejsce('starodrzew',.12);if(!m)return 'BRAK';await stoj(P('ZIELONA'),m[0],m[1])},
 'zielona-lot':async()=>{const m=await miejsce('starodrzew');if(!m)return 'BRAK';const b=P('ZIELONA'),q=m[0],c=q.clone().multiplyScalar(b.R).addScaledVector(m[1].clone().sub(q).normalize(),900).normalize();place(b.ctr.clone().addScaledVector(q,F.heightAt(b,q)+420),b.ctr.clone().addScaledVector(c,F.heightAt(b,c)));await sec(5)},
 'zielona-noc':async()=>{const m=await miejsce('polana',-.32);if(!m)return 'BRAK';await stoj(P('ZIELONA'),m[0],m[1])},
 'piaskowa-grunt':async()=>{const b=P('PIASKOWA');F.restorePos({pl:b.n,rel:G.sunDir.clone().multiplyScalar(1.02).toArray(),landed:true,h:1});G.S.hover=false;await sec(5)},
 'lodowa-grunt':async()=>{const b=P('LODOWA');F.restorePos({pl:b.n,rel:G.sunDir.clone().multiplyScalar(1.02).toArray(),landed:true,h:1});G.S.hover=false;await sec(5)},
 // żywe światy: las, zbocze doliny, brzeg i pozostałe osady; te same kierunki od środka planety w każdej wersji
 'nemea-las':async()=>{if(!await world('NEMEA'))return 'BRAK';F.life.hour?.(9);const b=F.landed,z=F.life.zone,w=(x,q)=>v3(x,0,q).applyMatrix4(z.frame).sub(b.ctr).normalize();await stoj(b,w(-190,-60),w(-330,-110))},
 'nemea-z-gory':async()=>{if(!await world('NEMEA'))return 'BRAK';F.life.hour?.(10);const b=F.landed,z=F.life.zone,w=(x,q)=>v3(x,0,q).applyMatrix4(z.frame).sub(b.ctr).normalize(),q=w(-190,-60),c=w(-1900,-600);await sec(1);place(b.ctr.clone().addScaledVector(q,F.heightAt(b,q)+620),b.ctr.clone().addScaledVector(c,F.heightAt(b,c)));await sec(5)},
 'sarga-grunt':async()=>{if(!await world('SARGA'))return 'BRAK';F.life.hour?.(16);await sec(4)},
 'velin-grunt':async()=>{if(!await world('VELIN'))return 'BRAK';F.life.hour?.(10);await sec(4)},
 'zielona-brzeg':async()=>{const b=P('ZIELONA'),s=(b.sun||G.sunDir).clone().normalize(),h=n=>(F.tH(b,n,true)-b.sea)*b.R;let best=null,bs=-1e9;for(let i=0;i<9000;i++){const z=1-2*((i*.754877)%1),a=i*2.399963,q=Math.sqrt(1-z*z),n=v3(q*Math.cos(a),z,q*Math.sin(a));if(n.dot(s)<.35||h(n)>-3)continue;const e=v3(0,1,0).cross(n).normalize(),f=e.clone().cross(n);for(let j=0;j<8;j++){const d=e.clone().multiplyScalar(Math.cos(j*.785)).addScaledVector(f,Math.sin(j*.785)),at=m=>h(n.clone().addScaledVector(d,m/b.R).normalize());if(at(90)>-2||at(180)>-1)continue;const k=Math.max(at(420),at(600),at(800));if(k>bs){bs=k;best=[n,d]}}}
  const [n,d]=best,c=n.clone().addScaledVector(d,600/b.R).normalize();place(b.ctr.clone().addScaledVector(n,b.R*(1+b.sea)+22),b.ctr.clone().addScaledVector(c,b.R*(1+b.sea)+30));await sec(5)},
 'piaskowa-kanion':async()=>{const b=P('PIASKOWA');await dolina(b,[.8386,-.43225,-.33151],[-.25106,.23339,-.93941],-300)},
 'lodowa-dolina':async()=>{const b=P('LODOWA');await dolina(b,[.11982,.354,-.92754],[-.73335,.66132,.15766],-300)},
 'lewiatan':async()=>{if(!F.leviathan?.qaSpawn)return 'BRAK';H.inv=1e9;F.leviathan.qaSpawn();const e=performance.now()+9000;while(performance.now()<e){H.inv=1e9;F.boss&&aim(F.boss.pos);await fr()}},
 'lewiatan-trafiany':async()=>{if(!F.boss)return 'BRAK';B.key('Digit1');B.btn(2,true);B.btn(0,true);const e=performance.now()+4500;while(performance.now()<e){H.inv=1e9;F.boss&&aim(F.boss.pos);await fr()}},
 'miecz':async()=>{B.btn(0,false);B.btn(2,false);B.key('Digit3');const b=P('LODOWA');place(at(b,v3(-1,.25,.4),1.9),b.ctr);await sec(1.5);B.btn(0,true);await sec(1.6)}};
(async()=>{const s=await open(url,{render:true,rt:true,inv:false,w:+opt('w',1920),h:+opt('h',1080),rng:7}),p=s.p;fs.mkdirSync(dir,{recursive:true});p.setDefaultTimeout(120000);
 await p.waitForTimeout(6000);
 await p.evaluate(()=>{const T=G.THREE;window.H=G.H;window.v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);window.P=n=>F.planets.find(b=>b.n===n&&!b.made);window.fr=()=>new Promise(r=>requestAnimationFrame(r));window.sec=async t=>{const e=performance.now()+t*1000;while(performance.now()<e)await fr()};
  window.at=(b,d,k)=>b.ctr.clone().addScaledVector(d.normalize(),b.R*k);window.place=(q,l)=>{F.landed=null;H.pos.copy(q);H.gv.setScalar(0);H.spd=0;G.S.hover=true;H.q.setFromUnitVectors(v3(0,0,1),l.clone().sub(q).normalize())};
  window.aim=t=>{const v=t.clone().applyMatrix4(G.camera.matrixWorldInverse),c=x=>Math.max(-.05,Math.min(.05,x*.12))/(.0021*(G.S.aim?.55:1));B.mouse(c(Math.atan2(v.x,-v.z)),-c(Math.atan2(v.y,Math.hypot(v.x,v.z))))};
  window.world=async n=>{if(!F.life)return null;for(let k=0;k<6&&F.landed?.n!==n;k++){for(let i=0;i<900&&F.life.trip;i++)await fr();B.key('KeyJ');await sec(.4);for(let i=0;i<1500&&(F.life.trip||!F.landed);i++)await fr()}for(let i=0;i<1800&&!F.life.zone?.people?.length;i++)await fr();return F.landed?.n===n&&F.life.zone};
  window.stoj=async(b,q,c)=>{F.restorePos({layout:F.LAYOUT,pl:b.n,rel:q.clone().multiplyScalar(F.heightAt(b,q)/b.R).toArray(),landed:true,h:1});G.S.hover=false;await sec(5);const t=c.clone().multiplyScalar(F.heightAt(b,c)+12).add(b.ctr);for(let i=0;i<120;i++){B.turn(t,.12);await fr()}await sec(1)};
  window.dolina=async(b,d,z,o)=>{const n=v3(...d).normalize(),Z=v3(...z).projectOnPlane(n).normalize(),w=s=>n.clone().multiplyScalar(b.R).addScaledVector(Z,s).normalize();await stoj(b,w(o),w(o+260))};
  window.fall=async()=>{if(window.FL!==undefined)return FL;const m=await import('./motion/verdure.js').catch(()=>null),b=P('ZIELONA');window.FL=null;if(!m?.landmarks)return null;const L=m.landmarks(b,F.heightAt);for(let i=0;i<24&&!FL;i++){const n=G.sunDir.clone().add(v3(Math.cos(i)*.09*i**.5,Math.sin(i*1.7)*.09*i**.5,Math.sin(i)*.09*i**.5)).normalize();FL=L.near(n,1500).find(c=>c.kind==='fall')||null}return FL};
  window.punkt=async k=>{const m=await import('./motion/verdure.js').catch(()=>null),b=P('ZIELONA');if(!m?.landmarks)return null;const L=m.landmarks(b,F.heightAt),s=G.sunDir.clone().normalize();for(let i=1;i<40;i++){const n=s.clone().add(v3(Math.cos(i)*.09*i**.5,Math.sin(i*1.7)*.09*i**.5,Math.sin(i)*.09*i**.5)).normalize(),c=L.near(n,1500).find(c=>c.kind===k);if(c)return c}return null};
  // punkt o danym charakterze, najdalej od granicy pól; e = sinus wysokości słońca. Zwraca [gdzie stać, na co patrzeć]
  window.miejsce=async(k,e=.72)=>{const m=await import('./motion/verdure.js').catch(()=>null),z=await import('./motion/biome-zielona.js').catch(()=>null),b=P('ZIELONA');if(!m||!z)return null;const s=G.sunDir.clone().normalize(),L=m.landmarks(b,F.heightAt);let best=null,bs=-1e9;
   for(let i=0;i<14000;i++){const y=1-2*((i*.754877)%1),a=i*2.399963,q=Math.sqrt(1-y*y),n=v3(q*Math.cos(a),y,q*Math.sin(a));if(Math.abs(n.dot(s)-e)>.12)continue;const h=F.heightAt(b,n)-b.R*(1+b.sea);if(h<24||h>220)continue;
    const E=v3(0,1,0).cross(n).normalize(),S=E.clone().cross(n),o=(x,w)=>n.clone().addScaledVector(E,x/b.R).addScaledVector(S,w/b.R).normalize();let g=0,w=0,st=0;for(const [x,u] of [[0,0],[70,0],[-70,0],[0,70],[0,-70]]){const d=o(x,u);g+=m.clearing(b,d)/5;w+=z.wiek(b,d)/5;st=Math.max(st,Math.abs(F.heightAt(b,d)-h-b.R*(1+b.sea)))}
    const v=(k==='polana'?g:k==='starodrzew'?w-g:1-w-g)-st*.012;if(v>bs&&!L.near(n,170).length){bs=v;best=[n,o(60,90)]}}return best};
  window.stand=async(c,x,z,lx,lz)=>{const b=P('ZIELONA'),W=(x,z)=>v3(x,b.R,z).transformDirection(c.frame),d=W(x,z);F.restorePos({pl:b.n,rel:d.clone().multiplyScalar(1.02).toArray(),landed:true,h:1});G.S.hover=false;await sec(6);const t=W(lx,lz).multiplyScalar(F.heightAt(b,W(lx,lz))).add(b.ctr);await (async()=>{for(let i=0;i<120;i++){B.turn(t,.12);await fr()}})()}});
 const only=opt('only','').split(',').filter(Boolean);
 for(const [n,f] of Object.entries(V)){if(only.length&&!only.includes(n))continue;const r=await p.evaluate('('+f+')()').catch(e=>'BŁĄD '+e.message.slice(0,160));if(r){console.log(n,r);continue}const ps=opt('presety','').split(',').filter(Boolean);
  for(const q of ps.length?ps:['']){if(q){await p.evaluate(async q=>{G.gfx.setPreset(q,false);await sec(4)},q)}await p.screenshot({path:path.join(dir,n+(q?'-'+q:'')+'.jpg'),type:'jpeg',quality:q?94:90})}console.log(n,'ok')}
 console.log(s.errors.length?'BŁĘDY '+s.errors.slice(0,4).join(' | '):'0 błędów strony');await s.close();process.exit(s.errors.length?1:0)})().catch(e=>{console.error(e);process.exit(1)});
