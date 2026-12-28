// Efekty odkrywalnych miejsc: para i gejzer (dane.para, dane.gejzer), snop latarni (dane.lampa), jezioro lawy (dane.lawa). Jedno wywołanie rysowania na efekt, sam shader, bez zapisu głębi.
import * as T from 'three';
import {FRAG,VERT} from './wodospad.js';
import {RIVER} from './green.js';
import {mineral} from './mineral.js';
import {WATER,RIPPLE} from './ground-react.js';
// wodospady miejsca [x, próg, z, kierunek, szerokość, lustro wody, wybieg]: trzy warstwy pasm jak w strumieniach ZIELONEJ (motion/wodospad.js), jedna siatka na warstwę dla wszystkich
function wodospady(W,light,sun){const g=new T.Group(),mats=[],cien={value:new T.Color()}; // ściana wody jest duża: przygaszona, żeby pasma nie zlały się w bloom
 for(let k=0;k<3;k++){const pos=[],tex=[],idx=[],C=14,R=30;let n=0;
  for(const [x,y1,z,kat,szer,y0,rzut] of W){const s=Math.sin(kat),c=Math.cos(kat),H=y1-y0;for(let j=0;j<=R;j++)for(let i=0;i<=C;i++){const f=j/R,u=i/C,e=2*u-1,w=szer/2*[1,.8,.9][k]*(1+.22*f)*(1-.10*Math.sin(f*3.1)),pr=Math.exp(-f*22),a=e*w,d=(rzut+.9*k)*Math.sqrt(f)*(1-.16*e*e)-1.6*pr;
    pos.push(x+c*a+s*d,y1+.25*pr-H*f-.4*e*e*pr,z-s*a+c*d);tex.push(u,f);if(i&&j){const o=n+j*(C+1)+i;idx.push(o-C-2,o-C-1,o-1,o-1,o-C-1,o)}}n+=(C+1)*(R+1)}
  const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setAttribute('uv',new T.Float32BufferAttribute(tex,2));q.setIndex(idx);
  const m=new T.Mesh(q,new T.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:{value:0},light:cien,sun:{value:sun},sunny:RIVER.sun,warstwa:{value:k}}}));m.renderOrder=3+k;m.frustumCulled=false;mats.push(m);g.add(m)}
 g.name='miejsceWodospad';return {o:g,siatki:mats,update(t){cien.value.copy(light.value).multiplyScalar(.56);for(const m of mats)m.material.uniforms.t.value=t%4096}}}
