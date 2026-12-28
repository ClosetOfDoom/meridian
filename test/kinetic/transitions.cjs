'use strict';
/* KINETIC: ciągłość pozy bohatera w przejściach przy 30/60/120 Hz.
   node test/kinetic/transitions.cjs URL [--report] [--json plik] [--only a,b]
   Pomiar na każdej kości tułowia, rąk i nóg (obrót lokalny) oraz na orientacji modelu w świecie:
   - rate: największa prędkość kątowa kości (°/s),
   - pop:  największe odejście od ekstrapolacji ruchu z dwóch poprzednich klatek (°); przeskok pozy o X° daje pop≈X przy każdym Hz,
     szybki, ale ciągły ruch daje przy 120 Hz mały pop,
   - hip:  największy przeskok bioder względem korzenia (heroRoot) (cm modelu, ta sama ekstrapolacja),
   - bent: największe zgięcie kręgosłupa Hips->Spine2 (°), under: najgłębsze zejście kostki pod teren (cm),
   - foot: udział klatek, w których co najmniej jedna stopa stoi (blokada foot-ik) w stanie spoczynku na końcu sceny,
   - ctrl: opóźnienie sterowania (s) od wejścia do 50% prędkości docelowej (sceny ze startem ruchu); próg 8 j./s, w chodzie
     (pełna prędkość 8,5 j./s) 4,25 j./s = pole half w limitach. */
