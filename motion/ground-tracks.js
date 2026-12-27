// ODCISKI NA GRUNCIE: ślady stóp w piasku, śniegu i mokrej ziemi oraz rozrzucony materiał po lądowaniu. Jedna partia instancji
// (jedno wywołanie rysowania), stała pula z buforem kołowym, zanik liczony w shaderze. Obiekt istnieje od startu (ukryty),
// więc prekompilacja (warmup.js) obejmuje jego program przed pierwszym krokiem.
import * as T from 'three';
export const TRACKS=112;
// barwy: x wgłębienie, y wał przy krawędzi (liniowo, mnożone przez światło miejsca)
const INK={beach:[[.20,.155,.09],[.80,.70,.48]],sand:[[.20,.055,.012],[.78,.40,.17]],snow:[[.26,.42,.56],[.95,1,1.05]],mud:[[.045,.032,.018],[.20,.15,.09]]};
export function groundTracks(scene){
 const geo=new T.InstancedBufferGeometry();geo.setIndex([0,1,2,2,3,0]);
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 const at=(n,k=4)=>{const a=new T.InstancedBufferAttribute(new Float32Array(TRACKS*k),k);a.setUsage(T.DynamicDrawUsage);geo.setAttribute(n,a);return a};
 const info=at('info'),ink=at('ink'),rim=at('rim'); // info: narodziny, życie, ziarno, kształt (1/-1 but, 2 rozrzut); ink.a = krycie
 for(let i=0;i<TRACKS;i++)info.array[i*4]=-1e6;
 const uniforms={uT:{value:0},uK:{value:1}};
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,
  vertexShader:`attribute vec4 info,ink,rim;uniform float uT;varying vec2 vU;varying vec4 vI,vA,vB;varying float vD;
  void main(){float a=(uT-info.x)/info.y;if(a<0.||a>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
   vU=position.xy;vI=vec4(a,info.z,info.w,uT-info.x);vA=ink;vB=rim;vec4 mv=viewMatrix*instanceMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying vec2 vU;varying vec4 vI,vA,vB;varying float vD;uniform float uK;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  // odległość od obrysu buta: pięta i śródstopie połączone zwężeniem; x odbity dla lewej stopy
  float boot(vec2 p){p.x+=.10*smoothstep(-.2,.9,p.y);float heel=length((p-vec2(0.,-.60))*vec2(1.,.92))-.29,ball=length((p-vec2(.02,.36))*vec2(1.,.62))-.36;
   vec2 q=p-vec2(0.,-.1);float arch=max(abs(q.x)-.24,abs(q.y)-.42);float k=.16,m=min(heel,ball),d=clamp(.5+.5*(arch-m)/k,0.,1.);return mix(arch,m,d)-k*d*(1.-d);}
  void main(){
   float gone=1.-smoothstep(.55,1.,vI.x),n=vn(vU*5.+vI.y*37.),a,edge;
   if(abs(vI.z)<1.5){vec2 p=vec2(vU.x*sign(vI.z),vU.y);float d=boot(p*1.24)+(n-.5)*.09;
    a=1.-smoothstep(-.05,.03,d);edge=smoothstep(-.06,.05,d)*(1.-smoothstep(.06,.24,d));
    a*=.78+.22*step(.0,sin(p.y*26.))*step(d,-.07); // bieżnik
    // cień z jednej strony wgłębienia, światło z drugiej: czyta się jako dołek
    edge*=(.12+.7*smoothstep(-.45,.55,vU.x+p.y*.45))*(.45+.9*vn(vU*9.+vI.y*11.));
   }else{float r=length(vU),t=atan(vU.y,vU.x),ray=vn(vec2(t*3.2+vI.y*50.,2.))*.5+vn(vec2(t*9.,vI.y*20.+r*3.))*.5;
    a=(1.-smoothstep(.10,.34+.1*n,r))*.75;edge=smoothstep(.2,.42,r)*(1.-smoothstep(.45+.35*ray,.62+.38*ray,r))*(.10+.75*n*n+.35*smoothstep(.45,.75,vn(vU*13.+vI.y*7.)));}
   float o=clamp(a*vA.a+edge*vB.a,0.,1.)*gone*uK*(1.-smoothstep(70.,130.,vD));if(o<.01)discard;
   gl_FragColor=vec4(mix(vA.rgb,vB.rgb,edge*vB.a/max(a*vA.a+edge*vB.a,1e-3)),o);}`});
 const mesh=new T.InstancedMesh(geo,mat,TRACKS);mesh.frustumCulled=false;mesh.name='GroundTracks';mesh.renderOrder=1;mesh.visible=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
 const X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3(),P=new T.Vector3(),M=new T.Matrix4(),until=new Float32Array(TRACKS).fill(-1);let head=0,now=0,live=0,made=0,world=null;
 // p: punkt na gruncie, n: normalna, dir: kierunek stopy, w/l: pół szerokości i długości, shape: 1 prawa, -1 lewa, 2 rozrzut
 function put(p,n,dir,w,l,kind,shape,lit,{life=26,alpha=1,seed=.5}={}){
  const c=INK[kind];if(!c)return -1;Z.copy(n);Y.copy(dir).addScaledVector(Z,-dir.dot(Z));if(Y.lengthSq()<1e-6)Y.set(Z.y,Z.z,Z.x).cross(Z);Y.normalize();X.crossVectors(Y,Z);
  P.copy(p).addScaledVector(Z,.05);M.makeBasis(X.multiplyScalar(w),Y.multiplyScalar(l),Z).setPosition(P);
  const i=head;head=(head+1)%TRACKS;mesh.setMatrixAt(i,M);mesh.instanceMatrix.needsUpdate=true;
  info.setXYZW(i,now,life,seed,shape);ink.setXYZW(i,c[0][0]*lit,c[0][1]*lit,c[0][2]*lit,(kind==='mud'?.62:.72)*alpha);rim.setXYZW(i,c[1][0]*lit,c[1][1]*lit,c[1][2]*lit,(shape===2?.5:kind==='mud'?.3:.6)*alpha);
  info.needsUpdate=ink.needsUpdate=rim.needsUpdate=true;until[i]=now+life;live=Math.max(live,until[i]);made++;mesh.visible=true;return i}
 function update(dt,k){now+=dt;uniforms.uT.value=now;uniforms.uK.value=k;if(mesh.visible&&(now>live||k<=0))mesh.visible=false;else if(!mesh.visible&&k>0&&now<live)mesh.visible=true}
 function clear(){for(let i=0;i<TRACKS;i++){info.array[i*4]=-1e6;until[i]=-1}info.needsUpdate=true;live=0;mesh.visible=false}
 return {put,update,clear,mesh,get made(){return made},get active(){let n=0;for(const u of until)if(u>now)n++;return n}}
}
