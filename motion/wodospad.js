// WODOSPAD I STRUMIEŃ ZIELONEJ: urwisko z bloków porośniętej skały (assets/forge/las_zielona, tools/assets/las), kamienie w korycie i kurtyna wody.
// Kurtyna: trzy warstwy pasm o różnej prędkości; woda przyspiesza w dół, rozrywa się na strugi, przy krawędziach prześwituje skała,
// na progu i w kotle jest biała piana. Kolizje urwiska bez zmian (verdure.js glen.cols).
import * as T from 'three';
import {plantMaterial,forestStores} from './forest-assets.js';
export const FRAG=`varying vec2 v;varying vec3 p;varying float vN;uniform float t,warstwa,sunny;uniform vec3 light;
float h(vec2 q){q=fract(q*vec2(.1031,.1030));q+=dot(q,q.yx+33.33);return fract((q.x+q.y)*q.x*7.);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
void main(){
 float x=v.x,s=v.y,k=warstwa;
 // droga cząstki wody: s rośnie z kwadratem czasu, więc wzór rozciąga się i przyspiesza ku dołowi
 float d=sqrt(s+.03)*9.,sp=t*(3.4+.5*k),w=x+.012*sin(d*1.7+k*2.);
 float a=n(vec2(w*7.+13.*k,d*.55-sp*.55)),b=n(vec2(w*21.+5.*k,d*.9-sp)),c=n(vec2(w*58.+k,d*2.1-sp*1.7)),e=n(vec2(w*13.-7.*k,d*3.4-sp*2.1));
 float strugi=.40*a+.30*b+.18*c+.12*e,edge=abs(x*2.-1.),sc=smoothstep(.30,.68,strugi);
 float brzeg=1.-smoothstep(.70+.26*b-.10*k,.97,edge+.05*c);
 float gest=smoothstep(.20+.07*k+.05*s,.38+.07*k,strugi+.16*(1.-s));
 float piana=smoothstep(.45,.62,strugi)+.8*exp(-s*13.)+smoothstep(.74,1.,s+.22*(e-.5));
 float al=clamp(gest*(.97-.10*k)+.7*exp(-s*12.)+.8*smoothstep(.80,.97,s+.12*(b-.5)),0.,1.)*brzeg;
 if(al<.02)discard;
 vec3 col=mix(vec3(.13,.27,.29),vec3(.55,.74,.78),sc);col=mix(col,vec3(.93,.98,1.),clamp(piana,0.,1.));
 col*=(.74+.40*smoothstep(-.4,.9,vN)*sunny)*(.86+.20*c);vec3 lit=col*light;lit/=1.+.24*max(lit.r,max(lit.g,lit.b));
 gl_FragColor=vec4(lit,al);}`;
export const VERT=`varying vec2 v;varying vec3 p;varying float vN;uniform float t,warstwa;uniform vec3 sun;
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
  const m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:clock,light,sun:{value:sun},sunny,warstwa:{value:k}}}));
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
