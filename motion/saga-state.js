/* SAGA – stan i reguły bez three i DOM (test/chronicle/saga.mjs). Pole `saga` w zapisie v4 jest opcjonalne:
   brak albo uszkodzone = stan początkowy; każde pole sprawdzane osobno, błędne jest pomijane, reszta zostaje. */
import {hash,COLONY} from './consequences.js';
import {GUARDIAN} from './saga-text.js';
export const SAGA_VERSION=1,ARK_ROPES=4,TOW_COST=80,PLANETS=['NEMEA','SARGA','VELIN'];
export const OUT={posag:['announce','hide','broken'],arka:['free','saved','lost','tow'],pakt:['truce','terms','refused','broken']};
const NAME_RE=/^[\p{L} ]{2,24}$/u,PEOPLE=Object.keys(GUARDIAN);
export function sagaState(){return {v:SAGA_VERSION,posag:null,arka:null,arkaTo:null,cut:0,pakt:null,paktT:0,camps:[],names:{},collar:false,hail:{posag:false,arka:false}}}
export function loadSaga(o){
 const s=sagaState();if(!o||typeof o!=='object'||o.v!==SAGA_VERSION)return s;
 for(const k of Object.keys(OUT))if(OUT[k].includes(o[k]))s[k]=o[k];
 s.cut=Number.isInteger(o.cut)?o.cut&(1<<ARK_ROPES)-1:0;s.paktT=Number.isFinite(o.paktT)&&o.paktT>=0?o.paktT:0;
 /* wszystkie kotwy puszczone = arka wolna, nawet gdy zapis urwał się między kotwą a decyzją */
 if(!s.arka&&s.cut===(1<<ARK_ROPES)-1)s.arka='free';
 if(s.arka==='saved'||s.arka==='tow')s.arkaTo=s.arka==='saved'&&o.arkaTo==='SARGA'?'SARGA':'VELIN';
 if(Array.isArray(o.camps))for(const c of o.camps.slice(-6))if(c&&PLANETS.includes(c.to)&&typeof c.from==='string')s.camps.push({to:c.to,from:c.from.slice(0,24),people:PEOPLE.includes(c.people)?c.people:'settlers',esc:c.esc?1:0});
 if(o.names&&typeof o.names==='object')for(const [k,v] of Object.entries(o.names).slice(0,40))if(k.length<=48&&typeof v==='string'&&NAME_RE.test(v))s.names[k]=v;
 s.collar=o.collar===true;s.hail={posag:o.hail?.posag===true,arka:o.hail?.arka===true};return s}
/* lud, którego świat zniszczono, jego strażnik i to, czy gracz potem pomógł: odprowadzeni ocaleni z tej planety albo obroniona
   osada tego ludu (osadnicy: nowy stworzony świat). Zawsze da się to zrobić, więc finał nie może się zablokować. */
export function grudges(mem){
 const out={};for(const people of PEOPLE){const e=mem.last('planet_destroyed',x=>x.h===1&&x.f===people);if(!e)continue;const id=e.p||e.id;
  const ok=mem.has('convoy_saved',x=>x.t>=e.t&&x.x?.refugees===1&&x.x?.from===id)||(people==='settlers'?mem.has('planet_created',x=>x.t>e.t):mem.has('settlement_saved',x=>x.t>e.t&&x.f===people));
  out[people]={who:GUARDIAN[people],n:e.n,ok}}
 return out}
/* trzy różne nazwy do wyboru dla stworzonego świata, stałe dla danego id */
export const namesFor=id=>{const h=hash(id),n=COLONY.length,k=1+h%(n-1)%2;return [0,1,2].map(i=>COLONY[(h+i*k)%n])};
