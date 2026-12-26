'use strict';
/* SOL INVICTUS: arkusze klatek walki mieczem w grze (stały krok 60 Hz, prawdziwe wejście gracza: LPM, PPM, klawisze).
   node tools/qa/miecz.cjs URL KATALOG [sceny] [--view side,front,game,back] [--every 3] [--from s] [--to s] [--cols 8] [--px 300x320] [--tag przed]
   Bez --every: 16 klatek równo na odcinku. Kamera boczna i przednia jadą za bohaterem, kierunek kadru zamrożony na początku ujęcia. */
const L=require('../../test/kinetic/lib.cjs'),fs=require('node:fs'),path=require('node:path');
const a=process.argv.slice(2),opt=(k,d)=>a.includes(k)?a[a.indexOf(k)+1]:d,out=a[1];if(!out)throw Error('Podaj katalog');fs.mkdirSync(out,{recursive:true});
const tap="S.lmbDown=S.lmb=true;S.lmb=false;S.lmbUp=true",press="S.lmbDown=S.lmb=true",rel="S.lmb=false;S.lmbUp=true",key=(c,t='keydown')=>`dispatchEvent(new KeyboardEvent('${t}',{code:'${c}'}))`;
// at: [czas, kod]; keys: trzymane klawisze; span: długość ujęcia
const SC={
 dawn:{span:1.2,at:[[0,tap]]},
 zenith:{span:1.2,pre:[[0,tap],[.5,tap]],lead:.5},
 crown:{span:1.3,pre:[[0,tap],[.5,tap],[1.05,tap]],lead:1.05},
 fall:{span:1.3,pre:[[0,tap],[.5,tap],[1.05,'keys.KeyW=true;'+tap],[1.1,'keys.KeyW=false']],lead:1.05},
 east:{span:1.3,pre:[[0,tap],[.5,tap],[1.05,'keys.KeyD=true;'+tap],[1.1,'keys.KeyD=false']],lead:1.05},
 west:{span:1.3,pre:[[0,tap],[.5,tap],[1.05,'keys.KeyA=true;'+tap],[1.1,'keys.KeyA=false']],lead:1.05},
 nova:{span:2.2,pre:[[0,tap],[.5,tap],[1.05,press],[2.1,rel]],lead:1.05},
 arc:{span:1.1,pre:[[0,tap],[.5,tap],[1.05,'S.aim=true;'+tap],[1.7,'S.aim=false']],lead:1.05},
 combo:{span:2.4,at:[[0,tap],[.5,tap],[1.05,tap]]},
 summon:{span:.6,at:[[0,tap]]},
 wybor:{span:1.9,pre:[[0,key('Digit2')],[.3,key('Digit1')]],lead:.3},
 odwolanie:{span:1.1,pre:[[0,tap]],lead:2.6},
 guard:{span:4.6,pre:[[0,tap]],lead:.4},
 idle:{span:2,pre:[[0,tap]],lead:1.1},
 walk:{span:1.4,keys:['KeyW','ControlLeft'],pre:[[0,tap]],lead:1},
 run:{span:1.1,keys:['KeyW'],pre:[[0,tap]],lead:1},
 slashrun:{span:1.1,keys:['KeyW'],warm:1,at:[[0,tap]]},
 slashback:{span:1.1,keys:['KeyS'],warm:1,at:[[0,tap]]},
 comborun:{span:2.4,keys:['KeyW'],warm:1,at:[[0,tap],[.5,tap],[1.05,tap]]},
 parry:{span:1.1,at:[[0,'F.style.reset();F.style.parry()']]},
 step:{span:1.2,at:[[0,'keys.KeyD=true;'+key('KeyX')],[.05,'keys.KeyD=false'],[.12,tap]]},
 ascend:{span:1.1,at:[[0,'F.style.ascend()']]},
 counter:{span:1.2,at:[[0,"F.W.sunVariant='Counter';F.duel.start('East')"]]},
 cancel:{span:1,at:[[0,tap],[.24,'F.duel.cancel()']]},
 air:{fly:true,span:1.2,at:[[0,tap]]},
 aircombo:{fly:true,span:2.4,at:[[0,tap],[.5,tap],[1.05,tap]]},
 airnova:{fly:true,span:2.2,pre:[[0,tap],[.5,tap],[1.05,press],[2.1,rel]],lead:1.05},
 airguard:{fly:true,span:2,pre:[[0,tap]],lead:1.2},
 jump:{span:1.3,at:[[0,'keys.Space=true'],[.05,'keys.Space=false'],[.35,tap]]},
 descent:{span:1.8,at:[[0,'F.style.descent()']]}
};
const names=(a[2]&&!a[2].startsWith('--')?a[2]:'dawn,zenith,crown').split(','),views=opt('--view','side,front,game').split(','),every=+opt('--every',0),tag=opt('--tag','');
const [W,H]=opt('--px','300x320').split('x').map(Number);
(async()=>{
 const g=await L.open(a[0],{w:W,h:H,render:true});
 try{
  await g.p.evaluate(async()=>{
   await F.solReady;const {THREE:T,H,S,camera:c}=G;
   K.shot=(view,z=1)=>{
    const m=G.heroModel;m.updateWorldMatrix(true,true);const up=G.up.clone();if(!K.frame)K.frame=new T.Vector3(0,0,1).transformDirection(m.matrixWorld);
    const fw=K.frame.clone().projectOnPlane(up).normalize(),lf=new T.Vector3().crossVectors(up,fw),air=!F.landed,tgt=H.pos.clone().addScaledVector(up,air?4.6:4.1);
    const save=[c.position.clone(),c.quaternion.clone(),c.fov],d=22/z,pos={side:[-1,0,.06],left:[1,0,.06],front:[0,1,.1],back:[0,-1,.12],q34:[-.75,.75,.18]}[view];
    if(pos){c.fov=32;c.position.copy(tgt).addScaledVector(lf,pos[0]*d).addScaledVector(fw,pos[1]*d).addScaledVector(up,pos[2]*d);c.up.copy(up);c.lookAt(tgt)}else c.fov=save[2]/1.7;
    const hid=[];if(view!=='game'){const keep=new Set([G.heroRoot,F.landed?.grp]);for(const o of G.scene.children)if(o.visible&&o.isGroup&&!keep.has(o)){o.visible=false;hid.push(o)}}
    c.updateProjectionMatrix();c.updateMatrixWorld(true);F.sky?.();G.composer.render();for(const o of hid)o.visible=true;
    const r=G.renderer.domElement.toDataURL('image/jpeg',.88);c.position.copy(save[0]);c.quaternion.copy(save[1]);c.fov=save[2];c.updateProjectionMatrix();c.updateMatrixWorld(true);return r}
  });
  for(const n of names){const sc=SC[n];if(!sc)throw Error('nieznana scena '+n);
   const r=await g.p.evaluate(([sc,views,every,from,to,fps,z])=>{
    const {THREE:T,H,S,keys}=G,run=s=>new Function('S','keys','F','G',s)(S,keys,F,G);
    K.frame=null;K.clearKeys();F.style?.reset();F.duel.cancel();S.clip=null;S.hp=100;
    if(sc.fly){F.landed=null;S.hover=true;H.pos.set(-18000,26000,-63000);H.spd=0;H.gv?.setScalar(0);K.step(60)}
    else K.land('PIASKOWA',[0,1,.2],[0,0,1]);
    F.W.wpn=0;F.W.cd=0;F.W.guard=0;H.inv=1e6;K.step(200);
    for(const k of sc.keys||[])keys[k]=true;if(sc.warm)K.step(Math.round(sc.warm*60));
    const ev=[...(sc.pre||sc.at||[])];let t=0,fr=0;const go=()=>{while(ev.length&&ev[0][0]<=t+1e-6)run(ev.shift()[1]);K.step(1);t=++fr/60};
    while(t<(sc.lead||0)-1e-6)go();
    const t0=t,F0=t0+(from??0),F1=t0+(to??sc.span),step=every?every/60:(F1-F0)/15,out=[];
    for(let q=F0;q<=F1+1e-6;q+=step){while(t<q-1e-6)go();const lab=(t-t0).toFixed(3)+' '+(S.clip?S.clip.n.replace('Sun_','')+' '+S.clip.t.toFixed(2):'-')+' b'+F.W.blade.toFixed(1);views.forEach((v,i)=>out.push({src:K.shot(v,z),t:i?'':lab}))}
    K.clearKeys();return out},[sc,views,every,opt('--from')?+opt('--from'):null,opt('--to')?+opt('--to'):null,60,+opt('--zoom',1)]);
   // wiersze po --cols kolumn, w wierszu po kolei widoki
   const cols=+opt('--cols',8),nf=r.length/views.length,fr=[];
   for(let s=0;s<nf;s+=cols)views.forEach((v,vi)=>{for(let i=s;i<s+cols;i++)fr.push(i<nf?r[i*views.length+vi]:r[r.length-1])});
   const f=path.join(out,n+(tag?'-'+tag:'')+'.jpg');L.save(f,await L.sheet(g.p,fr,cols,n+'  '+views.join(' / ')));console.log(f)}
  if(g.errors.length)throw Error(g.errors.join('\n'))
 }finally{await g.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
