'use strict';
/* LASY BIOMOW: atlas impostorow z tych samych siatek i atlasu, ktore rysuje gra. node tools/assets/las/impostory.cjs BIOM [px=160]
   Uklad jak na NEMEI: 8 azymutow x 2 obiekty w wierszu, 3 wysokosci kamery; obiekt k: kolumna 8*(k%2)+az, wiersz 3*floor(k/2)+el.
   Obiekty: 6 drzew (OPIS[biom].drzewa) i 2 gaje na daleki plan. Wynik w assets/forge/las_BIOM: dal.webp, dal_n.webp, dal.json.
   Wymaga: NODE_PATH z playwright, MERIDIAN_CHROME, MERIDIAN_THREE, sharp z globalnego @gltf-transform/cli. */
// gaj: duze [x, z, drzewo, skala], wypelnienie n drzew ze zbioru w promieniu R; dol = o ile schowac pnie pod grunt
const OPIS={sarga:{tlo:[92,74,68],pliki:['olbrzym','srednie'],drzewa:['zarnik0','iglica0','komin0','miedziak0','czara0','kandelabr0'],
 gaje:[{duze:[[-20,12,'zarnik0',.92],[19,14,'zarnik0',.80],[2,-21,'zarnik0',.88],[25,-14,'iglica0',.60]],n:16,zbior:['miedziak0','kandelabr0','miedziak0','miedziak0'],skala:[1.05,1.0,1.1],R:46,dol:3},{duze:[[-20,-8,'iglica0',.92],[16,-15,'iglica0',.70],[4,20,'iglica0',.82],[-10,16,'komin0',.90],[24,12,'komin0',.8]],n:12,zbior:['kandelabr0','miedziak0','kandelabr0','czara0'],skala:[1.0,1.0,1.1],R:46,dol:2}]},
 piaskowa:{tlo:[150,104,66],pliki:['olbrzym','srednie'],drzewa:['butla0','iglica0','grzyb0','kolczan0','kaktus0','palma0'],
 gaje:[{duze:[[-20,12,'iglica0',.95],[15,16,'iglica0',.70],[4,-20,'iglica0',.80],[26,-10,'grzyb0',1.0],[-8,24,'grzyb0',.90]],n:14,zbior:['kolczan0','kaktus0','kolczan0','kolczan0'],skala:[1.0,1.0,1.1],R:46,dol:2},{duze:[[-22,-8,'butla0',.92],[20,-14,'butla0',.80],[4,22,'butla0',.98],[-6,-24,'iglica0',.55]],n:15,zbior:['kaktus0','kolczan0','kaktus0','kaktus0'],skala:[1.0,1.0,1.1],R:46,dol:2}]},
 velin:{tlo:[92,108,92],pliki:['olbrzym','srednie'],drzewa:['skrzyp0','smok0','cyprys0','skrzyp1','cyprys1','paproc0'],
 gaje:[{duze:[[-20,12,'skrzyp0',.96],[17,14,'skrzyp0',.84],[2,-20,'skrzyp0',.90],[-6,20,'skrzyp0',.74],[24,-12,'skrzyp0',.80]],n:22,zbior:['skrzyp1','skrzyp1','cyprys1','skrzyp1'],skala:[1.2,1.0,1.1],R:46,dol:4},{duze:[[-22,-8,'smok0',.92],[19,-15,'cyprys0',1.0],[4,22,'smok0',1.0],[-10,18,'cyprys0',.92]],n:20,zbior:['cyprys1','cyprys1','skrzyp1','cyprys1'],skala:[1.2,1.0,1.1],R:46,dol:4}]},
 lodowa:{tlo:[176,192,206],pliki:['olbrzym','srednie'],drzewa:['swierk0','limba0','swierk1','modrzew0','swierk2','suchar0'],
 gaje:[{duze:[[-20,12,'swierk0',.92],[19,10,'swierk1',.80],[-2,-22,'swierk0',.86],[4,16,'swierk1',.74]],n:22,zbior:['swierk2','swierk2','swierk2','modrzew0'],skala:[1.25,1.0,1.1],R:46,dol:5},{duze:[[-23,-8,'swierk1',.82],[18,-17,'swierk0',.84],[3,22,'limba0',.94],[-9,16,'swierk0',.76]],n:22,zbior:['swierk2','modrzew0','swierk2','swierk2'],skala:[1.25,1.0,1.1],R:46,dol:5}]},
 zielona:{pliki:['olbrzym','srednie'],drzewa:['dab0','buk0','lipa0','brzoza0','klon0','jarzab0'],
 gaje:[{duze:[[-20,14,'dab0',.80],[21,9,'lipa0',.86],[-3,-24,'buk0',.84]],n:20,zbior:['klon0','lipa0','brzoza0','klon0'],skala:[1.05,1.0,1.1],R:46,dol:9},{duze:[[-22,-10,'buk0',.80],[20,-18,'dab0',.78],[4,24,'lipa0',.90],[-14,18,'buk0',.86]],n:20,zbior:['klon0','brzoza0','klon0','jarzab0'],skala:[1.05,1.0,1.1],R:46,dol:9}]}};
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{execSync}=require('node:child_process');
const sharp=require(path.join(execSync('npm root -g').toString().trim(),'@gltf-transform','cli','node_modules','sharp'));
const BIOM=process.argv[2],O=OPIS[BIOM],ROOT=path.resolve(__dirname,'..','..','..'),out=path.join(ROOT,'assets','forge','las_'+BIOM);if(!O)throw Error('nieznany biom '+BIOM);const PX=+(process.argv[3]||160),SS=4;
(async()=>{
 const br=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME,args:['--ignore-gpu-blocklist','--use-angle=d3d11']}),p=await br.newPage();
 p.on('pageerror',e=>{console.log('BŁĄD',e.message);process.exitCode=1});p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,600))});
 await p.route('http://x/**',r=>{const u=decodeURIComponent(new URL(r.request().url()).pathname);if(u==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>'});
  return r.fulfill({path:u.startsWith('/three/')?path.join(process.env.MERIDIAN_THREE,u.slice(7)):path.join(ROOT,u.slice(1)),contentType:u.endsWith('.js')?'application/javascript':u.endsWith('.webp')?'image/webp':'application/octet-stream'})});
 await p.goto('http://x/');
 await p.evaluate(async({PX,SS,BIOM,O})=>{
  const TLO=O.tlo||[62,88,30],T=await import('three'),{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js'),{MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js');
  const V=(...a)=>new T.Vector3(...a),R=new T.WebGLRenderer({antialias:false}),L=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),M={},N=PX*SS;
  const D=`/assets/forge/las_${BIOM}/`;for(const n of O.pliki)(await L.loadAsync(D+n+'.glb')).scene.traverse(o=>{if(o.isMesh)M[o.name]=o});
  const I=await (await fetch(D+BIOM+'.json')).json(),tx=await new T.TextureLoader().loadAsync(D+'kolor.webp');tx.wrapT=T.RepeatWrapping;tx.flipY=false;tx.anisotropy=8;tx.colorSpace=T.NoColorSpace;
  const mat=no=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:{value:tx}},vertexShader:`attribute vec4 color;varying vec2 vu;varying vec3 n,w;varying vec4 c;void main(){vu=uv;c=color;n=mat3(modelMatrix)*normal;vec4 q=modelViewMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*q;}`,
   // barwa: tekstura (sRGB) razy odcień wierzchołka przeniesiony do sRGB, bez światła
   fragmentShader:`uniform sampler2D t;varying vec2 vu;varying vec3 n,w;varying vec4 c;void main(){vec4 a=texture2D(t,vu);if(a.a<.42)discard;if(c.a>.5&&abs(normalize(cross(dFdx(w),dFdy(w))).z)<.16)discard;${no?'gl_FragColor=vec4(normalize(n)*.5+.5,1.);':'gl_FragColor=vec4(pow(pow(a.rgb,vec3(2.2))*c.rgb*2.,vec3(1./2.2)),1.);'}}`});
  const mC=mat(0),mN=mat(1),objs=[],one=(n,x=0,z=0,s=1,ry=0,y=0)=>{const src=M[n],o=new T.Mesh(src.geometry,mC);src.updateWorldMatrix(true,false);const g=new T.Group();src.matrixWorld.decompose(o.position,o.quaternion,o.scale);g.add(o);g.position.set(x,y,z);g.scale.setScalar(s);g.rotation.y=ry;return g};
  for(const f of O.drzewa){const g=new T.Group(),i=I[f];g.add(one(f+'_l0'));objs.push({n:f,g,r:Math.hypot(i.H/2,i.zasieg*1.05)*.98,h:i.H/2})}
  O.gaje.forEach((G,k)=>{const g=new T.Group();let s=17+k*31;const rnd=()=>(s=s*16807%2147483647)/2147483647;
   for(const [x,z,n,q] of G.duze)g.add(one(n+'_l1',x,z,q+.12*rnd(),rnd()*6.28,-G.dol));
   for(let j=0;j<G.n;j++){const a=j*2.4,q=Math.sqrt((j+.5)/G.n)*G.R,n=G.zbior[j%G.zbior.length];g.add(one(n+'_l1',Math.cos(a)*q,Math.sin(a)*q,(n[0]==='l'?.55:1)*(G.skala[0]+.3*rnd()-.2*q/G.R),rnd()*6.28,-G.dol*.6-8*(q/G.R)**2))}
   objs.push({n:'gaj'+k,g,r:67,h:46})});
  const S=new T.Scene(),rt=new T.WebGLRenderTarget(N,N,{colorSpace:T.NoColorSpace}),cam=new T.OrthographicCamera(-1,1,1,-1,1,1200),buf=new Uint8Array(N*N*4),bn=new Uint8Array(N*N*4),W=16*PX,H=12*PX,C=new Uint8Array(W*H*4),NN=new Uint8Array(W*H*3).fill(128),EL=[.07,.56,1.13];
  R.outputColorSpace=T.LinearSRGBColorSpace;
  objs.forEach((o,k)=>{S.add(o.g);for(let e=0;e<3;e++)for(let a=0;a<8;a++){
   const az=a*Math.PI/4,v=V(Math.sin(az)*Math.cos(EL[e]),Math.sin(EL[e]),Math.cos(az)*Math.cos(EL[e])),q=o.r;cam.left=cam.bottom=-q;cam.right=cam.top=q;cam.updateProjectionMatrix();cam.position.set(0,o.h,0).addScaledVector(v,600);cam.up.set(0,1,0);cam.lookAt(0,o.h,0);cam.updateMatrixWorld();
   for(const [m,b] of [[mC,buf],[mN,bn]]){o.g.traverse(x=>{if(x.isMesh)x.material=m});R.setRenderTarget(rt);R.setClearColor(0,0);R.clear();R.render(S,cam);R.readRenderTargetPixels(rt,0,0,N,N,b)}
   const X=(8*(k%2)+a)*PX,Y=(3*(k>>1)+e)*PX; // wiersz 0 = góra obrazu
   for(let y=0;y<PX;y++)for(let x=0;x<PX;x++){let c=[0,0,0],n=[0,0,0],w=0;for(let j=0;j<SS;j++)for(let i=0;i<SS;i++){const u=((N-1-(y*SS+j))*N+x*SS+i)*4;if(buf[u+3]>127){w++;for(let l=0;l<3;l++){c[l]+=buf[u+l];n[l]+=bn[u+l]}}}
    const t=(Y+y)*W+X+x;if(w){for(let l=0;l<3;l++){C[t*4+l]=c[l]/w;NN[t*3+l]=n[l]/w}C[t*4+3]=x<2||y<2||x>PX-3||y>PX-3?0:Math.min(255,w/(SS*SS)*255)}}
   }S.remove(o.g)});
  // rozlanie barwy na przezroczyste tło w obrębie klatki (mipmapy bez ciemnych obwódek)
  for(let f=0;f<16*12;f++){const X=f%16*PX,Y=(f/16|0)*PX;let ask=[];const has=new Uint8Array(PX*PX);for(let y=0;y<PX;y++)for(let x=0;x<PX;x++)has[y*PX+x]=C[((Y+y)*W+X+x)*4+3]?1:0;
   for(let it=0;it<14;it++){const add=[];for(let y=0;y<PX;y++)for(let x=0;x<PX;x++){if(has[y*PX+x])continue;let c=[0,0,0],n=[0,0,0],w=0;for(const [i,j] of [[0,1],[1,0],[0,-1],[-1,0]]){const xx=x+i,yy=y+j;if(xx<0||yy<0||xx>=PX||yy>=PX||!has[yy*PX+xx])continue;const t=(Y+yy)*W+X+xx;w++;for(let l=0;l<3;l++){c[l]+=C[t*4+l];n[l]+=NN[t*3+l]}}if(w)add.push([x,y,c.map(q=>q/w),n.map(q=>q/w)])}
    for(const [x,y,c,n] of add){const t=(Y+y)*W+X+x;has[y*PX+x]=1;for(let l=0;l<3;l++){C[t*4+l]=c[l];NN[t*3+l]=n[l]}}}
   for(let y=0;y<PX;y++)for(let x=0;x<PX;x++)if(!has[y*PX+x]){const t=(Y+y)*W+X+x;C[t*4]=TLO[0];C[t*4+1]=TLO[1];C[t*4+2]=TLO[2]}}
  window.C=C;window.NN=NN;window.meta={px:PX,kolumny:16,wiersze:12,wysokosci:EL,obiekty:Object.fromEntries(objs.map((o,k)=>[o.n,{k,r:+o.r.toFixed(2),h:+o.h.toFixed(2)}]))};
 },{PX,SS,BIOM,O});
 const W=16*PX,H=12*PX,grab=async n=>{const parts=[];const len=await p.evaluate(n=>window[n].length,n);for(let i=0;i<len;i+=3e6)parts.push(Buffer.from(await p.evaluate(([n,i])=>{const a=window[n].subarray(i,i+3e6);let s='';for(let k=0;k<a.length;k+=8190)s+=btoa(String.fromCharCode(...a.subarray(k,k+8190)));return s},[n,i]),'base64'));return Buffer.concat(parts)};
 const C=await grab('C'),N=await grab('NN');
 await sharp(C,{raw:{width:W,height:H,channels:4}}).webp({quality:80,alphaQuality:85,effort:6,exact:true}).toFile(out+'/dal.webp');
 await sharp(N,{raw:{width:W,height:H,channels:3}}).resize(W/2,H/2).webp({quality:80,effort:6}).toFile(out+'/dal_n.webp');
 fs.writeFileSync(out+'/dal.json',JSON.stringify(await p.evaluate(()=>meta)));
 for(const f of ['dal.webp','dal_n.webp'])console.log('ZAPIS',f,(fs.statSync(out+'/'+f).size/1024).toFixed(0)+' KB');await br.close()})();
