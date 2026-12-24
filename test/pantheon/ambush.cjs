'use strict';
// PANTHEON: zasadzka Lewiatana (faza III) z wielu ustawień. Każdy z trzech kierunków wyrwy (spod gracza, z prawej, z lewej) ×
// kierunek patrzenia × strona uniku (Y, Y+A) × chwila naciśnięcia: unik wykonany w ciągu 0,75 s od zapowiedzi musi ratować
// zawsze, a bierny gracz musi zostać trafiony. node test/pantheon/ambush.cjs <url> [hz]
const {open}=require('./lib.cjs');
(async()=>{const hzs=process.argv[3]?[+process.argv[3]]:[30,60,120];let fail=0;const ok=(c,m)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+m)};
 for(const hz of hzs){const g=await open(process.argv[2]);try{
  const r=await g.p.evaluate(hz=>{
   const {H,S,THREE:T}=G,e=F.leviathan.qaFight(3),b=F.boss,home=H.pos.clone(),hq=H.q.clone(),rows=[];
   // !e.balls.length: pociski salwy wystrzelonej przez bossa przed pomiarem doleciały (inaczej trafiają w trakcie mierzonego ataku)
   const run=(yaw,press,left)=>{
    G.keys.KeyY=G.keys.KeyA=false;H.inv=1e9;S.hp=100;H.pos.copy(home);H.gv.set(0,0,0);H.spd=0;
    for(let i=0;i<40*hz&&!(b.state==='circle'&&b.t>.3&&!e.balls.length&&b.pos.distanceTo(home)<2000);i++)tick(1,hz);if(b.state!=='circle')throw Error('boss nie wrócił do krążenia: '+b.state);
    H.pos.copy(home);H.q.copy(hq).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw));H.gv.set(0,0,0);H.spd=0;S.hover=true;H.boost=0;
    H.pos.copy(b.pos).addScaledVector(b.pos.clone().sub(home).normalize(),-1200);
    e.force('dive');for(let i=0;i<20*hz&&b.state!=='ambush';i++)tick(1,hz);
    H.inv=0;S.hp=100;let t=0,mark=null,hit=false;
    for(let i=0;i<6*hz;i++){
     if(mark===null&&e.fx.mark.visible)mark=t;
     const act=press!==null&&mark!==null&&t-mark>=press-1e-6&&t-mark<press+.12;G.keys.KeyY=act;G.keys.KeyA=act&&left;
     const hp=S.hp;tick(1,hz);t+=1/hz;if(S.hp<hp-.5){hit=true;break}
     if(b.state==='recover'||b.state==='circle')break;}
    G.keys.KeyY=G.keys.KeyA=false;return hit};
   for(let n=0;n<3;n++)for(const yaw of [0,1.57,3.14]){
    // cykl kierunków wyrwy ma długość 3, więc każda próba zużywa pełny cykl w tej samej kolejności
    for(const [press,left] of [[null,false],[0,false],[0,true],[.3,false],[.3,true],[.6,false],[.75,true]])rows.push({yaw,press,left,hit:run(yaw,press,left)})}
   return rows},hz);
  const act=r.filter(q=>q.press!==null),bad=act.filter(q=>q.hit),idle=r.filter(q=>q.press===null);
  ok(idle.every(q=>q.hit),hz+' Hz: bierny gracz zawsze trafiony ('+idle.filter(q=>q.hit).length+'/'+idle.length+')');
  ok(!bad.length,hz+' Hz: unik do 0,75 s zawsze ratuje ('+(act.length-bad.length)+'/'+act.length+')'+bad.map(q=>' ['+q.press+(q.left?'A':'')+' '+q.yaw+']').join(''));
  ok(!g.errors.length,hz+' Hz: brak błędów strony '+g.errors.slice(0,2));}finally{await g.close()}}
 console.log(fail?'WYNIK: '+fail+' FAIL':'ALL PASS');process.exit(fail?1:0)})().catch(e=>{console.error('FAIL',e);process.exit(1)});
