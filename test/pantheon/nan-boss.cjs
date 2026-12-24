'use strict';
// PANTHEON: brak NaN/Inf w buforze HDR podczas walki z Lewiatanem (jeden taki piksel bloom rozlewa w czarną klatkę).
// Skanuje bufor sceny kamerą gry i kamerą boczną co 0,1 s w każdym ataku wszystkich faz oraz w śmierci; przy błędzie wskazuje obiekt.
// Wymaga GPU (jak nan.cjs). node test/pantheon/nan-boss.cjs <url>
const {open}=require('./lib.cjs');
(async()=>{let fail=0;const r={bad:[],shots:0,type:0},errs=[];
 for(const plan of [[1,'tele','volley'],[2,'well','tele'],[3,'dive','nova','fall']]){
  const {browser,p,errors}=await open(process.argv[2],{w:960,h:540,gpu:true});
 try{
  const q=await p.evaluate(plan=>{
   const {H,S,THREE:T,renderer:R,camera:cam,scene}=G,rt=G.composer.renderTarget1.clone(),W=rt.width,h=rt.height,buf=new Uint16Array(W*h*4),side=new T.PerspectiveCamera(36,W/h,1,4e5);
   const scan=c=>{c.updateMatrixWorld(true);R.setRenderTarget(rt);R.render(scene,c);R.readRenderTargetPixels(rt,0,0,W,h,buf);R.setRenderTarget(null);let n=0;for(let i=0;i<buf.length;i++)if(((buf[i]>>10)&31)===31)n++;return n};
   const who=c=>{const l=[];scene.traverseVisible(o=>{if(o.isMesh||o.isPoints||o.isLine||o.isSprite)l.push(o)});const out=[];
    for(const o of l){const v=o.visible,m=o.layers.mask;o.layers.mask=0;if(!scan(c))out.push((o.name||o.type)+'/'+(o.material?.type||'')+'/'+(o.geometry?.type||''));o.layers.mask=m;o.visible=v}return out};
   const bad=[];let shots=0;
   H.inv=1e9;S.hp=100;const e=F.leviathan.qaFight(plan[0]),b=F.boss;if(!b)throw Error('brak bossa '+plan[0]);
   for(const st of plan.slice(1)){
    const O=e.source.ctr.clone(),out=H.pos.clone().sub(O).normalize(),sd=new T.Vector3().crossVectors(new T.Vector3(0,1,0),out).normalize();
    const step=()=>{H.inv=1e9;S.hp=100;tick(1,60)};
    if(st==='fall'){for(let i=0;i<60&&b.hp>0;i++)F.shotHit(b.pos.clone(),2)}
    else for(let i=0;i<1800&&b.state!==st;i++){if(b.state==='circle')e.force(st);step()}
    for(let i=0;i<48&&F.boss;i++){
     const mid=e.rig&&b.g.visible?e.rig.joint(9).clone():O.clone();side.position.copy(mid).addScaledVector(sd,-3000);side.position.y+=900;side.lookAt(mid);
     for(const [n,c] of [['gra',cam],['bok',side]]){const k=scan(c);shots++;if(k)bad.push({st,s:b.state,t:+b.t.toFixed(2),n,k,kto:bad.length<4?who(c):0})}
     for(let j=0;j<6;j++)step()}
   }
   return {bad,shots,type:rt.texture.type}},plan);r.bad.push(...q.bad);r.shots+=q.shots;r.type=q.type;errs.push(...errors);
 }finally{await browser.close()}}
  console.log('ujęcia',r.shots,'typ celu',r.type);
  if(r.bad.length){fail++;console.log('FAIL piksele NaN/Inf:',r.bad.length,JSON.stringify(r.bad.slice(0,12)))}else console.log('PASS brak NaN/Inf w HDR podczas walki');
  if(errs.length){fail++;console.log('FAIL błędy strony',errs.slice(0,3))}
 process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
