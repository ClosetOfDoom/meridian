// Saga (motion/saga-text.js, motion/saga-state.js) – dialogi, walidacja zapisu, urazy strażników. node test/chronicle/saga.mjs
import assert from 'node:assert/strict';
import * as X from '../../motion/saga-text.js';
import {sagaState,loadSaga,grudges,namesFor,OUT,ARK_ROPES} from '../../motion/saga-state.js';
import {worldMemory} from '../../motion/memory.js';
import {readFileSync} from 'node:fs';
let n=0;const test=(name,fn)=>{fn();n++;console.log('PASS',name)};
const names=namesFor('M80_12');
const TREES={odda:X.T_ODDA,oddaPo:X.T_ODDA_AFTER.announce,ksawer:X.T_KSAWER,bolko:X.T_BOLKO_WAIT,bolkoBezMaterii:X.T_BOLKO_POOR,wolna:X.T_ARKA_FREE,stracona:X.T_ARKA_LOST,hol:X.T_ARKA_TOW,korwin:X.T_KORWIN,
 warunki:X.T_KORWIN_TERMS('SARGA 3'),warunkiBezOsady:X.T_KORWIN_TERMS(null),odmowa:X.T_KORWIN_AFTER.refused,rozejm:X.T_KORWIN_AFTER.truce,jaga:X.T_JAGA(names),jagaPo:X.T_JAGA_AFTER('Ostatnia Przystań'),obroza:X.T_COLLAR,
 ...Object.fromEntries(Object.values(X.GUARDIAN).flatMap(g=>[['odmowa_'+g,X.T_REFUSE(g)],['zgoda_'+g,X.T_FORGIVE[g]]]))};
const src=readFileSync(new URL('../../motion/saga.js',import.meta.url),'utf8');
test('dialogi: do 260 znaków, 1–3 odpowiedzi, istniejące następniki, każdy węzeł osiągalny, zawsze jest wyjście',()=>{
 for(const [k,t] of Object.entries(TREES)){const keys=Object.keys(t),seen=new Set([keys[0]]),q=[keys[0]];let exit=false;
  for(const [id,d] of Object.entries(t)){assert.ok(d.t.length>0&&d.t.length<=260,k+'/'+id+' ma '+d.t.length+' znaków');assert.ok(d.o.length>=1&&d.o.length<=3,k+'/'+id+' odpowiedzi');
   for(const [txt,nx] of d.o){assert.ok(txt.length>0&&txt.length<=48,k+'/'+id+' odpowiedź „'+txt+'”');assert.ok(nx===null||nx.startsWith('__saga:')||t[nx],k+'/'+id+' -> '+nx)}}
  while(q.length)for(const [,nx] of t[q.pop()].o){if(nx===null||nx.startsWith('__saga:'))exit=true;else if(!seen.has(nx)){seen.add(nx);q.push(nx)}}
  assert.ok(exit,k+' ma wyjście');assert.deepEqual(keys.filter(x=>!seen.has(x)),[],k+' węzły nieosiągalne')}});
test('każda decyzja z dialogów ma obsługę w motion/saga.js',()=>{
 for(const t of Object.values(TREES))for(const d of Object.values(t))for(const [,nx] of d.o)if(nx?.startsWith('__saga:')){const c=nx.slice(7);assert.ok(src.includes("'"+c+"'")||c.startsWith('nazwa_')&&src.includes("startsWith('nazwa_')"),c)}});
test('polszczyzna: bez trzech kropek, pauz jako ozdoby, cudzysłowów prostych i słów z listy patosu',()=>{
 const bad=/\.\.\.|…| — |"|przeznaczeni|wieczno|otchła|mrok|pradawn|wybrańc|proroctw/i;
 for(const [k,t] of Object.entries(TREES))for(const [id,d] of Object.entries(t)){assert.ok(!bad.test(d.t),k+'/'+id+': '+d.t);for(const o of d.o)assert.ok(!bad.test(o[0]),o[0])}});