// lustro płytkiego jeziora [x,y,z,promień]: dno prześwituje przy brzegu, w głębi odbicie nieba i ciemnej ściany, kręgi od wodospadów i od kroków bohatera
function tafla([x,y,z,r],W,light,sun){const N=72,p=[0,0,0],ix=[];for(let k=1;k<=4;k++)for(let i=0;i<N;i++){const a=i/N*6.28319,q=r*k/4;p.push(q*Math.sin(a),0,q*Math.cos(a));const b=1+(k-1)*N+i,c=1+(k-1)*N+(i+1)%N;k===1?ix.push(0,b,c):ix.push(b-N,b,c,b-N,c,c-N)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);const F=[0,1].map(i=>{const w=W?.[i]||W?.[0];return w?new T.Vector3(w[0]+Math.sin(w[3])*w[6]-x,w[2]+Math.cos(w[3])*w[6]-z,w[4]/2):new T.Vector3(1e4,1e4,1)});
 const u={t:{value:0},light,sunny:RIVER.sun,sun:{value:sun},grit:{value:mineral()},R:{value:r},spad:{value:F},niebo:{value:new T.Color()},uRip:WATER.uRip,uRipN:WATER.uRipN};
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`uniform vec3 sun;varying vec3 p,vl,sl;varying vec2 rp;void main(){p=position;rp=(matrix_root*vec4(position,1.)).xz;mat3 M=transpose(mat3(modelMatrix));vl=M*(cameraPosition-modelMatrix[3].xyz)-p;sl=M*sun;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`.replace('void main','uniform mat4 matrix_root;void main'),
  fragmentShader:RIPPLE+`varying vec3 p,vl,sl;varying vec2 rp;uniform float t,sunny,R;uniform vec3 light,niebo,spad[2];uniform sampler2D grit;
  void main(){float ro=length(p.xz)/R;vec3 e=normalize(vl),kr=ripples(rp);float d0=length(p.xz-spad[0].xy),d1=length(p.xz-spad[1].xy),bl=exp(-max(0.,d0-spad[0].z)*.09)+.6*exp(-max(0.,d1-spad[1].z)*.13);
   vec2 w=texture2D(grit,p.xz*.031+vec2(.010,-.007)*t).rg+texture2D(grit,p.zx*.083-vec2(.013,.017)*t).gr-1.;vec2 f=normalize(p.xz-spad[0].xy+.001)*sin(d0*1.15-t*5.2)*exp(-d0*.055)*.5+normalize(p.xz-spad[1].xy+.001)*sin(d1*1.7-t*6.)*exp(-d1*.10)*.35;
   vec3 n=normalize(vec3(w.x*(.10+.35*bl)+.10*f.x+.9*kr.x,1.,w.y*(.10+.35*bl)+.10*f.y+.9*kr.y));
   vec3 q=reflect(-e,n);float fr=.03+.97*pow(1.-clamp(dot(n,e),0.,1.),5.),gl=(1.-ro*ro)*2.2+.10;vec3 T2=refract(-e,n,.751);float st=texture2D(grit,(p.xz+T2.xz*gl/max(.25,-T2.y))*.11).b;
   vec3 dno=vec3(.30,.27,.17)*(.55+.75*st),woda=mix(vec3(.010,.095,.085),dno,exp(-gl*vec3(1.25,.48,.52)));
   float az=atan(q.x,-q.z),sciana=smoothstep(.62,.40,q.y+.05*sin(az*9.))*smoothstep(2.5,1.7,abs(az));vec3 odb=mix(niebo,vec3(.13,.17,.09),sciana);
   vec3 c=mix(woda,odb,clamp(fr*1.15,0.,1.));float blask=pow(max(0.,dot(q,normalize(sl))),260.);
   float pi=smoothstep(.42,.75,texture2D(grit,p.xz*.12-vec2(0.,.09)*t).r*.6+.62*min(1.,bl)-.10)*min(1.,bl*1.3)+.55*kr.z+smoothstep(.965,.99,ro+.012*sin(atan(p.x,p.z)*31.+t))*.35;
   c=mix(c,vec3(.80,.92,.90),clamp(pi,0.,.9));vec3 l=c*light+blask*sunny*vec3(2.,1.6,1.);gl_FragColor=vec4(l,(1.-smoothstep(.90,1.,ro))*.75+.25*(1.-smoothstep(.975,1.,ro)));}`}));
 u.matrix_root={value:new T.Matrix4()};m.position.set(x,y,z);m.renderOrder=2;m.name='miejsceTafla';
 return {o:m,update(t,dzien){u.t.value=t%4096;m.updateMatrix();u.matrix_root.value.multiplyMatrices(m.parent.matrix,m.matrix);u.niebo.value.setRGB(.30,.46,.62).lerp(new T.Color(.62,.72,.76),.25*(1-RIVER.sun.value))}}}
