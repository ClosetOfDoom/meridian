// Pamięć świata (motion/memory.js) – test w node, bez przeglądarki: node test/chronicle/memory.mjs
import assert from 'node:assert/strict';
import {worldMemory,diffDominion,diffEchoes,KINDS,MEMORY_VERSION} from '../../motion/memory.js';

let passed=0;
const test=(name,fn)=>{fn();passed++;console.log('PASS',name)};

test('rejestracja wszystkich 9 rodzajów i odrzucanie nieznanych',()=>{
 const m=worldMemory();
 const data={settlement_saved:{site:'NEMEA/0',planet:'NEMEA'},settlement_destroyed:{site:'VELIN/3',planet:'VELIN'},planet_destroyed:{planet:'SARGA',inhabited:true},
  planet_created:{id:'M53',planet:'M53',x:{pos:[1,2,3],type:'ZIELONA'}},convoy_saved:{id:'convoy:1'},faction_attacked:{faction:'convoy'},
  boss_defeated:{id:'leviathan'},dialogue_choice:{id:'act1.ember',faction:'sarga',x:{choice:'give',w:15}},secret_found:{id:'echo:4'}};
 for(const k of KINDS){m.tick(1);const e=m.record(k,data[k]);assert.ok(e,'zapis '+k);assert.equal(e.k,k)}
 assert.equal(m.size,9);
 assert.equal(m.record('shard_hit',{id:'x'}),null,'nieznany rodzaj');
 assert.equal(m.record('planet_destroyed',{}),null,'brak id');
 assert.equal(m.record('planet_destroyed',{id:'<script>'}),null,'niedozwolone znaki id');
 assert.equal(m.record('planet_destroyed',null),null);
 assert.equal(m.size,9);
 const sd=m.last('settlement_saved');assert.equal(sd.id,'NEMEA/0');assert.equal(sd.f,'nemea');assert.equal(sd.s,'NEMEA/0');assert.equal(sd.t,1);
 assert.equal(m.last('convoy_saved').f,'convoy');assert.equal(m.last('boss_defeated').f,'void');
 assert.deepEqual(m.last('planet_created').x,{pos:[1,2,3],type:'ZIELONA'});
});

test('zapytania has/count/list/last z filtrami',()=>{
 const m=worldMemory();
 m.record('settlement_saved',{site:'NEMEA/0',planet:'NEMEA',t:10});
 m.record('settlement_saved',{site:'NEMEA/1',planet:'NEMEA',t:20});
 m.record('settlement_saved',{site:'VELIN/2',planet:'VELIN',t:30});
 assert.equal(m.count('settlement_saved'),3);
 assert.equal(m.count('settlement_saved',{faction:'nemea'}),2);
 assert.equal(m.count('settlement_saved',{planet:'VELIN'}),1);
 assert.equal(m.count('settlement_saved',{id:'NEMEA/1'}),1);
 assert.equal(m.count('settlement_saved',e=>e.t>=20),2);
 assert.ok(m.has('settlement_saved',{site:'VELIN/2'}));
 assert.ok(!m.has('settlement_saved',{site:'SARGA/0'}));
 assert.ok(!m.has('planet_destroyed'));
 assert.deepEqual(m.list('settlement_saved',null,2).map(e=>e.id),['NEMEA/1','VELIN/2']);
 assert.equal(m.last(null,{faction:'nemea'}).id,'NEMEA/1');
 assert.equal(m.last('boss_defeated'),null);
 // kopie, nie referencje
 const e=m.last('settlement_saved');e.id='X';assert.equal(m.last('settlement_saved').id,'VELIN/2');
});

test('łączenie powtórzeń w oknie czasu',()=>{
 const m=worldMemory();
 for(let i=0;i<10;i++)m.record('faction_attacked',{faction:'convoy',t:i*5});        // 0..45 s: jeden wpis
 m.record('faction_attacked',{faction:'convoy',t:300});                             // poza oknem 120 s: nowy wpis
 assert.equal(m.size,2);
 assert.equal(m.list('faction_attacked')[0].c,10);
 assert.equal(m.list('faction_attacked')[0].t1,45);
 assert.equal(m.count('faction_attacked'),11);
 // ten sam wybór w dialogu nie tworzy nowych wpisów i nie dubluje wagi reputacji
 m.record('dialogue_choice',{id:'act1.ember',faction:'sarga',x:{choice:'give',w:15},t:1});
 const r1=m.reputation('sarga');
 m.record('dialogue_choice',{id:'act1.ember',faction:'sarga',x:{choice:'give',w:15},t:500});
 assert.equal(m.reputation('sarga'),r1);
 assert.equal(m.count('dialogue_choice'),2);
 assert.equal(m.list('dialogue_choice').length,1);
 // planet_destroyed nigdy się nie łączy (każde zniszczenie jest osobnym wpisem)
 m.record('planet_destroyed',{planet:'NEMEA',inhabited:true,t:600});m.record('planet_destroyed',{planet:'NEMEA',inhabited:true,t:601});
 assert.equal(m.list('planet_destroyed').length,2);
});

