const {chromium}=require('playwright'),assert=require('node:assert/strict');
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
  const r=new T.WebGLRenderer(),s=new T.Scene(),c=new T.PerspectiveCamera(70,1,.1,500);
  r.setSize(128,128);const gl=r.getContext();
  const mat=clearView(new T.MeshBasicMaterial({color:0x00ff00}),{pos:new T.Vector3(0,-12,-45)},24);
  const m=new T.InstancedMesh(new T.PlaneGeometry(200,200),mat,1);s.add(m);m.frustumCulled=false;
  const rgba=new Uint8Array(4),green=(x,y)=>{gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba);return rgba[1]>127};
  for(const z of [1,13,28,40,44,55]){
   m.setMatrixAt(0,new T.Matrix4().makeTranslation(0,0,-z));m.instanceMatrix.needsUpdate=true;r.render(s,c);
   for(const y of [39,46,54,64])if(green(64,y)!==(z===55))throw Error('center '+[z,y]);
   if(z<19&&green(3,3))throw Error('camera inside leaves');
   if(z>=40&&!green(3,3))throw Error('lost periphery')
  }
  return 'Foliage pixel test PASS'
 }));
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
