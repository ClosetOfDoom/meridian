'use strict';
/* Pełna regresja: każdy test w osobnym procesie, wynik po kodzie wyjścia, podsumowanie i JSON.
   node tools/qa/regresja.cjs <url> [--only a/b,c/d] [--jobs 2] [--json plik] [--log katalog]
   Test przerwany przez brak załadowania strony (Timeout przy starcie) jest powtarzany raz i oznaczany „powtórka”; błąd asercji nie jest powtarzany. */
const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const opt=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d};
const url=process.argv[2]||'http://127.0.0.1:4173/',T=path.join(__dirname,'../../test');
const ALL=`struct/collapse struct/persist nemea/atmo kamera/posterunek kamera/budynki kamera/dialog kamera/boss kamera/orion-dostepny kamera/odczucia kamera/ustawienia kamera/kolizje walka/kontakt walka/wejscie
nova/testmode nova/charged nova/combo-fx nova/vfx-leaks nova/loop nova/mixed nova/combat-feel nova/charged-matrix zoom hud/etykiety hud/tytul-dymek sterowanie/kontekst dzwiek/dzwiek gfx/presety gfx/rownosc sterowanie/kolo sterowanie/klawisze sterowanie/pad gfx/lab gfx/grade dzwiek/kroki dzwiek/walka dzwiek/probki gfx/swiatlo gfx/material
godlike/ring/ruch godlike/ring/rozmowa godlike/ring/tarcza godlike/ring/kadr godlike/ring/efekty godlike/ring/taras godlike/ring/straznicy godlike/ring/osada godlike/grawitacja/chwyt godlike/grawitacja/lariat godlike/grawitacja/ped godlike/grawitacja/dotyk godlike/grawitacja/planeta godlike/grawitacja/zderzenie pantheon/nan pantheon/nan-boss pantheon/npc pantheon/spawn pantheon/qa pantheon/legacy pantheon/ambush pantheon/attacks pantheon/kamera-cialo otchlan/boss otchlan/fight fizyka/lot fizyka/celestial.mjs pantheon/straznicy-ruch
kinetic/slip kinetic/cape kinetic/turns kinetic/strafe kinetic/cadence kinetic/bank kinetic/flight kinetic/transitions krok/gait glade/walk360 glade/las glade/green osada/stany osada/obsada osada/zwierzeta osada/krater focus/hud focus/dostepnosc blink/blink ensemble/check ensemble/scenarios ensemble/dodge ensemble/directions osada/ruch
wild/flight chronicle/akt1 chronicle/saga chronicle/saga.mjs chronicle/granie chronicle/memory.mjs chronicle/story.mjs forge/trunk forge/ingame forge/forge3 vista/land audit/leaks audit/ships audit/smash sunblade/duel sunblade/sol konstelacje wild/reakcje wild/odciski wild/las-nemea
atlas/ustawienia audit/dom audit/props audyt-pozycji-1 audyt-pozycji-2-trasy biosfera/nature biosfera/qa biosfera/sites biosfera/weapons blink/wylot dominion/check echoes/check echoes/zapis focus/hover forge/run frontier-qa frontier-sites frontier-light/daylight frontier-light/sites genesis/obrona genesis/sites genesis2/audio genesis2/pose helios kamera-gracza krok/smoke krok/terra luk mass.mjs meshy/obsada morze/morze nova/made nova/rollback pantheon/knot pantheon/orbits.mjs qa biosfera/fleet rozlam/checks rozlam/launch rozlam/solid rozlam/sword rozlam/hit rozlam/sites rozlam/time rozlam/weapons sunblade/matrix sunblade/objects sunblade/style terra terra-extra vista/sight walka/moby walka/wrogowie watchdog/selftest wild/star wilderness/check wilderness/six zaslona-piaskowa 
godlike/combat/trafienia godlike/combat/celowanie godlike/combat/zasady godlike/combat/dotyk godlike/combat/pasek-start
flota/zapis flota/zniszczenie flota/ekosystem flota/uklad flota/eskorta flota/gornik muzyka/muzyka muzyka/sciezki muzyka/logika.mjs flota/prekompilacja flota/reakcje godlike/orion/kolizje godlike/orion/sekwencja godlike/orion/zapis godlike/polaris/kolizje godlike/polaris/sekwencja godlike/polaris/zapis godlike/leo/kolizje godlike/leo/sekwencja godlike/leo/zapis godlike/cassio/kolizje godlike/cassio/sekwencja godlike/cassio/zapis godlike/cassio/kamera godlike/cygnus/kolizje godlike/cygnus/sekwencja godlike/cygnus/zapis godlike/ursa/kolizje godlike/ursa/sekwencja godlike/ursa/zapis godlike/rider/kolizje godlike/rider/sekwencja godlike/rider/zapis godlike/lyra/kolizje godlike/lyra/sekwencja godlike/lyra/zapis godlike/crux/kolizje godlike/crux/sekwencja godlike/crux/zapis godlike/sanktuaria/pamiec
godlike/reach/luk-zasieg godlike/reach/luk-klasy godlike/reach/kontakt godlike/reach/proby godlike/reach/besties godlike/stopy/grunt godlike/stopy/strzal godlike/stopy/kontakt`.split(/\s+/);
const list=opt('only')?opt('only').split(','):ALL,queue=list.slice(),res=[],log=opt('log');if(log)fs.mkdirSync(log,{recursive:true});
// starsze testy zapisują zrzuty w bieżącym katalogu: dostają tymczasowy, nie repo
const CWD=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'meridian-qa-'));for(const d of ['proof','jump','blade'])fs.mkdirSync(path.join(CWD,d));
const once=t=>new Promise(done=>{const f=path.join(T,/\.\w+$/.test(t)?t:t+'.cjs'),t0=Date.now();let o='';
  const c=spawn(process.execPath,[f,url],{env:process.env,cwd:CWD}),k=setTimeout(()=>{o+='\nFAIL limit 1500 s';c.kill()},15e5);
  c.stdout.on('data',d=>o+=d);c.stderr.on('data',d=>o+=d);c.on('close',rc=>{clearTimeout(k);done({t,rc:rc??1,s:Math.round((Date.now()-t0)/1000),o})})});
