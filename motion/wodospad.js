// WODOSPAD I STRUMIEŃ ZIELONEJ: urwisko z bloków porośniętej skały (assets/forge/las_zielona, tools/assets/las), kamienie w korycie i kurtyna wody.
// Kurtyna: trzy warstwy pasm o różnej prędkości; woda przyspiesza w dół, rozrywa się na strugi, przy krawędziach prześwituje skała,
// na progu i w kotle jest biała piana. Kolizje urwiska bez zmian (verdure.js glen.cols).
import * as T from 'three';
import {plantMaterial,forestStores} from './forest-assets.js';
import {mineral} from './mineral.js';
const FRAG=`varying vec2 v;varying vec3 p;varying float vN;uniform float t,warstwa,sunny;uniform vec3 light;uniform sampler2D grit;
void main(){
 float x=v.x,s=v.y,k=warstwa;
 // droga cząstki wody: s rośnie z kwadratem czasu, więc wzór rozciąga się i przyspiesza ku dołowi
 float d=sqrt(s+.04)*2.1,sp=t*(.72+.13*k);
 vec2 q=vec2(x*(1.35+.35*k)+.31*k,d*.62-sp);
 float a=texture2D(grit,q*vec2(1.,.55)).b,b=texture2D(grit,q*vec2(2.7,.85)+vec2(.37,-sp*.35)).g,c=texture2D(grit,q*vec2(6.1,1.4)+vec2(.11,-sp*.7)).r;
 float strugi=.52*a+.33*b+.24*c,edge=abs(x*2.-1.);
 float brzeg=1.-smoothstep(.62+.22*b,.90+.10*a,edge);
 float gest=smoothstep(.34+.10*s+.05*k,.70,strugi+.30*(1.-s)*(1.-.4*k));
 float piana=smoothstep(.55,.85,strugi+.10*s)+.75*exp(-s*16.)+smoothstep(.80,1.02,s+.18*(b-.5));
 float al=clamp(gest*(.95-.18*k)+.55*exp(-s*14.)+.55*smoothstep(.82,1.,s),0.,1.)*brzeg;
 if(al<.02)discard;
 vec3 col=mix(vec3(.17,.36,.40),vec3(.52,.72,.75),smoothstep(.3,.62,strugi));col=mix(col,vec3(.90,.96,.97),clamp(piana,0.,1.));
 col*=.70+.42*smoothstep(-.4,.9,vN)*sunny;vec3 lit=col*light;lit/=1.+.42*max(lit.r,max(lit.g,lit.b));
 gl_FragColor=vec4(lit,al);}`;
const VERT=`varying vec2 v;varying vec3 p;varying float vN;uniform float t,warstwa;uniform vec3 sun;
void main(){v=uv;p=position;float s=uv.y;
 p.x+=(.16+.5*s)*sin(uv.x*17.+t*2.3+warstwa*2.+s*9.)*.6;p.z+=(.10+.55*s)*sin(uv.x*23.-t*3.1+s*13.+warstwa*4.);
 vec3 n=normalize(mat3(modelMatrix)*vec3(.35*sin(uv.x*21.+s*4.),.25,1.));vN=dot(n,sun);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
// y: grunt przy urwisku; próg y+34.4 (z=-120), kocioł y+.4 (z≈-104)
export function kurtyna(y,clock,light,sun,sunny){
 const grp=new T.Group();grp.name='wodospad';
 for(let k=0;k<3;k++){
  const pos=[],tex=[],idx=[],C=18,W=34,szer=[6.9,5.6,6.2][k];
  for(let j=0;j<=W;j++)for(let i=0;i<=C;i++){const s=j/W,u=i/C,e=2*u-1,w=szer*(1+.16*s)*(1-.10*Math.sin(s*3.1)),prog=Math.exp(-s*22);
   // paraboliczny spadek z przewieszeniem na progu; środek nurtu wybiega dalej niż brzegi
   pos.push(-49+e*w+[0,-.6,.7][k],y+34.6-34.2*s+.35*prog-.5*e*e*prog,-120.4+1.6*k+(12.6+1.1*k)*Math.sqrt(s)*(1-.16*e*e)*.98+.9*prog);tex.push(u,s);
   if(i&&j){const o=j*(C+1)+i;idx.push(o-C-2,o-C-1,o-1,o-1,o-C-1,o)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.setIndex(idx);
  const m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:clock,light,sun:{value:sun},sunny,warstwa:{value:k},grit:{value:mineral()}}}));
  m.renderOrder=2+k;m.frustumCulled=false;m.name='wodospad'+k;grp.add(m)}
 return grp}
// urwisko i głazy koryta jako instancje modeli lasu, z tym samym mchem i światłem co las
export function skaly(las,grp){
 const st=forestStores.zielona,U=las.uniforms,mats=[],out=[],m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),s=new T.Vector3();
 const part=(geo,n,name)=>{const m=plantMaterial(U,{typ:'drzewo',fade:new T.Vector4(-2,-1,1e6,2e6),H:1,st,mech:las.bio.mech}),o=new T.InstancedMesh(geo,m,n);o.name=name;o.count=0;o.frustumCulled=false;mats.push(m);out.push(o);grp.add(o);return o};
 part(st.geo.urwisko0_l0,1,'cliffLas');part(st.geo.glaz0_l1,90,'glenStoneLas');part(st.geo.glaz1_l1,90,'glenStoneLasB');
 return {out,mats,
  // lista: [rodzaj 0 urwisko | 1 | 2, x,y,z, skala, obrót, przechył]
  ustaw(list){const n=[0,0,0];for(const [k,x,y,z,sc,yaw,tilt=0] of list){const o=out[k];if(n[k]>=o.instanceMatrix.count)continue;o.setMatrixAt(n[k]++,m4.compose(v.set(x,y,z),q.setFromEuler(e.set(tilt,yaw,0,'YXZ')),s.setScalar(sc)))}out.forEach((o,k)=>{o.count=n[k];o.instanceMatrix.needsUpdate=true})},
  swiatlo(c){for(const m of mats)m.color.copy(c)},
  dispose(){for(const o of out){o.removeFromParent();o.dispose()}for(const m of mats)m.dispose()}}}
