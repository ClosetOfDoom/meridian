'use strict';
// PANTHEON: brak NaN/Inf w buforze HDR sceny (przed bloomem). NaN choćby w kilku pikselach bloom rozlewa w czarną plamę
// na pół kadru (QA 15-leviathan-spawn, klatka 2). Kamera w osi każdej planety (|dot(E,D)|=1 w środku tarczy) i pod kątem.
// Wymaga GPU (D3D11/ANGLE): SwiftShader liczy pow(<0,y) inaczej niż sterownik. node test/pantheon/nan.cjs <url>
const {open}=require('./lib.cjs');
(async()=>{const {browser,p,errors}=await open(process.argv[2],{w:1280,h:720,gpu:true});let fail=0;
 try{
  const r=await p.evaluate(()=>{const R=G.renderer,cam=G.camera,rt=G.composer.renderTarget1.clone(),W=rt.width,H=rt.height,buf=new Uint16Array(W*H*4);
   const scan=()=>{cam.updateMatrixWorld(true);R.setRenderTarget(rt);R.render(G.scene,cam);R.readRenderTargetPixels(rt,0,0,W,H,buf);R.setRenderTarget(null);
    let bad=0;for(let i=0;i<buf.length;i++)if(((buf[i]>>10)&31)===31)bad++;return bad};
   const keep=cam.position.clone(),kq=cam.quaternion.clone(),out=[];let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
   // jak w QA 15: planeta ~3.5 R od kamery, poza środkiem kadru; drgania kamery o ułamki jednostki (tak różniły się przebiegi QA)
   let shots=0;
   for(const b of F.planets){if(!b.atmM||!b.ctr)continue;const Rr=b.atmM.geometry.parameters.radius/1.155;
    for(let k=0;k<4;k++){const d=cam.position.clone().set(rnd()-.5,rnd()-.5,rnd()-.5).normalize();
     for(let j=0;j<12;j++){cam.position.copy(d).multiplyScalar(Rr*3.57).add(b.ctr).add(cam.position.clone().set(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(2));
      // środek tarczy dokładnie w środku piksela: tam |dot(E,D)| zaokrągla się powyżej 1
      cam.lookAt(b.ctr);cam.setViewOffset(W,H,j%2?.5:-.5,.5,W,H);
      const n=scan();shots++;if(n)out.push({n:b.n,k,j,bad:n});}}}
   cam.clearViewOffset();cam.position.copy(keep);cam.quaternion.copy(kq);
   return {planets:F.planets.length,bad:out,type:rt.texture.type,shots}});
  console.log('planety',r.planets,'ujęcia',r.shots,'typ celu',r.type);
  if(r.bad.length){fail++;console.log('FAIL piksele NaN/Inf:',JSON.stringify(r.bad))}else console.log('PASS brak NaN/Inf w HDR (planety z odległości 3.57 R, drgania kamery)');
  if(errors.length){fail++;console.log('FAIL błędy strony',errors.slice(0,3))}
 }finally{await browser.close()}
 process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
