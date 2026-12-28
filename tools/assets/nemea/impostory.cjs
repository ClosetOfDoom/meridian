'use strict';
/* LAS NEMEI: atlas impostorów z tych samych siatek i atlasu, które rysuje gra. node tools/assets/nemea/impostory.cjs assets/forge/nemea_atlas [px=160]
   Kolumny: 8 azymutów × 2 obiekty; wiersze: 3 wysokości kamery na parę obiektów. Obiekt k: kolumna 8*(k%2)+az, wiersz 3*floor(k/2)+el.
   Obiekty: olbrzym0-2, srodkowe0-2, gaj0, gaj1 (gaj = kępa drzew na daleki plan), bagienne0-1 (assets/forge/las_nemea). Wynik: nemea_dal.webp (barwa + alfa), nemea_dal_n.webp (normalna, RGB), nemea_dal.json.
   Wymaga: NODE_PATH z playwright, MERIDIAN_CHROME, MERIDIAN_THREE, sharp z globalnego @gltf-transform/cli. */
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{execSync}=require('node:child_process');
const sharp=require(path.join(execSync('npm root -g').toString().trim(),'@gltf-transform','cli','node_modules','sharp'));
const out=path.resolve(process.argv[2]),PX=+(process.argv[3]||160),SS=4,ROOT=path.resolve(__dirname,'..','..','..'),RZ=15;
(async()=>{
 const br=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME,args:['--ignore-gpu-blocklist','--use-angle=d3d11']}),p=await br.newPage();
 p.on('pageerror',e=>{console.log('BŁĄD',e.message);process.exitCode=1});p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,600))});
 await p.route('http://x/**',r=>{const u=decodeURIComponent(new URL(r.request().url()).pathname);if(u==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>'});
  return r.fulfill({path:u.startsWith('/three/')?path.join(process.env.MERIDIAN_THREE,u.slice(7)):path.join(ROOT,u.slice(1)),contentType:u.endsWith('.js')?'application/javascript':u.endsWith('.webp')?'image/webp':'application/octet-stream'})});
 await p.goto('http://x/');
 await p.evaluate(async({PX,SS,RZ})=>{
  const T=await import('three'),{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js'),{MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js');
  const V=(...a)=>new T.Vector3(...a),R=new T.WebGLRenderer({antialias:false}),L=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),M={},N=PX*SS;
  for(const n of ['olbrzym','srodkowe','podszyt'])(await L.loadAsync(`/assets/forge/nemea_${n}/nemea_${n}.glb`)).scene.traverse(o=>{if(o.isMesh){M[o.name]=o;const u=o.geometry.attributes.uv,a=new Float32Array(u.count*2);for(let i=0;i<u.count;i++){a[i*2]=u.getX(i)*.8;a[i*2+1]=u.getY(i)}o.geometry.setAttribute('uv',new T.BufferAttribute(a,2))}}); // stare siatki: atlas ma od pasa bagna 2560 px
  (await L.loadAsync('/assets/forge/las_nemea/bagno.glb')).scene.traverse(o=>{if(o.isMesh)M[o.name]=o});
  const I=await (await fetch('/assets/forge/nemea_atlas/nemea.json')).json(),I2=await (await fetch('/assets/forge/las_nemea/nemea.json')).json(),tx=await new T.TextureLoader().loadAsync('/assets/forge/nemea_atlas/nemea_kolor.webp');tx.wrapT=T.RepeatWrapping;tx.flipY=false;tx.anisotropy=8;tx.colorSpace=T.NoColorSpace;
  const mat=no=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:{value:tx}},vertexShader:`attribute vec4 color;varying vec2 vu;varying vec3 n;varying vec4 c;void main(){vu=uv;c=color;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   // barwa: tekstura (sRGB) razy odcień wierzchołka przeniesiony do sRGB, bez światła
   fragmentShader:`uniform sampler2D t;varying vec2 vu;varying vec3 n;varying vec4 c;void main(){vec4 a=texture2D(t,vu);if(a.a<.42)discard;${no?'gl_FragColor=vec4(normalize(n)*.5+.5,1.);':'gl_FragColor=vec4(pow(pow(a.rgb,vec3(2.2))*c.rgb*2.,vec3(1./2.2)),1.);'}}`});
  const mC=mat(0),mN=mat(1),objs=[],one=(n,x=0,z=0,s=1,ry=0,y=0)=>{const src=M[n],o=new T.Mesh(src.geometry,mC);src.updateWorldMatrix(true,false);const g=new T.Group();src.matrixWorld.decompose(o.position,o.quaternion,o.scale);g.add(o);g.position.set(x,y,z);g.scale.setScalar(s);g.rotation.y=ry;return g};
  for(const f of ['olbrzym','srodkowe'])for(let k=0;k<3;k++){const g=new T.Group(),i=I[f+k];g.add(one(`${f}${k}_l0`));objs.push({n:f+k,g,r:Math.hypot(i.H/2,i.zasieg*1.05)*.98,h:i.H/2})}
  for(let k=0;k<2;k++){ // gaj: 3-4 olbrzymy i środkowa warstwa w kole, brzeg opada
   const g=new T.Group();let s=17+k*31;const rnd=()=>(s=s*16807%2147483647)/2147483647;
   const big=k?[[-22,-10],[20,-20],[4,24],[-14,20]]:[[-18,14],[22,6],[-4,-24]];big.forEach(([x,z],j)=>g.add(one(`olbrzym${(j+k)%3}_l1`,x,z,.80+.16*rnd(),rnd()*6.28,-8)));
   for(let j=0;j<26;j++){const a=j*2.4,q=Math.sqrt((j+.5)/26)*47;g.add(one(`srodkowe${j%3}_l1`,Math.cos(a)*q,Math.sin(a)*q,1.05+.35*rnd()-.25*q/47,rnd()*6.28,-6-8*(q/47)**2))}
   objs.push({n:'gaj'+k,g,r:67,h:46})}
  for(let k=0;k<2;k++){const g=new T.Group(),i=I2['bagienne'+k];g.add(one(`bagienne${k}_l0`));objs.push({n:'bagienne'+k,g,r:Math.hypot(i.H/2,i.zasieg*1.05)*.98,h:i.H/2})}
  const S=new T.Scene(),rt=new T.WebGLRenderTarget(N,N,{colorSpace:T.NoColorSpace}),cam=new T.OrthographicCamera(-1,1,1,-1,1,1200),buf=new Uint8Array(N*N*4),bn=new Uint8Array(N*N*4),W=16*PX,H=RZ*PX,C=new Uint8Array(W*H*4),NN=new Uint8Array(W*H*3).fill(128),EL=[.07,.56,1.13];
  R.outputColorSpace=T.LinearSRGBColorSpace;
  objs.forEach((o,k)=>{S.add(o.g);for(let e=0;e<3;e++)for(let a=0;a<8;a++){
   const az=a*Math.PI/4,v=V(Math.sin(az)*Math.cos(EL[e]),Math.sin(EL[e]),Math.cos(az)*Math.cos(EL[e])),q=o.r;cam.left=cam.bottom=-q;cam.right=cam.top=q;cam.updateProjectionMatrix();cam.position.set(0,o.h,0).addScaledVector(v,600);cam.up.set(0,1,0);cam.lookAt(0,o.h,0);cam.updateMatrixWorld();
   for(const [m,b] of [[mC,buf],[mN,bn]]){o.g.traverse(x=>{if(x.isMesh)x.material=m});R.setRenderTarget(rt);R.setClearColor(0,0);R.clear();R.render(S,cam);R.readRenderTargetPixels(rt,0,0,N,N,b)}
   const X=(8*(k%2)+a)*PX,Y=(3*(k>>1)+e)*PX; // wiersz 0 = góra obrazu
   for(let y=0;y<PX;y++)for(let x=0;x<PX;x++){let c=[0,0,0],n=[0,0,0],w=0;for(let j=0;j<SS;j++)for(let i=0;i<SS;i++){const u=((N-1-(y*SS+j))*N+x*SS+i)*4;if(buf[u+3]>127){w++;for(let l=0;l<3;l++){c[l]+=buf[u+l];n[l]+=bn[u+l]}}}
    const t=(Y+y)*W+X+x;if(w){for(let l=0;l<3;l++){C[t*4+l]=c[l]/w;NN[t*3+l]=n[l]/w}C[t*4+3]=x<2||y<2||x>PX-3||y>PX-3?0:Math.min(255,w/(SS*SS)*255)}}
   }S.remove(o.g)});
  // rozlanie barwy na przezroczyste tło w obrębie klatki (mipmapy bez ciemnych obwódek)
  for(let f=0;f<16*RZ;f++){const X=f%16*PX,Y=(f/16|0)*PX;let ask=[];const has=new Uint8Array(PX*PX);for(let y=0;y<PX;y++)for(let x=0;x<PX;x++)has[y*PX+x]=C[((Y+y)*W+X+x)*4+3]?1:0;
   for(let it=0;it<14;it++){const add=[];for(let y=0;y<PX;y++)for(let x=0;x<PX;x++){if(has[y*PX+x])continue;let c=[0,0,0],n=[0,0,0],w=0;for(const [i,j] of [[0,1],[1,0],[0,-1],[-1,0]]){const xx=x+i,yy=y+j;if(xx<0||yy<0||xx>=PX||yy>=PX||!has[yy*PX+xx])continue;const t=(Y+yy)*W+X+xx;w++;for(let l=0;l<3;l++){c[l]+=C[t*4+l];n[l]+=NN[t*3+l]}}if(w)add.push([x,y,c.map(q=>q/w),n.map(q=>q/w)])}
    for(const [x,y,c,n] of add){const t=(Y+y)*W+X+x;has[y*PX+x]=1;for(let l=0;l<3;l++){C[t*4+l]=c[l];NN[t*3+l]=n[l]}}}
   for(let y=0;y<PX;y++)for(let x=0;x<PX;x++)if(!has[y*PX+x]){const t=(Y+y)*W+X+x;C[t*4]=52;C[t*4+1]=84;C[t*4+2]=30}}
  window.C=C;window.NN=NN;window.meta={px:PX,kolumny:16,wiersze:RZ,wysokosci:EL,obiekty:Object.fromEntries(objs.map((o,k)=>[o.n,{k,r:+o.r.toFixed(2),h:+o.h.toFixed(2)}]))};
 },{PX,SS,RZ});
 const W=16*PX,H=RZ*PX,grab=async n=>{const parts=[];const len=await p.evaluate(n=>window[n].length,n);for(let i=0;i<len;i+=3e6)parts.push(Buffer.from(await p.evaluate(([n,i])=>{const a=window[n].subarray(i,i+3e6);let s='';for(let k=0;k<a.length;k+=8190)s+=btoa(String.fromCharCode(...a.subarray(k,k+8190)));return s},[n,i]),'base64'));return Buffer.concat(parts)};
 const C=await grab('C'),N=await grab('NN');
 await sharp(C,{raw:{width:W,height:H,channels:4}}).webp({quality:80,alphaQuality:85,effort:6,exact:true}).toFile(out+'/nemea_dal.webp');
 await sharp(N,{raw:{width:W,height:H,channels:3}}).resize(W/2,H/2).webp({quality:80,effort:6}).toFile(out+'/nemea_dal_n.webp');
 fs.writeFileSync(out+'/nemea_dal.json',JSON.stringify(await p.evaluate(()=>meta)));
 for(const f of ['nemea_dal.webp','nemea_dal_n.webp'])console.log('ZAPIS',f,(fs.statSync(out+'/'+f).size/1024).toFixed(0)+' KB');await br.close()})();
