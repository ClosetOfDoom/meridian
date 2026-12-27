'use strict';
/* Odbicie otoczenia w wodzie (motion/water-mirror.js): brzeg z wysokim lądem na trzech planetach.
   1. przełącznik zmienia obraz tylko na tafli, 2. woda „prosta” i planeta bez morza wyłączają liczenie w shaderze. */
const {open}=require('../chronicle/gracz.cjs'),W=require('../wild/lot-wspolne.cjs');
(async()=>{let fail=0;const ok=(c,m)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+m)};const s=await open(process.argv[2],{render:true,w:640,h:360}),p=s.p;try{
 await p.evaluate('('+W.STRONA+')()');
 const r=await p.evaluate(()=>{const T=G.THREE,out=[],lab=(window.__LABQ?.find?.(x=>x.id==='mirror'))||G.gfxlab?.items?.find(x=>x.id==='mirror'),cv=document.createElement('canvas');cv.width=640;cv.height=360;const x=cv.getContext('2d',{willReadFrequently:true});
  const shot=()=>{G.composer.render();x.drawImage(G.composer.renderer.domElement,0,0,640,360);return x.getImageData(0,0,640,360).data};
  // rysuje tę samą chwilę, aż trzy kolejne obrazy są identyczne
  const settle=()=>{let w=null,n=0;for(let i=0;i<60&&n<3;i++){const d=shot();let same=!!w;if(w)for(let k=0;k<d.length;k+=4)if(d[k]!==w[k]||d[k+1]!==w[k+1]){same=false;break}n=same?n+1:0;w=d.slice()}return n};
  for(const pn of ['ZIELONA','LODOWA','NEMEA']){const b=F.planets.find(q=>q.n===pn),sun=(b.sun||G.sunDir).clone().normalize(),h=n=>(F.tH(b,n,true)-b.sea)*b.R;let best=null,bs=-1e9;
   for(let i=0;i<6000;i++){const z=1-2*((i*.754877)%1),a=i*2.399963,q=Math.sqrt(1-z*z),n=new T.Vector3(q*Math.cos(a),z,q*Math.sin(a));if(n.dot(sun)<.35||h(n)>-3)continue;
    const e=new T.Vector3(0,1,0).cross(n).normalize(),f=e.clone().cross(n);for(let j=0;j<8;j++){const d=e.clone().multiplyScalar(Math.cos(j*.785)).addScaledVector(f,Math.sin(j*.785)),at=m=>h(n.clone().addScaledVector(d,m/b.R).normalize());if(at(90)>-2||at(180)>-1)continue;const sc=Math.max(at(420),at(600),at(800));if(sc>bs){bs=sc;best=[n,d]}}}
   const dry=L.dry;L.dry=(b,d)=>d;L.air(pn,best[0],best[1],26,true,60);L.dry=dry;for(let i=0;i<40;i++)__M.update(1/60);
   const c=G.camera,inv=c.projectionMatrixInverse,R=b.R*(1+b.sea),o={pl:pn},water=new Uint8Array(640*360);
   // piksele, których promień trafia w kulę morza (bez zasłony: tylko górne ograniczenie zbioru wody)
   c.updateMatrixWorld();const O=c.position.clone().sub(b.ctr),d=new T.Vector3();for(let y=0;y<360;y++)for(let X=0;X<640;X++){d.set((X+.5)/320-1,1-(y+.5)/180,.5).applyMatrix4(inv).normalize().transformDirection(c.matrixWorld);const e=O.dot(d),D=e*e-O.lengthSq()+R*R;water[y*640+X]=+(D>0&&e<0)}
   lab.set(0);settle(); // mapa cieni i światło otoczenia odświeżają się przez kilka klatek po przeniesieniu
   const a=shot().slice(),a2=shot().slice();lab.set(1);const m=shot().slice();o.moc=G.comic.uniforms.uWA.value.w;const was=G.gfx.water;G.gfx.water=0;const m0=shot().slice();o.moc0=G.comic.uniforms.uWA.value.w;G.gfx.water=was;
   let noise=0,sea=0,land=0,ch=0,flat=0;for(let i=0;i<640*360;i++){const k=i*4,df=(u,v)=>Math.abs(u[k]-v[k])+Math.abs(u[k+1]-v[k+1])+Math.abs(u[k+2]-v[k+2]);if(df(a,a2)>6)noise++;if(df(a,m0)>6)flat++;if(df(a,m)>12){if(water[i])sea++;else land++}if(water[i])ch++}
   Object.assign(o,{noise,sea,land,flat,woda:ch});out.push(o)}
  // ląd bez wody w pobliżu: PIASKOWA nie ma morza
  L.air('PIASKOWA',new T.Vector3(.2,1,.1),new T.Vector3(1,0,0),60,true,60);lab.set(0);settle();lab.set(1);shot();out.push({pl:'PIASKOWA',moc:G.comic.uniforms.uWA.value.w});return out});
 for(const o of r)console.log(JSON.stringify(o));
 for(const o of r.slice(0,3)){ok(o.sea>1200,o.pl+': odbicie zmienia '+o.sea+' pikseli tafli (> 1200)');ok(o.land<=o.noise+40,o.pl+': poza taflą zmian '+o.land+' (szum dwóch zrzutów '+o.noise+')');ok(o.moc>.9&&o.moc0===0,o.pl+': woda „prosta” wyłącza odbicie w shaderze (siła '+o.moc+' → '+o.moc0+')')}
 ok(r[3].moc===0,'PIASKOWA bez morza: odbicie nie liczy się wcale');
 }catch(e){fail++;console.log('FAIL '+e.stack)}const errs=s.errs||s.errors||[];ok(!errs.length,'błędów strony '+errs.length+' '+errs.slice(0,2));console.log(fail?fail+' FAIL':'ODBICIA PASS');await (s.close?.()||s.br?.close?.());process.exit(fail?1:0)})();
