const {chromium}=require('playwright'),assert=require('node:assert/strict');
// Kontrakt vista5, przypadki brzegowe clearView (motion/sight.js), test pikselowy:
//  1) kamera wewnatrz korony drzewa stojacego OBOK linii wzroku: korona rozplywa sie (dither), kadr nie jest zielona sciana,
//  2) liscie blizej niz 1.2 j. od obiektywu zawsze odrzucone,
//  3) mala roslina (height 0 -> 3 j.) na linii wzroku zanika, ta sama obok linii zostaje,
//  4) drzewo daleko obok kadru (peryferia) nietkniete.
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');
 if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('Local server only');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))});
 // Lokalnie three nie lezy w katalogu gry: podaj je z MERIDIAN_THREE (jak w atlas/ustawienia).
 if(process.env.MERIDIAN_THREE)await p.route('**/three/build/three.module.js',r=>r.fulfill({path:require('node:path').join(process.env.MERIDIAN_THREE,'build/three.module.js'),headers:{'content-type':'text/javascript'}}));
 await p.route('**/glade-test.html',r=>r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./three/build/three.module.js"}}</script>'}));
 await p.goto(new URL('glade-test.html',url).href);
 console.log(await p.evaluate(async()=>{
  const T=await import('three'),{clearView}=await import('./motion/sight.js');
  const N=128,r=new T.WebGLRenderer(),s=new T.Scene(),c=new T.PerspectiveCamera(70,1,.1,500);
  r.setSize(N,N);const gl=r.getContext();s.background=new T.Color(0xff0000);
  const hero={pos:new T.Vector3(0,-2.6,-40)};
  const frac=()=>{const b=new Uint8Array(N*N*4);gl.readPixels(0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,b);let g=0;for(let i=0;i<b.length;i+=4)if(b[i+1]>127)g++;return g/(N*N)};
  function shot(geo,height,mats){
   const m=new T.InstancedMesh(geo,clearView(new T.MeshBasicMaterial({color:0x00ff00,side:T.DoubleSide}),hero,height),mats.length);m.frustumCulled=false;
   mats.forEach((x,i)=>m.setMatrixAt(i,x));s.add(m);r.render(s,c);const f=frac();s.remove(m);m.material.dispose();
   const q=new T.InstancedMesh(geo,new T.MeshBasicMaterial({color:0x00ff00,side:T.DoubleSide}),mats.length);q.frustumCulled=false;
   mats.forEach((x,i)=>q.setMatrixAt(i,x));s.add(q);r.render(s,c);const g=frac();s.remove(q);q.material.dispose();
   return [f,g]
  }
  const out=[];
  // 1) korona (kula r=9 na wysokosci 18 modelu 24) wokol kamery, pien 7 j. w bok od linii wzroku
  {const crown=new T.SphereGeometry(9,24,16).translate(0,18,0);const [f,g]=shot(crown,24,[new T.Matrix4().makeTranslation(7,-18,0)]);
   if(!(g>.9))throw Error('scena 1 bez korony w kadrze '+g);if(f>.2)throw Error('kamera w koronie: kadr zaslaniety '+f.toFixed(3));out.push('korona '+f.toFixed(2)+'/'+g.toFixed(2))}
  // 2) plaszczyzna 0.8 j. przed obiektywem, daleko od linii wzroku w modelu (instancja 30 j. w bok, geometria przesunieta)
  {const plane=new T.PlaneGeometry(40,40).translate(-30,30,0);const [f,g]=shot(plane,24,[new T.Matrix4().makeTranslation(30,-30,-.8)]);
   if(!(g>.9))throw Error('scena 2 '+g);if(f>0)throw Error('liscie na obiektywie '+f.toFixed(3));out.push('obiektyw '+f.toFixed(2))}
  // 3) kepka trawy (stozek 3 j.) na linii wzroku i obok
  {const tuft=new T.ConeGeometry(1.6,3,8).translate(0,1.5,0);
   const [on,ong]=shot(tuft,0,[new T.Matrix4().makeTranslation(0,-2.2,-12)]);
   const [off,offg]=shot(tuft,0,[new T.Matrix4().makeTranslation(-9,-4.5,-20)]);
   if(!(ong>.01&&offg>.002))throw Error('scena 3 '+[ong,offg]);
   if(on/ong>.2)throw Error('trawa na linii wzroku nie zanika '+(on/ong).toFixed(3));
   if(off/offg<.97)throw Error('trawa obok zmieniona '+(off/offg).toFixed(3));out.push('trawa '+(on/ong).toFixed(2)+'/'+(off/offg).toFixed(2))}
  // 4) peryferia: drzewo 25 j. w bok
  {const box=new T.BoxGeometry(6,24,6).translate(0,12,0);const [f,g]=shot(box,24,[new T.Matrix4().makeTranslation(-26,-14,-35)]);
   if(!(g>.01))throw Error('scena 4 '+g);if(f/g<.97)throw Error('peryferia zmienione '+(f/g).toFixed(3));out.push('peryferia '+(f/g).toFixed(2))}
  return 'Foliage pixel test (vista5) PASS: '+out.join(', ')
 }));
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
