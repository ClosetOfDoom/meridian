'use strict';
/* „Gracz” do testów fabuły: gra bez ?test=1, sterowana jak przez człowieka – ruch myszy (mousemove przy przechwyconym wskaźniku),
   klawisze i przyciski myszy. Czas idzie przez __M.update (stały krok), bez teleportów i bez zmiany stanu fabuły.
   opt.rt: pętla gry chodzi sama w czasie rzeczywistym (nagrania); wtedy nie używaj B.step i funkcji, które na nim stoją.
   Jedyne ułatwienie: nietykalność bohatera (H.inv), gdy opt.inv !== false – testujemy fabułę, nie walkę. */
const path=require('node:path');const {chromium}=require('playwright');
exports.open=async function(url,opt={}){
 const u=new URL(url||'http://127.0.0.1:4173/'),render=!!opt.render;
 const browser=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,args:render?['--ignore-gpu-blocklist','--use-angle=d3d11',...(opt.args||[])]:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']});
 const errors=[],ctx=await browser.newContext({viewport:{width:opt.w||(render?1280:640),height:opt.h||(render?720:360)},storageState:opt.storage}),p=await ctx.newPage();p.setDefaultTimeout(120000);
 p.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message,'\n'+(e.stack||''))});
 p.on('console',m=>{if(m.type()==='error'&&!/404|403|accounts.google/.test(m.text())){errors.push(m.text());console.error('console',m.text().slice(0,250))}});
 if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
 await p.addInitScript(([render,seed,rt])=>{window.__NORAF=!rt;if(!render)window.__NOREN=true;window.__MUSOFF=true;
  let a=seed|0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  Object.defineProperty(document,'pointerLockElement',{get:()=>document.getElementById('c'),configurable:true})},[render,opt.rng||7,!!opt.rt]);
 if(!opt.storage)await p.addInitScript(seed=>{try{if(!sessionStorage.__init){localStorage.clear();for(const k in seed||{})localStorage.setItem(k,seed[k]);sessionStorage.__init=1}}catch(e){}},opt.seed||null);
 await p.goto(u.href,{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await p.evaluate(()=>window.__M.startFree());
 await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await p.waitForFunction(()=>F.cosmos?.protos?._ready&&F.shipSrc?.()&&F.fleet&&F.ships.length>0&&F.mkProp&&F.beings.every(b=>b.m)&&(!F.cast||F.cast.ready));
 await p.evaluate(inv=>{
  const {H,S,THREE:T}=G,V=(x,y,z)=>new T.Vector3(x,y,z),cv=document.getElementById('c'),B=window.B={t:0,hz:30,log:[]};
  /* cel = body jak w przeglądarce: na window faza przechwytywania nie wyprzedza zwykłych nasłuchów i cyfra z rozmowy zmieniała broń */
  B.down=c=>document.body.dispatchEvent(new KeyboardEvent('keydown',{code:c,bubbles:true}));B.up=c=>document.body.dispatchEvent(new KeyboardEvent('keyup',{code:c,bubbles:true}));
  B.key=c=>{B.down(c);B.up(c)};
  B.mouse=(dx,dy)=>{const e=new MouseEvent('mousemove',{clientX:innerWidth/2,clientY:innerHeight/2});Object.defineProperty(e,'movementX',{value:dx});Object.defineProperty(e,'movementY',{value:dy});dispatchEvent(e)};
  B.btn=(k,on)=>(on?cv:window).dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:k,bubbles:true}));
  B.step=(n=1)=>{for(let i=0;i<n;i++){if(inv)H.inv=1e9;__M.update(1/B.hz);B.t+=1/B.hz}};
  /* obrót myszą ku punktowi; zwraca kąt błędu */
  const q=new T.Quaternion(),d=V();
  B.turn=(to,k=.35)=>{d.copy(to).sub(H.pos);q.copy(H.q).invert();d.applyQuaternion(q);const yaw=Math.atan2(d.x,d.z),pit=-Math.atan2(d.y,Math.hypot(d.x,d.z)),s=.0021*(S.aim?.55:1),m=.12;
   B.mouse(-Math.max(-m,Math.min(m,yaw*k))/s,Math.max(-m,Math.min(m,pit*k))/s);return Math.hypot(yaw,pit)};
  /* tor omijający planety i czarne dziury (punkt pośredni na stycznej) */
  B.via=to=>{const o=H.pos,dir=to.clone().sub(o),L=dir.length();dir.divideScalar(L);let best=null,bt=1e18;
   for(const b of [...F.planets.filter(b=>!b.absT).map(b=>({c:b.ctr,R:b.R*1.28})),...F.bhs.map(h=>({c:h.ctr,R:h.Rs*9}))]){const w=b.c.clone().sub(o),t=w.dot(dir);if(t<0||t>L)continue;const c=o.clone().addScaledVector(dir,t),lat=c.distanceTo(b.c);if(lat<b.R&&to.distanceTo(b.c)>b.R&&t<bt){bt=t;const n=c.sub(b.c);if(n.length()<1)n.set(0,1,0);n.normalize();best=b.c.clone().addScaledVector(n,b.R*1.5)}}
   return best||to};
  B.hover=on=>{if(S.hover!==on)B.key('Space')};
  /* lot do punktu (funkcja -> Vector3): Shift w drodze, spacja = zawis na miejscu; zwraca {ok,t,d}; any = bez zatrzymania (cel w ruchu) */
  B.fly=(get,stop,max=240,any=false)=>{const t0=B.t;let sh=false,w=false,d=1e9;
   const keys=(a,b)=>{if(a!==sh)(a?B.down:B.up)('ShiftLeft');if(b!==w)(b?B.down:B.up)('KeyW');sh=a;w=b};
   const end=ok=>{keys(false,false);B.hover(true);return {ok,t:+(B.t-t0).toFixed(1),d:Math.round(H.pos.distanceTo(get()))}};
   if(F.landed)B.takeoff();B.hover(false);
   while(B.t-t0<max){const to=get();d=H.pos.distanceTo(to);const v=H.spd+H.gv.length();if(F.talk)return end('rozmowa');if(F.landed){keys(false,false);B.takeoff();B.hover(false);continue}
    if(d<stop&&any)return end(true);if(d<stop){B.hover(true);keys(false,false);B.turn(to);B.step();if(v<60)return end(true);continue}
    const err=B.turn(B.via(to)),brake=(d-stop*.6)<v*.8;keys(err<.25&&!brake,err<.12&&!brake&&d-stop>3500);
    B.hover(brake&&v>200||err>.3&&d<6000);B.step()}
   return end(false)};
  B.takeoff=()=>{B.key('KeyE');for(let i=0;i<200&&F.landed;i++)B.step();B.step(60)};
  B.aim=(get,n=20)=>{B.btn(2,true);for(let i=0;i<n;i++){B.turn(get(),.5);B.step()}};
  /* celownik to promień kamery, nie bohatera: człowiek prowadzi celownik na cel, więc bot też */
  B.shoot=(get,sec)=>{B.btn(2,true);B.btn(0,true);for(let i=0;i<sec*B.hz;i++){B.turn(get().clone().sub(G.camera.position).add(H.pos),.5);B.step()}B.btn(0,false);B.btn(2,false);B.step(2)};
  /* rozmowa: pełny tekst, wybór opcji po indeksie albo po fragmencie; zapis do dziennika */
  B.dlg=()=>{const el=document.getElementById('dlg');if(!el.classList.contains('on'))return null;B.key('Space');const box=el.querySelector('.box').getBoundingClientRect();
   return {who:F.talk?.d?.id,nm:el.querySelector('.nm').textContent,tx:el.querySelector('.tx').textContent,op:[...el.querySelectorAll('.op div')].map(x=>x.textContent.slice(1)),h:Math.round(box.height),fit:box.top>=0&&box.bottom<=innerHeight}};
  B.pick=w=>{const d=B.dlg();if(!d)return null;const i=typeof w==='number'?w:d.op.findIndex(o=>o.includes(w));B.log.push({t:Math.round(B.t),...d,pick:d.op[i]});if(i<0)throw Error('brak opcji „'+w+'” w: '+d.op.join(' | '));B.key('Digit'+(i+1));B.step(2);return B.dlg()};
  B.talk=picks=>{for(const w of picks)B.pick(w);return B.dlg()};
  B.goal=()=>{const g=[...document.body.children].find(d=>d.tagName==='DIV'&&d.style.top.startsWith('clamp(4px')&&d.style.zIndex==='20');return g&&g.style.display!=='none'?g.textContent:''};
  /* marsz po powierzchni do punktu */
  B.walk=(get,stop,max=60)=>{const t0=B.t;B.down('KeyW');while(B.t-t0<max){const to=get(),d=H.pos.distanceTo(to);if(d<stop||F.talk||!F.landed)break;B.turn(to,.3);B.step()}B.up('KeyW');B.step(5);return {d:Math.round(H.pos.distanceTo(get())),t:+(B.t-t0).toFixed(1)}};
  B.travel=(name,site)=>{for(let k=0;k<4&&F.landed?.n!==name;k++){for(let i=0;i<60&&F.life.trip;i++)B.step();B.key('KeyJ');for(let i=0;i<400&&(F.life.trip||!F.landed);i++)B.step();B.step(10)}
   for(let k=0;k<7&&F.landed&&F.life.zone?.site?.id!==site;k++){B.key('KeyK');B.step(2);for(let i=0;i<400&&(F.life.trip||!F.landed);i++)B.step();B.step(15)}
   return {n:F.landed?.n||null,site:F.life.zone?.site?.id??null}};
  B.chief=()=>F.life.zone.people[0].world;
  B.step(10);
 },opt.inv!==false);
 return {browser,ctx,p,errors,close:()=>browser.close()}};
