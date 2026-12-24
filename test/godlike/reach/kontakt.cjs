'use strict';
/* Lewiatan: czy widoczny kontakt siatki z bohaterem i trafienie to jedno i to samo.
   Prawda = wierzchołki zeskinowanej siatki (po pozie) względem ciała bohatera, z podkrokami między klatkami; gra jest tylko odpytywana.
   Gracz: stoi / unik (Y) / przelot w poprzek toru 700 i 1500 j./s; ataki: szarża, zasadzka, salwa, wir, rozbłysk, ogon; 30/60/120 Hz.
   Liczy: kontakt bez trafienia, trafienie bez kontaktu, więcej niż jedno trafienie na atak, przenikanie poza atakiem.
   node test/godlike/reach/kontakt.cjs <url> [--hz 30,60,120] [--ataki tele,dive] [--n 3] [--pomiar] (--pomiar: tylko liczby, bez kryteriów) */
const {open}=require('../../pantheon/lib.cjs'),{runner}=require('./lib.cjs');
const opt=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d},soft=process.argv.includes('--pomiar');
const NEAR=37,DEEP=25; // j.: trafienie najdalej 5% długości (745) od siatki – ogon w zamachu przebywa do 20 j. na podkrok prawdy; przenikanie liczone od 25 j. w głąb
const TOL=4; // j.: płytsze muśnięcie wąsem lub kolcem (kula bohatera ma 7 j.) nie liczy się jako kontakt
const HZ=opt('hz','30,60,120').split(',').map(Number),N=+opt('n',2),PLAN=[[1,'tele'],[2,'volley'],[2,'well'],[2,'tail'],[3,'tele'],[3,'dive'],[3,'nova']].filter(x=>!opt('ataki')||opt('ataki').split(',').includes(x[1])),HOW=['stoi','unik','przelot700','przelot1500'],RAM=!opt('ataki')||opt('ataki').includes('circle');
exports.truth=()=>{
 const {THREE:T,H}=G,V=()=>new T.Vector3(),v=V(),a=V(),d=V();
 // odległość ciała bohatera (kula 7 j.) od siatki; ≤0 = kontakt. Wnętrze rozstrzyga liczba nawinięć siatki.
 window.mesh=(b)=>{const rig=b.encounter?.rig;let sm;b.g.traverse(o=>{if(o.isSkinnedMesh)sm=o});if(!sm)return null;const at=sm.geometry.attributes,n=at.position.count,P=new Float32Array(n*3);
  // skinning ręczny (jak getVertexPosition, 10× szybciej): świat = Σ w · kość · odwrotność · bind
  const sk=sm.userData.fast??={p:Float32Array.from({length:n*3},(_,k)=>at.position.getComponent(k/3|0,k%3)),i:Uint16Array.from({length:n*4},(_,k)=>at.skinIndex.getComponent(k>>2,k&3)),w:Float32Array.from({length:n*4},(_,k)=>at.skinWeight.getComponent(k>>2,k&3))};
  const M=sm.skeleton.bones.map((o,i)=>new T.Matrix4().multiplyMatrices(o.matrixWorld,sm.skeleton.boneInverses[i]).multiply(sm.bindMatrix).elements);
  for(let i=0;i<n;i++){const x=sk.p[i*3],y=sk.p[i*3+1],z=sk.p[i*3+2];let X=0,Y=0,Z=0;for(let k=0;k<4;k++){const w=sk.w[i*4+k];if(!w)continue;const m=M[sk.i[i*4+k]];X+=w*(m[0]*x+m[4]*y+m[8]*z+m[12]);Y+=w*(m[1]*x+m[5]*y+m[9]*z+m[13]);Z+=w*(m[2]*x+m[6]*y+m[10]*z+m[14])}P[i*3]=X;P[i*3+1]=Y;P[i*3+2]=Z}
  const J=[];for(let i=0;i<=19;i++)J.push(rig?rig.joint(i,V()):V());return {P,J,ix:sm.geometry.index.array}};
 window.gap=(A,B,k,h)=>{ // A,B: siatka z poprzedniej i bieżącej klatki, k: ułamek klatki
  let best=1e9;const P=B.P,Q=A.P,n=P.length;for(let i=0;i<n;i+=3){const x=Q[i]+(P[i]-Q[i])*k-h.x,y=Q[i+1]+(P[i+1]-Q[i+1])*k-h.y,z=Q[i+2]+(P[i+2]-Q[i+2])*k-h.z,q=x*x+y*y+z*z;if(q<best)best=q}
  best=Math.sqrt(best);if(best<=7||best>140)return best-7;
  // wnętrze: liczba nawinięć siatki wokół środka bohatera (suma kątów bryłowych trójkątów)
  const I=B.ix;let w=0;const c=(i,o)=>(Q[i+o]+(P[i+o]-Q[i+o])*k)-(o===0?h.x:o===1?h.y:h.z);
  for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,d=I[i+2]*3,ax=c(a,0),ay=c(a,1),az=c(a,2),bx=c(b,0),by=c(b,1),bz=c(b,2),dx=c(d,0),dy=c(d,1),dz=c(d,2),la=Math.sqrt(ax*ax+ay*ay+az*az),lb=Math.sqrt(bx*bx+by*by+bz*bz),ld=Math.sqrt(dx*dx+dy*dy+dz*dz);
   w+=Math.atan2(ax*(by*dz-bz*dy)+ay*(bz*dx-bx*dz)+az*(bx*dy-by*dx),la*lb*ld+(ax*bx+ay*by+az*bz)*ld+(bx*dx+by*dy+bz*dz)*la+(dx*ax+dy*ay+dz*az)*lb)}
  return Math.abs(w/(2*Math.PI))>.5?-best-7:best-7;
 };
};
if(require.main===module)(async()=>{const {ok,end}=runner(),rows=[],errs=[];
 for(const ph of [1,2,3]){const plan=PLAN.filter(x=>x[0]===ph);if(!plan.length&&!RAM)continue;const g=await open(process.argv[2]);
  try{await g.p.evaluate(exports.truth);
   for(const hz of HZ)for(const [,name] of plan)for(const how of HOW)for(let k=0;k<N;k++){
    const r=await g.p.evaluate(([ph,name,how,hz,k])=>{const {H,S,THREE:T}=G,dt=1/hz;
     if(!F.boss){F.leviathan.qaFight(ph)}const b=F.boss,e=b.encounter;window.hm??=H.pos.clone();const home=hm.clone();
     G.keys.KeyY=false;H.inv=1e9;S.hp=100;H.pos.copy(home);H.gv.set(0,0,0);H.spd=0;S.hover=true;
     for(let i=0;i<40*hz&&!(b.state==='circle'&&b.t>.3+.13*k&&!e.balls.length&&b.pos.distanceTo(home)<2100);i++){tick(1,hz);H.inv=1e9}
     if(b.state!=='circle')throw Error('boss nie wrócił do krążenia: '+JSON.stringify([ph,name,how,hz,k,b.state,S.over,F.landed?.n,!!F.dock,Math.round(H.pos.distanceTo(e.source.ctr)),b.hp]));
     e.force(name);if(b.t<3)b.t=3;let g0=0;while(b.state!==name&&g0++<hz*20)tick(1,hz);if(b.state!==name)return {skip:true};
     if(name==='well'){H.pos.copy(b.pos).addScaledVector(H.pos.clone().sub(b.pos).normalize(),700)}
     H.inv=0;S.hp=100;H.gv.set(0,0,0);H.spd=0;
     // przelot: prosta przez punkt celu, w poprzek osi ataku, w chwili uderzenia
     const T0={tele:[1.24,1.24,.95][ph-1]+.5,dive:1.5+1.75+.36,volley:1.24+.95,well:2.4,nova:1.7,tail:e.tailAt??1.75}[name],spd=+how.slice(8)||0;
     const aim=H.pos.clone(),ax=aim.clone().sub(b.pos).normalize(),lat=new T.Vector3().crossVectors(ax,new T.Vector3(0,1,0)).normalize().applyAxisAngle(ax,k*2.1);
     if(spd)H.pos.addScaledVector(lat,-spd*T0);
     const near=()=>{if(!e.hits)return null;let m=1e9,o=null;for(const c of e.hits.caps){const x=c.b1.clone().sub(c.a1),u=Math.max(0,Math.min(1,H.pos.clone().sub(c.a1).dot(x)/x.lengthSq())),d=c.a1.clone().addScaledVector(x,u).distanceTo(H.pos)-c.r;if(d<m){m=d;o=c.name||c.part+(c.i??"")}}const f=new T.Vector3(),u=new T.Vector3(),w=H.pos.clone().sub(b.pos).multiplyScalar(1/b.L);e.rig.headFrame(f,u);return [o,Math.round(m),'przód/góra/bok',+w.dot(f).toFixed(2),+w.dot(u).toFixed(2),+w.dot(f.cross(u)).toFixed(2)]};
     let A=null,old=H.pos.clone(),t=0,mark=null,act=false,done=false,hits=0,minG=1e9,passes=0,maw=0,pw=[],inside=false,gapHit=null,types=[],where=null,salvo=null;
     for(let i=0;i<9*hz;i++){
      if(spd)H.pos.addScaledVector(lat,spd*dt);if(mark===null&&e.fx.mark.visible)mark=t;G.keys.KeyY=how==='unik'&&mark!==null&&t-mark>=.45&&t-mark<.57;
      const hp=S.hp,inv=H.inv,st0=b.state,vis=b.g.visible;tick(1,hz);t+=dt;const st=b.state;
      const hit=S.hp<hp-.5;if(hit){hits++;types.push(st0+':'+Math.round(hp-S.hp));if(S.hp<40)S.hp=100}
      // „trwa atak”: szarża, wypad z zasadzki, uderzenie ogona; reszta stanów to ciało w ruchu
      const strike=['lunge','burst','lash'].includes(st)||['lunge','burst','lash'].includes(st0);
      let gp=1e9,nr=1e9;if(b.g.visible)for(let j=0;j<20;j++)nr=Math.min(nr,e.rig.joint(j).distanceTo(H.pos));
      if(nr>b.L*1.2+H.pos.distanceTo(old))A=null;else if(vis&&A){const B=mesh(b);
       if(st0!=='ambush'){const n=Math.min(96,Math.max(1,Math.ceil(Math.max(old.distanceTo(H.pos),...B.J.map((q,i)=>q.distanceTo(A.J[i])))/12)));for(let q=1;q<=n;q++)gp=Math.min(gp,gap(A,B,q/n,old.clone().lerp(H.pos,q/n)))}
       A=B}else A=mesh(b);
      if(strike){act=true;if(gp<minG&&gp<0)where=[st0,+b.t.toFixed(2),e.skin.uHide.value.toArray().map(x=>+x.toFixed(2)),e.attack&&[e.attack.on,e.attack.hit],near()];minG=Math.min(minG,gp)}else if(gp<=-25&&inv<=0&&!inside&&!hit){inside=true;st0==='well'?maw++:passes++;pw.push([st0+'>'+st,+b.t.toFixed(2),Math.round(gp),near()])}if(gp>10)inside=false;
      if(hit)gapHit=gp;old.copy(H.pos);
      // salwa: pomiar trwa do chwili, gdy wszystkie jej pociski zgasły albo minęły gracza; następny atak (także kolejna salwa) to już inny pomiar
      if(name==='volley'){salvo??=e.balls.length?[...e.balls]:null;if(salvo&&salvo.every(q=>!e.balls.includes(q)||q.v.dot(H.pos.clone().sub(q.o.position))<0))break;continue}
      if(t>1&&(st==='circle'||st==='recover'&&b.t>.6)&&!e.balls.length&&!(name==='dive'&&!act))break}
     // wir wciąga gracza między szczęki i dopiero wtedy zadaje 20: pobyt w paszczy to nie przenikanie, o ile kończy się trafieniem
     if(!hits)passes+=maw;G.keys.KeyY=false;return {hits,types,minG:+minG.toFixed(1),passes,gapHit:gapHit===null?null:+gapHit.toFixed(1),melee:act,where,pw}},[ph,name,how,hz,k]);
    if(!r.skip)rows.push({ph,name,how,hz,k,...r});if(process.env.POSTEP)console.error(ph,name,how,hz,k,JSON.stringify(r))}
   // taran: gracz wlatuje w bok krążącego cielska; ciało ma być przeszkodą, nie obrazem
   if(RAM)for(const hz of HZ)for(let k=0;k<N;k++){const r=await g.p.evaluate(([ph,hz,k])=>{const {H,S,THREE:T}=G,dt=1/hz;if(!F.boss)F.leviathan.qaFight(ph);const b=F.boss,e=b.encounter;window.hm??=H.pos.clone();H.inv=1e9;S.hp=100;H.pos.copy(hm);H.gv.set(0,0,0);H.spd=0;S.hover=true;
     for(let i=0;i<40*hz&&!(b.state==='circle'&&b.t<.2&&!e.balls.length);i++){tick(1,hz);H.inv=1e9}
     const n=[6,11,15][k%3],spd=[500,900,1500][k%3],dir=H.pos.clone().sub(e.rig.joint(n,new T.Vector3())).normalize();H.pos.copy(e.rig.joint(n,new T.Vector3())).addScaledVector(dir,420);H.inv=0;
     let A=null,old=H.pos.clone(),deep=0,hits=0,types=[],through=0;for(let i=0;i<hz*.9&&['circle','tele','volley','well','tail'].includes(b.state);i++){const j=e.rig.joint(n,new T.Vector3()),v=j.clone().sub(H.pos);if(v.dot(dir)>0)break;if(!through)H.pos.addScaledVector(v.normalize(),spd*dt);
      const hp=S.hp,st=b.state;tick(1,hz);if(S.hp<hp-.5){hits++;types.push('ciało/'+st+':'+Math.round(hp-S.hp))}const B=mesh(b);if(A)for(let q=1;q<=4;q++)deep=Math.min(deep,gap(A,B,q/4,old.clone().lerp(H.pos,q/4)));A=B;old.copy(H.pos);if(deep<-60)through=1}
     return {hits,types,minG:+deep.toFixed(1),passes:deep<-60?1:0,melee:false}},[ph,hz,k]);rows.push({ph,name:'circle',how:'taran',hz,k,...r})}
   errs.push(...g.errors)}finally{await g.close()}}
 const melee=r=>r.melee&&['tele','dive','tail'].includes(r.name),sum=f=>rows.filter(f).length;
 console.log('atak      gracz        Hz    prób  trafień  kontakt bez trafienia  trafienie bez kontaktu  >1 trafienie  przenikanie poza atakiem');
 for(const [ph,name] of [...PLAN,...(RAM?[[1,'circle'],[2,'circle'],[3,'circle']]:[])])for(const how of [...HOW,'taran'])for(const hz of HZ){const q=rows.filter(r=>r.ph===ph&&r.name===name&&r.how===how&&r.hz===hz);if(!q.length)continue;const c=f=>String(q.filter(f).length).padEnd(8);
  console.log((ph+' '+name).padEnd(10)+how.padEnd(13)+String(hz).padEnd(6)+c(()=>1)+c(r=>r.hits)+'   '+c(r=>melee(r)&&!r.hits&&r.minG<=-TOL)+'                '+c(r=>melee(r)&&r.hits&&r.minG>NEAR)+'               '+c(r=>r.hits>1)+'     '+c(r=>r.passes)+'  '+[...new Set(q.flatMap(r=>r.types))].join(' ')+'  luka '+q.map(r=>r.minG>1e8?'-':r.minG).join('/'))}
 // po uniku bok głowy i cielsko tylko odpychają: tam kryterium to brak głębokiego przenikania, nie trafienie
 const S={graze:sum(r=>melee(r)&&r.how==='unik'&&!r.hits&&r.minG<=-DEEP),ghost:sum(r=>melee(r)&&r.how!=='unik'&&!r.hits&&r.minG<=-TOL),phantom:sum(r=>melee(r)&&r.hits&&r.minG>NEAR),multi:sum(r=>r.hits>1&&melee(r)&&r.name!=='tele'),pass:sum(r=>r.passes),melee:sum(melee),all:rows.length};
 console.log('RAZEM',JSON.stringify(S));
 for(const r of rows)if(r.passes||melee(r)&&r.hits&&r.minG>NEAR)console.log('do sprawdzenia',JSON.stringify(r));
 if(!soft){ok(S.ghost===0,'widoczny kontakt w oknie ataku zawsze trafia (chybień '+S.ghost+'/'+S.melee+')');ok(S.graze===0,'po uniku ciało odpycha, nie przenika (> 25 j. w głąb: '+S.graze+')');ok(S.phantom===0,'żadnego trafienia bez widocznego kontaktu ('+S.phantom+')');ok(S.pass===0,'ciało nie przenika przez bohatera poza atakiem ('+S.pass+'/'+S.all+')');ok(S.multi===0,'jeden atak = najwyżej jedno trafienie ('+S.multi+')');
    ok(rows.filter(r=>r.how==='stoi').every(r=>r.hits),'stojący gracz trafiony zawsze ('+sum(r=>r.how==='stoi'&&r.hits)+'/'+sum(r=>r.how==='stoi')+')');
  const du=rows.filter(r=>r.how==='unik'&&r.name!=='well'&&!(r.ph===3&&r.name==='tele'));ok(du.every(r=>!r.hits),'unik Y ratuje ('+du.filter(r=>!r.hits).length+'/'+du.length+')')}
 ok(!errs.length,'brak błędów strony '+errs.slice(0,2));end()})().catch(e=>{console.error('FAIL',e);process.exit(1)});
