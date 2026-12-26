'use strict';
/* LOT: poza bohatera na obręczy (motion/flight.js, motion/hero-flight.glb) przy 30/60/120 Hz.
   node test/kinetic/flight.cjs URL [--report]
   1. ciągłość: w każdym przejściu pop (odejście obrotu kości od ekstrapolacji dwóch poprzednich klatek, jak w transitions.cjs) i przeskok bioder
      mieszczą się w limicie; przeskok pozy o X° daje pop≈X przy każdym Hz, ciągły ruch maleje z krokiem,
   2. różnorodność: stany ustalone różnią się kątem bioder, kolan albo tułowia o co najmniej 12° w każdej parze,
   3. stopy: w postawie na obręczy najniższy punkt obu podeszew leży w jej płaszczyźnie (±1,5 cm), a za tarczą stopy są nad nią,
   4. życie: żadna poza nie zastyga (w każdej sekundzie zawisu, przelotu i dopalacza ciało się rusza),
   5. te same wagi stanów przy 30/60/120 Hz, bez NaN i błędów strony. */
const L=require('./lib.cjs'),report=process.argv.includes('--report'),only=process.argv.includes('--only')?new RegExp(process.argv[process.argv.indexOf('--only')+1]):null;
// biodra: w klatce oderwania wyprzedzają korzeń (60 m/s), a przy dotknięciu ziemi ciało opada dalej, gdy korzeń już stoi (limity jak w transitions-limits.json)
const POP={30:46,60:26,120:14},LIM={pop:POP,hip:{30:9,60:4,120:2.2}},START={pop:POP,hip:{30:52,60:44,120:42}},LAND={pop:POP,hip:{30:18,60:15,120:15}};
(async()=>{const g=await L.open(process.argv[2]);let fail=0;const ok=(c,m,x='')=>{if(!c)fail++;if(!c||report||x!=='')console.log((c?'PASS ':'FAIL ')+m,x)};
 try{
  await g.p.evaluate(()=>{const {THREE:T,H,S,keys}=G,V=(...a)=>new T.Vector3(...a),B=K.B,skip=/Hand|ToeBase|Toe_End|HeadTop/,list=Object.entries(B).filter(([n])=>!skip.test(n)),deg=r=>r*180/Math.PI;
   let sk=null;G.heroModel.traverse(o=>{if(!sk&&o.isSkinnedMesh)sk=o});const soles={Left:[],Right:[]};{const P=sk.geometry.attributes.position,J=sk.geometry.attributes.skinIndex,W=sk.geometry.attributes.skinWeight,GX=['getX','getY','getZ','getW'];
    for(let i=0;i<P.count;i++)if(P.getY(i)<.022)for(let k=0;k<4;k++){const n=sk.skeleton.bones[J[GX[k]](i)].name;if(W[GX[k]](i)>.5&&/Foot|ToeBase/.test(n))soles[/Left/.test(n)?'Left':'Right'].push(i)}}
   K.sole=body=>{G.heroRoot.updateMatrixWorld(true);sk.bindMatrixInverse.copy(sk.matrixWorld).invert();const m=G.ring.matrixWorld,n=V(0,0,1).transformDirection(m),c=V().setFromMatrixPosition(m),u=V(0,1,0).applyQuaternion(H.q);if(body){n.copy(u);c.copy(H.pos)}else if(n.dot(u)<0)n.negate();
    return ['Left','Right'].map(s=>{let lo=1e9;for(const i of soles[s]){const v=V().fromBufferAttribute(sk.geometry.attributes.position,i);sk.applyBoneTransform(i,v);v.applyMatrix4(sk.matrixWorld);lo=Math.min(lo,v.sub(c).dot(n))}return +K.cm(lo).toFixed(2)})};
   K.angles=()=>{const p=n=>B[n].getWorldPosition(V()),iq=H.q.clone().invert(),d=(a,b)=>p(b).sub(p(a)).applyQuaternion(iq).normalize(),t=d('Hips','Neck'),o={tor:deg(Math.atan2(t.z,t.y)),bok:deg(Math.atan2(t.x,t.y))},sh=d('RightArm','LeftArm');o.skr=deg(Math.atan2(-sh.z,sh.x));
    for(const s of ['Left','Right']){o['kol'+s[0]]=deg(d(s+'UpLeg',s+'Leg').angleTo(d(s+'Leg',s+'Foot')));const u=d(s+'UpLeg',s+'Leg');o['bio'+s[0]]=deg(Math.atan2(u.z,-u.y))}for(const k in o)o[k]=+o[k].toFixed(1);return o};
   K.f=d=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:'KeyF'}));
   K.fly=(o,hz)=>{K.f(0);K.clearKeys();K.low=null;F.aureola.reset();__MS.flight.reset();S.clip=null;F.W.guard=F.W.swing=F.W.rec=0;K.pit=K.yaw=K.v=0;
    if(o.g||o.low){const b=K.land('PIASKOWA',G.sunDir.clone().multiplyScalar(4).add(V(.3,1,.2)).toArray(),[1,0,0]);
     if(o.low){const u=H.pos.clone().sub(b.ctr).normalize(),f=F.hd.clone();F.landed=null;H.pos.addScaledVector(u,o.low);H.q.setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(u,f),u,f));H.spd=o.spd||0;S.hover=!o.spd;G.ring.visible=true;if(o.hold)K.low={b,r:H.pos.distanceTo(b.ctr)}}}
    else{F.landed=F.dock=F.depart=null;S.hover=!!o.hover;H.pos.set(-18000,150000,-63000);/* z dala od planet: tam przelot ma stałe 130 j./s */H.q.identity();H.spd=o.spd||0;H.boost=0;H.gv.setScalar(0);H.yawV=H.pitchV=H.bank=0;F.stellar?.reset();F.hover?.reset();G.ring.visible=true}
    for(const k in o.keys||{})keys[k]=true;for(let i=0;i<(o.pre||0)*hz;i++)K.go(hz);if(o.pre2){(0,eval)(o.set);for(let i=0;i<o.pre2*hz;i++)K.go(hz)}};
   K.go=hz=>{if(K.pit)H.q.multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),K.pit/hz));if(K.yaw)H.q.multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),K.yaw/hz));K.step(1,hz);if(K.v)H.spd=K.v;
    // lot koszący: stała wysokość nad planetą, tor równoległy do gruntu
    if(K.low){const u=H.pos.clone().sub(K.low.b.ctr).normalize();H.pos.copy(K.low.b.ctr).addScaledVector(u,K.low.r);H.gv?.setScalar(0);H.q.premultiply(new T.Quaternion().setFromUnitVectors(V(0,1,0).applyQuaternion(H.q),u))}};
   window.keys=keys;window.S=S;
   K.run=(o,hz)=>{K.fly(o,hz);const done=new Set(),r={pop:0,popB:'',popT:0,hip:0,hipT:0,nan:false},prev=list.map(([,b])=>b.quaternion.clone()),del=list.map(()=>new T.Quaternion()),d=new T.Quaternion(),q=new T.Quaternion();let h0,h1,seen=0,t=0;
    for(let i=0;i<Math.round(o.span*hz);i++){for(const k in o.at||{})if(!done.has(k)&&t>=+k-1e-6){done.add(k);(0,eval)(o.at[k])}K.go(hz);t+=1/hz;G.heroRoot.updateMatrixWorld(true);
     list.forEach(([n,b],k)=>{if(!Number.isFinite(b.quaternion.x+b.quaternion.w+b.position.y))r.nan=true;d.copy(prev[k]).invert().multiply(b.quaternion);if(seen){q.copy(prev[k]).multiply(del[k]);const e=deg(q.angleTo(b.quaternion));if(e>r.pop){r.pop=e;r.popB=n;r.popT=t}}del[k].copy(d);prev[k].copy(b.quaternion)});
     const v=[B.Hips.getWorldPosition(V()).sub(H.pos).divideScalar(4.6*(S.grow||1))];v.push(v[0].clone().applyQuaternion(G.heroRoot.quaternion.clone().invert()));
     // biodra względem korzenia: w świecie i w układzie obręczy; przeskok ciała widać w obu, obrót samego korzenia tylko w jednym
     if(h0&&h1){const e=Math.min(...v.map((x,i)=>h1[i].clone().multiplyScalar(2).sub(h0[i]).distanceTo(x)*100));if(e>r.hip){r.hip=e;r.hipT=t}}h0=h1;h1=v;seen++}
    r.w=__MS.flight.weights;r.ring=F.aureola.arc;r.sole=K.sole();r.landed=!!F.landed;r.ang=K.angles();K.f(0);K.clearKeys();K.pit=K.yaw=0;for(const k of ['pop','popT','hip','hipT'])r[k]=+r[k].toFixed(2);return r};
   K.life=(o,hz,n)=>{K.fly(o,hz);const out=[];for(let s=0;s<n;s++){const a=list.map(([,b])=>b.quaternion.clone());for(let i=0;i<hz;i++)K.go(hz);out.push(+Math.max(...list.map(([,b],k)=>deg(a[k].angleTo(b.quaternion)))).toFixed(1))}K.clearKeys();return out}});
  const sh={spd:0,hover:1,pre:1.2},T={
   zryw:{spd:0,hover:1,pre:2,span:1.6,at:{0:'S.hover=false'}},dopalacz:{spd:130,pre:1.5,span:1.6,at:{0:'keys.ShiftLeft=true'}},'koniec dopalacza':{spd:130,pre:2.5,keys:{ShiftLeft:1},span:1.6,at:{0:'keys.ShiftLeft=false'}},
   'hamowanie z dopalacza':{spd:130,pre:2.5,keys:{ShiftLeft:1},span:2,at:{0:'keys.ShiftLeft=false;S.hover=true'}},'hamowanie z przelotu':{spd:130,pre:1.5,span:1.6,at:{0:'S.hover=true'}},
   'skręt L-P':{spd:130,pre:1.5,span:2.4,at:{0:'keys.KeyA=true',.9:'keys.KeyA=false;keys.KeyD=true',1.8:'keys.KeyD=false'}},wznoszenie:{spd:130,pre:1.5,span:1.6,at:{0:'K.pit=-2',.5:'K.pit=0'}},nurkowanie:{spd:130,pre:1.5,span:1.6,at:{0:'K.pit=2',.5:'K.pit=0'}},zawrót:{spd:130,pre:1.5,span:1.6,at:{0:'K.yaw=5.2',.6:'K.yaw=0'}},
   'tarcza w górę':{...sh,span:1.4,at:{0:'K.f(1)'}},'tarcza w dół':{...sh,pre2:1.6,set:'K.f(1)',span:2,at:{0:'K.f(0)'}},'tarcza przerwana':{...sh,span:2.2,at:{0:'K.f(1)',.35:'K.f(0)',.6:'K.f(1)',1.2:'K.f(0)'}},
   'start z ziemi':{g:1,pre:.6,span:3,at:{0:'F.takeoff?F.takeoff():0;keys.Space=true;dispatchEvent(new KeyboardEvent("keydown",{code:"Space"}))',1.7:'keys.Space=false;dispatchEvent(new KeyboardEvent("keyup",{code:"Space"}))'}},'zejście na ziemię':{low:120,pre:.1,span:2.6}};
  if(only)for(const n in T)if(!only.test(n))delete T[n];
  const rows={};for(const n in T)for(const hz of [30,60,120]){const r=rows[n+hz]=await g.p.evaluate(([o,hz])=>K.run(o,hz),[T[n],hz]);
   const l=/start/.test(n)?START:/zejście/.test(n)?LAND:LIM;ok(!r.nan&&r.pop<=l.pop[hz]&&r.hip<=l.hip[hz],`${n} ${hz} Hz: ciągłość pozy`,`pop ${r.pop}° ${r.popB}@${r.popT} biodra ${r.hip} cm@${r.hipT}`)}
  if(only){console.log(fail?'FAILED '+fail:'PASS (część)');process.exitCode=fail?1:0;return}
  ok([30,60,120].every(h=>rows['zejście na ziemię'+h].landed)&&[30,60,120].every(h=>!rows['start z ziemi'+h].landed),'start odrywa się, zejście kończy na ziemi');
  // stany ustalone
  const ST={zawis:{spd:0,hover:1,pre:3},swobodna:{spd:0,hover:1,pre:14},przelot:{spd:130,pre:4},spływ:{spd:130,pre:11},dopalacz:{spd:130,pre:3,keys:{ShiftLeft:1}},hamowanie:{spd:130,pre:2.5,keys:{ShiftLeft:1},pre2:.35,set:'keys.ShiftLeft=false;S.hover=true'},
   zryw:{spd:130,pre:1.5,pre2:.4,set:'keys.ShiftLeft=true'},lewo:{spd:130,pre:1.5,pre2:.9,set:'keys.KeyA=true'},prawo:{spd:130,pre:1.5,pre2:.9,set:'keys.KeyD=true'},góra:{spd:130,pre:1.5,pre2:1.2,set:'K.pit=-.75;K.v=130'},dół:{spd:130,pre:1.5,pre2:1.2,set:'K.pit=.75;K.v=130'},zwrot:{spd:130,pre:1.5,pre2:.45,set:'K.yaw=5.2'},nisko:{low:110,hold:1,spd:130,pre:2.5},tarcza:{spd:0,hover:1,pre:1,pre2:1.6,set:'K.f(1)'}};
  const st={};for(const hz of [60,30,120])for(const n in ST)st[n+hz]=await g.p.evaluate(([o,hz])=>{K.fly(o,hz);const r={ang:K.angles(),sole:K.sole(),up:K.sole(true),w:__MS.flight.weights,plant:__MS.flight.m.plant};K.f(0);K.clearKeys();K.pit=K.yaw=0;return r},[ST[n],hz]);
  const N=Object.keys(ST);let worst=[1e9];for(const a of N)for(const b of N)if(a<b){const x=st[a+60].ang,y=st[b+60].ang,d=Math.max(...Object.keys(x).map(k=>Math.abs(x[k]-y[k])));if(d<worst[0])worst=[+d.toFixed(1),a,b]}
  for(const n of N)console.log('  ',n.padEnd(10),JSON.stringify(st[n+60].ang),'podeszwy',st[n+60].sole.join('/'),Object.entries(st[n+60].w).filter(x=>x[1]>.1).map(x=>x[0]+' '+x[1].toFixed(2)).join(', '));
  ok(worst[0]>=12,'różnorodność: najbliższa para stanów różni się o ≥12°',worst.join(' '));
  for(const n of N)for(const hz of [30,60,120]){const s=st[n+hz].sole;if(n==='tarcza')ok(st[n+hz].up.every(x=>x>8)&&st[n+hz].plant<.05,`${n} ${hz} Hz: stopy oderwane, >8 cm nad płaszczyzną postawy`,st[n+hz].up.join('/'));else ok(s.every(x=>Math.abs(x)<1.5),`${n} ${hz} Hz: podeszwy w płaszczyźnie obręczy ±1,5 cm`,report?s.join('/'):'')}
  let dw=0;for(const n of N)for(const k in st[n+60].w)dw=Math.max(dw,Math.abs(st[n+60].w[k]-st[n+30].w[k]),Math.abs(st[n+60].w[k]-st[n+120].w[k]));
  ok(dw<.2,'wagi stanów niezależne od Hz (różnica <0,2)',dw.toFixed(3));
  for(const [n,o,k] of [['zawis',{spd:0,hover:1,pre:2},24],['przelot',{spd:130,pre:2},16],['dopalacz',{spd:130,pre:3,keys:{ShiftLeft:1}},6]]){const l=await g.p.evaluate(([o,k])=>K.life(o,60,k),[o,k]);ok(Math.min(...l)>.5,n+': ciało żyje w każdej sekundzie (≥0,5°)','min '+Math.min(...l)+' max '+Math.max(...l))}
  ok(!g.errors.length,'bez błędów strony',g.errors.slice(0,3).join(' | '));
  console.log(fail?'FAILED '+fail:'KINETIC flight PASS');process.exitCode=fail?1:0;
 }finally{await g.close()}
})().catch(e=>{console.error(e);process.exit(1)});
