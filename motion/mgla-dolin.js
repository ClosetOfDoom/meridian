// PORANNA MGŁA W DOLINACH: płaty mgły leżą w obniżeniach terenu i nad wodą, gdy słońce stoi nisko, a po deszczu i we mgle (weather-cycle.js) także w dzień.
// Miejsca są funkcją planety (stała siatka co 74 j. i kształt gruntu), jedno wywołanie rysowania, bez zapisu głębi. Znika przy kamerze i w oddali.
import * as T from 'three';
import {faces} from './grid.js';
import {noise} from './verdure.js';
const KROK=74,ZAS=520,MAKS=150,S=T.MathUtils.smoothstep;
export function mglaDolin(G,b,root,ground,inv){
 const geo=new T.PlaneGeometry(2,1).translate(0,.42,0),dane=new T.InstancedBufferAttribute(new Float32Array(MAKS*2),2);geo.setAttribute('moc',dane);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:{value:0},gest:{value:0},kolor:{value:new T.Color()}},
  vertexShader:`attribute vec2 moc;uniform float t,gest;varying vec2 vU,vF;varying float vA;
   void main(){vec4 c=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);float s=length(instanceMatrix[0].xyz),D=length(c.xyz);
    vec3 up=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz),rt=normalize(cross(up,normalize(c.xyz)));
    vec4 q=c+vec4(rt*position.x*s+up*position.y*s*.42,0.);vU=vec2(position.x*.5+.5,uv.y);vF=vec2(moc.y*17.+t*.011*(1.+moc.y),moc.y*5.);
    vA=moc.x*gest*smoothstep(16.,90.,D)*(1.-smoothstep(${(ZAS*.68).toFixed(1)},${(ZAS*.98).toFixed(1)},D));gl_Position=vA<.004?vec4(2.,2.,2.,1.):projectionMatrix*q;}`,
  fragmentShader:`varying vec2 vU,vF;varying float vA;uniform vec3 kolor;
   float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
   void main(){vec2 u=vU,p=u*vec2(4.2,1.7)+vF;float k=.62*n(p)+.38*n(p*2.3+7.),e=u.x*2.-1.;
    float a=(1.-smoothstep(.25,1.,abs(e)))*smoothstep(0.,.34,u.y)*(1.-smoothstep(.34,.98,u.y+.30*(k-.5)))*smoothstep(.18,.72,k)*vA;
    if(a<.004)discard;gl_FragColor=vec4(kolor,a);}`});
 const o=new T.InstancedMesh(geo,mat,MAKS);o.name='mglaDolin';o.count=0;o.frustumCulled=false;o.renderOrder=6;root.add(o);
 const at=new T.Vector3().setScalar(9),d=new T.Vector3(),e=new T.Vector3(),m=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3(),tide=b.R*(1+(b.sea??-1)),memo=new Map();let ile=0;
 // zagłębienie: o ile otoczenie (90 j.) leży wyżej niż to miejsce; nad wodą zawsze trochę mgły
 function moc(key,n){let v=memo.get(key);if(v)return v;const r=ground(b,n),E=new T.Vector3(0,1,0).cross(n).normalize(),F=E.clone().cross(n);let w=0;
  for(let i=0;i<6;i++){const a=i*1.047;w+=ground(b,e.copy(n).addScaledVector(E,Math.cos(a)*90/b.R).addScaledVector(F,Math.sin(a)*90/b.R).normalize())/6}
  const kotlina=S(w-r,.3,6),woda=1-S(r-tide,3,24);v=[Math.max(kotlina,.85*woda,b.bagno?.waga(n)||0)*(.55+.45*noise(n.x*b.R/60,n.y*b.R/60,n.z*b.R/60)),Math.max(r,tide+.4)];if(memo.size>6000)memo.clear();memo.set(key,v);return v}
 function uloz(n){at.copy(n);ile=0;const N=b.R/KROK;for(const f of faces(n,ZAS,b.R,N))for(let x=f.x0;x<=f.x1;x++)for(let y=f.y0;y<=f.y1;y++){if(ile>=MAKS)break;
   d.setComponent(f.ax,f.sign).setComponent(f.i,(x+.5)/N).setComponent(f.j,(y+.5)/N).normalize();if(d.distanceTo(n)*b.R>ZAS)continue;const [a,r]=moc(f.ax+'/'+f.sign+'/'+x+'/'+y,d);if(a<.12)continue;
   p.copy(d).multiplyScalar(r).add(b.ctr).applyMatrix4(inv);const los=Math.abs(Math.sin(x*12.9898+y*78.233)*43758.5453)%1;m.compose(p,q.identity(),s.setScalar(62+46*los));o.setMatrixAt(ile,m);dane.setXY(ile,a,los);ile++}
  o.count=ile;o.instanceMatrix.needsUpdate=dane.needsUpdate=true}
 const zorza=new T.Color(1,.80,.60);
 return {mesh:o,uloz,get ile(){return ile},
  // e: wysokość słońca (n·słońce); w: pogoda (F.weather.on) albo null
  update(t,n,e,day,alt,w){if(at.distanceTo(n)*b.R>70)uloz(n);const rano=S(e,-.12,.06)*(1-S(e,.34,.62)),g=Math.min(1,.62*rano+.50*(w?.fog||0)+.28*(w?.wet||0)*(1-(w?.precip||0))+.60*(b.bagno?.waga(n)||0)*(1-.35*S(e,.3,.8)))*(1-S(alt,260,520)); // nad zalanym lasem mgła leży przez całą dobę
   mat.uniforms.t.value=t;mat.uniforms.gest.value=g*.95;o.visible=g>.01&&ile>0;mat.uniforms.kolor.value.setRGB(.70,.80,.84).lerp(zorza,rano*.34).multiplyScalar(.07+.93*day)},
  reset(){at.setScalar(9)},dispose(){geo.dispose();mat.dispose();o.dispose();o.removeFromParent()}}}
