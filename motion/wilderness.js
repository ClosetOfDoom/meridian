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
export function weather(root,b,eco){
 const r=random(b.seed+421),rain=eco===1,dust=eco===2,N=rain?860:dust?260:490;
 const v=new Float32Array(N*3);for(let i=0;i<v.length;i++)v[i]=r();
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(v,3));
 const u={t:{value:0},eye:{value:new T.Vector3()},strength:{value:0},lit:{value:1},uG:PX,tint:{value:new T.Color(rain?0xbeeaff:dust?0xffbe6a:0xe8faff)}};
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
 vertexShader:`uniform float t,strength,uG;uniform vec3 eye;varying float alpha;
 void main(){
  vec3 v=vec3(${rain?4:dust?19:3}.,${rain?-51:dust?-.4:-4.7},2.);
  vec3 span=vec3(110.,68.,110.);
  vec3 q=mod(position*span+v*t-eye+span*.5,span)-span*.5;
  q.x+=sin(position.y*94.+t*1.5)*${rain?'.2':'1.4'};
  vec4 mv=modelViewMatrix*vec4(eye+q,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=uG*clamp(${rain?'260.':dust?'630.':'112.'}/max(1.,-mv.z),1.,${rain?24:dust?40:9}.);
  alpha=strength*(1.-smoothstep(.31,.5,max(max(abs(q.x),abs(q.z))/110.,abs(q.y)/68.)))*smoothstep(3.,11.,-mv.z);
 }`,fragmentShader:`uniform vec3 tint;uniform float lit;varying float alpha;
 void main(){
  vec2 p=gl_PointCoord-.5;${rain?'p.x=(p.x-p.y*.09)*10.;':''}
  float f=1.-smoothstep(.03,.49,length(p));
  gl_FragColor=vec4(tint*lit,alpha*f*${rain?'.48':dust?'.13':'.84'});
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const obj=new T.Points(g,mat);obj.frustumCulled=false;obj.name='weather';root.add(obj);
 return (time,eye,day,alt)=>{
  const wave=Math.sin(time*.046+b.seed*.38)+.26*Math.sin(time*.11);
  const k=T.MathUtils.smoothstep(wave,-.32,.68)*(1-T.MathUtils.smoothstep(alt,65,194));
  obj.visible=k>.005;g.setDrawRange(0,Math.round(N*gfx.particles));u.strength.value=k;u.t.value=time;u.eye.value.copy(eye);u.lit.value=.23+.77*day;
  return k
 }
}
