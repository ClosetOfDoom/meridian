'use strict';
/* KINETIC: arkusze klatek lokomocji bohatera (kamera gry, bok, przód; tempo 1x i 0.25x).
   node test/kinetic/audit.cjs URL KATALOG_WYJŚCIA [scenariusz,scenariusz...]
   Każdy arkusz: 3 rzędy (gra / bok / przód) x 8 kolumn. 1x: odstęp 1/8 s, 0.25x: odstęp 1/32 s (gęściej w tym samym ruchu). */
const L=require('./lib.cjs'),fs=require('node:fs'),path=require('node:path');
const out=process.argv[3];if(!out)throw Error('Podaj katalog wyjścia');fs.mkdirSync(out,{recursive:true});
const only=process.argv[4]?process.argv[4].split(','):null;
const W=+(process.env.KW||240),Hh=+(process.env.KH||200);
const {S,install}=require('./scenes.cjs');
(async()=>{
 const g=await L.open(process.argv[2],{w:W,h:Hh,render:true});
 try{
  await install(g.p);
  await g.p.evaluate(()=>{
   const {THREE:T,H,S,camera:c}=G;
   const fov=c.fov;
   K.shot=view=>{
    const m=G.heroModel;m.updateWorldMatrix(true,true);
    // kierunek kadru zamrożony na początku nagrania (K.frame), żeby skręty były widoczne
    const up=G.up.clone();if(!K.frame)K.frame=new T.Vector3(0,0,1).transformDirection(m.matrixWorld);
    const fw=K.frame.clone().projectOnPlane(up).normalize(),rt=new T.Vector3().crossVectors(up,fw);
    const air=!F.landed,tgt=H.pos.clone().addScaledVector(up,air?0:3.6);
    const save=[c.position.clone(),c.quaternion.clone(),c.fov];
    if(view==='side'){c.fov=40;c.position.copy(tgt).addScaledVector(rt,air?22:16).addScaledVector(up,1);c.up.copy(up);c.lookAt(tgt)}
    else if(view==='front'){c.fov=40;c.position.copy(tgt).addScaledVector(fw,air?22:16).addScaledVector(up,air?4:2);c.up.copy(up);c.lookAt(tgt)}
    else c.fov=save[2]/2; // kamera gry, zoom 2x (ta sama pozycja i kierunek)
    // widoki boczny/przedni: "studio" = bez grup (ludzie, zwierzęta, statki, trawa strefy), teren planety i bohater zostają
    const hid=[];if(view!=='game'){const keep=new Set([G.heroRoot,F.landed?.grp]);for(const o of G.scene.children)if(o.visible&&o.isGroup&&!keep.has(o)){o.visible=false;hid.push(o)}}
    c.updateProjectionMatrix();c.updateMatrixWorld(true);F.sky?.();G.composer.render();for(const o of hid)o.visible=true;
    const d=G.renderer.domElement.toDataURL('image/jpeg',.82);
    c.position.copy(save[0]);c.quaternion.copy(save[1]);c.fov=save[2];c.updateProjectionMatrix();c.updateMatrixWorld(true);return d};
  });
  for(const [name,sc] of Object.entries(S)){
   if(only&&!only.includes(name))continue;
   for(const tempo of [1,.25]){
    const frames=await g.p.evaluate(([sc,tempo])=>{
     const {H}=G;
     K.frame=null;K.begin(sc);
     const span=(sc.span||1)*tempo,n=8,out=[];
     for(let i=0;i<n;i++){
      const tt=i*span/(n-1);
      while(K.t<tt-1e-6)K.tick(60);
      K.fire();
      const lab=K.t.toFixed(2)+'s v'+(F.landed?(F.stepInfo?.v||0).toFixed(0):H.spd.toFixed(0));
      out.push({src:K.shot('game'),t:lab},{src:K.shot('side'),t:''},{src:K.shot('front'),t:''});
     }
     K.clearKeys();K.each=null;
     // rzędy: gra / bok / przód
     const rows=[[],[],[]];out.forEach((f,i)=>rows[i%3].push(f));return rows.flat();
    },[sc,tempo]);
    const img=await L.sheet(g.p,frames,8,name+' '+tempo+'x  (rzedy: kamera gry / bok / przod)');
    const file=path.join(out,name+'-'+(tempo===1?'1x':'025x')+'.jpg');L.save(file,img);console.log(file);
   }
  }
  if(g.errors.length)throw Error(g.errors.join('\n'));
 }finally{await g.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
