'use strict';
/* Zrzuty środowiska z kamery gracza (prawdziwa pętla gry z renderem): node tools/qa/green-shots.cjs URL KATALOG [filtr] [--q=a=b&c=d]
   Miejsca są stałe (kierunki na planecie), więc klatki PRZED i PO mają ten sam kadr. Zmienne jak w test/README.md. */
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const [,,base='http://127.0.0.1:4173/',out='shots',filter='']=process.argv;
const extra=(process.argv.find(a=>a.startsWith('--q='))||'').slice(4);
const only=filter&&!filter.startsWith('--')?new RegExp(filter):/./;
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const url=new URL(base);url.searchParams.set('test','1');url.searchParams.set('dev','1');for(const [k,v] of new URLSearchParams(extra))url.searchParams.set(k,v);
 const browser=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME,args:['--ignore-gpu-blocklist','--use-angle=d3d11','--enable-gpu']});
 try{
  const ctx=await browser.newContext({viewport:{width:1600,height:900}});
  if(process.env.MERIDIAN_THREE)await ctx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
  await ctx.addInitScript(()=>{window.__NORAF=true;window.__MUSOFF=true;try{localStorage.clear()}catch(e){}
   let a=7;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}});
  const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(240000);
  p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/shader|THREE/.test(m.text()))errors.push(m.text().slice(0,900))});
  await p.goto(url.href);await p.waitForFunction(()=>window.__DIR&&window.__M?.mixer&&window.__MS?.ok);
  await p.evaluate(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&F.planets?.length);
  await p.waitForFunction(()=>F.cosmos?.protos?._ready&&F.mkProp&&F.cast?.ready);
  await p.evaluate(()=>{
   __DIR.hud(false);const T=G.THREE,H=G.H,S=G.S;let now=performance.now();
   window.fr=(n=1)=>{for(let i=0;i<n;i++){now+=1000/30;__M.frame(now)}};
   const Z=F.planets.find(b=>b.n==='ZIELONA'),N=F.planets.find(b=>b.n==='NEMEA');
   const up=new T.Vector3();
   window.put=(b,d,hd)=>{const n=new T.Vector3(...d).normalize();for(const k in G.keys)G.keys[k]=false;
    F.landed=b;F.gy=undefined;F.lb=1;H.pos.copy(b.ctr).addScaledVector(n,F.heightAt(b,n)+1);H.gv.setScalar(0);H.spd=0;F.ja=F.jv=0;F.jcOn=false;F.swim=0;S.hp=100;S.aim=false;
    const t=new T.Vector3(...hd).projectOnPlane(n).normalize();G.ring.visible=false;S.hover=false;F.hd=t.clone();if(F.cp!==undefined)F.cp=0;fr(3);calm();F.hd.copy(t);fr(40);calm()};
   // wrogowie i manty zasłaniają kadr środowiska
   window.calm=()=>{const z=F.life.zone;if(!z)return;for(const o of [...z.people,...(z.sky?.actors||[])])if(o.hostile)o.hp=0};
   window.nem=(x,z,hx,hz,h)=>{const s=N.sites[0],st=s.axis;const R=N.R;
    const e=s.east.clone(),so=e.clone().cross(s.axis);
    const n=s.axis.clone().addScaledVector(e,x/R).addScaledVector(so,z/R).normalize();
    put(N,n.toArray(),e.multiplyScalar(hx).addScaledVector(so,hz).toArray());__DIR.hour(h);fr(30)};
   // kierunek o zadanym cosinusie do słońca i azymucie; najbliższy ląd / brzeg po spirali
   window.dirAt=(c,az)=>{const s=G.sunDir.clone().normalize(),a=new T.Vector3(0,1,0).cross(s).normalize(),b=s.clone().cross(a);return s.multiplyScalar(c).addScaledVector(a.multiplyScalar(Math.cos(az)).addScaledVector(b,Math.sin(az)),Math.sqrt(1-c*c)).normalize()};
   window.find=(d,ok)=>{const u=Math.abs(d.y)<.9?new T.Vector3(0,1,0):new T.Vector3(1,0,0),a=new T.Vector3().crossVectors(d,u).normalize(),bb=new T.Vector3().crossVectors(d,a);
    for(let i=0;i<9000;i++){const r=Math.sqrt(i)*.0016,th=i*2.39996,x=d.clone().addScaledVector(a,r*Math.cos(th)).addScaledVector(bb,r*Math.sin(th)).normalize();if(ok(x))return x}return d};
   window.alt=d=>(F.tH(Z,d,true)-Z.sea)*Z.R;
   window.land=d=>find(d,x=>alt(x)>45&&alt(x)<190);
   window.shore=d=>find(d,x=>alt(x)>4&&alt(x)<9);
   window.toSea=d=>{let best=null,m=1e9;const u=new T.Vector3(0,1,0).cross(d).normalize(),v=d.clone().cross(u);for(let i=0;i<24;i++){const a=i*Math.PI/12,t=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a)),h=alt(d.clone().addScaledVector(t,110/Z.R).normalize());if(h<m){m=h;best=t}}return best};
   window.sunward=(d,k=1)=>G.sunDir.clone().projectOnPlane(d).normalize().multiplyScalar(k);
   window.zput=(d,h)=>put(Z,d.toArray(),h.toArray());
  });
  // punkty orientacyjne (motion/verdure.js): najbliższy danego rodzaju od miejsca startu, kamera patrzy na niego z odległości D
  const LM=(kind,c,az,D,side=0)=>`(()=>{const d0=land(dirAt(${c},${az}));zput(d0,sunward(d0));const lm=F.life.zone.lm;if(!lm)return false;const Z=F.planets[0],T=G.THREE;
   const l=lm.near(d0,5000).filter(q=>q.kind==='${kind}').sort((a,b)=>a.n.distanceTo(d0)-b.n.distanceTo(d0))[0];if(!l)return false;
   const at=(x,z)=>new T.Vector3(x,Z.R,z).transformDirection(l.frame),t=l.kind==='fall'?at(-49,-125):l.n.clone(),h=l.kind==='fall'?at(${side}-49,-125+${D}):at(${D}*Math.sin(${side}),${D}*Math.cos(${side}));zput(h,t.sub(h));fr(70);calm();fr(4)})`;
  const V={
   'z-wodospad':LM('fall',.6,1,95,22),'z-strumien':LM('fall',.6,1,215,6),'z-wodospad-zachod':LM('fall',.12,4,88,24),
   'z-ruiny':LM('ruin',.7,1,46,.5),'z-ruiny-noc':LM('ruin',-.5,1,46,3),'z-olbrzym':LM('giant',.97,1,90,0),'z-olbrzym-rano':LM('giant',.2,2,80,2.4),
   'z-polana':()=>{const d0=land(dirAt(.65,1.6));zput(d0,sunward(d0));const z=F.life.zone;if(!z.clearing)return false;const d=find(d0,x=>alt(x)>45&&alt(x)<230&&z.clearing(x)>.97);zput(d,sunward(d))},
   'z-las-poludnie':()=>{const d=land(dirAt(.72,1));zput(d,sunward(d))},
   'z-las-poludnie-od':()=>{const d=land(dirAt(.72,1));zput(d,sunward(d,-1))},
   'z-las-ranek':()=>{const d=land(dirAt(.22,3.4));zput(d,sunward(d))},
   'z-las-zachod':()=>{const d=land(dirAt(.1,4));zput(d,sunward(d))},
   'z-las-noc':()=>{const d=land(dirAt(-.6,1));zput(d,sunward(d))},
   'z-brzeg':()=>{const d=shore(dirAt(.6,3));zput(d,toSea(d))},
   'z-brzeg-las':()=>{const d=shore(dirAt(.6,3));zput(d,toSea(d).negate())},
   'z-daleki':()=>{const d=land(dirAt(.5,5));let b=d,m=0;for(let i=0;i<900;i++){const x=d.clone().add(new G.THREE.Vector3(Math.sin(i*1.3),Math.cos(i*2.1),Math.sin(i*.7)).multiplyScalar(.09)).normalize();const h=alt(x);if(h>m){m=h;b=x}}zput(b,sunward(b,-1))},
   'z-lot':()=>{const d=land(dirAt(.55,2)),h=sunward(d,-1);F.landed=null;G.H.pos.copy(F.planets[0].ctr).addScaledVector(d,F.heightAt(F.planets[0],d)+150);G.S.hover=true;const T=G.THREE,f=h.clone().addScaledVector(d,-.22).normalize(),r=new T.Vector3().crossVectors(d,f).normalize();G.H.q.setFromRotationMatrix(new T.Matrix4().makeBasis(r,new T.Vector3().crossVectors(f,r),f));G.H.spd=0;fr(40)},
   'n-trakt-poludnie':()=>nem(0,150,0,-1,12),
   'n-plac-rano':()=>nem(14,60,-.3,-1,7.2),
   'n-plac-zachod':()=>nem(-20,24,.6,-1,17.6),
   'n-plac-noc':()=>nem(8,70,-.1,-1,23),
   'n-rzeka':()=>nem(-38,20,-.35,-1,11),
   'n-wodospad':()=>nem(-44,-62,-.1,-1,13),
   'n-dzungla':()=>nem(-52,262,.2,-1,14),
   'n-brzeg-lasu':()=>nem(96,150,-.7,-1,9.5),
   'n-daleki':()=>nem(170,-330,-.5,-1,15),
  };
  for(const [k,f] of Object.entries(V)){if(!only.test(k))continue;
   if(await p.evaluate('('+f+')()')===false){console.log(k,'brak w tej wersji');continue}
   await p.waitForTimeout(700); // prekompilacja strefy (zadania setTimeout)
   await p.evaluate(()=>fr(24));
   const info=await p.evaluate(()=>{const r=G.renderer.info;r.autoReset=false;r.reset();const t0=performance.now();G.composer.render();const ms=performance.now()-t0,o={calls:r.render.calls,tri:Math.round(r.render.triangles/1000)+'k',ms:+ms.toFixed(1),near:F.landed?.n,swim:F.swim};r.autoReset=true;return o});
   const j=await p.evaluate(()=>{G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',.9)});
   fs.writeFileSync(path.join(out,k+'.jpg'),Buffer.from(j.split(',')[1],'base64'));console.log(k,JSON.stringify(info))}
  if(errors.length){console.log('BŁĘDY',[...new Set(errors)].slice(0,6));process.exitCode=1}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