test('limit wpisów i zagregowane sumy po przycięciu',()=>{
 const m=worldMemory({max:300});
 m.record('planet_created',{id:'M53',x:{pos:[0,0,0],type:'LODOWA'},t:0});
 m.record('boss_defeated',{id:'leviathan',t:1});
 for(let i=0;i<500;i++)m.record('settlement_saved',{site:'NEMEA/'+(i%6),planet:'NEMEA',t:10+i});
 for(let i=0;i<200;i++)m.record('convoy_saved',{id:'convoy:'+(i%4),t:600+i});
 assert.equal(m.size,300,'rejestr przycięty do 300');
 assert.equal(m.count('settlement_saved'),500,'suma rodzaju nie traci po przycięciu');
 assert.equal(m.count('settlement_saved',{faction:'nemea'}),500);
 assert.equal(m.count('settlement_saved',{id:'NEMEA/0'}),84);
 assert.equal(m.count('convoy_saved'),200);
 assert.ok(m.has('planet_created',{id:'M53'}),'chronione: planet_created');
 assert.ok(m.has('boss_defeated',{id:'leviathan'}),'chronione: boss_defeated');
 assert.equal(m.list('planet_created')[0].x.type,'LODOWA');
 // reputacja z sum, nie z przyciętego rejestru: 500*12 + konwoje (peoples +1)*200 -> obcięte do 100
 assert.equal(m.reputation('nemea'),100);
 const s=JSON.stringify(m.save());
 assert.ok(s.length<40000,'zapis mały: '+s.length+' B');
 console.log('   rozmiar zapisu przy 300 wpisach:',s.length,'B');
});

test('reputacja i legenda',()=>{
 const m=worldMemory();
 assert.deepEqual(m.legend(),{creator:0,breaker:0,inhabitedDestroyed:0,title:'nieznany'});
 m.record('planet_destroyed',{planet:'LODOWA',inhabited:false,t:1});
 assert.equal(m.reputation('nemea'),0,'pusta planeta nie zmienia reputacji ludów');
 assert.equal(m.legend().breaker,0);
 m.record('planet_destroyed',{planet:'VELIN',inhabited:true,t:2});
 assert.equal(m.reputation('velin'),-45);
 assert.equal(m.reputation('nemea'),-8);
 assert.equal(m.reputation('pirate'),3);
 assert.equal(m.legend().title,'niszczyciel');
 m.record('planet_created',{id:'M1',t:3});m.record('planet_created',{id:'M2',t:4});m.record('planet_created',{id:'M3',t:5});
 m.record('settlement_saved',{site:'NEMEA/0',planet:'NEMEA',t:6});m.record('convoy_saved',{id:'convoy:0',t:7});
 const L=m.legend();assert.equal(L.creator,8);assert.equal(L.breaker,4);assert.equal(L.title,'stwórca');
 m.record('dialogue_choice',{id:'act1.ember',faction:'sarga',x:{choice:'take',w:-99},t:8});
 const r=m.reputations();assert.equal(r.sarga,-8+3*3+2+1-20,'waga wyboru obcięta do -20');
 for(const v of Object.values(r))assert.ok(v>=-100&&v<=100);
});

test('zapis i odczyt: identyczny stan, JSON',()=>{
 const m=worldMemory();
 m.tick(.5);m.tick(.5);
 m.record('settlement_saved',{site:'SARGA/4',planet:'SARGA'});
 m.record('faction_attacked',{faction:'pirate'});m.record('faction_attacked',{faction:'pirate'});
 m.record('dialogue_choice',{id:'act1.ember',faction:'sarga',x:{choice:'give',w:15}});
 m.mark('ref:3');
 const raw=JSON.stringify(m.save());
 const n=worldMemory();const res=n.load(JSON.parse(raw));
 assert.deepEqual(res,{ok:true,migrated:false,reason:''});
 assert.equal(JSON.stringify(n.save()),raw,'zapis -> odczyt -> zapis bez zmian');
 assert.deepEqual(n.reputations(),m.reputations());
 assert.equal(n.time,1);assert.ok(n.marked('ref:3'));assert.ok(!n.marked('ref:4'));
 assert.ok(!n.mark('ref:3'),'znacznik jednorazowy');
 const e=n.record('secret_found',{id:'echo:0'});assert.equal(e.n,4,'numeracja wpisów kontynuowana');
});

test('migracja: stary zapis gry bez pola memory, v0 (tablica), przyszła wersja',()=>{
 const m=worldMemory();m.record('boss_defeated',{id:'leviathan',t:5});
 assert.deepEqual(m.load(undefined),{ok:true,migrated:false,reason:'empty'});
 assert.equal(m.size,0,'brak pola = pusta pamięć');
 assert.deepEqual(m.load(null),{ok:true,migrated:false,reason:'empty'});
 const v0=[{kind:'planet_destroyed',id:'SARGA',t:12,faction:'sarga'},{kind:'boss_defeated',id:'leviathan',t:40},{kind:'bogus',id:'x',t:1}];
 const r=m.load(v0);
 assert.equal(r.ok,true);assert.equal(r.migrated,true);assert.equal(r.reason,'dropped:1');
 assert.equal(m.size,2);assert.equal(m.count('planet_destroyed',{faction:'sarga'}),1);
 assert.equal(m.save().v,MEMORY_VERSION);
 assert.deepEqual(m.load({v:MEMORY_VERSION+1,e:[]}),{ok:false,migrated:false,reason:'future'});
 assert.equal(m.size,0);
});