const L=require('./lib.cjs'),{S,install}=require('./scenes.cjs'),fs=require('node:fs');
const args=process.argv.slice(3),opt=k=>args.includes(k)?args[args.indexOf(k)+1]:null,report=args.includes('--report');
const names=(opt('--only')||'idle,idlewalk,idlerun,runsprint,sprintstop,stop,turn90,turn180,sprint180,jump,combatstrafe,aimflip,retreatslash,lateralslash,slashdodge,fightrun,swaprun,flyslash,hovershield,landsprint,takeoff,landsoft,landhard,landrun,waterexit,weapon,slashrun,slashcancel,dashside,dashback,airdodge').split(',');
const LIM=require('./transitions-limits.json');
(async()=>{
 const g=await L.open(process.argv[2]),rows=[];
 try{
  await install(g.p);
  await g.p.evaluate(()=>{
   // Goły grunt: bez drzew i skał w kolizjach planety (świat ma ich setki i przybywa, a bohater ocierający się o skałę naprawdę zmienia kierunek
   // ruchu, więc skręt tułowia nie byłby wtedy przeskokiem animacji). Zderzenia sprawdzają test/kamera/kolizje.cjs i test/wild/*.
   for(const n of ['PIASKOWA','ZIELONA'])Object.defineProperty(K.planet(n),'col',{configurable:true,get:()=>[],set(){}});
   const {THREE:T,H,S}=G,B=K.B,skip=/Hand|Finger|Thumb|Middle|Index|Ring|Pinky|ToeBase|Toe_End/;
   const list=Object.entries(B).filter(([n])=>!skip.test(n));
   const deg=r=>r*180/Math.PI,q=new T.Quaternion(),d=new T.Quaternion(),v=new T.Vector3(),w=new T.Vector3();
   K.measure=(sc,hz,half=8)=>{
    K.begin(sc,hz);
    const prev=list.map(([n,b])=>b.quaternion.clone()),del=list.map(()=>new T.Quaternion()),hist=[[],[]];let seen=0,mq=null,md=new T.Quaternion();
    const o={rate:0,rateB:'',pop:0,popB:'',popT:0,mpop:0,mpopT:0,hip:0,hipT:0,bent:0,under:99,nan:false,foot:0},N=Math.round((sc.span||1)*hz);let tail=0,stand=0,ctrl=null;const v0=F.stepInfo?.v||0;
    let h0=null,h1=null;
    for(let i=0;i<N;i++){
     K.tick(hz);G.heroRoot.updateMatrixWorld(true);const b=F.landed;
     list.forEach(([n,bone],k)=>{
      if(!Number.isFinite(bone.quaternion.x+bone.quaternion.w+bone.position.x))o.nan=true;
      // przyrost w układzie kości: q = prev * step
      d.copy(prev[k]).invert().multiply(bone.quaternion);const a=deg(2*Math.acos(Math.min(1,Math.abs(d.w)))),r=a*hz;
      if(r>o.rate){o.rate=r;o.rateB=n}
      if(seen>0){q.copy(prev[k]).multiply(del[k]);const e=deg(q.angleTo(bone.quaternion));if(e>o.pop){o.pop=e;o.popB=n;o.popT=K.t}}
      del[k].copy(d);prev[k].copy(bone.quaternion)});
     // orientacja modelu w świecie (skręt twarzy, pochylenie, start/lądowanie)
     const m=G.heroModel.getWorldQuaternion(new T.Quaternion());if(mq){d.copy(mq).invert().multiply(m);if(seen>0){q.copy(mq).multiply(md);const e=deg(q.angleTo(m));if(e>o.mpop){o.mpop=e;o.mpopT=K.t}}md.copy(d);mq.copy(m)}else mq=m;
     B.Hips.getWorldPosition(v).sub(G.heroRoot.position).divideScalar(4.6*(S.grow||1));
     if(h0&&h1){const e=w.copy(h1).multiplyScalar(2).sub(h0).distanceTo(v)*100;if(e>o.hip){o.hip=e;o.hipT=K.t}}
     h0=h1;h1=v.clone();
     const qa=B.Hips.getWorldQuaternion(new T.Quaternion()),qb=B.Spine2.getWorldQuaternion(new T.Quaternion());o.bent=Math.max(o.bent,deg(qa.angleTo(qb)));
     if(b&&!F.swim&&!(F.ja>0))for(const s of ['Left','Right'])o.under=Math.min(o.under,K.cm(K.alt(b,B[s+'Foot'].getWorldPosition(v))));
     if(b&&!F.swim&&F.lb>=1&&K.t>(sc.span||1)-.35){tail++;if(__MS.ik.locks.some(x=>x>.9))stand++}
     if(ctrl===null&&Math.abs((F.stepInfo?.v||0)-v0)>half)ctrl=K.t;
     seen++;
    }
    K.clearKeys();S.aim=false;K.each=null;
    o.foot=tail?+(stand/tail).toFixed(2):null;o.ctrl=ctrl===null?null:+ctrl.toFixed(3);
    for(const k of ['rate','pop','popT','mpop','mpopT','hip','hipT','bent','under'])o[k]=+o[k].toFixed(k.endsWith('T')?3:1);
    return o};
  });
  for(const n of names)for(const hz of [30,60,120]){
   const r={n,hz,...await g.p.evaluate(([sc,hz,half])=>K.measure(sc,hz,half),[S[n],hz,LIM[n]?.half])};rows.push(r);
   console.log(`${n.padEnd(13)}${String(hz).padStart(4)}  pop ${String(r.pop).padStart(5)} ${r.popB.padEnd(13)}@${r.popT}  model ${String(r.mpop).padStart(5)}@${r.mpopT}  hip ${r.hip}@${r.hipT}  rate ${r.rate.toFixed(0)} ${r.rateB}  bent ${r.bent}  under ${r.under}  foot ${r.foot}  ctrl ${r.ctrl}${r.nan?'  NaN':''}`);
  }
  if(opt('--json'))fs.writeFileSync(opt('--json'),JSON.stringify(rows,null,1));
  if(g.errors.length)throw Error(g.errors.join('\n'));
  if(!report){
   const bad=[];
   for(const r of rows){const l={...LIM.default,...LIM[r.n]};
    if(r.nan)bad.push([r.n,r.hz,'NaN']);
    for(const k of ['pop','mpop','hip'])if(r[k]>l[k][r.hz])bad.push([r.n,r.hz,k,r[k],'>',l[k][r.hz]]);
    if(r.under<l.under)bad.push([r.n,r.hz,'under',r.under]);
    if(r.foot!==null&&l.foot!==undefined&&r.foot<l.foot)bad.push([r.n,r.hz,'foot',r.foot]);
    if(l.ctrl!==undefined&&(r.ctrl===null||r.ctrl>l.ctrl))bad.push([r.n,r.hz,'ctrl',r.ctrl])}
   if(bad.length)throw Error('KINETIC transitions FAIL\n'+bad.map(b=>b.join(' ')).join('\n'));
   console.log('KINETIC transitions PASS',rows.length);
  }
 }finally{await g.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
