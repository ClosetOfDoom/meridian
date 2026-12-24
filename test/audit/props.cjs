'use strict';
// Rekwizyty planet (drzewa, kryształy, grzyby, głazy, filary) w sektorach z frustum cullingiem i odcinaniem za horyzontem.
// Dla każdej kamery: obraz z odcinaniem == obraz z wszystkimi sektorami rysowanymi bez cullingu (piksel w piksel),
// przy wyraźnie mniejszej liczbie trójkątów (próg 60% liczony na pełnych siatkach, ?proplod=0, i osobno obraz bez zmian z LOD rekwizytów,
// motion/prop-lod.js, gdzie całość musi być tańsza niż pełne siatki po odcięciu); F.smash i kolizje (b.ci/b.col) dalej trafiają w instancje.
const {chromium}=require('playwright');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
 let fail=0;const bad=m=>{fail++;console.log('FAIL '+m)};
 try{
  let full=0;for(const lod of ['0','1']){
  const p=await browser.newPage({viewport:{width:640,height:360}});p.setDefaultTimeout(1800000);
  const ev=(f,a)=>p.evaluate(f,a);
  await p.addInitScript(()=>{window.__NORAF=true});
  url.searchParams.set('proplod',lod);await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
  await p.waitForFunction(()=>F.props&&(!F.cast||F.cast.ready));
  const st=await ev(()=>F.planets.filter(b=>b.ci).map(b=>({n:b.n,chunks:b.grp.children.filter(o=>o.userData.hz).length,inst:b.ci.length/3,col:b.col.length/5,occ:Math.round(b.occR),R:b.R})));
  for(const s of st){console.log(`${s.n}: ${s.chunks} sektorów, ${s.inst} instancji, kolizje ${s.col}, kula zasłaniająca ${s.occ} (R ${s.R})`);
   if(s.inst!==s.col)bad(s.n+': b.ci i b.col mają różną liczbę wpisów');if(s.chunks<20)bad(s.n+': za mało sektorów')}
  // kamery: powierzchnia, niski lot, wysoki lot, orbita; patrzymy w stronę horyzontu (najtrudniejszy przypadek) i w dół na planetę
  const cams=[];
  for(const s of st)for(const alt of [3,40,400,2500,.25,1.1])for(const look of ['horyzont','planeta'])for(const k of [0,1])cams.push({n:s.n,alt,look,k});
  console.log(lod==='0'?'— pełne siatki (?proplod=0)':'— z LOD rekwizytów');let sumA=0,sumB=0,worst=0;
  for(const c of cams){
   const r=await ev(c=>{const {THREE:T,camera,renderer,scene}=G,b=F.planets.find(x=>x.n===c.n);
    const ch=b.grp.children.filter(o=>o.userData.hz);const z=ch[(c.k*7+3)%ch.length].userData.hz;const n=new T.Vector3(z.x,z.y,z.z).normalize();
    const g=F.heightAt(b,n),alt=c.alt<2?c.alt*b.R:c.alt;camera.position.copy(b.ctr).addScaledVector(n,g+alt);
    const t=new T.Vector3().crossVectors(n,Math.abs(n.y)<.9?new T.Vector3(0,1,0):new T.Vector3(1,0,0)).normalize();
    if(c.look==='horyzont'){const dip=Math.acos(Math.min(1,b.R/(g+alt)))*.9;camera.up.copy(n);camera.lookAt(camera.position.clone().addScaledVector(t,Math.cos(dip)).addScaledVector(n,-Math.sin(dip)))}
    else{camera.up.copy(t);camera.lookAt(camera.position.clone().addScaledVector(n,-1).addScaledVector(t,.35))}
    camera.updateMatrixWorld();for(const pl of F.planets)pl.grp.visible=pl===b;
    F.sky();for(const pl of F.planets)pl.grp.visible=pl===b;
    const info=renderer.info;const W=renderer.domElement.width,H=renderer.domElement.height;
    const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d',{willReadFrequently:true});
    const shot=()=>{info.reset();renderer.render(scene,camera);const tri=info.render.triangles;x.clearRect(0,0,W,H);x.drawImage(renderer.domElement,0,0);return {tri,d:x.getImageData(0,0,W,H).data}};
    info.autoReset=false;
    const vis0=ch.filter(o=>o.visible).length;const A=shot();
    const saved=ch.map(o=>[o.visible,o.frustumCulled]);for(const o of ch){o.visible=true;o.frustumCulled=false}const B=shot();
    ch.forEach((o,i)=>{o.visible=saved[i][0];o.frustumCulled=saved[i][1]});info.autoReset=true;
    let diff=0;for(let i=0;i<A.d.length;i+=4){if(Math.abs(A.d[i]-B.d[i])>6||Math.abs(A.d[i+1]-B.d[i+1])>6||Math.abs(A.d[i+2]-B.d[i+2])>6)diff++}
    return {vis0,all:ch.length,triA:A.tri,triB:B.tri,diff,px:A.d.length/4}},c);
   sumA+=r.triA;sumB+=r.triB;worst=Math.max(worst,r.diff);
   const lbl=`${c.n} ${c.alt<2?c.alt+'R':c.alt+'j'} ${c.look}#${c.k}`;
   console.log(`${lbl.padEnd(30)} sektory ${String(r.vis0).padStart(3)}/${r.all} (horyzont), trójkąty ${Math.round(r.triA/1000)}k zamiast ${Math.round(r.triB/1000)}k, różne piksele ${r.diff}`);
   if(r.diff>0)bad(lbl+': odcinanie zmienia obraz ('+r.diff+' px)');
  }
  console.log(`razem trójkąty ${Math.round(sumA/1e6)}M zamiast ${Math.round(sumB/1e6)}M (${Math.round(100*sumA/sumB)}%)`);
  if(lod==='0'){full=sumA;if(sumA>sumB*.6)bad('odcinanie oszczędza za mało')}else if(sumA>full)bad('z LOD rysuje się więcej trójkątów niż bez ('+Math.round(sumA/1e6)+'M > '+Math.round(full/1e6)+'M)');
  // niszczenie: F.smash trafia w instancję sektora i zeruje jej macierz oraz kolizję
  const sm=await ev(()=>{const {THREE:T}=G,b=F.planets.find(x=>x.n==='ZIELONA');const q=17;const im=b.ci[q*3],ix=b.ci[q*3+1];
   const pos=new T.Vector3(b.col[q*5],b.col[q*5+1],b.col[q*5+2]);const r0=F.res||0;const n=F.smash(pos,5,1);const m=new T.Matrix4();im.getMatrixAt(ix,m);
   return {n,zero:m.elements.slice(0,15).every(v=>v===0),col:b.col[q*5+3],dr:(F.res||0)-r0,inHz:!!im.userData.hz}});
  console.log('smash:',JSON.stringify(sm));
  if(sm.n!==1||!sm.zero||sm.col!==0||sm.dr<1||!sm.inHz)bad('F.smash nie trafia w instancję sektora');
  await p.close();
  }
 }finally{await browser.close()}
 console.log(fail?`FAIL (${fail})`:'PASS');process.exitCode=fail?1:0;
})().catch(e=>{console.error(e);process.exitCode=1});
