// WARSTWA CHMUR Z BLISKA: z daleka chmury to powłoka wokół planety (free.js cl, frontier.js bands), przy której przelot był przejściem przez płaską kartkę.
// W promieniu REACH powłoka gaśnie, a na jej miejscu stoją kłęby: karty zwrócone do kamery, na stałej siatce kierunków (grid.js), jedno wywołanie rysowania.
// Bohater rozpycha kłęby na boki tunelem (prędkość i rozmiar), otwór domyka się po kilkunastu sekundach. Tylko obraz.
import * as T from 'three';
import {gfx} from './gfx.js';
import {faces,owns,thinned} from './grid.js';
const REACH=2700,CELL=470,MAX=680,sm=T.MathUtils.smoothstep,clamp=T.MathUtils.clamp,V=()=>new T.Vector3();
export const DECK={k:{value:0}}; // siła kłębów 0..1: o tyle powłoki gasną przy kamerze
const hash=(a,b,c)=>{let h=Math.imul(a|0,0x85ebca6b)^Math.imul(b|0,0xc2b2ae35)^Math.imul(c|0,0x27d4eb2f);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>13,0x297a2d39);return((h^h>>>16)>>>0)/4294967296};
// szum 3D na kierunku: duże ławice i przerwy między nimi
const vn=(x,y,z,s)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),a=f(x-X),b=f(y-Y),c=f(z-Z),h=(i,j,k)=>hash(X+i+(Z+k)*7919,Y+j,s),l=(p,q,t)=>p+(q-p)*t;
 return l(l(l(h(0,0,0),h(1,0,0),a),l(h(0,1,0),h(1,1,0),a),b),l(l(h(0,0,1),h(1,0,1),a),l(h(0,1,1),h(1,1,1),a),b),c)};
function puffMap(){ // 2x2 kłęby w jednej teksturze: R gęstość, G ta sama gęstość rozmyta (cień własny)
 const N=256,H=128,d=new Uint8Array(N*N*4),r=(x,y,s,p)=>hash(((x%p)+p)%p,((y%p)+p)%p,s),n2=(x,y,s,p)=>{const X=Math.floor(x),Y=Math.floor(y),f=t=>t*t*(3-2*t),a=f(x-X),b=f(y-Y);return (r(X,Y,s,p)*(1-a)+r(X+1,Y,s,p)*a)*(1-b)+(r(X,Y+1,s,p)*(1-a)+r(X+1,Y+1,s,p)*a)*b};
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const t=(x>=H)+2*(y>=H),u=(x%H+.5)/H*2-1,v=(y%H+.5)/H*2-1,s=t*97+5;let f=0,a=.5,q=3,w=0;for(let o=0;o<5;o++){f+=a*n2((u+1)*q,(v+1)*q,s+o,1e4);w+=a;a*=.55;q*=2.03}f/=w;
  // kłębiasty wierzch, spłaszczony spód
  const vv=v<0?v*1.45:v,e=Math.hypot(u*.96,vv*1.02),body=1-e,edge=sm(1-Math.max(Math.abs(u),Math.abs(v)),0,.16),den=clamp((body*1.5+(f-.52)*1.75),0,1)*edge,soft=clamp(body*1.35+(f-.5)*.5,0,1)*edge;const i=(y*N+x)*4;d[i]=255*sm(den,.02,.85);d[i+1]=255*soft;d[i+3]=255}
 const m=new T.DataTexture(d,N,N);m.magFilter=T.LinearFilter;m.minFilter=T.LinearMipmapLinearFilter;m.generateMipmaps=true;m.needsUpdate=true;return m}
