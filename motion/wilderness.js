import * as T from 'three';
import {random} from './grove.js';
import {PX,gfx} from './gfx.js';
// One locally drawn cutout per climate, shared by all distant groves.
export function silhouette(eco){
 const r=random(20639+eco),dry=eco===2,ice=eco===3;
 // FORGE2: kanwa 512x256: lewa polowa sylwetka z boku (dwie skrzyzowane karty), prawa polowa korona z gory
 // (pozioma karta), zeby z lotu drzewa nie wygladaly jak plaskie krzyzyki
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
 const c=canvas.getContext('2d');c.lineCap='round';
 const palette=dry?['#635630','#847333','#a19340','#ceae53']:ice?['#163844','#285059','#588084','#bedada']:['#3a6a2c','#578a33','#82b03b','#b6d458'];
 function twig(x,y,u,v,w){
  c.strokeStyle=dry?'#713f29':'#44322b';c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+u)/2+4,y+(v-y)*.24,u,v);c.stroke()
 }
 twig(128,260,126,ice?21:102,11);
 for(let i=0;i<42;i++){
  const t=i/42,x=128+(r()-.5)*(ice?202*(1-t):dry?190:165)*(1-.45*t),y=ice?198-170*t:dry?87-42*t+r()*16:133-96*t+r()*24;
  twig(128,ice?y-5:155-48*t,x,y,2+r()*3);
  const a=ice?23:dry?31:38,b=dry?11:ice?13:24;
  for(let k=0;k<88;k++){
   const h=r()*6.283,l=Math.sqrt(r()),z=Math.sin(h)*l;
   c.fillStyle=palette[Math.min(3,Math.max(0,Math.floor(1.3-z*1.5+r())))];
   c.beginPath();c.ellipse(x+a*Math.cos(h)*l,y+z*b,1+r()*5,1+r()*3,r()-.5,0,6.284);c.fill()
  }
 }
 // korona z gory: tarcza z kep lisci, ciemniejsza na brzegu (objetosc), jasniejsza w srodku
 for(let i=0;i<34;i++){
  const a=r()*6.283,l=Math.sqrt(r())*(ice?70:dry?96:90),x=384+Math.cos(a)*l,y=128+Math.sin(a)*l*(dry?.9:1);
  for(let k=0;k<70;k++){
   const h=r()*6.283,q=Math.sqrt(r())*(ice?26:30),edge=Math.hypot(x-384+Math.cos(h)*q,y-128+Math.sin(h)*q)/(ice?96:118);
   c.fillStyle=palette[Math.min(3,Math.max(0,Math.floor(2.6-edge*2.4+r()*.9)))];
   c.beginPath();c.ellipse(x+Math.cos(h)*q,y+Math.sin(h)*q,1.5+r()*5,1+r()*3.5,r()*3,0,6.284);c.fill()
  }
 }
 if(ice)for(let k=0;k<260;k++){const h=r()*6.283,q=Math.sqrt(r())*62;c.fillStyle='#e8f5f7';c.beginPath();c.ellipse(384+Math.cos(h)*q,128+Math.sin(h)*q,1+r()*4,1+r()*3,r()*3,0,6.284);c.fill()}
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const h=dry?17:31,w=dry?27:ice?20:25;
 const g=new T.PlaneGeometry(w,h).translate(0,h/2,0),p=[],uv=[];
 for(const a of [0,Math.PI/2]){
  g.rotateY(a);
  for(const i of g.index.array){
   const q=g.attributes.position;p.push(q.getX(i),q.getY(i),q.getZ(i));uv.push(g.attributes.uv.getX(i)*.5,g.attributes.uv.getY(i))
  }
 }
 // pozioma karta korony (z gory), na wysokosci gornej czesci sylwetki, lekko obrocona wzgledem krzyzyka
 {const y=h*(dry?.78:ice?.55:.68),s=w*(dry?.5:ice?.36:.46),c45=Math.cos(.4)*s,s45=Math.sin(.4)*s;
  const P=[[-c45+s45,-s45-c45],[c45+s45,s45-c45],[c45-s45,s45+c45],[-c45-s45,-s45+c45]],U=[[.5,0],[1,0],[1,1],[.5,1]];
  for(const i of [0,1,2,0,2,3]){p.push(P[i][0],y,P[i][1]);uv.push(U[i][0],U[i][1])}}
 g.dispose();
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 return {geo,tex}
}