test('uszkodzone dane: odrzucane pojedynczo, sumy przeliczane',()=>{
 const m=worldMemory();
 for(const bad of [42,'x',{},{v:'1'},{v:1.5}]){const r=m.load(bad);assert.equal(r.ok,false,JSON.stringify(bad));assert.equal(m.size,0)}
 const r=m.load({v:1,clock:-5,seq:'a',e:[
  {n:1,k:'settlement_saved',t:3,id:'NEMEA/0',f:'nemea'},
  {n:2,k:'settlement_saved',t:'zły',id:'NEMEA/1',f:'nemea'},
  {n:3,k:'planet_destroyed',t:4,id:'<x>',f:'velin'},
  null,
  {n:2,k:'convoy_saved',t:9,id:'convoy:1',f:'hackers',c:-4,x:{a:1,fn:'()=>1',big:{deep:1}}}
 ],tot:{settlement_saved:{n:-1,id:{},f:{}}},m:{ok:1,'':'x'}});
 assert.equal(r.ok,true);assert.equal(r.reason,'dropped:3');
 assert.equal(m.size,2);assert.equal(m.time,0);
 assert.equal(m.count('settlement_saved'),1,'sumy przeliczone z wpisów (podane sumy niespójne)');
 const c=m.last('convoy_saved');assert.equal(c.f,'none');assert.equal(c.c,1);assert.deepEqual(c.x,{a:1,fn:'()=>1'});
 assert.ok(m.marked('ok'));
 // sumy mniejsze od wpisów są odrzucane
 m.load({v:1,e:[{n:1,k:'boss_defeated',t:1,id:'leviathan',f:'void',c:3}],tot:{boss_defeated:{n:1,id:{leviathan:1},f:{void:1}}}});
 assert.equal(m.count('boss_defeated'),3);
 // uszkodzone x nie przechodzi
 const e=m.record('secret_found',{id:'echo:1',x:{pos:[1,2,NaN],ok:true,s:'a'.repeat(200)}});
 assert.deepEqual(e.x,{ok:true,s:'a'.repeat(64)});
});

test('determinizm: ten sam ciąg zdarzeń = ten sam zapis',()=>{
 const run=()=>{const m=worldMemory({max:50});for(let i=0;i<400;i++){m.tick(.37);const k=KINDS[(i*7)%KINDS.length];
   m.record(k,{id:k==='settlement_saved'||k==='settlement_destroyed'?['NEMEA','SARGA','VELIN'][i%3]+'/'+(i%6):'id'+(i%13),planet:['NEMEA','SARGA','VELIN'][i%3],inhabited:i%2===0,faction:k==='faction_attacked'?'pirate':undefined})}
  return JSON.stringify(m.save())+JSON.stringify(m.reputations())+JSON.stringify(m.legend())};
 const a=run(),b=run();assert.equal(a,b);
 assert.ok(!/Math\.random|Date\.now|document|window|from 'three'/.test(String(worldMemory)),'brak losowości, DOM i three');
});

test('obserwatory: diffDominion i diffEchoes',()=>{
 const A={v:1,sites:{'NEMEA/0':{safe:false,occupied:false},'NEMEA/1':{safe:false,occupied:false},'VELIN/2':{safe:false,occupied:true}}};
 const B={v:1,sites:{'NEMEA/0':{safe:true,occupied:false},'NEMEA/1':{safe:false,occupied:true},'VELIN/2':{safe:true,occupied:false}}};
 assert.deepEqual(diffDominion(A,B),[
  {kind:'settlement_saved',data:{site:'NEMEA/0',planet:'NEMEA'}},
  {kind:'settlement_destroyed',data:{site:'NEMEA/1',planet:'NEMEA',x:{cause:'occupied'}}},
  {kind:'settlement_saved',data:{site:'VELIN/2',planet:'VELIN'}}]);
 assert.deepEqual(diffDominion(B,B),[]);
 assert.deepEqual(diffDominion(undefined,undefined),[]);
 assert.deepEqual(diffEchoes([0,0,0,0,0,0,0,0,0],[0,0,0,0,31.2,0,0,0,0]),[{kind:'secret_found',data:{id:'echo:4',x:{echo:4,time:31.2}}}]);
 assert.deepEqual(diffEchoes([0,0,0,0,31.2,0,0,0,0],[0,0,0,0,29,0,0,0,0]),[],'rekord czasu to nie nowe odkrycie');
 const m=worldMemory();for(const ev of diffDominion(A,B))m.record(ev.kind,ev.data);
 assert.equal(m.count('settlement_saved'),2);assert.equal(m.count('settlement_destroyed'),1);
});

console.log(`\nmemory.mjs: ${passed} testów, wszystkie PASS`);
