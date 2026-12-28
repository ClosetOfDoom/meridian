'use strict';
/* Studio stworzeń: każdy gatunek z motion/species.js poza drapieżnikiem Nemei (ten ma własny test walka/drapieznik) i obsada światów.
   node test/walka/stwory.cjs http://127.0.0.1:4173/ [gatunek,gatunek]
   Poślizg mierzony na kościach palców (matrixWorld): droga stopy leżącej na ziemi do drogi ciała < 8%, a stopa musi stać na ziemi
   przez co najmniej 70% czasu, przez który stoi w samym klipie. Walka i stado: prawdziwa gra (foe-mind.js, herd.js, damage.js). */
const {open}=require('../flota/lib.cjs');
let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+(typeof x==='string'?x:JSON.stringify(x)):''));if(!c)fail++};
const FOE={idle:0,look:0,walk:0,trot:0,run:0,stalk:0,prowl:0,turnL:0,turnR:0,wind:.68,leap:.27,leapclaw:.27,leapclawL:.27,land:0,bite:0,claw:0,back:.5,evadeL:0,evadeR:0,feint:.5,hitL:0,hitR:0,hitF:0,stagger:0,staggerR:0,death:0,deathR:0,roar:0,eat:0,rest:0};
const PREY={idle:0,alert:0,walk:0,trot:0,run:0,turnL:0,turnR:0,eat:0,drink:0,rest:0,hitL:0,hitR:0,hitF:0,stagger:0,staggerR:0,death:0,deathR:0};
// prędkości z gry (foe-mind.js, herd.js), j./s
const FG=[['chód 7',{v:7}],['kłus 13',{v:13}],['pościg 25',{v:25}],['bieg 34',{v:34}],['skradanie 7',{v:7,low:.75}],['krążenie 13,5 nisko',{v:13.5,low:.75}],['krok w bok 9',{v:9,low:.75,dir:1.5}],['krok w tył 9',{v:9,low:.75,dir:Math.PI}],['krążenie z obrotem',{v:12,low:.75,dir:1,spin:.5}]];
const PG=[['wędrówka 5',{v:5}],['powrót do stada 11',{v:11}],['dogania stado 20',{v:20}],['ucieczka 29',{v:29}],['zakręt w biegu',{v:25,spin:.6}]];
// travel: osada, do której prowadzi podróż (0 NEMEA, 1 SARGA, 2 VELIN), albo nazwa świata bez osady (lądowanie w dziczy)
const WORLD={predator_lodowa:{landy:['LODOWA','VELIN'],travel:2},predator_piaskowa:{landy:['PIASKOWA','SARGA'],travel:1},predator_zielona:{landy:['ZIELONA'],travel:'ZIELONA'},
 herd_zielona:{landy:['ZIELONA'],travel:'ZIELONA'},herd_nemea:{landy:['NEMEA'],travel:0},herd_piaskowa:{landy:['PIASKOWA','SARGA'],travel:'PIASKOWA'},herd_lodowa:{landy:['LODOWA','VELIN'],travel:2}};