// Weather follows the local tangent frame. The clock stops when gameplay pauses.
// Smugi opadu: krople, płatki w zamieci i ziarna piasku. Jedna partia instancji ustawiona wzdłuż prędkości widzianej z kamery,
// długa na drogę przebytą w czasie otwarcia migawki. len, wid .. długość i szerokość, a .. krycie, span .. pudełko wokół bohatera.
function streaks(root,r,u,N,{span,len,wid,a,name}){
 const v=new Float32Array(N*3);for(let i=0;i<v.length;i++)v[i]=r();
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,0,0,1,0,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('seat',new T.InstancedBufferAttribute(v,3));
 const U={...u,strength:{value:0},drift:{value:new T.Vector3()},fall:{value:new T.Vector3(0,-1,0)}},[sx,sy]=span;
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`attribute vec3 seat;uniform float strength;uniform vec3 eye,drift,fall;uniform vec2 px;uniform vec4 roof[6];varying float alpha;varying vec2 at;
 void main(){
  vec3 span=vec3(${sx}.,${sy}.,${sx}.),q=mod(seat*span+drift-eye+span*.5,span)-span*.5;
  float big=.55+.9*fract(seat.x*91.7+seat.z*13.);
  vec3 a=(modelViewMatrix*vec4(eye+q,1.)).xyz,d=normalize(mat3(modelViewMatrix)*fall);
  vec3 side=cross(d,normalize(a));side/=max(.05,length(side));
  float fine=-a.z*1.3/(projectionMatrix[1][1]*px.y*.5),w=${wid}*big,W=max(w,fine*.5);
  a+=d*(position.y-.5)*${len}*big+side*position.x*W;at=position.xy;
  gl_Position=projectionMatrix*vec4(a,1.);
  alpha=strength*min(1.,w/W)*(1.-smoothstep(.30,.5,max(max(abs(q.x),abs(q.z))/${sx}.,abs(q.y)/${sy}.)))*smoothstep(3.,8.,-a.z);
  // pod dachem nie pada: smugi w walcach budynków znikają
  for(int i=0;i<6;i++)if(distance(eye.xz+q.xz,roof[i].xy)<roof[i].z&&eye.y+q.y<roof[i].w)alpha=0.;
  if(alpha<.004)gl_Position=vec4(0.,0.,-9.,1.);
 }`,fragmentShader:`uniform vec3 tint;uniform float lit;varying float alpha;varying vec2 at;
 void main(){
  float f=(1.-at.x*at.x)*smoothstep(0.,.25,at.y)*smoothstep(1.,.7,at.y);
  gl_FragColor=vec4(tint*lit,alpha*f*${a});
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));m.frustumCulled=false;m.name=name;root.add(m);
 // vx, vy, vz: prędkość w układzie strefy; droga sumowana, więc zmiana wiatru zmienia pochylenie, a nie przesuwa całej chmury
 return (k,dt,vx,vy,vz)=>{U.drift.value.x+=vx*dt;U.drift.value.y+=vy*dt;U.drift.value.z+=vz*dt;U.fall.value.set(vx,vy,vz).normalize();U.strength.value=k;m.visible=k>.005;g.instanceCount=Math.round(N*gfx.particles)}
}
export function weather(root,b,eco){
 const r=random(b.seed+421),rain=eco===1,dust=eco===2,ash=b.n==='SARGA',N=ash?1100:dust?260:760; // SARGA: płatki popiołu opadają, co dziesiąty to żar niesiony wiatrem
 const roof=Array.from({length:6},()=>new T.Vector4(0,0,0,-1e6)),inv=new T.Matrix4(),q0=new T.Vector3(),near=[];let t0=null,scan=0;
 const u={t:{value:0},drift:{value:new T.Vector3()},roof:{value:roof},eye:{value:new T.Vector3()},strength:{value:0},lit:{value:1},uG:PX,px:{value:new T.Vector2(1280,720)},tint:{value:new T.Color(rain?0xbeeaff:ash?0x978c88:dust?0xffbe6a:0xe8faff)}};
 let soft=null,g=null;
 if(!rain){ // spokojny śnieg i pył: miękkie punkty
 const v=new Float32Array(N*3);for(let i=0;i<v.length;i++)v[i]=r();g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(v,3));
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
 vertexShader:`uniform float t,strength,uG;uniform vec3 eye,drift;varying float alpha;${ash?'varying float zar;':''}
 void main(){
  vec3 span=vec3(110.,68.,110.);
  vec3 q=mod(position*span+drift${ash?'*(zar=step(.9,fract(position.x*37.7)),vec3(1.+.7*zar,1.-1.35*zar,1.+.5*zar))':''}-eye+span*.5,span)-span*.5;
  q.x+=sin(position.y*94.+t*1.5)*1.4;
  vec4 mv=modelViewMatrix*vec4(eye+q,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=uG*clamp(${ash?'128.':dust?'630.':'112.'}/max(1.,-mv.z),1.,${dust&&!ash?40:9}.)${ash?'*(1.-.45*zar)+.6*zar':''};
  alpha=strength*(1.-smoothstep(.31,.5,max(max(abs(q.x),abs(q.z))/110.,abs(q.y)/68.)))*smoothstep(3.,11.,-mv.z);
 }`,fragmentShader:`uniform vec3 tint;uniform float lit;varying float alpha;${ash?'varying float zar;':''}
 void main(){
  vec2 p=gl_PointCoord-.5;
  float f=1.-smoothstep(.03,.49,length(p));
  gl_FragColor=vec4(${ash?'mix(tint*lit,vec3(3.2,.95,.16),zar)':'tint*lit'},alpha*f*${ash?'(.80+.2*zar)':dust?'.13':'.84'});
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 soft=new T.Points(g,mat);soft.frustumCulled=false;soft.name='weather';root.add(soft)}
 const lines=rain?streaks(root,r,u,7000,{span:[72,50],len:'2.5',wid:'.030',a:'.80',name:'weather'}):ash?streaks(root,r,u,5200,{span:[84,44],len:'1.7',wid:'.085',a:'.70',name:'weather-gale'}):dust?streaks(root,r,u,3600,{span:[96,34],len:'3.4',wid:'.040',a:'.34',name:'weather-gale'}):streaks(root,r,u,9000,{span:[76,44],len:'1.5',wid:'.10',a:'.95',name:'weather-gale'});
 return (time,eye,day,alt)=>{
  const wx=globalThis.F?.weather,live=wx?.on(b)||null,wd=live?live.wind:1,dt=t0===null?0:Math.min(.25,Math.max(0,time-t0));t0=time;
  const wave=Math.sin(time*.046+b.seed*.38)+.26*Math.sin(time*.11);
  const k=(live?live.precip*(ash?1:dust?1+1.6*live.fog:1):T.MathUtils.smoothstep(wave,-.32,.68))*(1-T.MathUtils.smoothstep(alt,65,194)),on=k>.005;
  u.t.value=time;u.eye.value.copy(eye);u.px.value.set(innerWidth,innerHeight).multiplyScalar(gfx.scale||1);
  u.lit.value=(.23+.77*day)*(live?1-(rain?.35:dust?.25:-.30)*live.cloud:1)+(live?live.flash:0);
  if(soft){u.drift.value.x+=(ash?7*wd*wd:dust?19*wd:3*wd*wd)*dt;u.drift.value.y+=(ash?-3.1:dust?-.4:-4.7)*dt;u.drift.value.z+=2*wd*dt;soft.visible=on;u.strength.value=k;g.setDrawRange(0,Math.round(N*gfx.particles))}
  // wichura rozciąga płatki i ziarna w smugi, porywami
  const gale=T.MathUtils.smoothstep(wd,1.1,2)*(.75+.25*Math.sin(time*.9)*Math.sin(time*.37+1)),gust=1+.18*Math.sin(time*.71+b.seed);
  if(rain)lines(k,dt,4+9*Math.max(0,wd-1),-51,2*wd);else if(ash)lines(live?Math.max(k*gale,.25*k):0,dt,(5+24*Math.max(0,wd-.8))*gust,-7.5,5*wd);else if(dust)lines(k*gale,dt,38*wd*gust,-2.2,9);else lines(live?Math.max(k*gale,.5*k):0,dt,(4+20*Math.max(0,wd-.8))*gust,-10.5,3*wd);
  if(on&&(scan-=dt)<=0){scan=.25;const col=b.col||[];if(col.length){root.updateWorldMatrix(true,false);inv.copy(root.matrixWorld).invert();near.length=0;for(let i=0;i<col.length;i+=5)if(col[i+3]>=6&&col[i+4]<col[i+3]*3){q0.set(col[i],col[i+1],col[i+2]).applyMatrix4(inv);const d=Math.hypot(q0.x-eye.x,q0.z-eye.z);if(d<90)near.push([d,q0.x,q0.z,col[i+3]*.96,q0.y+col[i+4]])}near.sort((a,b)=>a[0]-b[0])}else near.length=0;for(let i=0;i<6;i++){const n=near[i];if(n)roof[i].set(n[1],n[2],n[3],n[4]);else roof[i].set(0,0,0,-1e6)}}
  return k
 }
}
