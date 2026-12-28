// ŁAMANIE ŚWIATA (motion/breakage.js, motion/fracture.js): kierunek upadku, spoczynek na gruncie, bryły zamknięte, limity, sprzątanie.
// Prawdziwe planety, prawdziwe F.smash i prawdziwy cios miecza; bez rysowania. node test/walka/lamanie.cjs http://127.0.0.1:4173/
'use strict';
const {launch,errors,chromium}=require('../sunblade/lib.cjs');const fails=[];let n=0;
const ok=(name,c,d)=>{n++;console.log((c?'PASS ':'FAIL ')+name+'  '+JSON.stringify(d));if(!c)fails.push(name)};
(async()=>{const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--no-proxy-server','--enable-unsafe-swiftshader']});
try{const p=await launch(browser);
 await p.waitForFunction(()=>F.planets.filter(b=>b.propSrc&&b.pcol).length>=3,null,{timeout:90000});
 const L=await p.evaluate(async()=>{await F.solReady;const phys=await F.breakage.load();const {S,H,THREE:T}=G,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),br=F.breakage;
  window.L$={V,P:n=>F.planets.find(b=>b.n===n&&!b.made),hz:60,used:new Set(),
   prop(b,k,h0=60){const c=b.pcol,l=[];for(let i=0;i<c.length/5;i++){if(b.ci[i*3+2]!==k||!(c[i*5+3]>0))continue;l.push({i,p:V(c[i*5],c[i*5+1],c[i*5+2]),r:c[i*5+3],h:c[i*5+4]/.85})}l.sort((a,b)=>Math.abs(a.h-h0)-Math.abs(b.h-h0));return l[0]},
   stand(b,q,dist=9,side=0){const u=q.p.clone().sub(b.ctr).normalize(),t=V(.3,.5,.8).cross(u).normalize().applyAxisAngle(u,side),d=u.clone().multiplyScalar(b.R).addScaledVector(t,q.r+dist).normalize();
    H.pos.copy(b.ctr).addScaledVector(d,F.heightAt(b,d)+1.2);H.gv.set(0,0,0);H.spd=0;S.hover=false;S.over=false;S.hp=100;H.inv=999;const f=q.p.clone().sub(H.pos);f.addScaledVector(d,-f.dot(d)).normalize();H.q.setFromUnitVectors(V(0,0,1),f);(F.hd??=V()).copy(f);
    G.camera.position.copy(H.pos).addScaledVector(f,-30).addScaledVector(d,16);G.camera.lookAt(q.p);return {u,f}},
   run(s){meridianProbe.step(Math.round(s*L$.hz),L$.hz)},
   smash(q,dir,en,how,r=q.r+4){br.update(0);br.from(dir,en,how);return F.smash(q.p.clone().addScaledVector(q.p.clone().sub(L$.b.ctr).normalize(),q.h*.12),r,1)},
   up:(x)=>V(0,1,0).applyQuaternion(x.q)};return {phys}});
 ok('fizyka Rapier wczytana',L.phys,L);
 // bryły zamknięte: każda krawędź dokładnie dwa razy, objętość dodatnia, suma trójkątów zewnętrznych = oryginał
 let r=await p.evaluate(()=>{const {V}=L$,out={};for(const [w,k] of [['ZIELONA','boulder'],['PIASKOWA','pillar'],['LODOWA','crystal'],['ZIELONA','mushroom']]){const b=L$.P(w);L$.b=b;const q=L$.prop(b,k);L$.stand(b,q);F.breakage.reset();L$.smash(q,V(1,0,0),.5,'blade');const src=b.propSrc[k].geo,kit=F.breakage.kits.get(src.uuid);let open=0,vol=0,outer=0;
   for(const c of kit.cells){const P=c.geo.attributes.position,C=c.geo.attributes.color,E=new Map(),a=V(),d=V(),e=V();const key=i=>[P.getX(i),P.getY(i),P.getZ(i)].map(x=>Math.round(x*4096)).join();for(let i=0;i<P.count;i+=3){if(C.getX(i)===1)outer++;const K=[key(i),key(i+1),key(i+2)];for(let j=0;j<3;j++){const x=K[j],y=K[(j+1)%3];if(x===y)continue;const kk=x<y?x+'|'+y:y+'|'+x;E.set(kk,(E.get(kk)||0)+1)}a.fromBufferAttribute(P,i);d.fromBufferAttribute(P,i+1);e.fromBufferAttribute(P,i+2);vol+=a.dot(d.cross(e))/6}for(const v of E.values())if(v===1)open++}
   out[k]={bryl:kit.cells.length,otwarte:open,vol:+vol.toFixed(3),zewn:outer,org:src.index.count/3}}return out});
 ok('bryły są zamknięte i razem dają cały obiekt',Object.values(r).every(x=>x.bryl>=5&&x.otwarte===0&&x.vol>0&&x.zewn>x.org*.985),r);
 // drzewo: kierunek ciosu -> kierunek upadku, spoczynek na gruncie; 30/60/120 Hz
 for(const hz of [30,60,120]){r=await p.evaluate(hz=>{const {V}=L$,b=L$.P('ZIELONA'),br=F.breakage;L$.b=b;L$.hz=hz;br.reset();const o=[];
   for(const s of [0,2,4]){const q=L$.prop(b,'tree',55+s*4),{u,f}=L$.stand(b,q,30,s),res=F.res||0;const t0={...br.st};L$.smash(q,f,.5,'blade');const x=br.live.find(x=>x.kind==='tree'&&x.t===0),fiz=!!x.body,w0=x.axis.dot(V().crossVectors(u,f));L$.run(1);const mid=L$.up(x).dot(u);L$.run(8);
    const a=L$.up(x),tip=x.p.clone().addScaledVector(a,x.tip),d=tip.clone().sub(b.ctr),g=F.heightAt(b,d.clone().normalize());
    o.push({fiz,kier:+a.clone().addScaledVector(u,-a.dot(u)).normalize().dot(f).toFixed(2),pion:+a.dot(u).toFixed(2),mid:+mid.toFixed(2),czubek:+((d.length()-g)/q.h).toFixed(2),cialo:!!x.body,nagroda:(F.res||0)-res,h:Math.round(q.h),trafien:br.st.landed-t0.landed})}
   return o},hz);
  ok('['+hz+' Hz] drzewo pada w kierunku ciosu i leży na ziemi',r.every(x=>x.fiz&&x.kier>.8&&x.pion<.45&&x.mid>x.pion&&x.czubek>-.35&&x.czubek<.45&&!x.cialo&&x.trafien>0&&x.nagroda===1),r)}
 // prawdziwy cios mieczem w drzewo
 r=await p.evaluate(()=>{const b=L$.P('ZIELONA'),br=F.breakage;L$.b=b;L$.hz=60;br.reset();const q=L$.prop(b,'tree',48);const {f}=L$.stand(b,q,8);meridianProbe.step(40,60);L$.stand(b,q,8);meridianProbe.step(4,60);G.S.lmbDown=G.S.lmb=true;G.S.lmbUp=false;meridianProbe.step(1,60);G.S.lmb=false;G.S.lmbUp=true;const t=br.st.trees;L$.run(1.2);const x=br.live.find(x=>x.kind==='tree');return {landed:F.landed===b,nowe:br.st.trees-t,wys:x&&+(x.y*x.e.s.y).toFixed(1),how:x?.e.how,kier:x&&+x.e.d.dot(f).toFixed(2),pniak:br.stumps.length}});
 ok('cios mieczem ścina drzewo na wysokości klingi, zostaje pniak',r.nowe>=1&&r.how==='blade'&&r.wys<16&&r.kier>.7&&r.pniak>=1,r);
 // skała: odłamki lądują na gruncie i wychodzą z symulacji
 r=await p.evaluate(()=>{const b=L$.P('PIASKOWA'),br=F.breakage;L$.b=b;br.reset();const o=[];for(const [k,how] of [['boulder','blade'],['pillar','blast']]){const q=L$.prop(b,k,45);L$.stand(b,q,26);L$.smash(q,null,.8,how);const own=br.live.filter(x=>x.kind==='chunk'&&x.t===0);L$.run(9);const h=own.map(x=>{const d=x.p.clone().sub(b.ctr);return +(d.length()-F.heightAt(b,d.clone().normalize())).toFixed(1)});o.push({k,n:own.length,ciala:own.filter(x=>x.body).length,min:Math.min(...h),max:Math.max(...h),hq:Math.round(q.h),rozrzut:Math.round(Math.max(...own.map(x=>x.p.distanceTo(q.p))))})}return o});
 ok('odłamki leżą na gruncie, żadne ciało nie zostaje w fizyce',r.every(x=>x.n>=5&&x.ciala===0&&x.min>-4&&x.max<x.hq*.75),r);
 // masowe zniszczenie: limity i czas klatki
 r=await p.evaluate(()=>{const b=L$.P('ZIELONA'),br=F.breakage;L$.b=b;br.reset();const q=L$.prop(b,'tree',60);L$.stand(b,q,40);meridianProbe.step(20,60);let mb=0,ml=0,ms=[];const t0={...br.st};for(let i=0;i<240;i++){if(i%6===0&&i<120){br.from(null,1,'blast');F.smash(q.p.clone().addScaledVector(q.p.clone().sub(b.ctr).normalize(),4),120+i*3,200)}meridianProbe.step(1,60);mb=Math.max(mb,br.live.filter(x=>x.body).length);ml=Math.max(ml,br.live.length);ms.push(br.st.ms)}ms.sort((a,b)=>a-b);return {zlamane:br.st.trees+br.st.rocks-t0.trees-t0.rocks,ciala:mb,zywe:ml,limit:br.RULE.bodies,p95:+ms[228].toFixed(2),max:+ms[239].toFixed(2),pniaki:br.stumps.length}});
 ok('wybuch w gęstwinie: limity trzymają',r.zlamane>8&&r.ciala<=r.limit+16&&r.zywe<=200&&r.pniaki<=40&&r.p95<8,r);
 // droga uproszczona (daleko albo bez fizyki)
 r=await p.evaluate(()=>{const b=L$.P('ZIELONA'),br=F.breakage;L$.b=b;br.reset();const q=L$.prop(b,'tree',72),{u,f}=L$.stand(b,q,30);const s0=br.RULE.phys;br.RULE.phys=0;L$.smash(q,f,.5,'beam');const x=br.live.find(x=>x.kind==='tree');L$.run(9);br.RULE.phys=s0;const a=L$.up(x);return {uproszczone:br.st.simple>0,kier:+a.clone().addScaledVector(u,-a.dot(u)).normalize().dot(f).toFixed(2),pion:+a.dot(u).toFixed(2),koniec:x.done}});
 ok('bez fizyki drzewo pada tak samo w kierunku ciosu',r.uproszczone&&r.kier>.95&&r.pion<.45&&r.koniec,r);
 // sprzątanie: reset oddaje wszystko
 r=await p.evaluate(()=>{const br=F.breakage;br.reset();let l=0;G.scene.traverse(o=>{if(/^(Kloda|Pniak|Konar|Odlamek)$/.test(o.name))l++});return {l,live:br.live.length,sites:br.sites.length,stumps:br.stumps.length}});
 ok('reset: nic nie zostaje na scenie',!r.l&&!r.live&&!r.sites&&!r.stumps,r);
}catch(e){ok('wyjątek '+e.message.slice(0,700),false,'')}finally{await browser.close()}
ok('0 błędów strony',!errors.length,errors.slice(0,3));console.log('WYNIK lamanie: '+(n-fails.length)+'/'+n+(fails.length?' FAIL':' PASS'));process.exit(fails.length?1:0)})();
