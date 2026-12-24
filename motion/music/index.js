/* MERIDIAN – reżyser muzyki adaptacyjnej. Zastępuje mus.js; stary odtwarzacz: ?muzyka=stara (docs/AUDIO-DIRECTION.md).
   Uruchamia się po pierwszym geście gracza. Utwory i metadane: assets/music/soundtrack.json. */
import {STATES,machine,pick,startAt,toBar} from './logic.js';
import {engine} from './engine.js';
import {reader} from './game-state.js';
const BASE='assets/music/';
export async function start(){
 const man=await (await fetch(BASE+'soundtrack.json')).json(),tracks={};for(const t of man.tracks)tracks[t.id]=t;
 const M=machine(),R=reader(),hist={},bad=new Map(),log=[];let E=null,place='',want=null,curState='MAIN_MENU',last=performance.now(),now=0,wait=0,preview=null,sim=null,quiet=0,loops0=0,ctxS={},unlocked=false,force=null,tk=null,cue={};
 const note=(k,x)=>{log.push({t:+now.toFixed(1),k,...x});if(log.length>80)log.shift()};
 const badSet=()=>new Set(bad.keys()),G=()=>window.G,AU=()=>window.G?.AU;
 function vol(){const F=window.F;if(F?.vol)return F.vol;try{const o=JSON.parse(localStorage.getItem('mer_save_v1'));if(o?.vol)return o.vol}catch(e){}return G()?.gfx?.vol||{m:.8}}
 function boot(){const a=AU();if(!a?.init)return false;a.init();if(!a.ctx)return false;if(a.ctx.state==='suspended')a.ctx.resume().catch(()=>{});if(E)return true;
  if(!window.F)a.music.gain.value=vol().m??.8;
  E=engine(a,{base:BASE,log:x=>note('silnik',{x})});E.onerror=(t,e,stems)=>{if(stems){note('brak ścieżek',{id:t.id,e});t.stems=[];return}if(bad.has(t.id))return;bad.set(t.id,e);note('błąd',{id:t.id,e});console.warn('[muzyka] pominięto '+t.id+': '+e);if(tk===t.id){tk=null;choose(true)}};return true}
 function leave(){if(tk){const h=hist[tk]||(hist[tk]={plays:0});h.pos=E.pos;h.end=now}}
 function play(id,fade,at){leave();const t=tracks[id];if(!t){E.play(null,0,fade);tk=null;note('cisza',{});return}
  const p=at??startAt(t,curState,{hist,now});const h=hist[id]||(hist[id]={plays:0});h.plays++;h.end=now;tk=id;loops0=E.loops;E.play(t,p,fade);note('utwór',{id,od:+p.toFixed(1),stan:curState})}
 function choose(now_){ /* stan bez własnego utworu trzyma bieżący; PROLOGUE ma własną ścieżkę w intro.js */
  if(preview)return;if(curState==='PROLOGUE'){if(tk)play(null,.8);return}
  const id=pick(tracks,curState,{cur:tk,hist,now,bad:badSet(),place:ctxS.place});if(!id||id===tk){want=null;return}
  want=id;wait=now_||STATES[curState].p>=60||!tk?0:toBar(tracks[tk],E.pos)}
 function tick(){const n=performance.now(),dt=Math.min(.5,(n-last)/1000);last=n;now+=dt;if(!unlocked)return;if(!E&&!boot())return;
  if(document.hidden){E.freeze(true);return}E.freeze(false);
  const a=AU(),c=ctxS=sim?{...sim,ev:sim.ev||{}}:R.read(G(),window.F,dt);
  if(force){if(curState!==force){curState=force;choose()}}else if(M.step(c,dt)||curState!==M.state){const p=curState;curState=M.state;note('stan',{z:p,na:curState});if(curState==='PLANET_DESTRUCTION')E.impact();choose()}
  {const p=(c.place||[]).join();if(p!==place){place=p;if(STATES[curState].p<60)choose()}}
  if(!tk&&!preview&&!quiet&&!want)choose(true);
  if(want&&(wait-=dt)<=0){const id=want;want=null;play(id,STATES[curState].fade)}
  /* oddech: po dwóch pętlach spokojnego utworu 25 s samego tła, potem kolejny utwór */
  if(quiet){quiet=Math.max(0,quiet-dt);if(STATES[curState].p>22)quiet=0;if(!quiet&&!tk)choose(true)}
  else if(tk&&!preview&&STATES[curState].p>=10&&STATES[curState].p<=22&&E.loops-loops0>=2){play(null,6);quiet=25}
  const ch=c.charge||0,I=api.level=preview?.i??M.intensity;E.intensity(I*(1-.8*ch),ch);
  E.duckTo((c.talk?.5:1)*(c.paused?.45:1)*(c.over?.6:1)*(1-.3*ch),c.talk||ch?.18:.6);
  a.padG?.gain.setTargetAtTime(!c.running?0:tk?.25:1,a.ctx.currentTime,1.2);
  if(curState==='DANGER'||curState==='COMBAT_LIGHT')ahead('COMBAT_HEAVY');else if(c.hole)ahead('BOSS_INTRO');
  E.tick();cues(c)}
 function ahead(s){const id=pick(tracks,s,{cur:tk,hist,now,bad:badSet(),place:ctxS.place});if(id&&id!==tk&&cue.pre!==id){cue.pre=id;E.preload(tracks[id])}}
 /* zdarzenia lotu bez własnego dźwięku: przyziemienie, start, wejście w atmosferę (synteza efektów gry, szyna SFX) */
 function cues(c){const a=AU(),was=cue.land,sp=cue.sp||0;cue.land=c.landed;cue.sp=c.speed;if(sim||!c.running||c.paused||cue.run!==true){cue.run=!!c.running;return}
  if(c.landed&&!was){const k=Math.min(1,sp/420);a.nz(.3+.3*k,.1+.2*k,900,90);a.tone(95,38,.3+.2*k,'sine',.12+.18*k);note('dźwięk',{x:'przyziemienie',v:Math.round(sp)})}
  else if(!c.landed&&was&&c.speed>20){a.nz(1.1,.16,260,2600,0,'bandpass');a.tone(60,150,.8,'sine',.14);note('dźwięk',{x:'start'})}
  if(c.entry&&now-(cue.ent??-99)>25&&c.speed>260){cue.ent=now;a.nz(2.6,.13,300,1700,0,'bandpass');a.nz(2.2,.08,120,60,.2);note('dźwięk',{x:'atmosfera'})}}
 const api={version:2,man,tracks,hist,log,bad,level:0,
  state:()=>tk,gameState:()=>curState,unlocked:()=>unlocked,vol:()=>{const a=AU();return !E||!a.on||document.hidden?0:E.gain*(a.music?.gain.value??1)},set(){},
  get engine(){return E},get signals(){return ctxS},get events(){return R.ev},get pos(){return E?.pos||0},get want(){return want},get quiet(){return quiet},
  /* narzędzia panelu i testów */
  preview(id,at,i=1){if(!E)return;preview=id?{id,i}:null;want=null;if(id)play(id,.6,at??tracks[id].starts?.MAIN_MENU?.[0]??0);else{tk&&leave();tk=null;E.play(null,0,.6);choose(true)}},
  previewLevel(i){if(preview)preview.i=i},get previewing(){return preview?.id||null},simulate(s){sim=s;cue.run=false},forceState(s){force=s&&STATES[s]?s:null;if(!force)curState=M.state;choose(true)},retry(id){bad.delete(id);choose(true)}};
 const EV=['pointerdown','touchend','keydown','click'],un=()=>{unlocked=true;if(boot()){tick();for(const e of EV)removeEventListener(e,un,true)}};for(const e of EV)addEventListener(e,un,true);
 document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden)E?.freeze(true);else if(E){AU().ctx.resume().catch(()=>{});tick()}});
 api.timer=setInterval(tick,100);window.MUS=api;
 const q=new URLSearchParams(location.search);if(q.get('dev')==='1'||q.get('audio')==='1')import('./panel.js').then(m=>m.panel(api)).catch(e=>console.warn('[muzyka] panel',e));
 return api}
