'use strict';
/* Zgodność broni: obraz = kolizja = chwila obrażeń, zmierzone w grze. Na końcu tabela.
   node test/walka/zgodnosc.cjs http://127.0.0.1:4173/
   Kolizję mierzymy skałą próbną przestawianą w bok od toru (połowienie odległości), obraz z żywych siatek i skal, chwilę z ubytku HP.
   Wiersze oznaczone „balans” opisują zasięg, którego obraz nie dogania z założenia (wybaczanie celowania); test pilnuje, żeby nie urósł.
   Klinga, krawędź i fala zwykłego ciosu miecza: test walka/kontakt. */
const {open}=require('../flota/lib.cjs');
let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++},f=(v,n=1)=>v===null||v===undefined?null:+(+v).toFixed(n);
const tab=[],wiersz=(b,o,k,c,r)=>tab.push([b,o,k,c,r]);
(async()=>{const s=await open(process.argv[2]),{p}=s;
 try{
  await p.waitForFunction(()=>F.archer&&F.aureola);
  await p.evaluate(()=>{const {S,H,THREE:T,A}=G,W=F.W,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Z=window.Z={V},FAR=V(-30000,26000,-60000);
   Z.look=V(0,0,-1);window.__CAM=(c,H)=>{c.position.copy(H.pos).addScaledVector(Z.look,-26).add(V(0,7,0));c.up.set(0,1,0);c.lookAt(c.position.clone().add(Z.look))};
   for(const o of A)o.p.set(9e5,9e5,9e5);const skala=Z.skala=A[0];Z.pin=null;Z.po=null;
   // przypięcie celu także w środku klatki, po ruchu AI, a przed sprawdzeniem trafień fali
   const sm=F.smash;F.smash=function(...a){if(a[2]===120)Z.pin?.();return sm.apply(this,a)};const se=F.solids.each;F.solids.each=function(...a){Z.pin?.();return se.apply(this,a)};const su=F.spirit.update;F.spirit.update=function(...a){Z.pin?.();return su.apply(this,a)};const ap=F.aureola.pre;F.aureola.pre=function(...a){Z.pin?.();return ap.apply(this,a)};
   Z.kr=(n=1,hz=60)=>{for(let i=0;i<n;i++){S.hp=100;H.inv=9;F.landed=null;H.pos.copy(FAR);H.gv.setScalar(0);H.spd=H.boost=0;S.hover=true;H.q.setFromAxisAngle(V(0,1,0),Math.PI);Z.pin?.();__M.update(1/hz);G.camera.updateMatrixWorld(true);Z.po?.()}};
   Z.czysto=()=>{Z.pin=Z.po=null;S.aim=false;S.lmb=S.lmbDown=false;S.lmbUp=true;W.lz=null;W.ch=false;for(const q of F.sparks)q.life=0;for(const q of G.shots)q.life=0;for(const o of A)o.p.set(9e5,9e5,9e5);let n=0;while((__WV.length||F.sparks.length||G.shots.length)&&n++<600)Z.kr();S.lmbUp=false;W.cd=0;F.aureola.reset()};
   Z.statek=(ty='fighter')=>{const e=F.fleet.all().find(e=>e.type===ty&&e.m&&!(e.dead>0)&&!(e.dying>0)&&!e.suck);F.fleet.ensure(e);return e};
   Z.trzymaj=(e,at)=>{e.m.position.copy(at);e.m.visible=true;e.pp?.copy(at);e.fp?.copy(at);e.free||e.nom?.copy(at);e.off?.set(0,0,0);e.ov?.set(0,0,0)};
   Z.lecz=e=>{e.hp=F.fleet.maxHp(e);e.dying=e.dead=0;F.damage.reset(e)};
   // kolizja: największe odsunięcie skały od toru, przy którym strzał jeszcze ją rozbija, minus promień skały
   Z.prob=(strzal,max,D=260)=>{const s0=skala.s,r=.5;let a=0,b=max;for(let i=0;i<9;i++){const m=(a+b)/2;Z.czysto();skala.s=r;skala.alive=true;const tor=strzal();const at=tor.p.clone().addScaledVector(tor.d,D).addScaledVector(tor.bok,m);Z.pin=()=>{if(skala.alive)skala.p.copy(at)};for(let k=0;k<90&&skala.alive;k++)Z.kr();if(!skala.alive)a=m;else b=m}skala.s=s0;Z.czysto();return (a+b)/2-r};
   Z.kr(40)});
  // ---------- Błysk ----------
  const bl=await p.evaluate(()=>{const {S,THREE:T}=G,W=F.W,V=Z.V;let R=0;const strzal=()=>{W.wpn=0;W.cd=0;S.aim=true;let n=0;while(!G.shots.length&&n++<60){S.lmbDown=S.lmb=n%4<2;S.lmbUp=!S.lmb;Z.kr()}S.lmb=S.lmbDown=false;S.lmbUp=true;const q=G.shots.at(-1);if(!q)throw Error('brak pocisku');while(G.shots.length>1){G.scene.remove(G.shots[0].m);G.shots.shift()}
     const c=q.m.children.filter(o=>o.isMesh);R=Math.max(...c.map(o=>{o.geometry.computeBoundingSphere();o.geometry.computeBoundingBox();return o.geometry.boundingBox.max.x*o.scale.x}));const d=q.v.clone().normalize();return {p:q.m.position.clone(),d,bok:d.clone().cross(V(0,1,0)).normalize()}};
   const kol=Z.prob(strzal,40);return {obraz:R,kol}});
  ok(bl.kol>=bl.obraz&&bl.kol<=7.5,'Błysk: promień kolizji nie mniejszy niż widoczny pocisk i nie większy niż 7 j.',{obraz:f(bl.obraz),kolizja:f(bl.kol)});
  wiersz('Błysk (pocisk)',f(bl.obraz)+' j.',f(bl.kol)+' j.','w chwili styku','kolizja szersza o '+f(bl.kol-bl.obraz)+' j. (balans)');
  // ---------- łuk ----------
  for(const k of [.12,.3,.45]){const r=await p.evaluate(k=>{const {S}=G,W=F.W,V=Z.V;let o=0,rc=0;const strzal=()=>{W.wpn=1;S.aim=true;W.ch=true;W.mode=1;W.cd=0;W.bhK=k;W.hold=3;S.lmbUp=true;Z.kr();S.lmbUp=false;Z.kr(8);const q=F.sparks.at(-1);if(!q)throw Error('brak strzały');o=q.core.scale.x*q.g.scale.x;rc=q.rc;const d=q.v.clone().normalize();return {p:q.g.position.clone(),d,bok:d.clone().cross(V(0,1,0)).normalize()}};
    const kol=Z.prob(strzal,240,500);return {o,kol,rc}},k);
   ok(Math.abs(r.o-r.kol)<=1.5,`łuk, naciąg ${k}: widoczna czarna kula ma promień kolizji`,{obraz:f(r.o),kolizja:f(r.kol)});
   wiersz('Łuk, naciąg '+k,f(r.o)+' j.',f(r.kol)+' j.','w chwili styku',f(Math.abs(r.o-r.kol))+' j.')}
  // ---------- fala naładowana ----------
  const fala=await p.evaluate(()=>{const {S,H,THREE:T}=G,W=F.W,V=Z.V,out=[],fh=F.fleet.hit;let traf=null,kto=null;F.fleet.hit=(e,d,...a)=>{if(e===kto&&d>=99&&traf===null)traf=S.t;return fh(e,d,...a)};
   const laduj=()=>{W.wpn=2;S.lmbDown=S.lmb=true;Z.kr(3);S.lmbDown=false;Z.kr(100);S.lmb=false;S.lmbUp=true;Z.kr();S.lmbUp=false;for(let i=0;i<60&&!__WV.length;i++)Z.kr();if(!__WV.length)throw Error('brak fali');return __WV[0]};
   for(const [D,bok] of [[700,0],[2500,0],[6000,0],[6000,.6],[12000,.9]]){Z.czysto();Z.kr(90);const e=Z.statek();Z.lecz(e);kto=e;traf=null;const w=laduj(),x=V(1,0,0).applyQuaternion(w.m.quaternion),p0=w.m.position.clone();let obraz=null,tk=0;const at=p0.clone().addScaledVector(w.dir,D),rad=F.fleet.rad(e);
    // zasięg boczny rośnie z falą: cel stoi w części szerokości, którą fala ma przy przejściu
    const q0=V();Z.pin=()=>{if(traf===null)Z.trzymaj(e,q0.copy(at).addScaledVector(x,bok*170*w.m.scale.x))};
    Z.po=()=>{const v=q0.clone().sub(w.m.position),al=v.dot(w.dir),k=Math.min(1,Math.abs(v.dot(x))/(170*w.m.scale.x));if(obraz===null&&al-rad<=-72*k*k*w.m.scale.x)obraz=S.t;tk=S.t};
    for(let i=0;i<230&&__WV.length&&(traf===null||obraz===null);i++)Z.kr();out.push({D,bok,obraz,traf,dt:traf===null||obraz===null?null:traf-obraz});Z.czysto()}
   F.fleet.hit=fh;return out});
  ok(fala.every(r=>r.dt!==null&&Math.abs(r.dt)<=.05),'fala naładowana: statek obrywa, gdy dochodzi do niego widoczny łuk',fala.map(r=>[r.D,r.bok,f(r.dt,3)]));
  wiersz('Fala naładowana (statek)','łuk 170·skala j.','kula 170·skala j.','różnica do '+f(Math.max(...fala.map(r=>Math.abs(r.dt??9))),2)+' s','zasięg w pionie większy niż łuk (balans)');
  // ---------- promień ----------
  const pr=await p.evaluate(()=>{const {S,THREE:T}=G,W=F.W,V=Z.V,out={tier:[]};const wl=tier=>{W.wpn=2;S.aim=true;W.tier=tier;W.lz={t:0,dur:99,tier,acc:0};Z.kr(40)};const zn=()=>F.beam||(()=>{let b;G.scene.traverse(o=>{if(o.isMesh&&o.material?.uniforms?.uV&&o.material.uniforms.cut?.value===0&&o.visible)b=o});return b})();
   for(const tier of [0,1,2]){Z.czysto();wl(tier);const b=zn(),d=V(1,0,0).applyQuaternion(b.quaternion),p0=b.position.clone().addScaledVector(d,-b.scale.x/2),bok=V(0,1,0).applyQuaternion(b.quaternion);const s0=Z.skala.s;Z.skala.s=5;let a=0,c=30;
     for(let i=0;i<8;i++){const m=(a+c)/2;Z.skala.alive=true;Z.pin=()=>Z.skala.p.copy(p0).addScaledVector(d,300).addScaledVector(bok,m);W.lz.acc=0;Z.kr(2);if(W.lz.hit==='rock')a=m;else c=m;Z.pin=null;Z.skala.p.set(9e5,9e5,9e5);Z.kr(1)}Z.skala.s=s0;
     // widoczna jasna część: do połowy maski krawędzi (|y|=.84 połowy szerokości siatki)
     out.tier.push({obraz:b.scale.y*1.15/2*.84,rdzen:b.scale.y*1.15/2/1.15*.06,kol:(a+c)/2-5})}
   // koniec promienia a kadłub (prawdziwe przecięcie z siatką)
   Z.czysto();out.kadlub=[];const rc=new T.Raycaster();rc.camera=G.camera;for(const ty of ['fighter','transport','freighter','miner']){const e=Z.statek(ty);Z.lecz(e);wl(0);const b0=zn(),d0=V(1,0,0).applyQuaternion(b0.quaternion),s0=b0.position.clone().addScaledVector(d0,-b0.scale.x/2);const at=s0.clone().addScaledVector(d0,1500);/* ustawienie, w którym oś promienia i cztery tory obok trafiają w tę samą ścianę kadłuba: szkielety mają prześwity, a trafiony statek się chwieje */const hull=e.m.userData.hull||e.m;let q=null;for(let i=0;i<60&&!q;i++){e.m.quaternion.set(Math.sin(i*1.7),Math.sin(i*2.3+1),Math.sin(i*3.1+2),1).normalize();e.m.position.copy(at);e.m.updateWorldMatrix(true,true);const rr=F.fleet.rad(e)*.08,u=V(0,1,0).applyQuaternion(b0.quaternion),v=V(0,0,1).applyQuaternion(b0.quaternion),g=[[0,0],[1,0],[-1,0],[0,1],[0,-1]].map(([a,c])=>{rc.set(s0.clone().addScaledVector(u,a*rr).addScaledVector(v,c*rr),d0);return rc.intersectObject(hull,true).find(h=>h.object.isMesh&&h.object.visible&&h.object.material.blending!==T.AdditiveBlending)?.distance??1e9});if(Math.max(...g)-Math.min(...g)<rr*3)q=e.m.quaternion.clone()}if(!q)throw Error('brak przecięcia '+ty);Z.pin=()=>{Z.lecz(e);Z.trzymaj(e,at);e.m.quaternion.copy(q)};Z.kr(4);
     const b=zn(),d=V(1,0,0).applyQuaternion(b.quaternion),o=b.position.clone().addScaledVector(d,-b.scale.x/2);e.m.updateWorldMatrix(true,true);rc.set(o,d);const h=rc.intersectObject(e.m.userData.hull||e.m,true).find(h=>h.object.isMesh&&h.object.visible&&h.object.material.blending!==T.AdditiveBlending);out.kadlub.push({ty,rad:F.fleet.rad(e),hit:W.lz.hit,koniec:b.scale.x,kadlub:h?.distance??null});Z.czysto()}
   return out});
  ok(pr.tier.every(t=>t.kol<=t.obraz+.2&&t.kol>=t.obraz-.6),'promień: trafia całą widoczną szerokością wiązki i nie szerzej',pr.tier.map(t=>[f(t.obraz),f(t.kol)]));
  ok(pr.kadlub.every(k=>k.hit==='ship'&&k.kadlub!==null&&Math.abs(k.koniec-k.kadlub)<=k.rad*.2),'promień: wiązka kończy się na kadłubie, nie w próżni przed nim',pr.kadlub.map(k=>[k.ty,f(k.rad,0),f(k.kadlub-k.koniec)]));
  // pierwszeństwo osi: skała muśnięta krawędzią przed statkiem nie zabiera mu trafienia, a sama obrywa, gdy oś mija wszystko
  const os=await p.evaluate(()=>{const {S,THREE:T}=G,W=F.W,V=Z.V;Z.czysto();const e=Z.statek('transport');Z.lecz(e);W.wpn=2;S.aim=true;W.tier=2;W.lz={t:0,dur:99,tier:2,acc:0};Z.kr(40);const b=F.solar.beam,d=V(1,0,0).applyQuaternion(b.quaternion),p0=b.position.clone().addScaledVector(d,-b.scale.x/2),bok=V(0,1,0).applyQuaternion(b.quaternion),s0=Z.skala.s;Z.skala.s=5;
   const mierz=st=>{Z.skala.alive=true;Z.pin=()=>{Z.lecz(e);Z.trzymaj(e,st?p0.clone().addScaledVector(d,1500):V(9e5,9e5,9e5));Z.skala.p.copy(p0).addScaledVector(d,300).addScaledVector(bok,10)};W.lz.acc=0;Z.kr(3);return W.lz.hit};const r=[mierz(true),mierz(false)];Z.pin=null;Z.skala.s=s0;Z.czysto();return r});
  ok(os[0]==='ship'&&os[1]==='rock','promień: cel w osi ma pierwszeństwo przed celem muśniętym krawędzią',os);
  pr.tier.forEach((t,i)=>wiersz('Promień, stopień '+(i+1),'połowa szerokości '+f(t.obraz)+' j.',f(t.kol)+' j.','co 0,2 s','różnica '+f(Math.abs(t.obraz-t.kol))+' j.'));
  wiersz('Promień na statku','koniec do '+f(Math.max(...pr.kadlub.map(k=>Math.abs(k.kadlub-k.koniec))))+' j. od kadłuba','kula 1,1 promienia statku','co 0,2 s','koniec obrazu na kadłubie');
  // ---------- pierścień ----------
  const rg=await p.evaluate(()=>{const {S,H,ring}=G,V=Z.V,A=F.aureola,out={puls:[]},P=F.aureola.fx;
   for(const [st,u] of [[0,.4],[0,.85],[100,.3],[100,.6],[100,.9]]){Z.czysto();Z.kr(80);A.st.energy=100;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF'}));for(let i=0;i<90&&!(A.active&&A.arc>.98);i++)Z.kr();A.st.store=st;A.st.pulse=0;const e=Z.statek(),rad=F.fleet.rad(e);Z.lecz(e);const reach=70+190*st/100,l=reach*u+rad;let at=H.pos.clone().addScaledVector(G.fwd,l);Z.pin=()=>Z.trzymaj(e,at);Z.kr(2);const h0=e.hp,ar0=F.damage.left(e);
     Z.pin();const t0=S.t,r=A.pulse();let traf=F.damage.left(e)<ar0-1e-6?0:null,obraz=null;Z.po=()=>{const w=P.waves.filter(w=>w.on&&w.m.visible).map(w=>w.m.scale.x);if(obraz===null&&Math.max(0,...w)>=l-rad)obraz=S.t-t0;if(traf===null&&F.damage.left(e)<ar0-1e-6)traf=S.t-t0};for(let i=0;i<90&&(obraz===null||traf===null);i++)Z.kr();out.puls.push({st,u,r,reach,obraz,traf,ile:A.st.lastPulse?.k,h:h0-e.hp});dispatchEvent(new KeyboardEvent('keyup',{code:'KeyF'}))}
   // rzut: największy widoczny promień obręczy w locie
   Z.czysto();Z.kr(80);A.st.energy=100;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF'}));for(let i=0;i<90&&!(A.active&&A.arc>.98);i++)Z.kr();A.st.cd=0;out.rzut=A.throwRing();let m=0;const v=V();for(let i=0;i<30;i++){Z.kr();ring.updateWorldMatrix(true,true);ring.traverse(o=>{if(!o.isMesh||!o.visible||o.isInstancedMesh)return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;v.setFromMatrixScale(o.matrixWorld);m=Math.max(m,b.max.x*v.x)})}out.obr=m;out.r=A.RULE.blade.r;
     const pl=ring.getObjectByName('AureolaPlates');if(pl?.visible){const M=new G.THREE.Matrix4(),q=V();let z=0;for(let i=0;i<pl.count;i++){pl.getMatrixAt(i,M);z=Math.max(z,q.set(0,.17,0).applyMatrix4(M).length())}out.plyty=z*v.x}
     dispatchEvent(new KeyboardEvent('keyup',{code:'KeyF'}));Z.czysto();return out});
  ok(rg.puls.every(r=>r.r&&r.obraz!==null&&r.traf!==null&&Math.abs(r.traf-r.obraz)<=.05),'pierścień, impuls: statek obrywa, gdy dochodzi do niego fala',rg.puls.map(r=>[r.st,r.u,f(r.obraz,2),f(r.traf,2)]));
  wiersz('Pierścień, impuls','fala 70–260 j.','stożek 70–260 j.','różnica do '+f(Math.max(...rg.puls.map(r=>Math.abs((r.traf??9)-(r.obraz??0)))),2)+' s','–');
  const wid=Math.max(rg.obr,rg.plyty||0);ok(rg.rzut&&Math.abs(wid-rg.r)<=8,'pierścień, rzut: obręcz z koroną ma w przybliżeniu promień rażenia',{obrecz:f(rg.obr),korona:f(rg.plyty),kolizja:rg.r});
  wiersz('Pierścień, rzut',f(wid)+' j.',rg.r+' j.','w chwili styku',f(rg.r-wid)+' j. (balans)');
  // ---------- Duch Słońca ----------
  const du=await p.evaluate(()=>{const {S,THREE:T}=G,V=Z.V,out=[],da=F.damage.apply;for(const ty of ['fighter','transport','freighter']){Z.czysto();const e=Z.statek(ty);Z.lecz(e);const at=G.H.pos.clone().add(V(0,0,-900));Z.pin=()=>{Z.lecz(e);Z.trzymaj(e,at)};F.sl=100;F.spWant=true;let b=null,t=null;Z.kr(30);{const m=new T.Sprite(new T.SpriteMaterial());m.position.copy(G.H.pos).add(V(30,10,-30));G.scene.add(m);b={s:m,v:V(0,0,-900),tg:{k:'s',o:e,p:e.m.position},t:0}}F.SPR.bolts.push(b);F.damage.apply=(o,a)=>{if(a.type==='spirit'&&o===e&&!t)t=1;return da(o,a)};
     for(let i=0;i<400&&!t;i++){Z.kr();for(const q of F.SPR.bolts)if(q!==b)q.t=99}
     const c=e.m.position,r=F.fleet.rad(e);out.push({ty,t,r,d:(()=>{e.m.position.copy(at);e.m.updateWorldMatrix(true,true);let m=1e9;const q=V(),P=b.s.position;(e.m.userData.hull||e.m).traverse(x=>{if(!x.isMesh||x.material.blending===T.AdditiveBlending)return;const g=x.geometry.attributes.position;for(let i=0;i<g.count;i++)m=Math.min(m,q.fromBufferAttribute(g,i).applyMatrix4(x.matrixWorld).distanceTo(P))});return m})()})}
    F.damage.apply=da;F.spWant=false;Z.czysto();return out});
  ok(du.every(d=>d.t&&d.d<=d.r*.15),'Duch Słońca: kula wybucha na kadłubie (odległość do najbliższego wierzchołka siatki)',du.map(d=>[d.ty,f(d.d)]));
  wiersz('Duch Słońca','wybuch na kadłubie','kula celu + 20 j.','w chwili styku','kolizja wcześniej o krok lotu (balans)');
  // ---------- ogień statków ----------
  const ni=await p.evaluate(()=>{const {S}=G,V=Z.V,out=[];if(!F.fleet.volley)return null;const a=Z.statek('cutter')||Z.statek('transport'),b=Z.statek('fighter');for(const [D,celny] of [[500,true],[1500,true],[2500,true],[1500,false]]){Z.czysto();Z.kr(120);const p0=G.H.pos.clone().add(V(-D/2,0,-900)),p1=p0.clone().add(V(D,0,0));Z.lecz(b);Z.pin=()=>{Z.trzymaj(a,p0);Z.trzymaj(b,p1)};Z.kr();const n0=F.fleet.tracers.length,h0=b.hp;F.fleet.volley(a,b,0xff4a30,.4,celny,true);const q=F.fleet.tracers.at(-1);let traf=null,naj=1e9,t0=S.t,tn=0;
     for(let i=0;i<150;i++){Z.kr();const d=F.fleet.tracers.includes(q)?q.s.position.distanceTo(p1):1e9;if(d<naj){naj=d;tn=S.t-t0}if(traf===null&&b.hp<h0){traf=S.t-t0;naj=Math.min(naj,q.s.position.distanceTo(p1));tn=S.t-t0;break}}out.push({D,celny,traf,naj,tn,rad:F.fleet.rad(b),n:F.fleet.tracers.length-n0})}Z.czysto();return out});
  ok(ni&&ni.every(r=>r.celny?r.traf!==null&&r.naj<=r.rad*1.2&&Math.abs(r.traf-r.tn)<.03:r.traf===null&&r.naj>r.rad),'statek do statku: obrażenia, gdy pocisk dolatuje; chybiony pocisk mija cel',ni?.map(r=>[r.D,r.celny,f(r.traf,2),f(r.naj,0)])??'brak F.fleet.volley');
  wiersz('Statek do statku','pocisk do 2600 j.','cel do 2600 j.','różnica '+(ni?f(Math.max(...ni.filter(r=>r.celny).map(r=>Math.abs((r.traf??9)-r.tn))),2)+' s':'natychmiast, pocisk leci do 2,4 s'),'–');
  wiersz('Statek do bohatera','pociski z rozrzutem','brak','bez obrażeń','ogień tylko pozorny (balans)');
  // ---------- oczy w ciemności za krawędzią mapy ----------
  const oc=await p.evaluate(()=>{const {S,H}=G,V=Z.V,out=[];Z.czysto();F.spWant=false;S.buffs.light=0;const at=V(280000,0,0),kr=()=>{S.hp=100;F.landed=null;H.pos.copy(at);H.gv.setScalar(0);H.spd=0;H.inv=0;__M.update(1/60)};const ox=[];G.scene.traverse(o=>{if(o.isSprite&&o.renderOrder===20&&!o.material.depthTest&&o.material.map?.image?.width===256)ox.push(o)});
   for(let i=0;i<60*40&&!out.length;i++){kr();if(H.inv>0)for(const o of ox)if(o.visible){const d=o.position.distanceTo(at);if(d<112)out.push({d,pol:o.scale.x/2*.9})}}return out});
  ok(oc.length&&Math.abs(oc[0].pol+8-oc[0].d)<=10,'oczy w ciemności: w chwili ciosu ich obraz sięga bohatera',oc.map(o=>[f(o.pol),f(o.d)]));
  wiersz('Oczy w ciemności',f(oc[0]?.pol)+' j. (połowa szerokości)','110 j.','co 1,1 s','bohater 8 j.');
  ok(!s.errors.length,'bez błędów strony',s.errors.slice(0,3));
  // ---------- pierścień Fenrira (kampania) ----------
  await p.goto(p.url());await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);await p.evaluate(()=>__M.startCamp());
  await p.waitForFunction(()=>__M.fen.model&&G.S.running&&__M.fen.forma?.ready!==false);
  const fe=await p.evaluate(()=>{const {S,H,THREE:T}=G,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),B=__M.fen;for(const o of G.A)o.alive=false;let gdzie=()=>V(0,900,0);const kr=(n,dt=1/60)=>{for(let i=0;i<n;i++){S.hp=100;H.inv=9;H.pos.copy(gdzie());H.gv?.setScalar(0);H.spd=0;H.cd=9;B.vol=9;__M.update(dt)}};__M.fenWake();kr(30);
   let pier=null;G.scene.traverse(o=>{if(o.name==='FenrirPierscien'||o.isMesh&&o.geometry?.type==='TorusGeometry'&&o.geometry.parameters?.tubularSegments===120&&o.geometry.parameters?.tube===.03)pier=o});
   // odłamek lodu: odległość środka, przy której znika na bohaterze, i jego największy wymiar
   const lod={};{const zn=()=>{const a=[];G.scene.traverse(o=>{if(o.isMesh&&o.geometry.type==='OctahedronGeometry'&&o.geometry.parameters.radius===7&&Math.abs(o.scale.z-2.2)<1e-6)a.push(o)});return a},strzel=()=>{gdzie=()=>V(0,900,0);B.state='tele';B.t2=0;kr(1)};let a=0,b=60;for(let i=0;i<11;i++){const m=(a+b)/2;let q=zn()[0];if(!q){strzel();q=zn()[0]}if(!q)break;gdzie=()=>q.position.clone().add(V(m,0,0));kr(1,1e-6);if(!q.parent)a=m;else b=m}lod.kol=(a+b)/2;const q=zn()[0];lod.obraz=7*2.2;lod.bok=7*.8;gdzie=()=>V(0,900,0);kr(500)}
   const out=[];out.lod=lod;window.LOD=lod;for(const R of [150,500,1100,1900]){const start=()=>{B.ringOn=true;B.hit=false;B.wait=0;B.ringR=R;B.ring=99;pier.visible=true;B.ringN.set(.3,.8,.52).normalize();pier.position.copy(B.hd);pier.quaternion.setFromUnitVectors(V(0,0,1),B.ringN)};
     const n=V(.3,.8,.52).normalize(),bok=V(1,0,0).cross(n).normalize(),czy=(dr,dh)=>{gdzie=()=>B.hd.clone().addScaledVector(bok,R+dr).addScaledVector(n,dh);start();kr(1,1e-6);return B.hit},pol=k=>{let a=0,b=120;for(let i=0;i<12;i++){const m=(a+b)/2;if(czy(...k(m)))a=m;else b=m}return (a+b)/2};
     const kr1=pol(m=>[m,0]),kh=pol(m=>[0,m]);
     // obraz: przekrój obręczy z boku, sama obręcz w kadrze; 1 piksel = 1,25 j.
     start();kr(1,1e-6);const c0=B.hd.clone().addScaledVector(bok,R),os=n.clone().cross(bok).normalize(),N=256,pl=160,cam=new T.OrthographicCamera(-pl,pl,pl,-pl,1,R*.7+60);cam.position.copy(c0).addScaledVector(os,30);cam.up.copy(n);cam.lookAt(c0);cam.near=29;cam.far=31;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
     // przekrój: rzut wierzchołków przepuszczonych przez ten sam shader, czytany z mapy bitowej widoku z góry i z boku
     const maska=(oko,up)=>{const c=new T.OrthographicCamera(-pl,pl,pl,-pl,1,12000);c.position.copy(c0).addScaledVector(oko,6000);c.up.copy(up);c.lookAt(c0);c.updateMatrixWorld(true);const sc=G.scene,zm=[],bg=sc.background;sc.background=null;const ch=new Set();for(let x=pier;x;x=x.parent)ch.add(x);sc.traverse(o=>{if(!ch.has(o)&&o.visible){o.visible=false;zm.push(o)}});const rt=new T.WebGLRenderTarget(N,N),r=G.renderer,cc=r.getClearColor(new T.Color()).clone(),al=r.getClearAlpha();r.setClearColor(0,1);r.setRenderTarget(rt);r.clear();r.render(sc,c);const px=new Uint8Array(N*N*4);r.readRenderTargetPixels(rt,0,0,N,N,px);r.setRenderTarget(null);r.setClearColor(cc,al);rt.dispose();for(const o of zm)o.visible=true;sc.background=bg;return px};
     const pas=px=>{const x=N/2;let a=-1,b=-1;for(let y=0;y<N;y++){const j=(y*N+x)*4;if(Math.max(px[j],px[j+1],px[j+2])>40){if(a<0)a=y;b=y}}return a<0?0:(b-a+1)*2*pl/N/2};
     // z góry (wzdłuż osi) promień idzie w górę kadru: połowa pasa = połowa grubości; z boku os w górę: wysokość
     const gr=pas(maska(n,bok)),wy=(()=>{const px=maska(bok,n);return pas(px)})();out.push({R,kr:kr1,kh,gr,wy})}
   return out});
  const HERO=8,lod=await p.evaluate(()=>LOD);ok(lod.kol<=lod.obraz+HERO&&lod.kol>=lod.bok+HERO-1,'Fenrir: odłamek lodu trafia, gdy dotyka bohatera',{dlugosc:lod.obraz,bok:f(lod.bok),kolizja:f(lod.kol)});
  wiersz('Fenrir, odłamek','pół długości '+f(lod.obraz)+', bok '+f(lod.bok)+' j.',f(lod.kol)+' j.','w chwili styku','bohater 8 j.');
  ok(fe.every(r=>Math.abs(r.gr+HERO-r.kr)<=5&&Math.abs(r.wy+HERO-r.kh)<=5),'Fenrir: widoczna fala mrozu ma grubość strefy rażenia (minus 8 j. bohatera) na całej drodze',fe.map(r=>({R:r.R,obraz:[f(r.gr),f(r.wy)],kolizja:[f(r.kr),f(r.kh)]})));
  wiersz('Fenrir, fala mrozu',fe.map(r=>f(r.gr,0)+'×'+f(r.wy,0)).join(', ')+' j. (R '+fe.map(r=>r.R).join(', ')+')',f(fe[0].kr,0)+'×'+f(fe[0].kh,0)+' j.','w chwili styku','bohater 8 j.');
  console.log('\n| Broń | Obraz | Kolizja | Chwila obrażeń | Różnica |\n|---|---|---|---|---|');for(const w of tab)console.log('| '+w.join(' | ')+' |');
 }catch(e){fail++;console.log('FAIL wykonanie',e.message.slice(0,900))}finally{await s.close()}
 console.log(fail?'BŁĘDY: '+fail:'OK');process.exit(fail?1:0)})();