// jezioro lawy [x,y,z,promień]: płyty skorupy dryfują od środka ku brzegom, między nimi żar; co kilkanaście sekund płyta pęka jaśniej
function lawa([x,y,z,r]){const N=64,p=[0,0,0],ix=[];for(let i=0;i<N;i++){const a=i/N*6.28319;p.push(r*Math.sin(a),0,r*Math.cos(a));ix.push(0,1+i,1+(i+1)%N)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);const u={t:{value:0},grit:{value:mineral()},R:{value:r},noc:{value:0}};
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float t,R,noc;uniform sampler2D grit;vec2 h(vec2 i){return fract(sin(vec2(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3))))*43758.5453);}
  void main(){float ro=length(p)/R;vec2 w=texture2D(grit,p*.021+t*.004).rg-.5,q=p*.17+w*1.5+vec2(.10,.06)*t+1.2*vec2(sin(t*.05),cos(t*.043)),i=floor(q),f=fract(q);float a=9.,b=9.;vec2 k=vec2(0.);
   for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 e=vec2(float(x),float(y)),o=h(i+e);o=.5+.38*sin(t*.16+6.283*o);float d=length(e+o-f);if(d<a){b=a;a=d;k=i+e;}else if(d<b)b=d;}
   float s=b-a,z=h(k+3.).x,zd=texture2D(grit,p*.11+w).b,pek=smoothstep(.085+.07*zd,.0,s),gor=pow(max(0.,sin(t*.21+z*6.283)),14.);
   vec3 sk=mix(vec3(.018,.012,.012),vec3(.085,.055,.050),zd*zd+.3*z)+vec3(.30,.035,.004)*(smoothstep(.34,.04,s)*.6+gor*1.6*zd);
   vec3 ga=mix(vec3(1.25,.13,.008),vec3(2.5,.62,.07),smoothstep(.35,1.,pek+.25*zd));vec3 c=mix(sk,ga,pek);c=mix(c,vec3(1.9,.34,.03),smoothstep(.93,1.,ro+.05*w.x)*.7);gl_FragColor=vec4(c*(.85+.35*noc),1.);}`}));
 m.position.set(x,y,z);m.name='miejsceLawa';return {o:m,update(t,dzien){u.t.value=t%4096;u.noc.value=1-dzien}}}
// para: kłęby (kwadraty ku kamerze) unoszą się nad wodą, rosną i gasną; gejzer co 16 s bije słupem przez 5 s
function para(P,G,dym){ // dym: nad lawą, ciemny, od spodu podświetlony żarem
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
 m.name='miejscePara';m.renderOrder=3;return {o:m,update(t,dzien){u.t.value=t%4096;const k=.16+.80*dzien;dym?u.barwa.value.setRGB(.10+k*.34,.05+k*.30,.035+k*.29):u.barwa.value.setRGB(k*.96,k,k*1.03)}}}
// ognisko [x,y,z]: języki ognia ku kamerze i krąg blasku na ziemi (w dzień ledwo widoczny)
function ogien([x,y,z]){const p=[],o=[],q=[],ix=[];let n=0;for(let k=0;k<15;k++){for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(x,y,z);o.push(a,b);q.push(k/14,0)}ix.push(n,n+1,n+2,n,n+2,n+3);n+=4}
 for(const [a,b] of [[-1,-1],[-1,1],[1,1],[1,-1]]){p.push(x,.55,z);o.push(a,b);q.push(0,1)}ix.push(n,n+1,n+2,n,n+2,n+3);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('rog',new T.Float32BufferAttribute(o,2));g.setAttribute('faza',new T.Float32BufferAttribute(q,2));g.setIndex(ix);const u={t:{value:0},noc:{value:0}};
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute vec2 rog,faza;uniform float t;varying vec2 vr;varying float vf,vg;float h(float x){return fract(sin(x*91.7)*43758.5);}
  void main(){vr=rog;vg=faza.y;vec3 c=position;if(vg>.5){c.xz+=rog*19.;vf=.8+.2*sin(t*9.)*sin(t*5.3);gl_Position=projectionMatrix*modelViewMatrix*vec4(c,1.);return;}
   float f=fract(t*(.75+.5*h(faza.x))+h(faza.x*3.1)),a=h(faza.x*7.)*6.283,r=1.3*sqrt(h(faza.x*5.))*(1.-f);c+=vec3(cos(a)*r,4.6*f,sin(a)*r)+vec3(.35*f*sin(t*3.+a),0.,.35*f*cos(t*2.6+a));vf=f;vec4 q=modelViewMatrix*vec4(c,1.);q.xy+=rog*vec2(.95,1.35)*(1.15-.8*f);gl_Position=projectionMatrix*q;}`,
  fragmentShader:`uniform float noc;varying vec2 vr;varying float vf,vg;void main(){if(vg>.5){float d=length(vr);gl_FragColor=vec4(vec3(1.,.42,.12)*vf*.42*noc*pow(max(0.,1.-d),2.2),1.);return;}
   float d=length(vr*vec2(1.+.6*max(0.,vr.y),1.)),k=smoothstep(1.,.1,d)*(1.-vf)*smoothstep(0.,.12,vf);gl_FragColor=vec4(mix(vec3(1.,.34,.05),vec3(1.,.78,.32),k)*k*.62,1.);}`}));
 m.name='miejsceOgien';m.renderOrder=4;return {o:m,update(t,dzien){u.t.value=t%4096;u.noc.value=.10+.90*(1-dzien)}}}