export function cloudDeck(G,F){
 const {H,camera}=G,org=V(),n=V(),d=V(),p=V(),q=V(),was=V(),dir=V(),up=V(),at=V(),built=V();let world=null,ready=false,count=0,mesh=null,moved=0,key='';
 const aP=new Float32Array(MAX*3),aS=new Float32Array(MAX*4),aD=new Float32Array(MAX*4),far=new Float32Array(MAX),order=new Uint16Array(MAX),sorted=V(),home=new Float32Array(MAX*3),off=new Float32Array(MAX*3),hole=new Float32Array(MAX),cell=new Array(MAX),held=new Map();
 const U={uMap:{value:null},uUp:{value:V()},uSun:{value:V()},uLit:{value:new T.Color()},uShade:{value:new T.Color()},uK:DECK.k,uHero:{value:20},uT:{value:0}};let P,S;
 function make(){
  U.uMap.value=puffMap();const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
  P=new T.InstancedBufferAttribute(aP,3);S=new T.InstancedBufferAttribute(aD,4);P.setUsage(T.DynamicDrawUsage);S.setUsage(T.DynamicDrawUsage);g.setAttribute('aP',P);g.setAttribute('aS',S);
  // aS: promień, ziarno, krycie, otwarcie
  mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:`attribute vec3 aP;attribute vec4 aS;uniform vec3 uUp,uSun;uniform float uK,uHero,uT;varying vec2 vU,vQ;varying vec3 vA;varying vec2 vS;
   void main(){vec4 c=modelViewMatrix*vec4(aP,1.);float dist=length(c.xyz);vec3 u3=mat3(viewMatrix)*uUp,s3=mat3(viewMatrix)*uSun;
    vec2 u=u3.xy;float f=length(u);u=f>.05?u/f:vec2(0.,1.);u=normalize(mix(vec2(0.,1.),u,smoothstep(.05,.35,f)));vec2 r=vec2(u.y,-u.x);
    float w=aS.x*(1.+.25*aS.w),h=aS.x*mix(1.,.62,smoothstep(.1,.6,f));vec2 k=position.xy;if(fract(aS.y*7.)>.5)k.x*=-1.;
    c.xy+=r*position.x*w+u*position.y*h;
    float t=floor(fract(aS.y*13.)*4.);vU=(k*.496+.5)*.5+vec2(mod(t,2.),floor(t*.5))*.5;vQ=position.xy;
    vS=vec2(dot(s3.xy,r)*sign(k.x*position.x),dot(s3.xy,u));
    // przy obiektywie kłąb rozpływa się, przed bohaterem jest rzadszy: postać i tor lotu zostają widoczne
    float a=aS.z*uK*(1.-smoothstep(${(REACH*.72).toFixed(1)},${REACH.toFixed(1)},dist))*smoothstep(aS.x*.18,aS.x*.95,dist)*mix(.42,1.,smoothstep(uHero,uHero+aS.x*1.1,dist))*(1.-.92*aS.w);
    vA=vec3(a,-s3.z,fract(aS.y*29.));gl_Position=a<.004?vec4(2.,2.,2.,1.):projectionMatrix*c;}`,
   fragmentShader:`uniform sampler2D uMap;uniform vec3 uLit,uShade;varying vec2 vU,vQ;varying vec3 vA;varying vec2 vS;
   void main(){vec2 m=texture2D(uMap,vU).rg;float a=m.r*vA.x;if(a<.006)discard;
    // światło: krótka droga ku słońcu w teksturze, wierzch jaśniejszy niż spód, pod słońce prześwit na brzegach
    float th=texture2D(uMap,vU+vS*.045).g,l=exp(-th*2.1)*.55+.62*smoothstep(-.55,.8,vQ.y*.62+dot(vS,vQ)*.75);
    float rim=pow(max(0.,vA.y),3.)*(1.-m.g)*.22;
    gl_FragColor=vec4(mix(uShade,uLit,clamp(l,0.,1.))*(.86+.2*vA.z)+uLit*rim,a);
    #include <colorspace_fragment>
   }`}));
  mesh.name='cloudDeck';mesh.frustumCulled=false;mesh.renderOrder=22;mesh.visible=false;G.scene.add(mesh)}
 // środek i połowa grubości warstwy (w j. nad promieniem planety)
 const layer=b=>b.eco?[.106*b.R,.016*b.R]:[.115*b.R,.008*b.R];
 function build(b,k,cover){
  const [mid,half]=layer(b),R=b.R+mid,N=R/CELL,ds=b.seed|0;built.copy(k);count=0;held.clear();for(let i=0;i<MAX;i++)if(cell[i]&&hole[i]>.02)held.set(cell[i],[hole[i],off[i*3],off[i*3+1],off[i*3+2]]);
  org.copy(b.ctr).addScaledVector(k,R);const th=.63-.25*cover,per=gfx.particles<.55?2:3;
  for(const f of faces(k,REACH,R,N))for(let x=f.x0;x<=f.x1;x++)for(let y=f.y0;y<=f.y1;y++){
   if(thinned(x,y,N,ds))continue;const s0=ds+f.ax*11+(f.sign>0?5:0);d.setComponent(f.ax,f.sign).setComponent(f.i,(x+.5)/N).setComponent(f.j,(y+.5)/N).normalize();if(!owns(f,d)||d.distanceTo(k)*R>REACH)continue;
   const s=5.2,den=.68*vn(d.x*s+40,d.y*s+40,d.z*s+40,ds)+.32*vn(d.x*s*3.1+9,d.y*s*3.1+9,d.z*s*3.1+9,ds+1),c=sm(den,th-.05,th+.13);if(c<=.02)continue;
   for(let i=0;i<per&&count<MAX;i++){const a=hash(x,y,s0+i*31),h=hash(x,y,s0+i*31+7),e=hash(x,y,s0+i*31+13);
    d.setComponent(f.ax,f.sign).setComponent(f.i,(x+a)/N).setComponent(f.j,(y+h)/N).normalize();const id=f.ax+'/'+f.sign+'/'+x+'/'+y+'/'+i,o=count*3;
    p.copy(d).multiplyScalar(R+(e*2-1)*half*(.5+.7*c)).add(b.ctr).sub(org);home[o]=p.x;home[o+1]=p.y;home[o+2]=p.z;aS[count*4]=(170+240*h)*(.65+.5*c);aS[count*4+1]=a;aS[count*4+2]=(.42+.5*c)*(i?.85:1);
    const z=held.get(id);hole[count]=z?z[0]:0;for(let j=0;j<3;j++)off[o+j]=z?z[j+1]:0;cell[count]=id;count++}}
  mesh.geometry.instanceCount=count;mesh.position.copy(org);moved=1}
 // tunel: odcinek toru z tej klatki rozpycha kłęby, w które wchodzi
 function carve(dt,v){
  const reach=70+Math.min(130,v*.035),power=sm(v,60,900);let any=false;st.inside=0;
  for(let i=0;i<count;i++){const o=i*3,r=aS[i*4];p.set(home[o]+off[o],home[o+1]+off[o+1],home[o+2]+off[o+2]).add(org);
   q.subVectors(H.pos,was);const L=q.lengthSq(),t=L>0?clamp(at.subVectors(p,was).dot(q)/L,0,1):0;at.copy(was).addScaledVector(q,t).sub(p);const l=at.length();
   if(l<r*.8)st.inside=Math.max(st.inside,(1-l/(r*.8))*aS[i*4+2]);
   if(l<r*.55+reach&&power>.02){const k=power*(1-sm(l,r*.25,r*.55+reach));if(k>hole[i])hole[i]+=(k-hole[i])*(1-Math.exp(-dt*9));at.multiplyScalar(-1/Math.max(l,1)).addScaledVector(dir,.35);const s=k*reach*3.2*dt;off[o]+=at.x*s;off[o+1]+=at.y*s;off[o+2]+=at.z*s;any=true;st.pushed++}
   else if(hole[i]>0||off[o]||off[o+1]||off[o+2]){const e=Math.exp(-dt/7);hole[i]=hole[i]*e<.004?0:hole[i]*e;for(let j=0;j<3;j++)off[o+j]*=hole[i]?Math.exp(-dt/11):0;any=true}}
  // od najdalszych: bez kolejności kłęby zlewały się w jednolitą szarość bez brył
  if(any||moved||sorted.distanceToSquared(camera.position)>1600){moved=0;sorted.copy(camera.position);q.subVectors(camera.position,org);for(let i=0;i<count;i++){const o=i*3;far[i]=(home[o]+off[o]-q.x)**2+(home[o+1]+off[o+1]-q.y)**2+(home[o+2]+off[o+2]-q.z)**2;order[i]=i}
   order.subarray(0,count).sort((a,b)=>far[b]-far[a]);
   for(let j=0;j<count;j++){const i=order[j],o=i*3,t=j*3,w=i*4,e=j*4;aP[t]=home[o]+off[o];aP[t+1]=home[o+1]+off[o+1];aP[t+2]=home[o+2]+off[o+2];aD[e]=aS[w];aD[e+1]=aS[w+1];aD[e+2]=aS[w+2];aD[e+3]=hole[i]}P.needsUpdate=S.needsUpdate=true}}
 const st={inside:0,pushed:0,get count(){return count},get on(){return !!mesh?.visible}};
 function off_(){if(mesh)mesh.visible=false;DECK.k.value=0;world=null;count=0;key='';cell.fill(null);hole.fill(0);off.fill(0);st.inside=0}
 function update(dt){
  const b=G.S.mode==='free'?F.near:null,layerOn=b&&!b.sanct&&(b.eco||b.cloud)&&!(b.absT>0||b.cutT>0)&&!(b.made&&b.birth<1)&&gfx.atmo>0;
  if(!layerOn||b.ctr.distanceTo(camera.position)>b.R*1.32){if(world)off_();was.copy(H.pos);return}
  n.subVectors(camera.position,b.ctr);const r=n.length();n.divideScalar(r);const [mid,half]=layer(b),h=r-b.R-mid,k=(1-sm(Math.abs(h),1300,2300))*sm(r-b.R,mid*.30,mid*.62);
  if(k<=.001){if(world)off_();was.copy(H.pos);return}
  if(!mesh)make();if(world!==b){off_();world=b;was.copy(H.pos)}
  const W=F.weather?.on(b),cover=W?Math.max(W.cloud,.18):.35,kk=b.n+Math.round(cover*8)+gfx.ver;
  if(key!==kk||built.distanceTo(n)*(b.R+mid)>260){key=kk;build(b,n,cover)}
  const v=dt>0?q.subVectors(H.pos,was).length()/dt:0;if(v>1)dir.copy(q).normalize();if(v<14000)carve(dt,v);was.copy(H.pos);
  const sun=b.sun||G.sunDir,e=n.dot(sun),day=sm(e,-.18,.2),dusk=(1-sm(Math.abs(e),.02,.34))*day,dark=W?1-.45*W.storm-.18*W.cloud:1,sand=b.eco===2||b.n==='PIASKOWA',popiol=b.n==='SARGA';
  U.uUp.value.copy(n);U.uSun.value.copy(sun);U.uLit.value.setRGB(.035+.80*day,.045+.79*day,.085+.76*day).multiplyScalar(dark);if(sand)U.uLit.value.multiply(popiol?c1.setRGB(.80,.68,.64):c1.setRGB(1,.86,.68));U.uLit.value.lerp(c1.setRGB(1.05,.56,.30),dusk*.62);
  U.uShade.value.setRGB(.016+.14*day,.022+.23*day,.05+.40*day).multiplyScalar(dark);if(sand)U.uShade.value.multiply(popiol?c1.setRGB(1.05,.80,.74):c1.setRGB(1.25,.86,.62));U.uShade.value.lerp(c1.setRGB(.40,.24,.34),dusk*.55);
  U.uHero.value=camera.position.distanceTo(H.pos);DECK.k.value=k*Math.min(1,gfx.atmo);mesh.visible=count>0}
 const c1=new T.Color(),post=F.post;F.post=dt=>{post(dt);update(dt)};
 return {update,st,layer,sample(){make();mesh.visible=true;return mesh}}}
