// Efekty odkrywalnych miejsc: para i gejzer (dane.para, dane.gejzer), snop latarni (dane.lampa). Jedno wywołanie rysowania na efekt, sam shader, bez zapisu głębi.
import * as T from 'three';
// para: kłęby (kwadraty ku kamerze) unoszą się nad wodą, rosną i gasną; gejzer co 16 s bije słupem przez 5 s
function para(P,G){
 const N=7,M=26,p=[],o=[],q=[],ix=[];let n=0;const kw=(c,f,rodz)=>{for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(...c);o.push(x,y);q.push(f,rodz)}ix.push(n,n+1,n+2,n,n+2,n+3);n+=4};
 P.forEach((c,i)=>{for(let k=0;k<N;k++)kw([c[0]+3*Math.sin(k*2.4+i),c[1],c[2]+3*Math.cos(k*2.4+i)],(k+.37*i%1)/N,0)});if(G)for(let k=0;k<M;k++)kw(G,k/M,1);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('rog',new T.Float32BufferAttribute(o,2));g.setAttribute('faza',new T.Float32BufferAttribute(q,2));g.setIndex(ix);
 const u={t:{value:0},barwa:{value:new T.Color(1,1,1)}},m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`attribute vec2 rog,faza;uniform float t;varying vec2 vr;varying float va,vs;float h(float x){return fract(sin(x*91.7)*43758.5);}
  void main(){float g=faza.y,czas=mod(t,16.),f,a,z;vec3 c=position;
   if(g<.5){f=fract(t*.085+faza.x+h(position.x+position.z));c+=vec3(1.6*f*sin(t*.4+position.x)+7.*f*f,1.+13.*f,3.*f*sin(t*.3+position.z));z=2.2+6.5*f;a=.30*smoothstep(0.,.2,f)*(1.-f);}
   else{f=fract(t*.42+faza.x);float bije=smoothstep(0.,.8,czas)*(1.-smoothstep(4.2,6.4,czas));float r=h(faza.x*7.)*6.283;c+=vec3(cos(r)*f*f*5.+6.*f*f,34.*bije*(1.6*f-.9*f*f),sin(r)*f*f*5.);z=1.4+5.5*f;a=.75*bije*(1.-f)*smoothstep(0.,.05,f);}
   vec4 q=modelViewMatrix*vec4(c,1.);q.xy+=rog*z;vr=rog;va=a*smoothstep(3.,16.,-q.z);vs=faza.x*13.;gl_Position=projectionMatrix*q;}`,
  fragmentShader:`uniform vec3 barwa;uniform float t;varying vec2 vr;varying float va,vs;void main(){float d=length(vr),w=.75+.25*sin(vr.x*4.+vs+t*.5)*sin(vr.y*5.-vs);float a=va*smoothstep(1.,.15,d)*w;if(a<.004)discard;gl_FragColor=vec4(barwa,a);}`}));
 m.name='miejscePara';m.renderOrder=3;return {o:m,update(t,dzien){u.t.value=t%4096;const k=.16+.80*dzien;u.barwa.value.setRGB(k*.96,k,k*1.03)}}}
// latarnia: dwa snopy obracające się nad mgłą, od zmierzchu; w dzień zostaje złoty blask soczewki z modelu
function snop(L){
 const n=20,D=420,p=[],a=[],ix=[];for(let s=0;s<2;s++)for(let i=0;i<=n;i++)for(const k of [0,1]){const f=i/n*Math.PI*2,r=k?30:1.6;p.push((s?-1:1)*(k?D:2),Math.cos(f)*r*(k?.55:1),Math.sin(f)*r);a.push(k);if(i<n&&!k){const o=(s*(n+1)+i)*2;ix.push(o,o+1,o+2,o+2,o+1,o+3)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('dal',new T.Float32BufferAttribute(a,1));g.setIndex(ix);
 const u={sila:{value:0}},m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:`attribute float dal;varying float vd;varying vec3 vq;void main(){vd=dal;vec4 q=modelViewMatrix*vec4(position,1.);vq=q.xyz;gl_Position=projectionMatrix*q;}`,
  fragmentShader:`uniform float sila;varying float vd;varying vec3 vq;void main(){vec3 n=normalize(cross(dFdx(vq),dFdy(vq)));float k=abs(dot(n,normalize(vq)));gl_FragColor=vec4(vec3(1.,.80,.46)*sila*pow(1.-vd,1.6)*smoothstep(0.,.55,k)*smoothstep(2.,30.,length(vq)),1.);}`}));
 m.name='miejsceSnop';m.position.set(...L);m.renderOrder=3;return {o:m,update(t,dzien){m.rotation.y=t*.42%6.2832;u.sila.value=.34*T.MathUtils.smoothstep(1-dzien,.35,.85);m.visible=u.sila.value>.004}}}
export function efektyMiejsca(m,root){const d=m.dane;if(!d||!d.para&&!d.lampa)return null;const g=new T.Group(),E=[];g.name='miejsceEfekty-'+m.geo;g.matrixAutoUpdate=false;
 if(d.para)E.push(para(d.para,d.gejzer));if(d.lampa)E.push(snop(d.lampa));for(const e of E){e.o.frustumCulled=false;g.add(e.o)}root.add(g);
 return {g,update(t,dzien,on){g.visible=on;if(on)for(const e of E)e.update(t,dzien)},dispose(){g.removeFromParent();for(const e of E){e.o.geometry.dispose();e.o.material.dispose()}}}}
