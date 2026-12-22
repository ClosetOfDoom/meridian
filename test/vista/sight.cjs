const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage();
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');
 if(!['127.0.0.1','localhost'].includes(url.hostname))throw Error('Local server only');
 if(process.env.MERIDIAN_THREE)await p.route('**/three/build/three.module.js',r=>r.fulfill({path:require('path').join(process.env.MERIDIAN_THREE,'build/three.module.js'),headers:{'content-type':'application/javascript'}}));
 await p.route('**/preview.html',r=>r.fulfill({contentType:'text/html',body:'<script type="importmap">'+JSON.stringify({imports:{three:'/three/build/three.module.js'}})+'</script>'}));
 await p.goto(new URL('preview.html',url).href);
 console.log(await p.evaluate(async()=>{
  const T=await import('three'),{clearView}=await import('./motion/sight.js');
  const r=new T.WebGLRenderer(),s=new T.Scene(),c=new T.PerspectiveCamera(70,1,.1,1000),out=new T.WebGLRenderTarget(128,128);
  const target={pos:new T.Vector3(0,0,-40)};
  for(const height of [0,26]){
  const tree=new T.InstancedMesh(new T.PlaneGeometry(200,200),clearView(new T.MeshBasicMaterial({color:0x00ff00}),target,height),1);
  tree.frustumCulled=false;s.add(tree);s.background=new T.Color(0xff0000);r.setRenderTarget(out);
  function pixel(x,y=64){const z=new Uint8Array(4);r.readRenderTargetPixels(out,x,y,1,1,z);return z[0]>220?'R':z[1]>220?'G':'?'}
  for(let i=0;i<8;i++){
   const yaw=i*Math.PI/4;c.rotation.y=yaw;
   target.pos.set(0,0,-40).applyQuaternion(c.quaternion);
   // kontrakt glade4: blizej niz ok. 48% odleglosci do bohatera kadr jest odsloniety caly (kamera w koronach),
   // dalej odsloniety tylko obszar postaci i celowania, za bohaterem nic nie znika
   for(const [d,expect] of [[2,'RR'],[12,'RR'],[36,'RG'],[60,'GG']]){
    tree.setMatrixAt(0,new T.Matrix4().makeRotationY(yaw).setPosition(target.pos.clone().multiplyScalar(d/40)));tree.instanceMatrix.needsUpdate=true;
    r.render(s,c);const got=pixel(64)+pixel(119);if(got!==expect)throw Error([yaw,d,expect,got])
   }
  }
  s.remove(tree);tree.geometry.dispose();tree.material.dispose();}
  return 'PASS 64'
 }))
 }finally{await browser.close()}
})()
