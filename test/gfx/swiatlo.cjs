'use strict';
/* Światło dnia na LODOWEJ i PIASKOWEJ, AO tylko na świetle nieba, barwy gruntu i śniegu (motion/daylight.js, motion/skins.js, motion/frontier.js DAY).
   Prawdziwy render, obrazy porównywane przy zamrożonym świecie. node test/gfx/swiatlo.cjs http://127.0.0.1:4173/ */
const {open}=require('../kinetic/lib.cjs'),base=process.argv[2]||'http://127.0.0.1:4173/';
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const u=new URL(base);u.searchParams.set('gfxlab','1');const s=await open(u.href,{render:true}),p=s.p;await p.waitForFunction(()=>window.__LAB&&F.cast?.ready);
 await p.evaluate(()=>{let now=performance.now()+100;window.L=__LAB;L.toggle('weather',false);/* pogoda (test gfx/pogoda) zakrywa grunt śniegiem i chmurami: tu mierzone są same materiały i światło */window.fr=(n=1,ms=16)=>{for(let i=0;i<n;i++){now+=ms;__M.frame(now)}};
  const gl=G.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  window.px=()=>{L.shot('image/jpeg',.1);const a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a};
  window.dif=(a,b)=>{let s=0;for(let i=0;i<a.length;i+=4)for(let k=0;k<3;k++)s+=Math.abs(a[i+k]-b[i+k]);return +(s/a.length*4/3).toFixed(4)};
  // dolna część kadru (grunt): średnie R,G,B; hi: udział pikseli prześwietlonych w całym kadrze (biel po winiecie ma ok. 247)
  window.ton=a=>{let r=0,g=0,b=0,n=0,hi=0,biel=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(Math.max(a[i],a[i+1],a[i+2])>=240)hi++;if(Math.min(a[i],a[i+1],a[i+2])>=190)biel++;if(y<h*.35){r+=a[i];g+=a[i+1];b+=a[i+2];n++}}return {r:+(r/n).toFixed(1),g:+(g/n).toFixed(1),b:+(b/n).toFixed(1),hi:+(hi/w/h*100).toFixed(2),biel:+(biel/w/h*100).toFixed(2)}};
  // miejsce o danym położeniu słońca; test: dowolny warunek na kierunek
  window.spot=(n,sun,ok)=>{const b=K.planet(n),q=new G.THREE.Vector3();for(let i=1;i<20000;i++){const z=1-2*((i*.754877)%1),a=i*2.399963,r=Math.sqrt(1-z*z);q.set(r*Math.cos(a),z,r*Math.sin(a));if(Math.abs(q.dot(G.sunDir)-sun)>.04||b.sea!==undefined&&F.tH(b,q,true)<b.sea+.0025||ok&&!ok(q,b))continue;return q.toArray()}throw Error('brak miejsca '+n)};
  // obrazy: wszystko, potem bez każdej z technik, na końcu znów wszystko
  window.pary=ids=>{L.freezeWorld(true);L.toggle('mblur',false);const o={},a=px();for(const id of ids){L.toggle(id,false);const x=px();o[id]={d:dif(a,x),ton:ton(x)};L.toggle(id,true)}o.po=ton(a);o.wraca=dif(a,px());o.own=G.gfx.light.day;L.freezeWorld(false);return o}});
 const A=await p.evaluate(()=>{const r={};for(const n of ['LODOWA','PIASKOWA']){K.land(n,spot(n,.6));fr(120);r[n]=pary(['story','skins','aoSky','shadows','ao','rays','fog']);r[n].b=F.landed.n}return r});
 for(const n in A){const a=A[n];ok(n+': światło dnia działa, cienie, AO, smugi, mgła, barwy gruntu mają osobny wpływ',a.own&&a.b===n&&a.story.d>2&&a.skins.d>2&&a.shadows.d>.2&&a.ao.d>.2&&a.rays.d>.02&&a.fog.d>.2&&a.aoSky.d>.02,Object.fromEntries(Object.entries(a).filter(([,v])=>v.d!==undefined).map(([k,v])=>[k,v.d])));
  ok(n+': przełączniki wracają do obrazu co do piksela',a.wraca===0,a.wraca)}
 // ciemna czerwień: miejsce o najciemniejszej barwie wierzchołków
 const B=await p.evaluate(()=>{const c=K.planet('PIASKOWA').mesh.geometry,P=c.attributes.position,C=c.attributes.color,v=new G.THREE.Vector3();let best=null,m=9;for(let i=0;i<P.count;i+=7){v.fromBufferAttribute(P,i).normalize();if(Math.abs(v.dot(G.sunDir)-.6)>.1)continue;const l=C.getX(i);if(l<m){m=l;best=v.toArray()}}
  K.land('PIASKOWA',best);fr(120);const inne=['air'];/* sama barwa gruntu: smugi pyłu z motes.js zasłaniają go w obu obrazach */for(const i of inne)L.toggle(i,false);const r=pary(['skins','story']);for(const i of inne)L.toggle(i,true);return r});
 {const x=B.skins.ton,y=B.po;ok('PIASKOWA: ciemnoczerwony grunt rozjaśniony do terakoty (zieleń do czerwieni rośnie, jasność rośnie)',y.g/y.r>x.g/x.r*1.15&&y.g/y.r>.42&&y.r>x.r,[x,y])}
 const C=await p.evaluate(()=>{const r={};K.land('LODOWA',spot('LODOWA',.45));fr(200);r.L=pary(['skins']);L.freezeWorld(true);L.toggle('mblur',false);L.compare('przed',null);r.Lp=ton(px());L.compare('po',null);r.lp=ton(px());L.freezeWorld(false);
  K.land('SARGA',K.planet('SARGA').sites[0].axis.toArray());F.life.hour(11);fr(160);r.S=pary(['skins']);
  // noc: śnieg na drzewach ma gasnąć razem ze światłem strefy
  K.land('LODOWA',spot('LODOWA',-.5));fr(160);r.noc=pary(['story']);return r});
 ok('LODOWA: mniej prześwietleń na śniegu niż w obrazie „przed”',C.lp.hi<Math.max(.05,C.Lp.hi*.6),[C.Lp,C.lp]);
 ok('SARGA: piasek bez wybielenia (jaśniejszy bez poprawki, prześwietlenia nie rosną)',C.S.skins.ton.r>C.S.po.r+4&&C.S.po.hi<=C.S.skins.ton.hi,[C.S.skins.ton,C.S.po]);
 ok('LODOWA nocą: ciemno, bez świecących drzew',C.noc.po.biel<.4&&C.noc.po.b>C.noc.po.g,C.noc.po);
 const D=await p.evaluate(()=>{const r={};K.land('LODOWA',spot('LODOWA',.6));fr(30);G.gfx.setPreset('low',false);fr(30);px();r.niska=G.gfx.light.day;G.gfx.setPreset('high',false);fr(30);px();r.wysoka=G.gfx.light.day;
  r.suwak=!!G.gfx.panel().querySelector('input[data-gfx=grade]')&&!!G.gfx.panel().querySelector('input[data-gfx=blur]');px();const g=()=>{px();return G.comic.uniforms.uGK.value};G.gfx.peek('grade',0);r.g0=g();G.gfx.peek('grade',.5);r.g5=g();G.gfx.setPreset('high',false);r.g1=g();return r});
 ok('presety: Niska bez światła dnia, Wysoka ze światłem dnia',D.niska===false&&D.wysoka===true,D);
 ok('menu gracza: suwak gradacji (0 = wyłączona) i rozmycia',D.suwak&&D.g0===0&&D.g5===.5&&D.g1===1,D);
 const er=await p.evaluate(()=>L.errors);ok('0 błędów',!s.errors.length&&!er.length,[...s.errors,...er].slice(0,4));
 await s.close();const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS '+out.length);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
