'use strict';
/* Ciała Apepa i Fenrira z Blendera (motion/boss-forms.js) a zasady walki z game.js.
   node test/walka/bossy-ciala.cjs http://127.0.0.1:4173/
   1. promienie trafień zmierzone pociskiem (połowienie odległości): głowa Apepa 56, segmenty 26→7, Fenrir 64, z osłoną 108; HP i liczba segmentów
   2. Apep: obraz segmentu ma szerokość jego kuli trafień, na zgięciach nie ma szczelin, zniszczony segment znika, a sąsiednie zostają
   3. Fenrir: tułów, kark i głowa to jedna sylwetka przy każdym obrocie głowy; łańcuch idzie od okucia do żywej pieczęci, po rozbiciu znika
   4. trzy przebudzenia i śmierci niczego nie zostawiają w scenie ani w pamięci GPU; bez plików modeli wracają dawne bryły */
const {open}=require('../flota/lib.cjs');
let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++},z=(a,n=1)=>a.map(v=>+v.toFixed(n));
(async()=>{const s=await open(process.argv[2]),p=s.p;
 try{
  await p.goto(p.url());await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);await p.evaluate(()=>__M.startCamp());
  await p.waitForFunction(()=>__M.fen.model&&__M.apep.model&&G.S.running&&__M.apep.forma?.ready!==false&&__M.fen.forma?.ready!==false);
  await p.evaluate(()=>{const T=G.THREE,H=G.H,S=G.S,V=(x=0,y=0,q=0)=>new T.Vector3(x,y,q);window.V3=V;for(const o of G.A)o.alive=false;
   window.gdzieH=()=>V(0,900,0);window.spokojB=()=>{};window.kr=(n,dt=1/60)=>{for(let i=0;i<n;i++){S.hp=100;H.inv=9;H.pos.copy(gdzieH());H.gv?.setScalar(0);H.spd=0;H.cd=9;spokojB();__M.update(dt)}};
   const kula=new T.SphereGeometry(1),mk=new T.MeshBasicMaterial();window.R_POC=7;
   // czy nieruchomy pocisk w punkcie at trafia
   window.trafia=at=>{const m=new T.Mesh(kula,mk);m.position.copy(at);G.scene.add(m);const q={m,v:V(0,0,1e-3),life:3,r:R_POC,tgt:null};G.shots.push(q);kr(1,1e-6);const t=!G.shots.includes(q);if(!t){G.scene.remove(m);G.shots.splice(G.shots.indexOf(q),1)}return t};
   window.promien=(c,k,cofnij,max=200)=>{let a=0,b=max;for(let i=0;i<13;i++){const m=(a+b)/2;if(trafia(c().clone().addScaledVector(k,m+R_POC)))a=m;else b=m;cofnij()}return (a+b)/2};
   // sylwetka wybranych obiektów: maska n×n z aparatu bez perspektywy
   window.maska=(obj,oko,cel,up,pol,n=64)=>{const c=new T.OrthographicCamera(-pol,pol,pol,-pol,1,4000);c.position.copy(oko);c.up.copy(up);c.lookAt(cel);c.updateMatrixWorld(true);const sc=G.scene,zm=[],bg=sc.background,ma=sc.matrixWorldAutoUpdate;sc.updateMatrixWorld(true);sc.background=null;const chce=new Set();for(const o of obj)o.traverse(x=>chce.add(x));for(const o of obj)for(let x=o;x;x=x.parent)chce.add(x);sc.traverse(x=>{if(!chce.has(x)&&x.visible){x.visible=false;zm.push(x)}});
    const rt=new T.WebGLRenderTarget(n,n),r=G.renderer,cc=r.getClearColor(new T.Color()).clone(),al=r.getClearAlpha(),pr=r.getRenderTarget();r.setClearColor(0,0);r.setRenderTarget(rt);r.clear();r.render(sc,c);const px=new Uint8Array(n*n*4);r.readRenderTargetPixels(rt,0,0,n,n,px);r.setRenderTarget(pr);r.setClearColor(cc,al);rt.dispose();for(const x of zm)x.visible=true;sc.background=bg;const w=new Uint8Array(n*n);for(let i=0;i<n*n;i++)w[i]=px[i*4+3]>127?1:0;return w}});
  // ---------- Apep ----------
  const A=await p.evaluate(()=>{const B=__M.apep,P=B.pos,o={},V=V3;__M.apepWake();spokojB=()=>{B.tele=9;B.spit=9};kr(1400);const los=Math.random;o.n=P.length;o.hp=B.hpHead;o.max=G.S.bossMax;o.tab=B.radius.slice();
   const u=i=>P[i].clone().normalize(),os=i=>P[Math.max(0,i-1)].clone().sub(P[Math.min(55,i+1)]).normalize(),bok=i=>os(i).cross(u(i)).normalize();
   const zywe=()=>{B.alive.fill(true);B.hpHead=o.hp;B.state='orbit'};Math.random=()=>.99;__M.planet.visible=false;/* planeta zatrzymuje pociski, a ogon idzie tuż pod powierzchnią */o.idx=[4,6,9,15,21,30,40,50,55];o.seg=o.idx.map(i=>promien(()=>P[i],bok(i),zywe,90));
   B.alive.fill(false);o.glowa=promien(()=>P[0],u(0),()=>{B.hpHead=o.hp;B.state='orbit'});zywe();Math.random=los;__M.planet.visible=true;kr(30);
   if(!B.forma)return o;const G0=[B.forma.G];o.widac=B.forma.G.visible;
   // obraz: szerokość z góry na wysokości środka segmentu; bez obręczy i kolców, które wystają poza łuski
   const og=B.forma.parts[1].q;og.visible=false;o.obr=[2,5,10,16,22,31,40,50].map(i=>{B.alive.forEach((v,j)=>B.alive[j]=Math.abs(j-i)<2)/* inne zwoje ogona nie wchodzą w kadr */;kr(1);const pol=B.radius[i]*2,n=128,q=B.forma.parts[0],g=V().fromArray(q.a.aU.array,q.ids.indexOf(i)*3).normalize()/* grzbiet: kolce patrzą w obiektyw i nie poszerzają obrysu */,m=maska(G0,P[i].clone().addScaledVector(g,600),P[i],os(i),pol,n),y=(n/2|0)*n;let w=0;for(let x=n/2;x<n&&m[y+x];x++)w++;for(let x=n/2-1;x>=0&&m[y+x];x--)w++;return {i,r:w/n*pol,R:B.radius[i]}});zywe();kr(1);
   // szczeliny: kadry na każdym styku, z góry, z obu boków i od brzucha; środek ma być pełny
   const styk=()=>{let zle=[];for(let i=2;i<53;i++){const c=P[i].clone().add(P[i+1]).multiplyScalar(.5),w=B.radius[i+1]*.45;for(const [k,d] of [['gora',u(i)],['bok',bok(i)],['bok2',bok(i).negate()],['brzuch',u(i).negate()]]){const m=maska(G0,c.clone().addScaledVector(d,B.radius[i]*2.2),c,os(i),w,24);let q=0;for(const v of m)q+=v;if(q<m.length)zle.push([i,k,q/m.length])}}return zle};
   const zgiecie=()=>{let a=0;for(let i=2;i<54;i++)a=Math.max(a,P[i-1].clone().sub(P[i]).angleTo(P[i].clone().sub(P[i+1])));return a};
   o.styki=styk();o.zg=[zgiecie()];
   // to samo w ostrym nurkowaniu ku bohaterowi
   window.gdzieH=()=>P[0].clone().multiplyScalar(1.5);spokojB=()=>{B.spit=9};B.state='tele';B.tele=.02;let kl=0;do kr(2);while(kl++<900&&zgiecie()<.4);o.stan=B.state;o.styki2=styk();o.zg.push(zgiecie());
   spokojB=()=>{B.tele=9;B.spit=9};B.state='orbit';window.gdzieH=()=>V(0,900,0);kr(200);
   const sr=i=>maska(G0,P[i].clone().addScaledVector(u(i),600),P[i],os(i),2,4).reduce((a,b)=>a+b,0)/16;o.przed=[19,20,21].map(sr);B.alive[20]=false;kr(1);o.po=[19,20,21].map(sr);B.alive[20]=true;og.visible=true;
   o.pierscienie=B.forma.parts[1].ids.every(i=>i%3===0);o.instancje=B.forma.parts.map(q=>q.ids.length);
   // śmierć: ciało zostaje do wybuchu planety, potem znika
   B.active=false;B.state='sleep';__M.S.phase='fly';B.forma.hide();return o});
  ok(A.n===56&&A.hp===A.max&&A.tab[0]===42,'Apep: 56 segmentów i HP bez zmian',{n:A.n,hp:A.hp});
  const wzor=i=>26+(7-26)*Math.pow(i/56,1.3);ok(A.idx.every((i,k)=>Math.abs(A.seg[k]-wzor(i))<.15),'Apep: promienie trafień segmentów 26→7 bez zmian',{i:A.idx,zmierzone:z(A.seg),zasada:z(A.idx.map(wzor))});
  ok(Math.abs(A.glowa-56)<.15,'Apep: promień trafienia głowy 56 bez zmian',+A.glowa.toFixed(2));
  ok(A.obr?.every(q=>Math.abs(q.r/q.R-1)<.09),'Apep: szerokość segmentu na ekranie = kula trafień (±9%)',A.obr?.map(q=>[q.i,+q.r.toFixed(1),+q.R.toFixed(1)]));
  ok(A.styki&&!A.styki.length&&!A.styki2.length&&Math.max(...A.zg)>.25,'Apep: brak szczelin na 51 stykach z czterech stron, w locie i w nurkowaniu',{szczeliny:A.styki?.length,wNurkowaniu:A.styki2?.length,najwiekszeZgiecie:A.zg&&z(A.zg,2),stan:A.stan,przyklad:[...(A.styki||[]),...(A.styki2||[])].slice(0,6)});
  ok(A.przed?.every(v=>v===1)&&A.po[0]===1&&A.po[1]===0&&A.po[2]===1,'Apep: zniszczony segment znika, sąsiednie zostają',{przed:A.przed,po:A.po});
  ok(A.pierscienie&&A.instancje.join()==='54,18,1','Apep: złota obręcz co trzeci segment, jeden ogon',A.instancje);
  // ---------- Fenrir na planecie lodowej ----------
  const F=await p.evaluate(()=>{const B=__M.fen,S=G.S,o={},V=V3,T=G.THREE;__M.nextLevel();for(const a of G.A)a.alive=false;__M.fenWake();const n0=B.base.clone().normalize(),bok=V(0,1,0).cross(n0).normalize(),gora=n0.clone().cross(bok).normalize();let k=n0.clone();gdzieH=()=>B.base.clone().addScaledVector(k,330);spokojB=()=>{B.vol=9;B.ring=9};kr(150);
   const hp=()=>{B.hp=10};o.hp=B.hp;o.pieczecie=S.sealsTotal;o.oslona=promien(()=>B.hd,n0,hp);
   let banka=null;G.scene.traverse(x=>{if(x.isMesh&&x.geometry.type==='SphereGeometry'&&x.geometry.parameters.radius===105)banka=x});o.banka=banka?.visible&&105;
   if(B.forma){const f=B.forma,L=f.links,m=new T.Matrix4(),konce=()=>{const r=[];const b=[];f.G.traverse(x=>{if(/^Kotwa/.test(x.name))b[+x.name.slice(5)]=x.getWorldPosition(V())});const w=[];for(let i=0;i<L.count;i++){L.getMatrixAt(i,m);const q=V().setFromMatrixPosition(m),e=V(0,0,.52).transformDirection(m).multiplyScalar(.52*V().setFromMatrixScale(m).z);w.push([q.clone().sub(e),q.clone().add(e)])}
     for(let i=0;i<S.sealsTotal;i++){const c=G.seals[i].wpos;r.push([Math.min(...w.flat().map(q=>q.distanceTo(b[i]))),Math.min(...w.flat().map(q=>q.distanceTo(c)))])}let d=0;for(let i=1;i<w.length;i++){const q=Math.min(w[i][0].distanceTo(w[i-1][1]));if(q<60)d=Math.max(d,q)}return {r,przerwa:d,n:L.count,widac:L.visible}};
    o.lan=konce();o.walce=G.scene.children.filter(x=>x.isMesh&&x.geometry.type==='CylinderGeometry'&&x.visible&&x.scale.z>50).length;
    // jedna sylwetka głowy, karku i tułowia przy głowie patrzącej w różne strony
    const jedna=()=>{const n=96,c=B.base.clone().addScaledVector(n0,-90),r=[];for(const e of [bok,bok.clone().negate(),gora,gora.clone().negate()]){const m=maska([B.forma.G,B.model],c.clone().addScaledVector(e,1500),c,e===bok||Math.abs(e.dot(bok))>.9?gora:n0,260,n);const st=[],w=new Uint8Array(n*n),h=B.hd.clone().sub(c),up=Math.abs(e.dot(bok))>.9?gora:n0,pr=up.clone().cross(e).normalize();const X=Math.round((h.dot(pr)/260*.5+.5)*n),Y=Math.round((h.dot(up)/260*.5+.5)*n);st.push(Y*n+X);if(!m[st[0]]){r.push(0);continue}w[st[0]]=1;let il=0;while(st.length){const q=st.pop();il++;for(const d of [1,-1,n,-n])if(m[q+d]&&!w[q+d]){w[q+d]=1;st.push(q+d)}}r.push(il/m.reduce((a,b)=>a+b,0))}return Math.min(...r)};
    o.jedna=[];for(const q of [n0,bok,bok.clone().negate(),gora,bok.clone().addScaledVector(n0,-.6).normalize()]){k=q.clone();kr(200);o.jedna.push(jedna())}
    let nan=false;f.G.traverse(x=>{if(x.isBone&&!Number.isFinite(x.matrixWorld.elements[12]))nan=true});o.nan=nan;k=n0.clone();
    __M.sealBreak(G.seals[1]);kr(3);o.lan1=L.count}
   for(const q of G.seals)if(q.alive)__M.sealBreak(q);S.seals=S.sealsTotal;kr(5);if(B.forma){o.lan0=B.forma.links.count;o.lanW=B.forma.links.visible}o.glowa=promien(()=>B.hd,n0,hp);
   // głowa na ekranie z przodu: szerokość i wysokość względem kuli trafień 64
   {const n=128,m=maska([B.model],B.hd.clone().addScaledVector(n0,900),B.hd,gora,100,n);let x=[n,0],y=[n,0];m.forEach((v,i)=>{if(v){x=[Math.min(x[0],i%n),Math.max(x[1],i%n)];y=[Math.min(y[0],i/n|0),Math.max(y[1],i/n|0)]}});o.ekran=[(x[1]-x[0])/n*100,(y[1]-y[0])/n*100]}
   return o});
  ok(F.hp===10&&Math.abs(F.oslona-108)<.2&&Math.abs(F.glowa-64)<.2,'Fenrir: 10 HP, promień trafienia 64, z osłoną 108 bez zmian',{hp:F.hp,oslona:+F.oslona.toFixed(2),glowa:+F.glowa.toFixed(2),banka:F.banka,obrazGlowy:z(F.ekran)});
  ok(F.lan?.widac&&F.walce===0&&F.lan.r.length===4&&F.lan.r.every(q=>q[0]<18&&q[1]<18)&&F.lan.przerwa<9,'Fenrir: cztery łańcuchy od okuć do pieczęci, ogniwa zachodzą na siebie',{konce:F.lan?.r.map(q=>z(q)),przerwa:F.lan?.przerwa.toFixed(1),ogniwa:F.lan?.n});
  ok(F.lan1<F.lan?.n&&F.lan1>0&&F.lan0===0&&!F.lanW,'Fenrir: łańcuch znika razem ze swoją pieczęcią',[F.lan?.n,F.lan1,F.lan0]);
  ok(F.jedna?.every(v=>v>.93)&&!F.nan,'Fenrir: głowa, kark i tułów to jedna sylwetka przy każdym obrocie głowy',F.jedna&&z(F.jedna,3));
  // ---------- wycieki ----------
  const W=await p.evaluate(()=>{const B=__M.fen,r=G.renderer,o={},cykl=()=>{__M.fenWake();kr(60);const w=B.forma?.G.visible;B.active=false;B.dt=0;kr(60);const w1=B.forma?.G.visible;kr(80);return [w,w1,B.forma?.G.visible,B.forma?.links.visible]},stan=()=>{G.renderer.render(G.scene,G.camera);let n=0;G.scene.traverse(()=>n++);return [n,r.info.memory.geometries,r.info.memory.textures]};
   cykl();kr(400);o.a=stan();o.c=[cykl(),cykl(),cykl()];kr(400);o.b=stan();return o});
  ok(W.c.every(q=>q[0]&&q[1]&&!q[2]&&!q[3]),'Fenrir: ciało trwa przez upadek głowy i pęka razem z nią',W.c);
  ok(W.a.every((v,i)=>W.b[i]<=v),'trzy przebudzenia i śmierci: scena, geometrie i tekstury bez przyrostu',W);
  ok(!s.errors.length,'brak błędów strony',s.errors);
  // ---------- bez plików ciał ----------
  await p.route('**/assets/forge/bossy/*.glb',q=>q.abort());await p.goto(p.url());await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);await p.evaluate(()=>__M.startCamp());await p.waitForFunction(()=>__M.fen.model&&__M.apep.model&&G.S.running);
  const Z=await p.evaluate(()=>{const kr=n=>{for(let i=0;i<n;i++){G.S.hp=100;G.H.inv=9;__M.update(1/60)}};__M.apepWake();kr(20);let b=0;G.scene.traverse(x=>{if(x.isInstancedMesh&&x.count===56&&x.visible)b++});__M.apep.active=false;__M.fenWake();kr(5);return {b,w:G.scene.children.filter(x=>x.isMesh&&x.geometry.type==='CylinderGeometry'&&x.visible&&x.scale.z>50).length,ready:[__M.apep.forma?.ready,__M.fen.forma?.ready]}});
  ok(Z.b===2&&Z.w>0&&Z.ready.every(v=>v===false),'bez plików modeli walka działa na dawnych bryłach i walcach',Z)
 }catch(e){ok(false,'przebieg testu',e.stack)}finally{await s.close()}
 console.log(fail?'BŁĘDY: '+fail:'OK');process.exit(fail?1:0)})();
