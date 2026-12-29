'use strict';
/* Widoczność bohatera na zimnych światach: lot pod słońce i postój na LODOWEJ i VELINIE, w dobrej pogodzie i w najgęstszej mgle.
   Mierzy prawdziwy obraz: średnia jasność pikseli bohatera (maska z różnicy klatek z nim i bez niego, bez poświaty) wobec pikseli tła wokół niego.
   Przed poprawką lot pod słońce na LODOWEJ dawał różnicę ok. 11 z 255. node test/wild/widocznosc.cjs <url>  (KADRY=przedrostek zapisuje zrzuty) */
const {open}=require('../chronicle/gracz.cjs');const MIN=40;let zle=0;
const ok=(n,w,i)=>{console.log((w?'PASS ':'FAIL ')+n+' '+JSON.stringify(i));if(!w)zle++};
(async()=>{const s=await open(process.argv[2],{render:true,rt:true,inv:true,w:1280,h:720,rng:7}),p=s.p;
 await p.evaluate(()=>{const T=G.THREE,H=G.H,v3=(x,y,z)=>new T.Vector3(x,y,z),fr=()=>new Promise(r=>requestAnimationFrame(r)),sec=async t=>{const e=performance.now()+t*1000;while(performance.now()<e)await fr()};G.gfx.setPreset('high',false);
  window.WID=async(n,e,lot,pogoda)=>{const b=F.planets.find(b=>b.n===n&&!b.made),sn=(b.sun||G.sunDir).clone().normalize(),t=v3(0,1,0).cross(sn).normalize(),d=sn.clone().multiplyScalar(e).addScaledVector(t,Math.sqrt(1-e*e)).normalize();
   F.restorePos({pl:b.n,rel:d.clone().multiplyScalar(1.02).toArray(),landed:true,h:1});G.S.hover=false;await sec(3);
   const q=b.ctr.clone().addScaledVector(d,F.heightAt(b,d)+190);if(lot){F.landed=null;H.pos.copy(q);H.gv.setScalar(0);H.spd=0;G.S.hover=true;H.q.setFromUnitVectors(v3(0,0,1),sn)}
   F.weather.set(pogoda,true);const g=H.pos.clone().addScaledVector(sn,9000);for(let i=0;i<70;i++){if(lot){H.pos.copy(q);H.gv.setScalar(0);H.spd=0}B.turn(g,.12);await fr()} // stała wysokość także przy małej liczbie klatek
   // jedna chwila gry, kilka wersji tej samej klatki
   const raf=window.requestAnimationFrame,Q=[];window.requestAnimationFrame=f=>Q.push(f);await new Promise(r=>setTimeout(r,120));
   try{const cv=G.renderer.domElement,gl=G.renderer.getContext(),N=[180,220],bloom=G.composer.passes.find(q=>q.constructor.name==='UnrealBloomPass'),B0=bloom.enabled;
    const px=()=>{G.composer.render(0);const v=H.pos.clone().project(G.camera),x=(v.x*.5+.5)*cv.width|0,y=(v.y*.5+.5)*cv.height|0,a=new Uint8Array(N[0]*N[1]*4);gl.readPixels(x-N[0]/2,y-N[1]/2,N[0],N[1],gl.RGBA,gl.UNSIGNED_BYTE,a);return a},lu=(a,i)=>.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];
    px();const img=px();bloom.enabled=false;const z=px();G.heroRoot.visible=false;const bez=px();G.heroRoot.visible=true;bloom.enabled=B0;
    let h=0,k=0,o=0,m=0;for(let i=0;i<z.length;i+=4){if(Math.abs(lu(z,i)-lu(bez,i))>4){h+=lu(img,i);k++}else{o+=lu(img,i);m++}}
    return {bohater:+(h/k).toFixed(1),tlo:+(o/m).toFixed(1),pikseli:k,pogoda:F.weather.state,swiat:n}}
   finally{window.requestAnimationFrame=raf;Q.forEach(f=>raf(f))}}});
 for(const [opis,...a] of [['LODOWA, lot pod słońce','LODOWA',.3,true,'clear'],['LODOWA, lot w zamieci','LODOWA',.3,true,'blizzard'],['VELIN, lot pod słońce','VELIN',.3,true,'clear'],['VELIN, lot we mgle','VELIN',.3,true,'haar']]){
  const r=await p.evaluate(a=>WID(...a),a);if(process.env.KADRY)await p.screenshot({path:process.env.KADRY+a[0]+'-'+a[3]+'.jpg',type:'jpeg'});ok(opis+': bohater odcina się od tła o co najmniej '+MIN,r.pikseli>800&&Math.abs(r.tlo-r.bohater)>=MIN,r)}
 ok('bez błędów strony',!s.errors.length,s.errors.slice(0,3));await s.close();console.log('WYNIK: '+(zle?'FAIL ('+zle+')':'PASS'));process.exit(zle?1:0)})().catch(e=>{console.error(e);process.exit(1)});
