'use strict';
/* Ciało drapieżnika Nemei (motion/creature.js, gatunek predator_nemea w motion/species.js; pozostałe gatunki: walka/stwory): model, klipy, stopy, reakcje. Decyzje wroga sprawdza walka/wrogowie.
   node test/walka/drapieznik.cjs http://127.0.0.1:4173/
   Poślizg mierzony na kościach palców (matrixWorld), nie na stanie modułu: droga stopy, gdy leży na ziemi, do drogi ciała < 8%. */
const {open}=require('../flota/lib.cjs');
let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+(typeof x==='string'?x:JSON.stringify(x)):''));if(!c)fail++};
const CLIPS={idle:0,look:0,walk:0,trot:0,run:0,stalk:0,prowl:0,turnL:0,turnR:0,wind:.68,leap:.27,leapclaw:.27,leapclawL:.27,land:0,bite:0,claw:0,back:.5,evadeL:0,evadeR:0,feint:.5,hitL:0,hitR:0,hitF:0,stagger:0,staggerR:0,death:0,deathR:0,roar:0,eat:0,rest:0};
(async()=>{const s=await open(process.argv[2]),p=s.p;
 try{
  await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});
  // ————— model —————
  const M=await p.evaluate(()=>{const B=F.cast.beast,i=F.cast.take('predator_nemea'),tri=i.lod.map(m=>m.geometry.index.count/3),R={tri,bones:B.names.length,clips:Object.fromEntries(Object.entries(B.clips).map(([k,c])=>[k,+c.T.toFixed(3)])),mapy:['map','normalMap','emissiveMap'].filter(k=>i.mat[k]).length,rough:!!i.mat.userData.u.uRough.value};
   let bad=0,both=0;for(const m of i.lod){const w=m.geometry.attributes.skinWeight;for(let k=0;k<w.count;k++){const t=w.getX(k)+w.getY(k)+w.getZ(k)+w.getW(k);if(Math.abs(t-1)>.03)bad++}}R.bad=bad;F.cast.give(i);return R});
  ok(M.tri.length===3&&M.tri[0]<=18500&&M.tri[0]>12000&&M.tri[1]<=6500&&M.tri[2]<=1700,'LOD 0/1/2 w budżecie 18k / 6k / 1,5k',M.tri);
  ok(M.bones>=40&&M.mapy===3&&M.rough&&!M.bad,'szkielet, komplet map, wagi sumują się do 1',{kosci:M.bones,mapy:M.mapy,zleWagi:M.bad});
  ok(Object.keys(CLIPS).every(k=>M.clips[k]>0),'komplet '+Object.keys(CLIPS).length+' klipów',Object.keys(CLIPS).filter(k=>!M.clips[k]));
  ok(Object.entries(CLIPS).every(([k,t])=>!t||Math.abs(M.clips[k]-t)<.02),'zapowiedź, skok i odskok mają czasy z foe-mind.js',{wind:M.clips.wind,leap:M.clips.leap,back:M.clips.back});
  // ————— stanowisko: własny egzemplarz, własny grunt —————
  await p.evaluate(()=>{const T=G.THREE,B=F.cast.beast;window.nan=0;
   // go(opis): v prędkość, dir kierunek ruchu względem kursu, spin obrót na sekundę, low, gnd grunt, T czas
   window.go=(c,hz)=>{const root=new T.Group(),i=F.cast.take('predator_nemea'),o={id:c.id??3,phase:.4,hostile:true,low:c.low||0,heavy:false,mind:c.mind};G.scene.add(root);i.owner=o;i.gnd=c.gnd||(()=>0);const sc=1.4,TOE=[['ToeIn_L','ToeOut_L'],['ToeIn_R','ToeOut_R'],['ToeHIn_L','ToeHOut_L'],['ToeHIn_R','ToeHOut_R']].map(a=>a.map(n=>i.obj.getObjectByName(n)));
    let x=0,z=0,yaw=.3,way=0;const last=TOE.map(()=>null),slip=[0,0,0,0],duty=[0,0,0,0],air=[],err=[],seen=new Set(),v3=new T.Vector3(),w=new T.Vector3(),n=Math.round(c.T*hz),warm=Math.round((c.warm??.6)*hz);let deep=0;
    for(let f=0;f<n;f++){const dt=1/hz,a=yaw+(c.dir||0),v=typeof c.v==='function'?c.v(f/hz):c.v;x+=Math.sin(a)*v*dt;z+=Math.cos(a)*v*dt;yaw+=(c.spin||0)*dt;c.own?.(o,f/hz,i);F.cast.drive(i,root,x,i.gnd(x,z)+(o.hop||0),z,yaw,sc,v,dt,0,c.act||null);seen.add(i.st);root.updateMatrixWorld(true);
     for(const b of i.bones){const e=b.matrixWorld.elements;if(!(Math.abs(e[12]+e[13]+e[14]+e[0]+e[5]+e[10])<1e6))nan++}
     if(f<warm)continue;way+=v*dt;let up=0;
     for(let k=0;k<4;k++){v3.set(0,0,0);for(const t of TOE[k])v3.add(w.setFromMatrixPosition(t.matrixWorld));v3.multiplyScalar(.5);const h=v3.y-i.gnd(v3.x,v3.z)-B.FLOOR*sc*i.vs,down=h<.07;if(!down)up++;else duty[k]++;deep=Math.min(deep,h);
      if(down&&last[k]){slip[k]+=Math.hypot(v3.x-last[k].x,v3.z-last[k].z);if(c.gnd)err.push(Math.abs(h))}last[k]=down?v3.clone():null}
     air.push(up)}
    const pose=i.bones.map(b=>b.getWorldPosition(new T.Vector3()).sub(v3.set(x,0,z)).toArray()),R={slip:way?+(100*Math.max(...slip)/way).toFixed(2):0,abs:+Math.max(...slip).toFixed(2),st:[...seen],err:err.length?+Math.max(...err).toFixed(3):0,deep:+deep.toFixed(2),ph:i.ph,pose,air:Math.max(...air),duty:+Math.min(...duty.map(q=>q/(n-warm))).toFixed(2),pitch:i.slope,sc:i.vs};
    c.end?.(i,R,root);root.removeFromParent();F.cast.give(i);return R}});
  // ————— poślizg i tempo —————
  // każda stopa musi też naprawdę stać na ziemi przez swoją część cyklu (inaczej brak poślizgu nic by nie znaczył)
  const DUTY={walk:.45,stalk:.45,trot:.28,prowl:.28,run:.12};
  for(const [n,c,st] of [['chód 7 j./s',{v:7},'walk'],['kłus 14 j./s',{v:14},'trot'],['bieg 25 j./s (pościg)',{v:25},'run'],['bieg 34 j./s',{v:34},'run'],['skradanie 7 j./s',{v:7,low:.75},'stalk'],['krążenie 13,5 j./s nisko',{v:13.5,low:.75},'prowl'],
    ['krok w bok 9 j./s',{v:9,low:.75,dir:1.5},'stalk'],['krok w tył 9 j./s',{v:9,dir:Math.PI,low:.75},'stalk'],['krążenie z obrotem',{v:12,low:.75,dir:1,spin:.5},'prowl']]){
   const r=[];for(const hz of [30,60,120])r.push(await p.evaluate(([c,hz])=>go({...c,T:4},hz),[c,hz]));
   ok(r.every(q=>q.slip<8&&q.st.includes(st)&&q.duty>=DUTY[st]),n+': poślizg stóp < 8% drogi (30/60/120 Hz)',r.map(q=>q.slip+'%').join(' ')+', stopa na ziemi przez '+r.map(q=>Math.round(q.duty*100)+'%').join(' ')+' czasu, '+r[1].st.join(','))}
  const turn=await p.evaluate(()=>[30,60,120].map(hz=>{const r=go({v:0,spin:1.6,T:4},hz);return [r.abs,r.st.join()]}));
  ok(turn.every(t=>/turnL/.test(t[1])&&t[0]<1.2),'zwrot w miejscu: stopy przestawiane, nie obracane (droga po ziemi w 3,4 s < 1,2 j.)',turn);
  // ————— niezależność od liczby klatek —————
  const eq=await p.evaluate(()=>[['walk',{v:7}],['run',{v:28}],['prowl',{v:13.5,low:.75,spin:.6}]].map(([n,c])=>{const r=[30,60,120].map(hz=>go({...c,T:3},hz)),d=(a,b)=>Math.max(...a.pose.map((q,k)=>Math.hypot(q[0]-b.pose[k][0],q[1]-b.pose[k][1],q[2]-b.pose[k][2])));return [n,+d(r[0],r[2]).toFixed(2),+d(r[1],r[2]).toFixed(2)]}));
  // przy 28 j./s jedna klatka 30 Hz to 0,93 j. drogi; o tyle może różnić się chwila zmiany klipu
  ok(eq.every(q=>q[1]<1.4&&q[2]<.7),'ta sama poza po 3 s przy 30, 60 i 120 Hz (różnica najdalszej kości, j.; ciało z ogonem ma 14 j.)',eq);
  // ————— stok —————
  const slope=await p.evaluate(()=>[['stok 17° w górę',(x,z)=>.3*z,{v:7}],['stok 17° w poprzek',(x,z)=>.3*x,{v:7}],['garby',(x,z)=>.9*Math.sin(x*.32)+.8*Math.sin(z*.27),{v:9,low:.7}],['postój na stoku 24°',(x,z)=>.45*z,{v:0}]].map(([n,gnd,c])=>{const r=[30,60,120].map(hz=>go({...c,gnd,T:4},hz));return [n,Math.max(...r.map(q=>q.err)),Math.min(...r.map(q=>q.deep)),+r[1].pitch.toFixed(2)]}));
  for(const q of slope)ok(q[1]<.12&&q[2]>-.2,q[0]+': stopa na gruncie (największa odchyłka, najgłębiej, nachylenie ciała)',q.slice(1));
  // ————— LOD —————
  const lod=await p.evaluate(()=>{const c=G.camera,p0=c.position.clone(),out=[];for(const d of [10,60,300,60,10]){go({v:0,T:.2,end:0,own:(o,t,i)=>{i.obj.updateMatrixWorld(true);const e=i.obj.matrixWorld.elements;c.position.set(e[12]+d,e[13],e[14])},end:i=>out.push([d,i.level,i.lod.filter(m=>m.visible).length])},60)}c.position.copy(p0);return out});
  ok(JSON.stringify(lod.map(q=>q[1]))==='[0,1,2,1,0]'&&lod.every(q=>q[2]===1),'LOD zależny od odległości, zawsze jedna siatka',lod);
  // ————— reakcje —————
  const rx=await p.evaluate(()=>[0,1,2,3,4].map(kind=>{let base,peak=0,min=99,st=new Set(),okk;const own=(o,t,i)=>{const h=i.obj.getObjectByName('Head').getWorldPosition(new G.THREE.Vector3()),b=i.obj.getObjectByName('Hips').getWorldPosition(new G.THREE.Vector3());if(t>.6&&!base)base=h.clone();if(t>=1&&!okk){okk=1;o.rx={kind,fx:-.7,sx:.7,amp:1,dur:kind>2?1.2:.4,hold:kind===4?.4:.05}}if(okk&&t<2.6){peak=Math.max(peak,h.distanceTo(base));min=Math.min(min,b.y);st.add(i.st)}};
    let end=0;const r=go({v:0,T:7,own,mind:{st:2,act:'',told:true},end:i=>{end=i.obj.getObjectByName('Head').getWorldPosition(new G.THREE.Vector3()).distanceTo(base)}},60);return {kind,ruch:+peak.toFixed(2),biodra:+min.toFixed(2),powrot:+end.toFixed(2),st:[...st].join()}}));
  ok(rx.every(r=>r.ruch>.3&&!r.st.includes('look'))&&rx[2].biodra<rx[0].biodra&&rx[3].st.includes('stagger')&&rx[4].st.includes('death')&&rx[4].biodra<2.6,'o.rx: pięć rodzajów reakcji rusza ciałem (3 = utrata równowagi, 4 = powalenie)',rx);
  ok(rx.every(r=>r.st&&r.powrot<4),'po reakcji wraca do postawy',rx.map(r=>r.powrot));
  // czas reakcji i zastygnięcie (hold) liczy ciało: o.rx znika po dur + hold niezależnie od liczby klatek (inaczej deaths.reel trzymałby cel w wytrąceniu)
  const zegar=await p.evaluate(()=>[30,60,120].map(hz=>{let t0=0,t1=0;go({v:0,T:2.5,mind:{st:2,act:'',told:true},own:(o,t)=>{if(!t0&&t>=1){t0=t;o.rx={t:0,kind:3,fx:-.8,sx:.6,amp:1.2,dur:.62,hold:.072}}else if(t0&&!t1&&!o.rx)t1=t}},hz);return +(t1-t0).toFixed(3)}));
  ok(zegar.every(t=>Math.abs(t-.692)<.05),'o.rx gaśnie po dur + hold = 0,692 s przy 30/60/120 Hz',zegar);
  // ————— prawdziwa walka —————
  const W=await p.evaluate(()=>{F.life.travel(0);step(225,30);F.life.hour(12);step(10,60);const T=G.THREE,V=(...a)=>new T.Vector3(...a),H=G.H,Z=()=>F.life.zone,put=(x,z)=>{const b=F.landed,q=V(x,0,z).applyMatrix4(Z().frame).sub(b.ctr).normalize();H.pos.copy(b.ctr).addScaledVector(q,F.heightAt(b,q)+1);H.gv.setScalar(0);H.spd=0;F.gy=undefined;F.ja=F.jv=0};
   for(const a of Z().sky.actors)a.hostile=false;put(0,170);step(2);for(const o of Z().people)if(!o.person)o.hp=0;const o=Z().people.find(o=>o.hostile&&!o.raid);Object.assign(o,{hp:3,x:-6,z:200,yaw:Math.PI,home:{x:-6,z:200},cool:0,warn:0,stun:0,scare:0,fear:0,poise:0,dth:null,mode:'rest',mt:1e9,down:0});o.mind=undefined;
   const R={key:'',st:{},at:[],head:[],kula:0,dead:'',biodra:9,wys:[]},P=n=>o.rig.obj.getObjectByName(n).getWorldPosition(V());let was=0,prev='',mp=null,mv=null,ms='';const szarp=()=>{if(!o.rig?.own)return;Z().root.updateMatrixWorld(true);const q=['Head','Hips','Chest','Tail3'].map(n=>o.rig.obj.worldToLocal(P(n)).multiplyScalar(o.rig.obj.scale.x));const v=mp?q.map((a,k)=>a.clone().sub(mp[k])):null;if(v&&mv){const d=Math.max(...v.map((a,k)=>a.distanceTo(mv[k]))),z=o.rig.st!==ms?'szarp':'wruchu';if(d>R[z][0])R[z]=[+d.toFixed(2),ms+'>'+o.rig.st]}mv=v;mp=q;ms=o.rig.st};R.szarp=[0,''];R.wruchu=[0,''];
   for(let i=0;i<60*22;i++){put(0,170);G.S.hp=100;step(1);if(!o.rig)continue;szarp();R.key=o.rig.key;R.st[o.rig.st]=1;for(const b of o.rig.bones)if(!(Math.abs(b.quaternion.x+b.quaternion.w)<9))nan++;
    if(o.warn>0){was=1}else if(was){was=0;R.at.push(prev);Z().root.updateMatrixWorld(true);R.head.push(+P('Head').distanceTo(H.pos).toFixed(1))}prev=o.rig.st;
    if(i%30===0){Z().root.updateMatrixWorld(true);for(const n of ['Hips','Chest','Head','Neck1'])R.kula=Math.max(R.kula,P(n).distanceTo(o.world)/(4.5*o.sc))}}
   // trafienia prawdziwą drogą (damage -> deaths.stagger -> o.rx): strona klipu zgodna z kierunkiem ciosu, wytrącenie mija
   R.cios=[];{const hit=(side,amount)=>{for(let i=0;i<120&&(o.warn>0||o.stun>0||o.rx);i++){put(0,170);step(1)}Object.assign(o,{hp:9,poise:0,poiseT:-9,stagT:-9,cool:3});if(o.mind)Object.assign(o.mind,{act:'',at:0});const y=o.yaw,d=(side?V(Math.cos(y)*side,0,-Math.sin(y)*side):V(-Math.sin(y),0,-Math.cos(y))).transformDirection(Z().frame);F.damage.apply(o,{amount,hp:true,type:'blade',dir:d});const k=o.rx?.kind,s0=+(o.rx?.sx||0).toFixed(2);step(2);const st=o.rig.st;let n=2;mp=mv=null;while((o.stun>0||o.rx)&&n<200){put(0,170);step(1);szarp();n++}for(let i=0;i<30;i++){put(0,170);step(1);szarp()}R.cios.push([side,k,s0,st,+(n/60).toFixed(2)])};hit(1,.3);hit(-1,.3);hit(0,.3);hit(1,2);hit(-1,2)}
   F.damage.apply(o,{amount:99,type:'blade',dir:o.world.clone().sub(H.pos).normalize()});for(let i=0;i<150;i++){put(0,170);G.S.hp=100;step(1)}Z().root.updateMatrixWorld(true);R.dead=o.rig?.st;const up=V(0,1,0).transformDirection(Z().frame);R.biodra=+P('Hips').sub(o.world).dot(up).toFixed(2)+2;
   const raid=Z().people.length;R.inne={};for(const w of [1,2]){F.life.travel(w);step(225,30);step(5);const q=Z().people.filter(o=>o.hostile&&o.hp>0&&o.rig).map(o=>o.rig.key);R.inne[w]=[...new Set(q)]}return R});
  ok(W.key==='predator_nemea'&&W.at.length>=2&&W.at.every(a=>/^leap/.test(a))&&new Set(W.at).size>1,'w walce: obrażenia zawsze w ostatniej klatce skoku (ugryzienie lub pazur)',{trafienia:W.at,stany:Object.keys(W.st).join()});
  // skok z granicy zasięgu (start dalej niż 22 j.) ląduje krócej – tak liczy foe-mind.js, dlatego mediana
  ok([...W.head].sort((a,b)=>a-b)[W.head.length>>1]<8,'głowa przy bohaterze w chwili trafienia (mediana, j.)',W.head);
  ok(['wind','land','back'].every(k=>W.st[k])&&(W.st.prowl||W.st.stalk),'zapowiedź, odskok i krążenie mają własne klipy',Object.keys(W.st));
  ok(W.szarp[0]<.9,'zmiana klipu nie szarpie: skok prędkości głowy, tułowia i ogona w klatce zmiany (j./klatkę przy 60 Hz; obok największy wewnątrz klipu)',[W.szarp,W.wruchu]);
  ok(W.kula<1.12,'głowa, szyja, tułów i biodra w kuli trafień (największa odległość / promień)',+W.kula.toFixed(2));
  ok(JSON.stringify(W.cios.map(c=>c[3]))==='["hitR","hitL","hitF","staggerR","stagger"]'&&W.cios.every(c=>c[4]<1),'trafienia w walce: klip ze strony ciosu, mocne = utrata równowagi, wytrącenie mija [strona, rodzaj, sx, klip, czas s]',W.cios);
  ok(/^death/.test(W.dead)&&W.biodra<3.2,'śmierć: ciało leży na boku na ziemi',{klip:W.dead,biodra:+W.biodra.toFixed(2)});
  ok(Object.values(W.inne).every(k=>!k.includes('predator_nemea')),'na innych światach z osadami żyją inne gatunki',W.inne);
  ok(await p.evaluate(()=>nan===0),'brak NaN we wszystkich próbach');
  ok(!s.errors.length,'bez błędów strony',s.errors);
 }finally{await s.browser?.close?.();await s.close?.()}
 console.log(fail?'FAIL '+fail:'PASS drapieżnik');process.exit(fail?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
