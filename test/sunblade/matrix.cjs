// MERIDIAN SUNBLADE. Macierz walki: kazda kombinacja x kontekst (ziemia / lot) x ruch (stoi / idzie / zmiana kierunku) x 30/60/120 Hz.
// Sprawdza: wlasciwy ruch, dokladna liczbe trafien, brak trafien po zakonczeniu (podwojne naliczanie), zgodnosc chwili trafienia
// z klatka kontaktu w motion/duel.js, przenikanie ostrza przez tulow i glowe, postawe po walce (opuszczona garda, nie pionowo przy twarzy).
// node test/sunblade/matrix.cjs http://127.0.0.1:4173/ [hz,hz..] [--quick]
'use strict';
const {launch,errors,chromium}=require('./lib.cjs');
const hzList=(process.argv[3]&&!process.argv[3].startsWith('--')?process.argv[3]:'30,60,120').split(',').map(Number);
const quick=process.argv.includes('--quick'),only=(process.argv.find(a=>a.startsWith('--only='))||'').slice(7).split(':').filter(Boolean),verbose=process.argv.includes('--v');
const COMBOS=['Dawn','Zenith','Crown','West','East','Fall','Nova','Arc'];
const CTX=['ground','flight'],MOTION=['still','walk','turn'];
(async()=>{
const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--no-proxy-server','--enable-unsafe-swiftshader']});
const rows=[],fails=[];
try{
 const p=await launch(browser);
 await p.evaluate(()=>{
  const {S,H,keys,THREE:T}=G,{step}=meridianProbe;
  const all=[];G.heroModel.traverse(o=>{if(o.isBone)all.push(o)});
  const bones=new Proxy({},{get:(_,n)=>all.find(o=>o.name.endsWith(n))});
  const wp=n=>bones[n].getWorldPosition(new T.Vector3());
  const seg=(p,a,b)=>{const ab=b.clone().sub(a),t=Math.max(0,Math.min(1,p.clone().sub(a).dot(ab)/ab.lengthSq()));return p.distanceTo(a.clone().addScaledVector(ab,t))};
  window.setup=(ctx,hz)=>{
   S.hp=100;S.over=false;H.inv=9;keys.KeyW=keys.KeyA=keys.KeyS=keys.KeyD=false;S.aim=false;S.lmb=false;F.duel.cancel();
   F.W.wpn=0;F.W.cd=0;S.hover=true;
   if(ctx==='ground'){meridianProbe.land(hz)}
   else{F.landed=null;H.pos.set(-18000,26000,-63000);H.spd=0;H.gv.set(0,0,0);step(60,hz)}
   F.W.wpn=0;F.W.cd=0;
  };
  window.runCombo=(combo,ctx,motion,hz)=>{
   const W=F.W,mv=window.__moves,t0=W.hits||0,prevNova=W.sunNova||0,prevSalvo=W.sunSalvo||0;
   const log={starts:[],hits:[],moves:[],minTorso:1e9,minHead:1e9,maxPostVertical:0,postTipHead:1e9,frames:0};
   let t=0,startT=null,bladeSeen=0,pend=false;
   const press=(aim=false)=>{S.aim=aim;S.lmbDown=S.lmb=true},release=()=>{S.lmb=false;S.lmbUp=true},tap=(aim=false)=>{press(aim);release()};
   const sw=wp('LeftArm').distanceTo(wp('RightArm'));
   let phase='attack';
   const sample=()=>{
    t+=1/hz;log.frames++;S.hp=100;H.inv=9; // test mechaniki ciosow: bohater nie ginie od moba na ziemi (obrazenia testuje sunblade/targets)
    const np=!!(W.pq&&W.pq.some(q=>q.duel));if(np&&!pend)log.starts.push([W.sunMove,+t.toFixed(4)]);pend=np;
    const h=W.hits||0;while(log.hits.length<h-t0)log.hits.push(+t.toFixed(4));
    if(W.sunMove&&log.moves.at(-1)?.[0]!==W.sunMove){log.moves.push([W.sunMove,+t.toFixed(4)])}
    const bl=F.blade();if(!bl||!bl.visible||bl.scale.x<.01)return;
    bladeSeen++;
    bl.updateWorldMatrix(true,true);
    const box=new T.Box3();bl.traverse(o=>{if(o.isMesh&&o.geometry&&!o.isSprite){o.geometry.boundingBox||o.geometry.computeBoundingBox();box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))}});
    const base=wp('RightHand'),c=box.getCenter(new T.Vector3()),far=[];
    for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])far.push(new T.Vector3(x,y,z));
    far.sort((a,b)=>b.distanceTo(base)-a.distanceTo(base));const tip=far[0];
    const hips=wp('Hips'),neck=wp('Neck'),head=wp('Head'),headC=head.clone().addScaledVector(head.clone().sub(neck),.5),up=neck.clone().sub(hips).normalize();
    const rT=.4*sw,rH=.42*sw,L=tip.distanceTo(base);
    for(let i=2;i<=10;i++){const q=base.clone().lerp(tip,i/10);
     log.minTorso=Math.min(log.minTorso,seg(q,hips,neck)-rT);
     log.minHead=Math.min(log.minHead,q.distanceTo(headC)-rH)}
    if(phase==='post'){
     const ang=Math.acos(Math.max(-1,Math.min(1,tip.clone().sub(base).normalize().dot(up))))*180/Math.PI;
     const d=tip.distanceTo(headC)/sw;
     if(ang<30&&d<2.5)log.maxPostVertical=Math.max(log.maxPostVertical,30-ang);
     log.postTipHead=Math.min(log.postTipHead,d)}
   };
   const wait=s=>{const n=Math.round(s*hz);for(let i=0;i<n;i++){step(1,hz);sample()}};
   const setMove=(stage)=>{ // stage 0 przed 1. ciosem, 1 przed 2., 2 przed finisherem
    keys.KeyW=keys.KeyS=false;
    if(motion==='walk'){if(combo==='Crown')keys.KeyS=true;else keys.KeyW=true}
    if(motion==='turn'){const f=stage%2===0;if(combo==='Crown'){keys.KeyS=f;keys.KeyW=!f}else{keys.KeyW=f}}
   };
   S.aim=false;wait(1.7);setMove(0);
   let expect=1,expMove=combo;
   const fin=()=>{keys.KeyA=combo==='West'||(motion==='turn'&&combo==='East'&&false);keys.KeyD=combo==='East';keys.KeyW=combo==='Fall'||(motion==='walk'&&combo!=='Crown')||(motion==='turn'&&combo==='Fall')};
   if(combo==='Dawn'){tap();wait(1.0)}
   else if(combo==='Zenith'){tap();wait(.39);setMove(1);tap();wait(1.1);expect=2}
   else{
    tap();wait(.39);setMove(1);tap();wait(.5);setMove(2);expect=3;
    if(combo==='Crown'){tap();wait(1.2);expect=3}
    else if(combo==='Nova'){press();wait(.96);release();wait(.9);expect=2}
    else if(combo==='Arc'){S.aim=true;tap(true);wait(1.0);S.aim=false;expect=2}
    else{
     if(motion==='turn'&&(combo==='West'||combo==='East')){keys.KeyA=combo==='East';keys.KeyD=combo==='West';wait(.05);keys.KeyA=combo==='West';keys.KeyD=combo==='East'}
     else{keys.KeyA=combo==='West';keys.KeyD=combo==='East'}
     if(combo==='Fall')keys.KeyW=true;
     tap();wait(.9);keys.KeyA=keys.KeyD=false}
   }
   keys.KeyW=keys.KeyS=keys.KeyA=keys.KeyD=false;S.aim=false;
   const atEnd=W.hits-t0;
   phase='post';wait(2.6);
   const afterWait=W.hits-t0;
   const res={combo,ctx,motion,hz,hits:atEnd,expect,extra:afterWait-atEnd,move:W.sunMove,stage:F.duel.stage,held:F.duel.held,owner:F.duel.owner,minTorso:+(log.minTorso/sw).toFixed(3),minHead:+(log.minHead/sw).toFixed(3),postVertical:+log.maxPostVertical.toFixed(1),postTipHead:+log.postTipHead.toFixed(2),bladeFrames:bladeSeen,hitT:log.hits,starts:log.starts};
   res.diag={talk:!!F.talk,trip:!!F.life?.trip,swim:!!F.swim,jc:!!F.jcOn,over:!!S.over,cd:+W.cd.toFixed(2),wpn:W.wpn,pause:!!window.__PAUSE,landed:F.landed?.n,aim:S.aim,lmb:S.lmb,hp:G.H.hp,wpnLock:W.lock};res.nova=(W.sunNova||0)-prevNova;res.salvo=(W.sunSalvo||0)-prevSalvo;res.moves=log.moves.map(m=>m[0]).join('>');
   return res;
  };
 });
 // chwila kontaktu z motion/duel.js (hit z tablicy moves) do porownania z rzeczywistym trafieniem
 const hitTimes=await p.evaluate(async()=>{const d=await import('./motion/duel.js');window.__moves=d.moves;return Object.fromEntries(Object.entries(d.moves).map(([k,v])=>[k,v[1]]))});
 for(const hz of hzList)for(const ctx of CTX)for(const combo of COMBOS)for(const motion of (quick?['still','walk']:MOTION)){
  if(only.length&&!(only[0]===ctx&&(!only[1]||only[1]===combo)&&(!only[2]||only[2]===motion)))continue;
  await p.evaluate(([c,h])=>setup(c,h),[ctx,hz]);
  const r=await p.evaluate(([c,x,m,h])=>runCombo(c,x,m,h),[combo,ctx,motion,hz]);
  const bad=[];
  const wantMove=r.combo==='Dawn'||r.combo==='Zenith'?r.combo:r.combo;
  if(r.hits!==r.expect)bad.push('hits '+r.hits+'/'+r.expect);
  if(r.extra)bad.push('trafienia po zakonczeniu '+r.extra);
  if(r.move!==wantMove)bad.push('ruch '+r.move+' != '+wantMove);
  if(r.stage||r.held||r.owner)bad.push('stan duelu nie wrocil '+[r.stage,r.held,r.owner]);
  if(r.combo==='Nova'&&r.nova!==1)bad.push('nova '+r.nova);
  if(r.combo==='Arc'&&r.salvo!==1)bad.push('salwa '+r.salvo);
  { // synchronizacja: czas od startu animacji ciosu do trafienia = chwila kontaktu z motion/duel.js (+-1,5 klatki)
   const strikes=r.starts.filter(([m])=>m!=='Nova'&&m!=='Arc'&&m!=='Focus');
   if(strikes.length!==r.hitT.length)bad.push('liczba startow '+strikes.length+' != trafien '+r.hitT.length);
   else strikes.forEach(([m,t0],i)=>{const d=r.hitT[i]-t0,want=hitTimes[m];if(Math.abs(d-want)>1.5/hz+.012)bad.push('trafienie '+m+' po '+d.toFixed(3)+' s zamiast '+want)})
  }
  if(r.minTorso<-.12)bad.push('ostrze w tulowiu '+r.minTorso);
  if(r.minHead<-.05)bad.push('ostrze w glowie '+r.minHead);
  if(r.postVertical>0)bad.push('pionowo przy twarzy '+r.postVertical+' st.');
  if(verbose||bad.length)console.log(JSON.stringify(r));rows.push(r);if(bad.length)fails.push(`${hz}Hz ${ctx} ${combo} ${motion}: ${bad.join('; ')}`);
 }
 if(errors.length)fails.push('bledy strony: '+errors.slice(0,3).join(' | '));
 require('fs').writeFileSync(process.env.MATRIX_OUT||'matrix.json',JSON.stringify({hitTimes,rows},null,1));
 console.log('przebiegi',rows.length,'niepowodzenia',fails.length);
 for(const f of fails)console.log('FAIL',f);
 if(fails.length)process.exitCode=1;else console.log('PASS');
}finally{await browser.close()}
})();
