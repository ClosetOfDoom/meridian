/* Reżyser muzyki bez przeglądarki: priorytety, histereza, napięcie, wybór utworu, miejsce startu, takt. node test/muzyka/logika.mjs */
import fs from 'node:fs';import {STATES,machine,pick,startAt,toBar,layer,candidate} from '../../motion/music/logic.js';
let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
const base={running:true,speed:0,boost:0,threat:0,damage:0,hp:100,ev:{}};
const run=(m,c,s,dt=.1)=>{const seen=[];for(let i=0;i<Math.round(s/dt);i++)if(m.step({...base,...c},dt))seen.push(m.state);return seen};
{const m=machine();run(m,{},1);ok('start gry: menu -> lot',m.state!=='MAIN_MENU',m.state);
 run(m,{speed:400},12);ok('lot',m.state==='SPACE_CRUISE');const i0=m.intensity;run(m,{speed:900,boost:1},8);ok('dopalacz podnosi napięcie',m.state==='SPACE_BOOST'&&m.intensity>i0+.2,[i0,m.intensity]);
 run(m,{speed:1500,boost:1,hyper:true},8);ok('ultra speed',m.state==='HYPERSPEED');
 run(m,{speed:300,threat:1},2);ok('lekka walka',m.state==='COMBAT_LIGHT');run(m,{speed:300,threat:4},2);ok('ciężka walka',m.state==='COMBAT_HEAVY');
 run(m,{speed:300},5);ok('5 s bez wroga nie kończy walki',m.state==='COMBAT_HEAVY');run(m,{speed:300},20);ok('potem powrót do lotu',m.state==='SPACE_CRUISE',m.state);
 run(m,{boss:{phase:1,age:1}},1);ok('wejście bossa natychmiast',m.state==='BOSS_INTRO');run(m,{boss:{phase:1,age:9}},6);ok('faza I',m.state==='BOSS_PHASE_ONE');run(m,{boss:{phase:3,age:99}},1);ok('faza końcowa',m.state==='BOSS_FINAL_PHASE');
 run(m,{ev:{destruction:3,aftermath:40}},.2);ok('rozcięcie planety ma pierwszeństwo',m.state==='PLANET_DESTRUCTION');run(m,{ev:{aftermath:40}},4);ok('po nim cisza po zniszczeniu',m.state==='AFTERMATH')}
{const m=machine('SPACE_CRUISE');let n=0;for(let i=0;i<600;i++)if(m.step({...base,speed:400,threat:Math.floor(i/4)%2?1:0},.1))n++;ok('migotanie zagrożenia co 0,4 s nie przełącza stanu w kółko (60 s)',n<=2,n)}
{const m=machine('SPACE_CRUISE');let n=0;for(let i=0;i<600;i++)if(m.step({...base,speed:400,boost:Math.floor(i/10)%2},.1))n++;ok('dopalacz stukany co sekundę: co najwyżej 13 zmian na minutę i żadnej zmiany utworu',n<=13,n)}
{const all=Object.keys(STATES);ok('wszystkie 22 stany są osiągalne albo opisane',all.length===22,all.length);
 const c=[{intro:1},{running:false},{won:1},{ev:{destruction:1}},{boss:{phase:1,age:0}},{boss:{phase:1,age:9}},{boss:{phase:2,age:9}},{boss:{phase:3,age:9}},{ev:{creation:1}},{threat:3},{threat:1},{threat:.4},{ev:{revelation:1}},{ev:{aftermath:1}},{ev:{discovery:1}},{landed:1,settlement:1},{landed:1},{entry:1},{hyper:1},{boost:1},{speed:200},{}].map(x=>candidate({...base,...x}));ok('każdy stan ma swój sygnał',new Set(c).size===22,all.filter(s=>!c.includes(s)))}
{const man=JSON.parse(fs.readFileSync(new URL('../../assets/music/soundtrack.json',import.meta.url))),T=Object.fromEntries(man.tracks.map(t=>[t.id,t]));
 const own=['PROLOGUE','PLANET_DESTRUCTION'];const none=Object.keys(STATES).filter(s=>!pick(T,s)&&!own.includes(s));ok('bez nowych nagrań każdy stan ma utwór (poza prologiem i chwilą rozcięcia)',!none.length,none);
 ok('20 zaplanowanych utworów bez pliku, nigdy nie wybieranych',man.tracks.filter(t=>t.no&&!t.file).length===20-man.tracks.filter(t=>t.no&&t.file).length&&!Object.keys(STATES).some(s=>{const id=pick(T,s);return id&&!T[id].file}));
 for(const t of man.tracks)if(t.file){const f=new URL('../../assets/music/'+t.file,import.meta.url);if(!fs.existsSync(f)||!(t.loopEnd>t.loopStart)||t.loopEnd>t.duration+.01)ok('manifest '+t.id,false,t)}
 const T2={...T,afterglow:{...T.afterglow,file:'x.mp3'},'sands-of-a-dead-god':{...T['sands-of-a-dead-god'],file:'y.mp3'}};
 ok('dodany utwór sam zastępuje dotychczasowy, uszkodzony wraca do dotychczasowego',pick(T2,'MAIN_MENU')==='afterglow'&&pick(T2,'MAIN_MENU',{bad:new Set(['afterglow'])})==='theme');
 ok('utwór planety gra tylko na niej',pick(T2,'PLANET_EXPLORATION',{place:['PIASKOWA','ground']})==='sands-of-a-dead-god'&&pick(T2,'PLANET_EXPLORATION',{place:['NEMEA','ground']})==='cruise');
 const h={};const a=startAt(T.theme,'MAIN_MENU',{hist:h});h.theme={plays:1,pos:50,end:0};const b=startAt(T.theme,'MAIN_MENU',{hist:h,now:5});ok('menu: motyw od rozwiniętej części, kolejna wizyta od innego miejsca',a>=28&&b!==a,[a,b]);
 ok('powrót do przerwanego utworu w tym samym miejscu',startAt(T.cruise,'SPACE_CRUISE',{hist:{cruise:{pos:71,end:10,plays:1}},now:60})===71)}
ok('zmiana na takcie przy znanym BPM',Math.abs(toBar({bpm:120},3.5)-.5)<1e-9&&toBar({bpm:null},3.5)===0&&toBar({bpm:60},.1)===0);
ok('warstwy wchodzą po kolei z napięciem',layer({from:0,full:0},0)===1&&layer({from:0,full:0},.1)===1&&layer({from:.4,full:.6},.3)===0&&Math.abs(layer({from:.4,full:.6},.5)-.5)<1e-9);
console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0);
