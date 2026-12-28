'use strict';
/* Koszt klatki dawnego (?las=0) i nowego lasu, na przemian: dwie strony otwarte naraz, bloki po 60 klatek ABBA, 1920×1080.
   node tools/qa/las-koszt.cjs http://127.0.0.1:4173/ [planeta=ZIELONA] [rund=6]
   Postój w kilku miejscach: aktualizacja CPU, klatka z domkniętym GPU (odczyt piksela), czas GPU, wywołania, trójkąty. Bieg 40 j./s: najdłuższa klatka i liczba klatek > 50 ms. */
const {chromium}=require('playwright'),path=require('node:path');
const baza=process.argv[2]||'http://127.0.0.1:4173/',PL=process.argv[3]||'ZIELONA',RUND=+(process.argv[4]||6);
if(!['127.0.0.1','localhost'].includes(new URL(baza).hostname))throw Error('tylko lokalny serwer');
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,args:['--ignore-gpu-blocklist','--use-angle=d3d11']});
 try{const strony={};for(const w of ['dawny','nowy']){const url=new URL(baza);url.searchParams.set('test','1');if(w==='dawny')url.searchParams.set('las','0');
   const p=strony[w]=await (await b.newContext({viewport:{width:1920,height:1080}})).newPage();p.setDefaultTimeout(240000);p.on('pageerror',e=>console.error('pageerror',w,e.message));
   if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>r.fulfill({path:path.join(process.env.MERIDIAN_THREE,r.request().url().split('@0.160.0/')[1].split('?')[0]),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}}));
   await p.addInitScript(()=>{window.__NORAF=true;window.__MUSOFF=true});await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);await p.evaluate(()=>__M.startFree());
   await p.waitForFunction(()=>window.F?.W&&G.S.running&&F.cast?.ready&&F.mkProp&&F.vistaTree?.map);
   await p.evaluate(PL=>{const T=G.THREE,H=G.H,V=(...a)=>new T.Vector3(...a);window.V=V;window.N=F.planets.find(b=>b.n===PL&&!b.made);const gl=G.renderer.getContext(),px=new Uint8Array(4),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
    window.dokad=(d,x,z)=>{const e=V(0,1,0).cross(d).normalize(),s=e.clone().cross(d);return d.clone().addScaledVector(e,x/N.R).addScaledVector(s,z/N.R).normalize()};
    window.put=(d,alt)=>{H.pos.copy(N.ctr).addScaledVector(d,F.heightAt(N,d)+(alt||1));H.gv.setScalar(0);H.spd=0;F.gy=undefined;F.ja=F.jv=0;if(alt){F.landed=null;G.S.hover=true;H.q.setFromUnitVectors(V(0,0,1),V(0,1,0).projectOnPlane(d).normalize())}else{F.landed=N;F.lb=1;F.jcOn=false;F.swim=0;F.hd=V(0,1,0).projectOnPlane(d).normalize()}};
    window.klatka=(m,o)=>{G.S.hp=100;H.inv=1e9;const a=performance.now();__M.update(1/60);const c=performance.now();G.renderer.info.autoReset=false;G.renderer.info.reset();const q=ext&&m?gl.createQuery():null;if(q)gl.beginQuery(ext.TIME_ELAPSED_EXT,q);G.composer.render();if(q)gl.endQuery(ext.TIME_ELAPSED_EXT);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const e=performance.now();if(o){o.u.push(c-a);o.k.push(e-a);if(q)o.q.push(q);o.w=G.renderer.info.render.calls;o.t=G.renderer.info.render.triangles}return e-a};
    window.gpu=async o=>{await new Promise(r=>setTimeout(r,250));const g=[];for(const q of o.q)if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)&&!gl.getParameter(ext.GPU_DISJOINT_EXT))g.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);return g}},PL)}
  // te same miejsca w obu wersjach
  const M=await strony.nowy.evaluate(async()=>{const vd=await import(new URL('motion/verdure.js',document.baseURI).href),bz=await import(new URL('motion/biome-zielona.js',document.baseURI).href),lm=vd.landmarks(N,F.heightAt),tide=N.R*(1+N.sea),s=(N.sun||G.sunDir).clone().normalize(),best={};
   for(let i=0;i<9000;i++){const y=1-2*((i*.754877)%1),a=i*2.399963,q=Math.sqrt(1-y*y),n=V(q*Math.cos(a),y,q*Math.sin(a)),h=F.heightAt(N,n)-tide;if(n.dot(s)<.4||h<26||h>200)continue;const near=lm.near(n,420);for(const c of near)if(c.kind==='fall')best.wodospad??=[0,c.n];if(near.length)continue;const g=vd.clearing(N,n),w=bz.wiek(N,n),st=Math.abs(F.heightAt(N,dokad(n,70,0))-F.heightAt(N,dokad(n,-70,0)))*.012;for(const [k,v] of [['starodrzew',w-g-st],['gestwina',1-w-g-st],['polana',g-st]])if(!best[k]||v>best[k][0])best[k]=[v,n]}
   const o={};for(const k in best)o[k]=[best[k][1].toArray(),0];o['przelot 150 j.']=[o.starodrzew[0],150];return o});
  const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1],p95=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length*.95)],f=x=>x===undefined?'brak':x.toFixed(1);
  for(const [m,[d,alt]] of Object.entries(M)){const R={dawny:{u:[],k:[],g:[]},nowy:{u:[],k:[],g:[]}};
   for(const w of ['dawny','nowy'])await strony[w].evaluate(async([d,alt])=>{for(let i=0;i<180;i++){put(V(...d),alt);klatka();if(i%10===9)await new Promise(r=>setTimeout(r,0))}},[d,alt]);
   for(let r=0;r<RUND;r++)for(const w of r&1?['nowy','dawny']:['dawny','nowy']){const o=await strony[w].evaluate(async([d,alt])=>{const o={u:[],k:[],q:[]};for(let i=0;i<70;i++){put(V(...d),alt);klatka(i%3===0,i>=10?o:null)}const g=await gpu(o);return {u:o.u,k:o.k,g,w:o.w,t:o.t}},[d,alt]);for(const k of ['u','k','g'])R[w][k].push(...o[k]);R[w].w=o.w;R[w].t=o.t}
   for(const w of ['dawny','nowy']){const o=R[w];console.log(m.padEnd(15),w.padEnd(6),'CPU',f(med(o.u)),'/',f(p95(o.u)),'| klatka',f(med(o.k)),'/',f(p95(o.k)),'| GPU',f(med(o.g)),'/',f(p95(o.g)),'ms (mediana / p95) |',o.w,'wywołań |',(o.t/1e6).toFixed(2),'mln trójkątów')}}
  // bieg prosto przez las: przebudowa kafli i list w drodze
  const B={dawny:[],nowy:[]};for(let r=0;r<4;r++)for(const w of r&1?['nowy','dawny']:['dawny','nowy'])B[w].push(...await strony[w].evaluate(async([d,r])=>{const a=[],c=dokad(V(...d),0,r*500);put(c);for(let i=0;i<90;i++)klatka();for(let i=0;i<400;i++){put(dokad(c,i*.67,0));a.push(klatka());if(i%20===19)await new Promise(q=>setTimeout(q,0))}return a},[M.starodrzew[0],r]));
  for(const w of ['dawny','nowy'])console.log('bieg 40 j./s    ',w.padEnd(6),'klatka',f(med(B[w])),'/',f(p95(B[w])),'ms | najdłuższa',f(Math.max(...B[w])),'ms | > 50 ms:',B[w].filter(x=>x>50).length,'z',B[w].length);
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
