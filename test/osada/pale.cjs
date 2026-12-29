'use strict';
/* OSADA NA PALACH (motion/osada-nemea.js). node test/osada/pale.cjs http://127.0.0.1:4173/   (zmienne jak w test/README.md)
   1. partie osady pochodzą z Blendera, wystrój jest scalony, nic nie przekracza pojemności; chaty stoją tam, gdzie wcześniej (te same koła zderzeń)
   2. wejście po schodach bramy, przejście mostem nad traktem na drugą wieżę i zejście; pod mostem bohater stoi na ziemi, a mieszkańcy nie wskakują na deski
   3. most przez rzekę: sucho i bez nurtu, obok mostu brodzenie jak dawniej
   4. trakt od bramy do studni bez przeszkód; zapis i odczyt na pomoście; po odlocie pomosty znikają */
const {chromium}=require('playwright'),path=require('node:path');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');url.searchParams.set('test','1');let fail=0;
 const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:640,height:360}}),errors=[];p.setDefaultTimeout(600000);
  p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text().slice(0,300))});
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>r.fulfill({path:path.join(process.env.MERIDIAN_THREE,r.request().url().split('@0.160.0/')[1].split('?')[0]),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}}));
  await p.addInitScript(()=>{window.__NORAF=true;window.__MUSOFF=true});
  await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await p.evaluate(()=>__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free'&&F.cast?.ready&&F.mkProp);
  await p.evaluate(()=>{const {THREE:T,H,S}=G,V=(...a)=>new T.Vector3(...a);window.V=V;window.N=F.planets.find(b=>b.n==='NEMEA');
   window.fr=(n=1,dt=1/60)=>{for(let i=0;i<n;i++){S.hp=100;H.inv=1e9;__M.update(dt);G.scene.updateMatrixWorld()}};
   window.kier=(x,z)=>V(x,N.R*1.013,z).transformDirection(F.life.zone.frame);window.lok=()=>H.pos.clone().applyMatrix4(F.life.zone.frame.clone().invert());
   window.stan=(x,z,dy=1)=>{const d=kier(x,z);F.landed=N;F.gy=undefined;F.lb=1;H.pos.copy(N.ctr).addScaledVector(d,F.heightAt(N,d)+dy);H.gv.setScalar(0);H.spd=0;F.ja=F.jv=0;F.jcOn=false;F.swim=0;F.hd=V(0,1,0).projectOnPlane(d).normalize();G.S.hover=false};
   window.nadZiemia=()=>{const d=H.pos.clone().sub(N.ctr),L=d.length();return L-F.heightAt(N,d.divideScalar(L))};
   window.idz=(x,z,n,bieg=false)=>{const c=N.ctr.clone().addScaledVector(kier(x,z),N.R*1.013);let i=0;for(;i<n;i++){const q=lok();if(Math.hypot(q.x-x,q.z-z)<1.6)break;F.hd.copy(c).sub(H.pos).projectOnPlane(H.pos.clone().sub(N.ctr).normalize()).normalize();G.keys.KeyW=true;G.keys.ShiftLeft=bieg;fr(1);window.slad?.(i)}G.keys.KeyW=G.keys.ShiftLeft=false;return i};
   const d=N.sites[0].axis;F.landed=N;F.gy=undefined;F.lb=1;H.pos.copy(N.ctr).addScaledVector(d,F.heightAt(N,d)+1);H.gv.setScalar(0);H.spd=0;F.ja=F.jv=0;F.jcOn=false;F.swim=0;F.hd=V(0,1,0).projectOnPlane(d).normalize();G.S.hover=false;fr(60)});
  const a=await p.evaluate(()=>{const z=F.life.zone,g=z.groups,b=N,o={site:!!z.site,bez:[],over:[]};for(const k of ['house','villa1','villa2','roof0','roof1','roof2','lights','tower','paver','lamp','flame','lantern','chimney','wreck','scaffold','campfire','stool','crate','sack','plank','torch','roof9','blask'])if(!g[k]?.geometry.userData.osada)o.bez.push(k);for(const k in g)if(g[k].userData.over)o.over.push(k+' '+g[k].userData.over);o.roof9=g.roof9.geometry.index.count/3;o.obrys=g.roof9.geometry.userData.obrys.index.count/3;o.podest=!!b.podest;
   // koła chat: środek i promień wobec wzoru z habitat.js
   const inv=z.frame.clone().invert();o.chaty=z.vill.homes.map(h=>{let best=1e9;for(let i=0;i<b.col.length;i+=5){const q=V(b.col[i],b.col[i+1],b.col[i+2]).applyMatrix4(inv);if(Math.abs(b.col[i+3]-11.86*h.sc)<1e-6)best=Math.min(best,Math.hypot(q.x-h.x,q.z-h.z))}return best});return o});
  console.log('osada',JSON.stringify({...a,chaty:Math.max(...a.chaty)}));ok(a.site&&!a.bez.length&&!a.over.length&&a.podest,'wszystkie partie z Blendera, pojemności wystarczają '+a.bez+a.over);ok(a.chaty.length===10&&Math.max(...a.chaty)<.05,'10 chat w dawnych kołach zderzeń');ok(a.obrys<900,'kamera liczy '+a.obrys+' trójkątów obrysu zamiast '+a.roof9);
  const br=await p.evaluate(()=>{const o={};stan(19,157);fr(20);o.dol=+nadZiemia().toFixed(1);const lud=()=>Math.max(...F.life.zone.people.filter(q=>q.person&&!q.inside&&q.gy!==undefined).map(q=>{const d=kier(q.x,q.z);return Math.abs(q.gy-V().copy(d).multiplyScalar(N.R*(1+F.tH(N,d))).add(N.ctr).applyMatrix4(F.life.zone.frame.clone().invert()).y)}));
   o.kroki=idz(19,184,400);fr(20);o.wieza=+nadZiemia().toFixed(1);let lo=1e9;window.slad=()=>{lo=Math.min(lo,nadZiemia())};o.most=idz(-19,186,600);window.slad=null;fr(10);o.naMoscie=+lo.toFixed(1);o.druga=[+nadZiemia().toFixed(1),Math.round(lok().x)];o.ludzie=+lud().toFixed(2);
   idz(-19,158,500);fr(20);o.zejscie=+nadZiemia().toFixed(1);stan(0,186);fr(20);o.pod=+nadZiemia().toFixed(1);stan(8,186,18);fr(90);o.skok=+nadZiemia().toFixed(1);return o});
  console.log('brama',JSON.stringify(br));ok(br.dol<2&&br.wieza>10&&br.kroki<400,'po schodach na wieżę: '+br.wieza+' j. nad ziemią po '+br.kroki+' klatkach');ok(br.naMoscie>8.5&&br.druga[0]>10&&br.druga[1]<-14,'most nad traktem na drugą wieżę, najniżej '+br.naMoscie+' j.');ok(br.zejscie<2&&br.pod<2&&br.skok>8.5,'zejście na ziemię; pod mostem na gruncie, z góry ląduje na deskach ('+br.skok+' j.)');ok(br.ludzie<.6,'mieszkańcy zostają na ziemi (różnica '+br.ludzie+' j.)');
  const rz=await p.evaluate(()=>{const o={};const mid=-49+9*Math.sin((35+107)/240*11);stan(mid+17,35);fr(15);let lo=1e9,nurt=0;window.slad=()=>{const q=lok();if(Math.abs(q.x-mid)<7){lo=Math.min(lo,nadZiemia());if(F.life.zone.stream(G.H.pos))nurt++}};o.kroki=idz(mid-17,35,500);window.slad=null;o.nad=+lo.toFixed(2);o.nurt=nurt;stan(-49+9*Math.sin((60+107)/240*11),60);fr(5);o.obok=!!F.life.zone.stream(G.H.pos);return o});
  console.log('rzeka',JSON.stringify(rz));ok(rz.kroki<500&&rz.nad>1&&!rz.nurt&&rz.obok,'most: deski '+rz.nad+' j. nad dnem, bez brodzenia; obok nurt działa');
  const tr=await p.evaluate(()=>{const inv=F.life.zone.frame.clone().invert(),zle=[];for(let i=0;i<N.col.length;i+=5){const q=V(N.col[i],N.col[i+1],N.col[i+2]).applyMatrix4(inv);if(q.z>8&&q.z<215&&Math.abs(q.x)-N.col[i+3]<9.5&&Math.abs(q.y)<15&&!F.life.zone.people.some(o=>Math.hypot(o.x-q.x,o.z-q.z)<1))zle.push([Math.round(q.x),Math.round(q.z),+N.col[i+3].toFixed(1)])}stan(0,205);fr(10);const n=idz(0,12,1200,true);return {zle,n}});
  console.log('trakt',JSON.stringify(tr));ok(!tr.zle.length&&tr.n<1200,'trakt od bramy do studni wolny, bieg '+tr.n+' klatek');
  const zp=await p.evaluate(()=>{stan(-19,186,12);fr(40);const h0=nadZiemia(),q0=lok(),zapis=JSON.parse(JSON.stringify(F.capturePos()));stan(0,60);fr(10);F.restorePos(zapis);G.S.hover=false;fr(60);const h1=nadZiemia(),q1=lok();
   const L=F.planets.find(b=>b.n==='LODOWA');F.landed=null;G.S.hover=true;G.H.pos.copy(L.ctr).addScaledVector(V(0,0,1),L.R*1.5);fr(90);return {h0:+h0.toFixed(1),h1:+h1.toFixed(1),dx:+Math.hypot(q1.x-q0.x,q1.z-q0.z).toFixed(1),podest:!!N.podest}});
  console.log('zapis',JSON.stringify(zp));ok(zp.h0>10&&zp.h1>10&&zp.dx<4,'odczyt pozycji na pomoście: '+zp.h0+' → '+zp.h1+' j.');ok(!zp.podest,'po odlocie pomosty zwolnione');
  ok(!errors.length,'bez błędów strony '+errors.slice(0,2).join(' | '));
 }finally{await browser.close()}
 console.log(fail?'FAIL '+fail:'PASS');process.exit(fail?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