// latarnia: dwa snopy obracające się nad mgłą, od zmierzchu; w dzień zostaje złoty blask soczewki z modelu
function snop(L){
 const n=20,D=420,p=[],a=[],ix=[];for(let s=0;s<2;s++)for(let i=0;i<=n;i++)for(const k of [0,1]){const f=i/n*Math.PI*2,r=k?30:1.6;p.push((s?-1:1)*(k?D:2),Math.cos(f)*r*(k?.55:1),Math.sin(f)*r);a.push(k);if(i<n&&!k){const o=(s*(n+1)+i)*2;ix.push(o,o+1,o+2,o+2,o+1,o+3)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('dal',new T.Float32BufferAttribute(a,1));g.setIndex(ix);
 const u={sila:{value:0}},m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:`attribute float dal;varying float vd;varying vec3 vq;void main(){vd=dal;vec4 q=modelViewMatrix*vec4(position,1.);vq=q.xyz;gl_Position=projectionMatrix*q;}`,
  fragmentShader:`uniform float sila;varying float vd;varying vec3 vq;void main(){vec3 n=normalize(cross(dFdx(vq),dFdy(vq)));float k=abs(dot(n,normalize(vq)));gl_FragColor=vec4(vec3(1.,.80,.46)*sila*pow(1.-vd,1.6)*smoothstep(0.,.55,k)*smoothstep(2.,30.,length(vq)),1.);}`}));
 m.name='miejsceSnop';m.position.set(...L);m.renderOrder=3;return {o:m,update(t,dzien){m.rotation.y=t*.42%6.2832;u.sila.value=.34*T.MathUtils.smoothstep(1-dzien,.35,.85);m.visible=u.sila.value>.004}}}
export function efektyMiejsca(m,root,light={value:new T.Color(1,1,1)}){const d=m.dane;if(!d||!d.para&&!d.lampa&&!d.woda&&!d.tafla&&!d.ogien&&!d.lawa)return null;const sun=m.b.sun||globalThis.G.sunDir;const g=new T.Group(),E=[];g.name='miejsceEfekty-'+m.geo;g.matrixAutoUpdate=false;
 if(d.para)E.push(para(d.para,d.gejzer,d.lawa));if(d.lampa)E.push(snop(d.lampa));if(d.ogien)E.push(ogien(d.ogien));if(d.woda)E.push(wodospady(d.woda,light,sun));if(d.tafla)E.push(tafla(d.tafla,d.woda,light,sun));if(d.lawa)E.push(lawa(d.lawa));for(const e of E){e.o.frustumCulled=false;g.add(e.o)}root.add(g);
 return {g,update(t,dzien,on){g.visible=on;if(on)for(const e of E)e.update(t,dzien)},dispose(){g.removeFromParent();for(const e of E)for(const o of e.siatki||[e.o]){o.geometry.dispose();o.material.dispose()}}}}
