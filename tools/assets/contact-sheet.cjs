'use strict';
// contact-sheet: arkusz wielu modeli w three r160 przy tym samym swietle co gra (game.js: RoomEnvironment .55, slonce 3.2, polkula, wypelnienie, ACES 1.05).
// node tools/assets/contact-sheet.cjs --out arkusz.jpg [--toon] [--views 3] [--cell 230] [--cols 2] [--clip walk --t 0.3] [--labels a,b] a.glb b.glb#body1 ... (po # nazwa jednej siatki z pliku)
// Wiersz modelu = [przod 3/4, bok, tyl 3/4]. --toon: material obsady z motion/cast.js (MeshToon + emisja .32); --auto: toon dla npc_/mob_/animal_, reszta standard.
// NODE_PATH z playwright, MERIDIAN_THREE = katalog three@0.160.0, MERIDIAN_CHROME; port FORGE_PORT (domyslnie 4187 + 1).
const path=require('path'),fs=require('fs'),http=require('http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..','..');
const a=process.argv.slice(2),opt=k=>{const i=a.indexOf(k);return i>=0?a[i+1]:null};
const valued=['--out','--views','--cell','--cols','--clip','--t','--labels'];
const files=a.filter((x,i)=>!x.startsWith('--')&&!valued.includes(a[i-1]));
if(!files.length||!opt('--out')){console.error('uzycie: contact-sheet.cjs --out x.jpg [--toon|--auto] a.glb ...');process.exit(2)}
const three=process.env.MERIDIAN_THREE||path.join(root,'test/compat/node_modules/three');
const html=`<!doctype html><meta charset=utf-8><style>body{margin:0;background:#20242c}</style><canvas id=c></canvas>
<script type=importmap>{"imports":{"three":"/__three/build/three.module.js","three/addons/":"/__three/examples/jsm/"}}</script><script type=module>
import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const O=window.__OPT;const C=O.cell,V=O.views,cols=O.cols,n=O.files.length,W=C*V*cols,H=(C+18)*Math.ceil(n/cols);
const cv=document.getElementById('c');const r=new T.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(W,H);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;r.setScissorTest(true);
const env=new T.PMREMGenerator(r).fromScene(new RoomEnvironment(),.04).texture;
const tg=(()=>{const d=new Uint8Array([40,40,40,255,110,110,110,255,190,190,190,255,255,255,255,255]);const t=new T.DataTexture(d,4,1,T.RGBAFormat);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t})();
const L=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);const out=[];
for(let i=0;i<n;i++){
 const s=new T.Scene();s.background=new T.Color(0x3a4250);s.environment=env;s.environmentIntensity=.55;
 const sun=new T.DirectionalLight(0xfff0d0,3.2);sun.position.set(.8,.75,.9);s.add(sun);s.add(new T.HemisphereLight(0x6a5cff,0x1a0f33,.9));const f=new T.DirectionalLight(0xff9a4a,.6);f.position.set(-.6,-.3,.8);s.add(f);
 const cx=(i%cols)*C*V,cy=H-(Math.floor(i/cols)+1)*(C+18);
 try{
 const g=await L.loadAsync(O.files[i]);if(O.sub[i])g.scene.traverse(o=>{if(o.isMesh&&o.name!==O.sub[i])o.visible=false});let tri=0;const nm=O.files[i].split('/').pop();
 const toon=O.toon||(O.auto&&/(npc|mob|animal)_/.test(nm));
 g.scene.traverse(o=>{if(!o.isMesh||!o.visible)return;tri+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;o.frustumCulled=false;
  if(toon){const m=o.material,map=m.map;o.material=new T.MeshToonMaterial({map,vertexColors:m.vertexColors,color:0xffffff,gradientMap:tg,emissive:0xffffff,emissiveMap:map,emissiveIntensity:map?.32:.0})}});
 if(O.clip){const c=g.animations.find(x=>x.name===O.clip);if(c){const m=new T.AnimationMixer(g.scene);m.clipAction(c).play();m.setTime(O.t*c.duration)}}
 g.scene.updateMatrixWorld(true);s.add(g.scene);
 const b=new T.Box3(),t2=new T.Box3();g.scene.traverse(o=>{if(!o.isMesh||!o.visible)return;if(o.isSkinnedMesh){o.skeleton.update();o.computeBoundingBox();t2.copy(o.boundingBox)}else{o.geometry.computeBoundingBox();t2.copy(o.geometry.boundingBox)}b.union(t2.applyMatrix4(o.matrixWorld))});
 const c=b.getCenter(new T.Vector3()),R=b.getSize(new T.Vector3()).length()/2;const cam=new T.PerspectiveCamera(30,1,R*.05,R*30);
 [[.6,.22],[1.571,.05],[3.7,.3]].slice(0,V).forEach(([az,el],k)=>{const d=R*3.55;cam.position.set(c.x+Math.sin(az)*Math.cos(el)*d,c.y+Math.sin(el)*d,c.z+Math.cos(az)*Math.cos(el)*d);cam.lookAt(c);
  r.setViewport(cx+k*C,cy,C,C);r.setScissor(cx+k*C,cy,C,C);r.render(s,cam)});
 out.push({f:nm,tri});
 const d=document.createElement('div');d.textContent=(O.labels[i]||nm+(O.sub[i]?' '+O.sub[i]:''))+' · '+Math.round(tri)+' tri';d.style.cssText='position:absolute;color:#ffe08a;font:bold 13px sans-serif;left:'+(cx+4)+'px;top:'+(H-cy-C-18+2)+'px';document.body.appendChild(d);
 }catch(e){out.push({f:O.files[i],blad:String(e)})}}
window.__done=out;</script>`;
const mt={'.js':'text/javascript','.glb':'model/gltf-binary'};
const srv=http.createServer((q,res)=>{const p=decodeURIComponent(q.url.split('?')[0]);if(p==='/'){res.writeHead(200,{'content-type':'text/html'});return res.end(html)}
 const f=p.startsWith('/__three/')?path.join(three,p.slice(9)):/^\/__f\/\d+\//.test(p)?path.resolve(files[+p.split('/')[2]].split('#')[0]):null;
 if(!f||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
(async()=>{
 await new Promise((ok,no)=>srv.listen(+(process.env.FORGE_PORT||4188),'127.0.0.1',ok).on('error',no));
 const b=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,args:['--ignore-gpu-blocklist','--use-angle=d3d11']});let bad=0;
 try{const cell=+(opt('--cell')||230),views=+(opt('--views')||3),cols=+(opt('--cols')||2);
  const p=await b.newPage({viewport:{width:cell*views*cols,height:(cell+18)*Math.ceil(files.length/cols)}});p.on('pageerror',e=>{bad++;console.error(e.message)});
  await p.addInitScript(o=>{window.__OPT=o},{sub:files.map(f=>f.split('#')[1]||''),files:files.map((f,i)=>'/__f/'+i+'/'+path.basename(f.split('#')[0])),labels:(opt('--labels')||'').split(','),cell,views,cols,toon:a.includes('--toon'),auto:a.includes('--auto'),clip:opt('--clip'),t:+(opt('--t')||0)});
  await p.goto('http://127.0.0.1:'+srv.address().port+'/');await p.waitForFunction(()=>window.__done,null,{timeout:180000});
  for(const r of await p.evaluate(()=>window.__done))if(r.blad){bad++;console.error(r.f,r.blad)}
  fs.mkdirSync(path.dirname(path.resolve(opt('--out'))),{recursive:true});await p.screenshot({path:opt('--out'),type:'jpeg',quality:86});console.log('ARKUSZ',opt('--out'),files.length,'modeli, bledy',bad);
 }finally{await b.close();srv.close()}
 process.exit(bad?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
