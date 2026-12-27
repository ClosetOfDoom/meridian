const {chromium}=require('playwright');
// Kontrakt vista5 (motion/sight.js clearView): zanikanie PER INSTANCJA. Trzy "drzewa" (prostopadlosciany 6x24, podstawa w 0)
// w jednym InstancedMesh, kazde w innym kolorze (instanceColor); bohater 40 j. przed kamera.
//  A na linii wzroku przed bohaterem -> pokrycie <= 20% wlasnej sylwetki (rozplywa sie cale, nie dziura),
//  B obok linii wzroku i C za bohaterem -> >= 97% (gestosc lasu bez zmian),
//  A przesuwane w bok co 1 j. -> pokrycie rosnie plynnie (skok <= 35 pp., brak spadkow > 6 pp.).
// 8 kierunkow kamery (obrot wokol Y).
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage();
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');
 if(!['127.0.0.1','localhost'].includes(url.hostname))throw Error('Local server only');
 if(process.env.MERIDIAN_THREE)await p.route('**/three/build/three.module.js',r=>r.fulfill({path:require('path').join(process.env.MERIDIAN_THREE,'build/three.module.js'),headers:{'content-type':'application/javascript'}}));
 if(process.env.MERIDIAN_THREE)await p.route('**/three/examples/jsm/**',r=>r.fulfill({path:require('path').join(process.env.MERIDIAN_THREE,'examples/jsm',new URL(r.request().url()).pathname.split('/three/examples/jsm/')[1]),headers:{'content-type':'application/javascript'}}));
 await p.route('**/preview.html',r=>r.fulfill({contentType:'text/html',body:'<script type="importmap">'+JSON.stringify({imports:{three:'/three/build/three.module.js','three/addons/':'/three/examples/jsm/'}})+'</script>'}));
 await p.goto(new URL('preview.html',url).href);
 console.log(await p.evaluate(async()=>{
  const T=await import('three'),{clearView}=await import('./motion/sight.js');
  const N=192,r=new T.WebGLRenderer(),s=new T.Scene(),c=new T.PerspectiveCamera(70,1,.1,1000),out=new T.WebGLRenderTarget(N,N);
  s.background=new T.Color(0xff0000);r.setRenderTarget(out);
  const hero={pos:new T.Vector3()},geo=new T.BoxGeometry(6,24,6).translate(0,12,0);
  const fade=new T.InstancedMesh(geo,clearView(new T.MeshBasicMaterial(),hero,24),3),plain=new T.InstancedMesh(geo,new T.MeshBasicMaterial(),3);
  for(const m of [fade,plain]){m.frustumCulled=false;[0x00ff00,0x0000ff,0xffff00].forEach((h,i)=>m.setColorAt(i,new T.Color(h)))}
  const buf=new Uint8Array(N*N*4);
  const count=()=>{r.readRenderTargetPixels(out,0,0,N,N,buf);const k=[0,0,0];for(let i=0;i<buf.length;i+=4){const R=buf[i]>127,G=buf[i+1]>127,B=buf[i+2]>127;if(G&&!R&&!B)k[0]++;else if(B&&!R&&!G)k[1]++;else if(R&&G&&!B)k[2]++}return k};
  // pokrycie kazdej instancji: osobno (pozostale ukryte skala 0), z fade vs bez
  const M=new T.Matrix4(),zero=new T.Matrix4().makeScale(0,0,0);
  function cover(pos,yaw){
   const res=[];
   for(let i=0;i<3;i++){
    let k=[];
    for(const m of [fade,plain]){
     for(let j=0;j<3;j++)m.setMatrixAt(j,j===i?M.makeRotationY(yaw).setPosition(pos[j]):zero);m.instanceMatrix.needsUpdate=true;
     s.add(m);r.render(s,c);k.push(count()[i]);s.remove(m)
    }
    res.push(k[1]?k[0]/k[1]:1)
   }
   return res
  }
  const log=[];
  for(let i=0;i<8;i++){
   const yaw=i*Math.PI/4,q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);c.quaternion.copy(q);c.updateMatrixWorld();
   const W=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(q);
   hero.pos.copy(W(0,-2.6,-40));
   const [a,b,cc]=cover([W(0,-14,-20),W(17,-14,-20),W(0,-14,-62)],yaw);
   if(a>.2)throw Error('A na linii wzroku nie zanika: '+a.toFixed(3)+' yaw '+i);
   if(b<.97||cc<.97)throw Error('B/C zmienione: '+[b,cc].map(x=>x.toFixed(3))+' yaw '+i);
   let prev=a,maxJump=0;
   for(let x=1;x<=20;x++){
    const v=cover([W(x,-14,-20),W(60,-14,-20),W(-60,-14,-20)],yaw)[0];
    if(v<prev-.06)throw Error('spadek pokrycia przy x='+x+': '+prev.toFixed(3)+'->'+v.toFixed(3));
    maxJump=Math.max(maxJump,v-prev);prev=v
   }
   if(prev<.97)throw Error('A daleko od linii nie wraca: '+prev.toFixed(3));
   if(maxJump>.35)throw Error('skok pokrycia '+maxJump.toFixed(3)+' yaw '+i);
   log.push([a,b,cc,maxJump].map(x=>x.toFixed(2)).join('/'))
  }
  return 'vista5 PASS 8 kierunkow (A/B/C/maks. skok): '+log.join(' ')
 }))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
