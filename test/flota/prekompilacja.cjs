'use strict';
/* Prekompilacja shaderów (motion/warmup.js) a zwalnianie materiałów: obiekt sceny zwolniony zaraz po zleceniu kompilacji
   (jak myśliwiec wracający do okrętu-matki) nie może rzucić wyjątku ani zatrzymać gotowości. node prekompilacja.cjs URL
   Strona ładowana bez lib.open: obiekt trzeba podstawić, zanim ruszy prekompilacja. */
const {chromium}=require('playwright'),path=require('node:path');
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{
 const u=new URL(process.argv[2]||'http://127.0.0.1:4173/');u.searchParams.set('test','1');
 const b=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const p=await(await b.newContext({viewport:{width:640,height:360}})).newPage(),errors=[];p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.stack||e.message));
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>r.fulfill({path:path.join(process.env.MERIDIAN_THREE,r.request().url().split('@0.160.0/')[1].split('?')[0]),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}}));
  await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true});
  await p.goto(u.href,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&window.G);
  await p.evaluate(()=>{
   const T=G.THREE,r=G.renderer,g=new T.Group();g.name='Ulotne';window.__hit=0;const mats=[];
   for(let i=0;i<24;i++){let body='float x=vUv.x;';for(let k=0;k<200;k++)body+=`x=sin(x*${(1.1+i*.013+k*.007).toFixed(4)}+cos(x+${k}.0));`;
    const m=new T.ShaderMaterial({vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position,1.);}',fragmentShader:`varying vec2 vUv;void main(){${body}gl_FragColor=vec4(x);}`});mats.push(m);g.add(new T.Mesh(new T.PlaneGeometry(1,1),m))}
   G.scene.add(g);
   for(const k of ['compile','compileAsync']){const f=r[k];r[k]=function(o,...a){const v=f.call(r,o,...a);if(o===g&&!window.__hit){window.__hit=1;for(const m of mats)m.dispose();G.scene.remove(g)}return v}}
   __M.startFree()});
  await p.waitForFunction(()=>window.__hit,null,{timeout:60000});
  const ready=await p.waitForFunction(()=>window.F?.warm?.ready,null,{timeout:45000}).then(()=>true,()=>false);
  const st=await p.evaluate(()=>({...F.warm}));
  ok('obiekt zwolniony w trakcie kompilacji',await p.evaluate(()=>window.__hit===1));
  ok('prekompilacja kończy się gotowością',ready,{objects:st.objects,compiled:Math.round(st.compiled),ready:st.ready&&Math.round(st.ready),programs:[st.programs0,st.programs1]});
  ok('bez błędów prekompilacji',st.errors===0,st.errors);
  ok('0 pageerror',errors.length===0,errors.slice(0,1).map(e=>e.slice(0,300)));
 }finally{await b.close()}
 const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad||out.length<4?1:0)})().catch(e=>{console.error('FAIL',e);process.exit(1)});
