'use strict';
// PANTHEON: zapowiedzi i okna na reakcję ataków Lewiatana, w sekundach gry, przy 30/60/120 Hz.
// Dla każdego ataku: czas od pierwszej zapowiedzi do trafienia biernego gracza (musi trafić, obrażenia bez zmian)
// i najpóźniejszy moment uniku, który jeszcze ratuje (okno na reakcję). Unik to Y, a w leju (well) dopalacz od paszczy.
// Szarże fazy III idą parami: unik przed pierwszą kończy pomiar (druga ma własną zapowiedź).
// Kryteria: okno ≥ 0,60 s (reakcja wyboru ok. 0,35–0,45 s + zapas), różnica długości zapowiedzi między Hz ≤ 0,07 s (dwa kroki 30 Hz).
// node test/pantheon/attacks.cjs <url> [fazy, np. 13] [atak]
const {open}=require('./lib.cjs');
const MIN=.6,TOL=.07,DMG={tele:23,volley:15,well:20,nova:18,dive:12,tail:12};
const PLAN=[[1,['tele']],[2,['tele','volley','well','tail']],[3,['tele','volley','nova','dive']]];
(async()=>{let fail=0;const rows={},errs=[];
 const ok=(c,m)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+m)};
 const only=process.argv[3];for(const [ph,list] of PLAN){if(only&&!only.includes(ph))continue;const g=await open(process.argv[2]);
  try{
   const r=await g.p.evaluate(([ph,list,pick])=>{
    const {H,S}=G,e=F.leviathan.qaFight(ph),b=F.boss;if(!b)throw Error('brak bossa');
    const log=[],home=H.pos.clone(),hq=H.q.clone(),out={};
    // !e.balls.length: pociski salwy wystrzelonej przez bossa przed pomiarem doleciały (inaczej trafiają w trakcie mierzonego ataku)
    const calm=hz=>{ // wokół stałego punktu areny; bez tego boss i gracz odpływają poza zasięg walki (9500 j.)
     G.keys.KeyY=false;H.inv=1e9;S.hp=100;H.pos.copy(home);H.gv.set(0,0,0);H.spd=0;for(let i=0;i<40*hz&&!(b.state==='circle'&&b.t>.3&&!e.balls.length&&b.pos.distanceTo(home)<2000);i++)tick(1,hz);if(b.state!=='circle')throw Error('boss nie wrócił do krążenia: '+JSON.stringify([b.state,S.over,F.landed?.n,!!F.dock,Math.round(H.pos.distanceTo(e.source.ctr)),log.slice(-6)]))};
    // press: sekunda od zapowiedzi, w której gracz naciska Y (null = bierny)
    const run=(name,hz,press,again=0)=>{
     calm(hz);log.push([name,hz,press===null?'bierny':+press.toFixed(2),b.hp]);H.pos.copy(home);H.q.copy(hq);H.gv?.set(0,0,0);H.spd=0;S.hover=true;H.boost=0;
     // stały dystans na starcie: 800 j. dla leja (sięga tylko z bliska), 1200 j. dla reszty
     {const d=b.pos.clone().sub(H.pos).normalize();H.pos.copy(b.pos).addScaledVector(d,-(name==='well'?800:1200))}
     // bez łańcucha: mierzymy jeden atak
     e.force(name);for(let i=0;i<20*hz&&b.state!==name;i++)tick(1,hz);if(b.state!==name)throw Error('nie ruszył '+name);
     // lej: 800 j. liczone od chwili startu ataku (między wymuszeniem a startem boss zdąży odpłynąć i dystans był przypadkowy)
     if(name==='well'){const d=H.pos.clone().sub(b.pos).normalize();H.pos.copy(b.pos).addScaledVector(d,800);H.gv.set(0,0,0);H.spd=0}
     // ciało bestii jest przeszkodą i spycha gracza: salwę mierzymy, gdy na starcie żaden odcinek cielska nie leży przy graczu (inaczej to pomiar tarana, nie salwy)
     if(name==='volley'&&again<8&&e.rig){let m=1e9;for(let i=0;i<20;i++)m=Math.min(m,e.rig.joint(i).distanceTo(H.pos));if(m<600){for(let i=0;i<4*hz;i++){H.inv=1e9;tick(1,hz)}return run(name,hz,press,again+1)}}
     H.inv=0;S.hp=100;let t=0,mark=null,rs=null,live=null,lunged=false;const need=name==='dive'?'ambush':name;
     for(let i=0;i<8*hz;i++){
      if(mark===null&&(name!=='dive'||b.state==='ambush')&&e.fx.mark.visible)mark=t;
      const act=press!==null&&mark!==null&&t-mark>=press-1e-6;
      if(name==='well'){if(act){H.q.setFromUnitVectors(new G.THREE.Vector3(0,0,1),H.pos.clone().sub(b.pos).normalize());G.keys.ShiftLeft=true}}
      else G.keys.KeyY=act&&t-mark<press+.12;
      const hp=S.hp;tick(1,hz);t+=1/hz;
      // koniec zapowiedzi: od tej chwili atak może trafić
      if(live===null&&mark!==null&&({tele:b.state==='lunge',volley:b.state==='circle',well:b.t>=1,nova:b.t>=1.1,dive:b.state==='burst',tail:b.state==='lash'})[name])live=t-mark;
      if(b.state==='lunge')lunged=true;if(name==='tele'&&lunged&&b.state==='tele')break;
      if(S.hp<hp-.5){rs={live,hit:t-(mark??0),mark:mark??-1,dmg:Math.round(hp-S.hp),state:b.state};break}
      if((b.state==='recover'&&b.t>.3)||(name==='volley'?live!==null&&t-(mark||0)-live>1.75:b.state==='circle'))break;
     }
     G.keys.KeyY=G.keys.ShiftLeft=false;S.hover=true;return rs||{hit:null,mark,live};
    };
    for(const name of list){if(pick&&pick!==name)continue;out[name]={};for(const hz of [30,60,120]){
     const passive=run(name,hz,null);let last=-1;
     // bisekcja do 0,03 s: najpóźniejsze naciśnięcie Y, które jeszcze ratuje
     if(passive.hit!==null){let lo=0,hi=passive.hit;if(run(name,hz,0).hit===null){while(hi-lo>.03){const q=(lo+hi)/2;if(run(name,hz,q).hit===null)lo=q;else hi=q}last=lo}}
     const early=run(name,hz,.3);
     out[name][hz]={live:passive.live,mark:passive.mark,hit:passive.hit,dmg:passive.dmg,state:passive.state,last,early:early.hit===null};
    }}
    return out},[ph,list,process.argv[4]]);
   for(const k in r)rows[ph+' '+k]=r[k];errs.push(...g.errors);
  }finally{await g.close()}}
 console.log('atak        Hz   zapowiedź   do trafienia   okno uniku   obrażenia');
 for(const k in rows)for(const hz of [30,60,120]){const q=rows[k][hz];console.log(k.padEnd(11),String(hz).padStart(3),'  ',q.live?.toFixed(3)+' s   ',q.hit===null?'brak trafienia':q.hit.toFixed(3)+' s','      ',q.last.toFixed(2)+' s  ',q.dmg)}
 for(const k in rows){const name=k.slice(2),v=[30,60,120].map(h=>rows[k][h]);
  ok(v.every(q=>q.hit!==null),k+': bierny gracz zawsze trafiony');
  ok(v.every(q=>q.dmg===DMG[name]),k+': obrażenia '+DMG[name]+' (zmierzone '+v.map(q=>q.dmg)+')');
  ok(v.every(q=>q.last>=MIN),k+': okno na reakcję ≥ '+MIN+' s ('+v.map(q=>q.last.toFixed(2))+')');
  ok(v.every(q=>q.early),k+': unik po 0,3 s od zapowiedzi ratuje');
  const hs=v.map(q=>q.live);ok(Math.max(...hs)-Math.min(...hs)<=TOL,k+': długość zapowiedzi zgodna między Hz (rozrzut '+(Math.max(...hs)-Math.min(...hs)).toFixed(3)+' s)')}
 ok(!errs.length,'brak błędów strony '+errs.slice(0,2));
 console.log(fail?'WYNIK: '+fail+' FAIL':'ALL PASS');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