test('zapis: brak pola, zły typ, obca wersja i śmieci dają stan początkowy',()=>{
 for(const o of [undefined,null,0,'x',[],{},{v:9,posag:'announce'}])assert.deepEqual(loadSaga(o),sagaState())});
test('zapis: pełny stan wraca bez zmian; pola uszkodzone są pomijane, dobre zostają',()=>{
 const s={v:1,posag:'announce',arka:'saved',arkaTo:'SARGA',cut:15,pakt:'truce',paktT:120,camps:[{to:'NEMEA',from:'SARGA',people:'sarga',esc:1}],names:{M80_12:'Ciche Pole'},collar:true,hail:{posag:true,arka:true}};
 assert.deepEqual(loadSaga(JSON.parse(JSON.stringify(s))),s);
 const b=loadSaga({...s,posag:'wybuch',cut:999,paktT:-4,camps:[null,{to:'KSIĘŻYC',from:'x'},{to:'VELIN',from:'NEMEA',people:'obcy',esc:5}],names:{a:'<img src=x>',b:'Iskra',c:7},collar:'tak',hail:null});
 assert.equal(b.posag,null);assert.equal(b.arka,'saved');assert.equal(b.cut,999&15);assert.equal(b.paktT,0);assert.deepEqual(b.camps,[{to:'VELIN',from:'NEMEA',people:'settlers',esc:1}]);assert.deepEqual(b.names,{b:'Iskra'});assert.equal(b.collar,false);assert.deepEqual(b.hail,{posag:false,arka:false});
 for(const [k,v] of Object.entries(OUT))for(const x of v)assert.equal(loadSaga({v:1,[k]:x})[k],x)});
test('zapis przerwany między ostatnią kotwą a decyzją: arka jest wolna, spotkanie się nie blokuje',()=>{
 assert.equal(loadSaga({v:1,cut:(1<<ARK_ROPES)-1}).arka,'free');assert.equal(loadSaga({v:1,cut:7}).arka,null)});
test('strażnicy: uraza po zniszczeniu ludu, znika po odprowadzeniu ocalałych albo obronie osady; pusty świat nie obraża',()=>{
 for(const [people,planet] of [['nemea','NEMEA'],['sarga','SARGA'],['velin','VELIN']]){
  let m=worldMemory();m.record('planet_destroyed',{planet:'LODOWA',inhabited:false});assert.deepEqual(grudges(m),{});
  m.record('planet_destroyed',{planet,inhabited:true});assert.equal(grudges(m)[people].who,X.GUARDIAN[people]);assert.equal(grudges(m)[people].ok,false);
  const obcy=Object.keys(X.GUARDIAN).filter(p=>p!==people);assert.ok(obcy.every(p=>!grudges(m)[p]),'uraza dotyczy jednego strażnika');
  m.tick(5);m.record('convoy_saved',{id:'u:1',x:{refugees:1,from:'INNA',to:'SARGA'}});assert.equal(grudges(m)[people].ok,false,'cudzy konwój nie wystarcza');
  m.record('convoy_saved',{id:'u:2',x:{refugees:1,from:planet,to:'SARGA'}});assert.equal(grudges(m)[people].ok,true);
  m=worldMemory();m.record('planet_destroyed',{planet,inhabited:true});m.tick(5);m.record('settlement_saved',{site:planet+'/0',planet});assert.equal(grudges(m)[people].ok,true);
  m.tick(5);m.record('planet_destroyed',{planet,inhabited:true});assert.equal(grudges(m)[people].ok,false,'powtórka wraca do urazy')}});
test('nazwy stworzonego świata: trzy różne, stałe dla świata, przechodzą walidację zapisu',()=>{
 for(let i=0;i<200;i++){const id='M'+i*13+'_'+i*7,a=namesFor(id);assert.equal(new Set(a).size,3,id+' '+a);assert.deepEqual(a,namesFor(id));for(const x of a)assert.equal(loadSaga({v:1,names:{[id]:x}}).names[id],x)}});
console.log('\nsaga.mjs: '+n+' testów, wszystkie PASS');