(async()=>{const s=await open(process.argv[2]),p=s.p;
 try{
  await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});
  const want=process.argv[3]?.split(','),KINDS=(await p.evaluate(()=>Object.keys(F.cast.beasts))).filter(k=>k!=='predator_nemea'&&!/^mob_/.test(k)&&(!want||want.includes(k)));
  ok(want||KINDS.length>=4&&KINDS.every(k=>WORLD[k]),'gatunki studia są w grze i każdy ma swój świat',KINDS);
  await p.evaluate(()=>{const T=G.THREE;window.nan=0;
   // przybycie na świat: podróż do osady albo lądowanie na równym, oświetlonym lądzie świata bez osady; zwraca punkt walki w układzie strefy
   window.przybadz=w=>{if(typeof w==='number'){F.life.travel(w===0?1:0);step(225,30);F.life.travel(w);step(225,30);F.life.hour(12);return [0,170]}
    const V=(...a)=>new T.Vector3(...a),H=G.H,bd=F.planets.find(q=>q.n===w);let n=null;for(let i=0;i<6000&&!n;i++){const y=.86-1.2*((i*.618034)%1),a=i*2.4,r=Math.sqrt(1-y*y),v=V(r*Math.cos(a),y,r*Math.sin(a)),sl=v.dot(bd.sun||G.sunDir);if(sl<.55||sl>.85)continue;const h=F.heightAt(bd,v);let flat=true;for(const e of [V(1,0,0),V(0,1,0),V(0,0,1)])if(Math.abs(F.heightAt(bd,v.clone().addScaledVector(e,34/bd.R).normalize())-h)>5)flat=false;if(flat&&h>bd.R*1.004&&(!bd.sea||h>bd.sea+12))n=v}
    F.life.travel(0);step(225,30);F.landed=null;H.gv.setScalar(0);H.spd=0;H.pos.copy(bd.ctr).addScaledVector(n,F.heightAt(bd,n)+1);F.landed=bd;F.gy=undefined;F.lb=1;F.lp=H.pos.clone();F.lq=H.q.clone();F.hd=V(1,0,0).projectOnPlane(n).normalize();F.ja=F.jv=0;F.jcOn=false;F.swim=0;step(260,30);
    const l=H.pos.clone().applyMatrix4(F.life.zone.frame.clone().invert());return [l.x,l.z]};
   window.go=(kind,c,hz)=>{const B=F.cast.beasts[kind],root=new T.Group(),i=F.cast.take(kind),prey=B.SP.role==='prey',o={id:c.id??3,phase:.4,hostile:!prey,low:c.low||0,heavy:false,mind:c.mind,land:c.land,pack:prey?{id:1}:undefined};G.scene.add(root);i.owner=o;i.gnd=c.gnd||(()=>0);const sc=prey?1:1.4,TOE=[['ToeIn_L','ToeOut_L'],['ToeIn_R','ToeOut_R'],['ToeHIn_L','ToeHOut_L'],['ToeHIn_R','ToeHOut_R']].map(a=>a.map(n=>i.obj.getObjectByName(n)));
    let x=0,z=0,yaw=.3,way=0,deep=0;const last=TOE.map(()=>null),slip=[0,0,0,0],duty=[0,0,0,0],err=[],st={},v3=new T.Vector3(),w=new T.Vector3(),n=Math.round(c.T*hz),warm=Math.round((c.warm??.7)*hz);
    for(let f=0;f<n;f++){const dt=1/hz,a=yaw+(c.dir||0),v=c.v;x+=Math.sin(a)*v*dt;z+=Math.cos(a)*v*dt;yaw+=(c.spin||0)*dt;c.own?.(o,f/hz,i);F.cast.drive(i,root,x,i.gnd(x,z),z,yaw,sc,v,dt,0,(typeof c.act==='function'?c.act(f/hz):c.act)||null);root.updateMatrixWorld(true);
     for(const b of i.bones){const e=b.matrixWorld.elements;if(!(Math.abs(e[12]+e[13]+e[14]+e[0]+e[5]+e[10])<1e6))nan++}
     if(f<warm)continue;st[i.st]=(st[i.st]||0)+1/(n-warm);way+=v*dt;
     for(let k=0;k<4;k++){v3.set(0,0,0);for(const t of TOE[k])v3.add(w.setFromMatrixPosition(t.matrixWorld));v3.multiplyScalar(.5);const h=v3.y-i.gnd(v3.x,v3.z)-i.RS[k][1]*sc*i.vs,down=h<.07;if(down)duty[k]++;deep=Math.min(deep,h);
      if(down&&last[k]){slip[k]+=Math.hypot(v3.x-last[k].x,v3.z-last[k].z);if(c.gnd)err.push(Math.abs(h))}last[k]=down?v3.clone():null}}
    const main=Object.entries(st).sort((a,b)=>b[1]-a[1])[0]?.[0],C=B.clips[main],on=C?Math.min(...[0,1,2,3].map(k=>{let q=0;for(let f=0;f<C.n;f++)q+=C.on[f*4+k];return q/C.n})):0,P=n=>i.obj.getObjectByName(n).getWorldPosition(new T.Vector3());
    const R={slip:way?+(100*Math.max(...slip)/way).toFixed(2):0,abs:+Math.max(...slip).toFixed(2),st,main,klip:+on.toFixed(2),duty:+Math.min(...duty.map(q=>q/(n-warm))).toFixed(2),err:err.length?+Math.max(...err).toFixed(3):0,deep:+deep.toFixed(2),pose:i.bones.map(b=>b.getWorldPosition(new T.Vector3()).sub(v3.set(x,0,z)).toArray()),head:P('Head').y,hips:P('Hips').y,sc:sc*i.vs};
    R.koniec=c.end?.(i,root,o);root.removeFromParent();F.cast.give(i);return R}});
  for(const K of KINDS){const prey=/^herd/.test(K),CL=prey?PREY:FOE;
   // ————— model —————
   const M=await p.evaluate(K=>{const B=F.cast.beasts[K],i=F.cast.take(K),tri=i.lod.map(m=>m.geometry.index.count/3);let bad=0;for(const m of i.lod){const w=m.geometry.attributes.skinWeight;for(let k=0;k<w.count;k++)if(Math.abs(w.getX(k)+w.getY(k)+w.getZ(k)+w.getW(k)-1)>.03)bad++}
    const R={tri,bones:B.names.length,bad,mapy:['map','normalMap','emissiveMap'].filter(k=>i.mat[k]).length+(i.mat.userData.u.uRough.value?1:0),clips:Object.fromEntries(Object.entries(B.clips).map(([k,c])=>[k,+c.T.toFixed(3)]))};F.cast.give(i);return R},K);
   console.log('— '+K);
   ok(M.tri.length===3&&M.tri[0]>9000&&M.tri[0]<=24000&&M.tri[1]<=8000&&M.tri[2]<=2500&&M.tri[0]>2*M.tri[1]&&M.tri[1]>2*M.tri[2],K+': LOD 0/1/2 w budżecie 24k / 8k / 2,5k',M.tri);
   ok(M.bones>=40&&M.mapy===4&&!M.bad,K+': szkielet, komplet map, wagi sumują się do 1',{kosci:M.bones,mapy:M.mapy,zleWagi:M.bad});
   const brak=Object.keys(CL).filter(k=>!(M.clips[k]>0)),zle=Object.entries(CL).filter(([k,t])=>t&&Math.abs(M.clips[k]-t)>.02).map(([k])=>k);
   ok(!brak.length&&!zle.length,K+': komplet '+Object.keys(CL).length+' klipów'+(prey?'':', zapowiedź i skok w czasach foe-mind.js'),{brak,zle});
   // ————— poślizg i tempo —————
   for(const [n,c] of prey?PG:FG){const r=[];for(const hz of [30,60,120])r.push(await p.evaluate(([K,c,hz])=>go(K,{...c,T:4},hz),[K,c,hz]));
    ok(r.every(q=>q.slip<8&&['walk','trot','run','stalk','prowl'].includes(q.main)&&q.duty>=.7*q.klip),K+': '+n+' j./s: poślizg < 8% drogi (30/60/120 Hz)',r.map(q=>q.slip+'%').join(' ')+', stopa na ziemi '+r.map(q=>Math.round(q.duty*100)+'%').join(' ')+' (klip '+Math.round(r[1].klip*100)+'%), '+r[1].main)}
   if(prey){const r=[];for(const hz of [30,60,120])r.push(await p.evaluate(([K,hz])=>go(K,{v:11,id:10,T:4},hz),[K,hz]));ok(r.every(q=>q.slip<8&&q.duty>=.6*q.klip),K+': młode w tempie stada 11 j./s też się nie ślizga',r.map(q=>q.slip+'%').join(' '))}
   const turn=await p.evaluate(K=>[30,60,120].map(hz=>{const r=go(K,{v:0,spin:1.6,T:4},hz);return [r.abs,r.main]}),K);
   ok(turn.every(t=>t[1]==='turnL'&&t[0]<1.4),K+': zwrot w miejscu przestawia stopy (droga po ziemi w 3,3 s < 1,4 j.)',turn);
   const eq=await p.evaluate(([K,l])=>l.map(([n,c])=>{const r=[30,60,120].map(hz=>go(K,{...c,T:3},hz)),d=(a,b)=>Math.max(...a.pose.map((q,k)=>Math.hypot(q[0]-b.pose[k][0],q[1]-b.pose[k][1],q[2]-b.pose[k][2])));const klatka=d(r[2],go(K,{...c,T:3-1/30},120));return [n,+d(r[0],r[2]).toFixed(2),+d(r[1],r[2]).toFixed(2),+klatka.toFixed(2)]}),[K,prey?[['chód',{v:5}],['cwał',{v:27}]]:[['chód',{v:7}],['cwał',{v:27}]]]);
   // rozbieg od postoju ma dwie zmiany klipu (chód–kłus–cwał), każda na granicy klatki: przy 30 Hz pozy mogą się rozejść najwyżej o ruch z dwóch takich klatek, przy 60 Hz z jednej
   ok(eq.every(q=>q[1]<2*q[3]&&q[2]<q[3]),K+': ta sama poza po 3 s przy 30, 60 i 120 Hz [30:120, 60:120, ruch najdalszej kości w 1/30 s, j.]',eq);
   // ————— stok —————
   const slope=await p.evaluate(K=>[['stok w górę',(x,z)=>.3*z,6],['stok w poprzek',(x,z)=>.3*x,6],['garby',(x,z)=>.9*Math.sin(x*.32)+.8*Math.sin(z*.27),6],['postój na stoku 24°',(x,z)=>.45*z,0]].map(([n,gnd,v])=>{const r=[30,60,120].map(hz=>go(K,{v,gnd,T:4},hz));return [n,Math.max(...r.map(q=>q.err)),Math.min(...r.map(q=>q.deep))]}),K);
   ok(slope.every(q=>q[1]<.12&&q[2]>-.25),K+': stopa na gruncie pochyłym (największa odchyłka, najgłębiej, j.)',slope);
   // ————— LOD i reakcje —————
   const lod=await p.evaluate(K=>{const c=G.camera,p0=c.position.clone(),out=[];for(const d of [10,70,300,70,10])go(K,{v:0,T:.2,own:(o,t,i)=>{i.obj.updateMatrixWorld(true);const e=i.obj.matrixWorld.elements;c.position.set(e[12]+d,e[13],e[14])},end:i=>out.push([i.level,i.lod.filter(m=>m.visible).length])},60);c.position.copy(p0);return out},K);
   ok(JSON.stringify(lod.map(q=>q[0]))==='[0,1,2,1,0]'&&lod.every(q=>q[1]===1),K+': LOD zależny od odległości, zawsze jedna siatka',lod);
   const rx=await p.evaluate(K=>[[1,0],[-1,0],[0,0],[1,3],[-1,3],[1,4]].map(([sx,kind])=>{let base,peak=0,okk,st=new Set();const P=(i,n)=>i.obj.getObjectByName(n).getWorldPosition(new G.THREE.Vector3());const r=go(K,{v:0,T:6,mind:{st:2,act:'',told:true},own:(o,t,i)=>{const h=P(i,'Head');if(t>.6&&!base)base=h.clone();if(t>=1&&!okk){okk=1;o.rx={kind,fx:-.7,sx:sx*.8,amp:1,dur:kind>2?1.2:.4,hold:.05}}if(okk&&t<2.6){peak=Math.max(peak,h.distanceTo(base));st.add(i.st)}},end:i=>+P(i,'Head').distanceTo(base).toFixed(1)},60);return {kind,sx,ruch:+peak.toFixed(2),powrot:r.koniec,st:[...st].join()}}),K);
   const kl=rx.map(r=>r.st);ok(kl[0].includes('hitR')&&kl[1].includes('hitL')&&kl[2].includes('hitF')&&/staggerR/.test(kl[3])&&/stagger(,|$)/.test(kl[4])&&/death/.test(kl[5])&&rx.every(r=>r.ruch>.25&&r.powrot<4.5),K+': reakcje z właściwej strony, po nich powrót do postawy',rx);
   const dead=await p.evaluate(K=>[1,-1].map(x=>{const r=go(K,{v:0,T:4,act:t=>t>1?'down':null,own:(o,t)=>{if(t>1)o.dth={t:t-1,x:Math.cos(.3)*x,z:-Math.sin(.3)*x}}},60);return [r.main,+r.hips.toFixed(2),+r.head.toFixed(2),+r.sc.toFixed(2)]}),K);
   ok(dead[0][0]!==dead[1][0]&&dead.every(d=>/^death/.test(d[0])&&d[1]/d[3]<2.4&&d[2]/d[3]<2.4&&d[1]>0),K+': śmierć na bok zależny od ciosu, ciało leży na ziemi [klip, biodra, głowa, skala]',dead);
   // ————— osobniki —————
   const zoo=await p.evaluate(([K,land])=>{const out=[];for(let id=0;id<14;id++){const r=go(K,{v:0,T:.1,id,land,end:(i,root,o)=>{const u=i.mat.userData.u,P=n=>i.obj.getObjectByName(n).getWorldPosition(new G.THREE.Vector3()),q=i.traits;return {vs:i.vs,barwa:[...u.uLo.value.toArray(),...u.uHi.value.toArray()],kosci:[...i.bs],glowa:i.bs[F.cast.beasts[K].names.indexOf('Head')]/i.bs[F.cast.beasts[K].names.indexOf('Chest')],noga:i.bs[F.cast.beasts[K].names.indexOf('Shin_L')]/i.bs[F.cast.beasts[K].names.indexOf('Chest')],plama:u.uSpot.value.x}}},60);out.push(r.koniec)}return out},[K,WORLD[K]?.landy[0]]);
   let min=9;for(let a=0;a<zoo.length;a++)for(let b=0;b<a;b++){const A=zoo[a],B=zoo[b],d=Math.abs(A.vs-B.vs)+Math.max(...A.barwa.map((v,k)=>Math.abs(v-B.barwa[k])))+Math.max(...A.kosci.map((v,k)=>Math.abs(v-B.kosci[k])));min=Math.min(min,d)}
   ok(min>.08&&new Set(zoo.map(z=>z.plama)).size===zoo.length,K+': 14 osobników, żadnych klonów (najmniejsza suma różnic wielkości, barwy i proporcji)',+min.toFixed(3));
   if(prey){const y=[8,10,12].filter(k=>k%4===2).concat([6]).map(k=>zoo[k]),ad=[1,2,3,4,5].map(k=>zoo[k]),m=(l,k)=>l.reduce((s,z)=>s+z[k],0)/l.length;ok(m(y,'vs')<.75*m(ad,'vs')&&m(y,'glowa')>1.1*m(ad,'glowa')&&m(y,'noga')>1.05*m(ad,'noga')&&zoo[0].vs>m(ad,'vs'),K+': młode mają inne proporcje (głowa i nogi względem ciała), przywódca jest największy',{mlode:[m(y,'vs'),m(y,'glowa'),m(y,'noga')].map(v=>+v.toFixed(2)),dorosle:[m(ad,'vs'),m(ad,'glowa'),m(ad,'noga')].map(v=>+v.toFixed(2)),przywodca:+zoo[0].vs.toFixed(2)})
    const beh=await p.evaluate(K=>[['eat',{act:'graze',id:4}],['drink',{act:'graze',own:o=>{o.sip=1}}],['rest',{act:'rest'}],['alert',{act:'look'}]].map(([n,c])=>{const r=go(K,{v:0,T:12,warm:2,...c},60);return [n,+(r.st[n]||0).toFixed(2),+(r.head/r.sc).toFixed(2),+(r.hips/r.sc).toFixed(2),r.abs]}),K),B=Object.fromEntries(beh.map(b=>[b[0],b]));
    ok(beh.every(b=>b[1]>.45&&b[4]<.5)&&B.eat[2]<B.alert[2]-1.5&&B.drink[2]<B.alert[2]-1.5&&B.rest[3]<B.alert[3]-.8,K+': wypas, picie, leżenie, nasłuch [klip, część czasu, wysokość głowy, bioder, przesunięcie stóp]',beh)}
   // ————— prawdziwa gra —————
   const W=WORLD[K];if(!W.travel)continue;
   if(!prey){const R=await p.evaluate(([K,k])=>{const [X0,Z0]=przybadz(k),X1=X0-6,Z1=Z0+30;step(10,60);const T=G.THREE,V=(...a)=>new T.Vector3(...a),H=G.H,Z=()=>F.life.zone,put=(x,z)=>{const b=F.landed,q=V(x,0,z).applyMatrix4(Z().frame).sub(b.ctr).normalize();H.pos.copy(b.ctr).addScaledVector(q,F.heightAt(b,q)+1);H.gv.setScalar(0);H.spd=0;F.gy=undefined;F.ja=F.jv=0},P=n=>o.rig.obj.getObjectByName(n).getWorldPosition(V());
     for(const a of Z().sky.actors)a.hostile=false;put(X0,Z0);step(2);const o=Z().people.find(o=>o.hostile&&!o.raid);for(const q of Z().people)if(!q.person&&q!==o)q.hp=0;Object.assign(o,{hp:3,x:X1,z:Z1,yaw:Math.PI,home:{x:X1,z:Z1},cool:0,warn:0,stun:0,scare:0,fear:0,poise:0,dth:null,mode:'rest',mt:1e9,down:0});o.mind=undefined;
     const R={key:'',st:{},at:[],wind:[],head:[],kula:0,blisko:{}};let was=0,prev='',w0=0;
     for(let i=0;i<60*24;i++){put(X0,Z0);G.S.hp=100;step(1);if(!o.rig)continue;R.key=o.rig.key;R.st[o.rig.st]=1;for(const b of o.rig.bones)if(!(Math.abs(b.quaternion.x+b.quaternion.w)<9))nan++;
      if(o.warn>0){if(!was)w0=i;was=1}else if(was){was=0;R.at.push(prev);R.wind.push(+((i-w0)/60).toFixed(2));Z().root.updateMatrixWorld(true);R.head.push(+P('Head').distanceTo(H.pos).toFixed(1))}prev=o.rig.st;
      if(i%20===0){Z().root.updateMatrixWorld(true);for(const n of ['Hips','Chest','Head','Neck1'])R.kula=Math.max(R.kula,P(n).distanceTo(o.world)/(4.5*o.sc))}}
     // z bliska: bohater stoi tuż przy pysku, więc zamiast skoku ugryzienie albo cios łapą
     for(let i=0;i<60*24&&Object.keys(R.blisko).length<2;i++){put(X0,Z0);G.S.hp=100;const l=Math.hypot(o.x-X0,o.z-Z0);if(!(o.warn>0)&&l>11){o.x=X0+(o.x-X0)/l*10.5;o.z=Z0+(o.z-Z0)/l*10.5}step(1);if(o.warn>0&&['bite','claw'].includes(o.rig?.st))R.blisko[o.rig.st]=1}
     F.damage.apply(o,{amount:99,type:'blade',dir:o.world.clone().sub(H.pos).normalize()});for(let i=0;i<150;i++){put(X0,Z0);G.S.hp=100;step(1)}Z().root.updateMatrixWorld(true);R.dead=o.rig?.st;const up=V(0,1,0).transformDirection(Z().frame);R.biodra=+(P('Hips').sub(o.world).dot(up)+4).toFixed(2);
     return R},[K,W.travel]);
    ok(R.key===K&&R.at.length>=2&&R.at.every(a=>/^(leap|bite|claw)/.test(a)),K+' w walce: obrażenia w ostatniej klatce ataku',{ataki:R.at,stany:Object.keys(R.st).join()});
    ok(R.wind.every(w=>Math.abs(w-.95)<.05),K+': czas zapowiedzi bez zmian (0,95 s)',R.wind);
    ok([...R.head].sort((a,b)=>a-b)[R.head.length>>1]<9,K+': głowa przy bohaterze w chwili trafienia (mediana, j.)',R.head);
    ok(R.kula<1.15,K+': głowa, szyja, tułów i biodra w kuli trafień (największa odległość / promień)',+R.kula.toFixed(2));
    ok(R.blisko.bite&&R.blisko.claw,K+': z bliska gryzie i bije łapą',R.blisko);
    ok(/^death/.test(R.dead)&&R.biodra<4.2,K+': śmierć w grze: ciało na ziemi (biodra nad gruntem, j.)',{klip:R.dead,biodra:R.biodra})}
   else{const R=await p.evaluate(k=>{przybadz(k);/* świeża strefa po walce */const T=G.THREE,V=(...a)=>new T.Vector3(...a),H=G.H,Z=()=>F.life.zone;for(const a of Z().sky.actors)a.hostile=false;const m=Z().people.filter(o=>!o.person&&!o.hostile),pk=m.map(o=>o.pack).find(q=>q.m.every(o=>o.hp>0&&!(o.down>0)))/* pełne stado: drapieżnik mógł coś upolować, zanim zniknął */;for(const o of Z().people)if(!o.person&&o.hostile)o.hp=0;
     const put=()=>{const b=F.landed,q=V(pk.x+75,0,pk.z).applyMatrix4(Z().frame).sub(b.ctr).normalize();H.pos.copy(b.ctr).addScaledVector(q,F.heightAt(b,q)+1);H.gv.setScalar(0);H.spd=0;F.gy=undefined;F.ja=F.jv=0};
     const st={},biegli=new Set();let grom=F.weather?.strikes||0,cisza=0,spokojnie=0;/* burza (ZIELONA) płoszy stado z własnej reguły herd.js: spokój liczony dopiero 25 s po ostatnim grzmocie, gdy rozproszone sztuki już wróciły */const run=(n,bezBurzy)=>{for(let i=0;i<n;i++){put();G.S.hp=100;step(1);const g=F.weather?.strikes||0;cisza=g!==grom?0:cisza+1;grom=g;if(bezBurzy){if(cisza<1500)continue;if(++spokojnie>60*25)return;for(const o of m)if(o.rig?.st==='run'&&o.hp>0&&!(o.pack.flee>0))biegli.add(o.id)}for(const o of pk.m)if(o.rig){st[o.rig.st]=1;for(const b of o.rig.bones)if(!(Math.abs(b.quaternion.x+b.quaternion.w)<9))nan++}}};run(60*10);for(const k in st)delete st[k];run(60*240,true);const spokoj=Object.keys(st).join();for(const k in st)delete st[k];pk.m[0].fear=2;pk.m[0].fx=pk.x+20;pk.m[0].fz=pk.z;run(120);return {sekund:Math.min(25,spokojnie/60|0),key:[...new Set(pk.m.map(o=>o.rig?.key))],spokoj,strach:Object.keys(st).join(),biegli:[...biegli]}},W.travel);
    ok(R.sekund===25&&R.key.join()===K&&/eat/.test(R.spokoj)&&!/run/.test(R.spokoj)&&/run/.test(R.strach),K+' w grze: stado pasie się, spłoszone biegnie',R);ok(!R.biegli.length,K+' w grze: w spokoju nikt z żadnego stada nie nadrabia drogi cwałem, młode też (numery)',R.biegli)}
  }
  // ————— obsada światów: gatunek wynika z planety; najazd i liczba stworzeń bez zmian —————
  if(!want){const R=await p.evaluate(async()=>{const {ROSTER,SPECIES}=await import('/motion/species.js'),out={};for(const [k,n] of [[0,'NEMEA'],[1,'SARGA'],[2,'VELIN']]){F.life.travel(k);step(225,30);step(5);const q=Z=>F.life.zone.people.filter(o=>!o.person&&!o.raid&&o.rig&&Z(o));out[n]={wild:[...new Set(q(o=>o.hostile).map(o=>o.rig.key))],herd:[...new Set(q(o=>!o.hostile).map(o=>o.rig.key.split('#')[0]))],n:q(()=>1).length}}return {out,ROSTER,brak:Object.keys(SPECIES).filter(k=>!F.cast.lib[k])}});
   ok(!R.brak.length&&Object.entries(R.out).every(([n,o])=>o.wild.join()===R.ROSTER[n].wild&&o.herd.join()===R.ROSTER[n].herd),'obsada światów z osadami zgodna z ROSTER',R.out);
   ok(['ZIELONA','NEMEA','LODOWA','PIASKOWA','SARGA','VELIN'].every(n=>R.ROSTER[n]?.wild&&R.ROSTER[n]?.herd),'każdy z sześciu światów ma drapieżnika i stado ze studia',Object.fromEntries(Object.entries(R.ROSTER).map(([k,v])=>[k,v.wild+(v.herd?' + '+v.herd:'')])))}
  ok(await p.evaluate(()=>nan===0),'brak NaN we wszystkich próbach');
  ok(!s.errors.length,'bez błędów strony',s.errors);
 }finally{await s.close?.()}
 console.log(fail?'FAIL '+fail:'PASS stwory');process.exit(fail?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