(async()=>{await Promise.all(Array.from({length:+opt('jobs',2)},async()=>{for(let t;t=queue.shift();){
  let r=await once(t);if(r.rc&&/Timeout \d+ms exceeded/.test(r.o)&&!/^\s*FAIL (?!page\.)/m.test(r.o)){r={...await once(t),retry:true}}
  if(log)fs.writeFileSync(path.join(log,t.replace(/\W/g,'_')+'.txt'),r.o);
  const L=r.o.split('\n').map(l=>l.trim()).filter(Boolean),last=L.filter(l=>/PASS|WYNIK|OK\b/.test(l)).pop()||'(bez linii PASS)';
  r.bad=r.rc?L.filter(l=>/FAIL|Error/.test(l)).slice(0,4).map(l=>l.slice(0,260)):[];res.push(r);
  console.log(`${r.rc?'FAIL':'ok  '} ${t} rc=${r.rc} ${r.s}s${r.retry?' powtórka':''} :: ${r.rc?r.bad.join(' | '):last.slice(0,90)}`)}}));
 const bad=res.filter(r=>r.rc);if(opt('json'))fs.writeFileSync(opt('json'),JSON.stringify(res.map(({o,...r})=>r),null,1));
 console.log(`REGRESJA ${res.length-bad.length}/${res.length}`+(bad.length?' FAIL: '+bad.map(r=>r.t).join(' '):' rc=0'));fs.rmSync(CWD,{recursive:true,force:true});process.exit(bad.length?1:0)})();
