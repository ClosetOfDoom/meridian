import * as T from 'three';
import {V,surfaces,named,sprite,glowTex,NOISE,getter} from '../sanctuary-kit.js';
/* Sanktuarium Kasjopei, „Morze, które się boi”: masa perłowa, ciemna łuska, różowe złoto, szkło luster; morze w muszli cofa się przed królową i rozstępuje przed
   idącym po dnie, świetlne ryby uciekają, środkowe lustro wisi w odłamkach. Po sekrecie odłamki składają się i pokazują morze, które zniknęło. Części wspólne: sanctuary-view.js. */
const {smoothstep:sm,clamp}=T.MathUtils,RAD=Math.PI/180;
/* W Kasjopei (Caph, Schedar, Gamma, Ruchbah, Segin); x rośnie na wschód, jak na niebie */
const CAS={y:60,first:[2],s:[[-5.9,59.1,.42,'#fff0dc'],[-2,56.5,.45,'#ffcf98'],[0,60.7,.42,'#d6e4ff'],[3.7,60.2,.38,'#f2f4ff'],[7.2,63.7,.33,'#cfe0ff']],l:[[0,1],[1,2],[2,3],[3,4]]};

function materials(dir,lm){
 const {std,nm,map}=surfaces(dir,lm,[1.0,.84,1.12],[1.08,1.0,.98]);
 // opalizacja: barwa zależy od kąta patrzenia, mocniejsza na krawędziach
 const pearl={glsl:`
 {float nv=max(dot(normalize(vViewPosition),normal),0.),q=nv*2.4+vNormalMapUv.y*.35;vec3 ir=.5+.5*cos(6.2832*(q+vec3(0.,.36,.68)));float li=.55;
  #ifdef USE_AOMAP
   li=(.25+.75*lmS.g)*(.3+.7*lmS.r);
  #endif
  totalEmissiveRadiance+=ir*vColor.rgb*(.05+.20*pow(1.-nv,2.))*li;}
`};
 return named({
  pearl:std('pearl',{map:map('tex_pearl.webp',true),...nm('tex_pearl_n.webp',.55),roughness:.34,metalness:0,envMapIntensity:.75,...pearl}),
  tile:std('tile',{map:map('tex_tile.webp',true),...nm('tex_tile_n.webp',.9),roughness:.36,metalness:.12,envMapIntensity:.9}),
  rose:std('rose',{map:map('tex_rose.webp',true),...nm('tex_rose_n.webp',.7),roughness:.34,metalness:.72,envMapIntensity:1.3,emissive:0x5a2820,emissiveIntensity:.30}),
  sand:std('sand',{...nm('tex_sand_n.webp',.8),color:0x8d7596,roughness:.92,metalness:0,envMapIntensity:.4}),
  // szkło: chłodna głębia, srebrne pasy odblasku przesuwające się z ruchem patrzącego
  glass:std('glass',{color:0xb9b4e6,roughness:.05,metalness:1,envMapIntensity:1.6,emissive:0x1a1440,emissiveIntensity:.5,glsl:`
 reflectedLight.directSpecular*=.12;reflectedLight.indirectSpecular*=.6;
 {vec3 iv=normalize(vViewPosition);float nv=max(dot(iv,normal),0.);vec3 rf=reflect(-iv,normal);float d=rf.x*1.1+rf.y*.9,a=smoothstep(.10,.16,abs(fract(d*1.3)-.5)-.24),b=smoothstep(.0,.05,abs(fract(d*1.3+.33)-.5)-.44);
  totalEmissiveRadiance+=mix(vec3(.13,.12,.30),vec3(.42,.40,.72),smoothstep(-.7,.9,rf.y))*.55+vec3(.30,.28,.46)*a*.55+vec3(.5,.46,.6)*b*.6+vec3(.4,.32,.6)*pow(1.-nv,3.);}
`}),
  lamp:new T.MeshBasicMaterial({color:new T.Color(1.12,.94,1.06)}),
  glow:new T.MeshBasicMaterial({color:new T.Color(1.7,1.35,2.1)})})}

export function cassioView({G,F,s,root,time}){
 const {D}=s,{S,H}=G,W=D.sea,M=D.mirrors,Q=D.secret,q=V(),c=new T.Color(),m4=new T.Matrix4(),add=(o,p=root)=>{o.frustumCulled=false;o.userData.cull=false;p.add(o);return o};
 const mid=M[2],tops=M.map(m=>V(m.x,m.h,m.z)),stand=V(Q.x,W.floor+9,Q.z);

 /* ————— morze: tafla opada do dna wokół idącego i cofa się spod tronu; h = głębokość rozstąpienia ————— */
 const seaU={t:time,he:{value:V(0,0,0)},k:{value:0},fear:{value:0},lit:{value:0}},DIP=W.y-W.floor+1.5;
 const sea=(()=>{const R=W.r,K=44,N=132,pos=[0,0,0],id=[];for(let j=1;j<=K;j++)for(let i=0;i<N;i++){const a=i/N*Math.PI*2,r=R*j/K;pos.push(Math.sin(a)*r,0,Math.cos(a)*r)}
  for(let i=0;i<N;i++){id.push(0,1+i,1+(i+1)%N);for(let j=1;j<K;j++){const a=1+(j-1)*N+i,b=1+(j-1)*N+(i+1)%N;id.push(a,a+N,b,b,a+N,b+N)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(id);
  const m=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,uniforms:seaU,
   vertexShader:`uniform float t,k,fear;uniform vec3 he;varying vec3 w,n;varying float dp,sh;
 float dipAt(vec2 p){float wob=1.8*sin(atan(p.y-he.z,p.x-he.x)*7.+t*1.7)+1.1*sin(atan(p.y-he.z,p.x-he.x)*13.-t*2.6);
  float a=(1.-smoothstep(33.,50.,distance(p,he.xz)+wob))*k,q=distance(p,vec2(0.,${(-W.z+14).toFixed(1)})),wq=2.4*sin(p.x*.13+t*.9)+1.4*sin(p.x*.31-t*1.6);
  float b=1.-smoothstep(${(66).toFixed(1)},${(98).toFixed(1)},q+wq-10.*fear);return max(a,b);}
 float hh(vec2 p){float d=dipAt(p),e=1.-d;return -d*${DIP.toFixed(2)}+e*(.55*sin(p.x*.09+t*.8)+.45*sin(p.y*.13-t*1.1+p.x*.04)+.22*sin(p.x*.31+p.y*.27+t*2.1))+1.3*exp(-pow((d-.18)*7.,2.));}
 void main(){vec2 p=position.xz;float h=hh(p),x=hh(p+vec2(1.5,0.)),z=hh(p+vec2(0.,1.5));dp=dipAt(p);sh=length(p);n=normalize(vec3(h-x,1.5,h-z));w=vec3(p.x,h,p.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);}`,
   fragmentShader:NOISE+`uniform float t,lit;uniform vec3 he;varying vec3 w,n;varying float dp,sh;uniform mat4 modelMatrix;
 void main(){if(dp>.965)discard;vec3 N=normalize(n),E=normalize(cameraPosition-(modelMatrix*vec4(w,1.)).xyz);vec3 U=normalize((modelMatrix*vec4(N,0.)).xyz);float f=pow(1.-abs(dot(E,U)),3.);
  float a=n2(w.xz*.09+vec2(t*.16,-t*.11)),b=n2(w.xz*.26+vec2(-t*.35,t*.24)+a*2.),cr=smoothstep(.44,.5,abs(b-.5)+.06);
  float net=1.-smoothstep(.02,.10,abs(n2(w.xz*.12+vec2(t*.2,a*1.5))-.5));
  float wall0=smoothstep(.10,.5,dp);vec3 col=mix(vec3(.045,.030,.135),vec3(.13,.10,.34),a);col=mix(col,vec3(.36,.27,.58),f*.7*(1.-.7*wall0));col+=vec3(.30,.26,.62)*net*.16+vec3(.95,.80,1.)*cr*.25*(1.-wall0);
  float edge=smoothstep(.02,.09,dp)*(1.-smoothstep(.12,.24,dp)),wall=smoothstep(.10,.5,dp),st=n2(vec2(atan(w.z-he.z,w.x-he.x)*26.,w.y*.35+t*2.4));
  col=mix(col,vec3(.10,.08,.32)+vec3(.18,.17,.42)*st*st,wall*.85);col+=vec3(1.,.90,1.)*edge*smoothstep(.25,.8,n2(w.xz*.55+t))*.55;col+=vec3(.9,.8,1.)*smoothstep(.90,.96,dp)*.22;
  col+=vec3(.95,.86,1.)*smoothstep(113.,117.,sh+2.*b)*.5;col+=vec3(.25,.42,.60)*lit*(.18+.5*net*a);
  gl_FragColor=vec4(col*.78,mix(.92,.80,wall));}`});
  const o=add(new T.Mesh(g,m));o.position.set(W.x,W.y,W.z);o.name='sanct_morze';o.renderOrder=2;return o})();

 /* ————— ryby ze światła: krążą w wodzie, uciekają przed bohaterem ————— */
 const FN=34,fish=Array.from({length:FN},(_,i)=>({a:i*2.399,r:52+((i*37)%56),y:-2.2-((i*13)%7)*.75,v:.10+.05*((i*7)%5)/5,p:V(),o:V(),e:0}));
 const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute([0,0,2.6, .75,0,.6, 0,.5,.4, -.75,0,.6, 0,0,-1.4, 1.0,0,-3.2, -1.0,0,-3.2],3));fg.setIndex([0,1,2,0,2,3,2,1,4,3,2,4,0,3,1,3,4,1,4,5,6]);
 const shoal=add(new T.InstancedMesh(fg,new T.MeshBasicMaterial({color:new T.Color(1.0,1.15,1.7),side:T.DoubleSide}),FN));shoal.name='sanct_ryby';

 /* ————— środkowe lustro: odłamki krążą przed pustą ramą, po sekrecie wracają na miejsca i pokazują dawne morze ————— */
 const glU={t:time,k:{value:0},f:{value:0}},shards=(()=>{const A=mid.a*.97,B=mid.b*.97,g=new T.BufferGeometry(),pos=[],cen=[],sd=[];let a0=11;const rnd=()=>{a0=(a0*16807)%2147483647;return a0/2147483647};
  const ring=[[],[],[]];const rr=[.30,.66,1];for(let j=0;j<3;j++){const N=[5,9,14][j];for(let i=0;i<N;i++){const v=(i+(j<2?.5*rnd():.0))/N*6.2832+j*.3,r=j<2?rr[j]*(.8+.4*rnd()):1;ring[j].push([Math.sin(v)*r,Math.cos(v)*r,v])}}
  const tri=[],P=(p)=>[p[0]*A,p[1]*B];ring[0].forEach((p,i)=>tri.push([[0,0],p,ring[0][(i+1)%5]]));
  for(let j=0;j<2;j++){const I=ring[j],O=ring[j+1];let a=0,b=0;while(a<I.length||b<O.length){const ia=I[a%I.length],ob=O[b%O.length],va=a<I.length?I[(a+1)%I.length][2]+(a+1>=I.length?6.2832:0):99,vb=b<O.length?O[(b+1)%O.length][2]+(b+1>=O.length?6.2832:0):99;if(va<vb){tri.push([ia,ob,I[(a+1)%I.length]]);a++}else{tri.push([ia,ob,O[(b+1)%O.length]]);b++}}}
  tri.forEach((T3,i)=>{const p=T3.map(P),cx=(p[0][0]+p[1][0]+p[2][0])/3,cy=(p[0][1]+p[1][1]+p[2][1])/3,r=[rnd(),rnd(),rnd()];for(const v of p){pos.push(v[0],v[1],0);cen.push(cx,cy,i);sd.push(...r)}});
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('cen',new T.Float32BufferAttribute(cen,3));g.setAttribute('sd',new T.Float32BufferAttribute(sd,3));
  const m=add(new T.Mesh(g,new T.ShaderMaterial({transparent:true,side:T.DoubleSide,uniforms:glU,
   vertexShader:`attribute vec3 cen,sd;uniform float t,k;varying vec2 v;varying float fl,gone;
 void main(){float w=1.-smoothstep(sd.x*.55,sd.x*.55+.45,k);vec3 p=vec3(position.xy-cen.xy,0.)*mix(1.,.80,w);float a=w*(1.4*sin(t*(.25+.3*sd.y)+sd.x*40.)+sd.z*2.),b=w*(.9*sin(t*(.2+.25*sd.z)+sd.y*30.));
  p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;p.yz=mat2(cos(b),-sin(b),sin(b),cos(b))*p.yz;vec3 o=vec3(cen.xy,0.)+w*vec3((sd.x-.5)*16.+cen.x*.18,(sd.y-.5)*14.+2.*sin(t*.5+sd.z*20.),4.+14.*sd.z);
  gone=step(sd.z,.12)*w;v=position.xy;vec4 q=modelViewMatrix*vec4(o+p,1.);fl=abs(normalize(normalMatrix*vec3(sin(a),0.,cos(a))).z)*w;gl_Position=projectionMatrix*q;}`,
   fragmentShader:NOISE+`uniform float t,k,f;varying vec2 v;varying float fl,gone;
 void main(){if(gone>.5)discard;float A=${mid.a.toFixed(1)},B=${mid.b.toFixed(1)},y=v.y/B,x=v.x/A;
  vec3 cold=mix(vec3(.10,.08,.24),vec3(.62,.60,.95),pow(fl,6.)*.9+.18*smoothstep(-.2,1.,y+x*.4));
  float hz=.02,sx=x-.18;vec3 sky=mix(vec3(1.,.72,.62),vec3(.34,.42,.86),smoothstep(hz,.95,y))+vec3(1.2,.9,.6)*exp(-length(vec2(sx*A,(y-.16)*B))*.16)*.8;
  float dep=max(hz-y,.0),wv=n2(vec2(x*(4./(dep+.12)),4./(dep+.09)+t*.8)),gl=exp(-abs(sx)*(6.-3.*dep))*smoothstep(.45,.7,wv);vec3 wa=mix(vec3(.18,.46,.62),vec3(.05,.20,.44),smoothstep(0.,1.,dep))+.16*(wv-.5)+vec3(1.,.75,.5)*gl*.8;
  vec3 col=y>hz?sky:wa;
  vec2 b=vec2(v.x+7.5+.4*sin(t*.4),v.y+3.4-.25*sin(t*.9));float hull=step(abs(b.x),3.4-max(0.,-b.y)*.9)*step(-1.1,b.y)*step(b.y,.15);
  float ang=.9+.55*sin(t*3.2);vec2 ar=b-vec2(.3,2.2);float arm=step(abs(ar.x*cos(ang)-ar.y*sin(ang)),.16)*step(0.,ar.x*sin(ang)+ar.y*cos(ang))*step(ar.x*sin(ang)+ar.y*cos(ang),1.6);
  float man=max(step(length(b-vec2(0.,3.05)),.48),step(abs(b.x),.42)*step(0.,b.y)*step(b.y,2.6));col=mix(col,vec3(.10,.07,.16),clamp(hull+man+arm,0.,1.));
  float mk=smoothstep(.55,1.,k);gl_FragColor=vec4(mix(cold,col*(1.+.25*f),mk),1.);}`})));m.position.set(mid.x,mid.c,mid.z+1.0);m.rotation.y=mid.yaw*RAD;m.name='sanct_odlamki';return m})();

 /* ————— łańcuch światła między gwiazdami na lustrach: W widoczne z daleka ————— */
 const chU={t:time,f:{value:.25}},chain=(()=>{const pos=[],u=[],K=20;for(let i=0;i<4;i++)for(let j=0;j<K;j++)for(const e of [0,1]){const k=(j+e)/K;q.lerpVectors(tops[i],tops[i+1],k);q.y-=Math.sin(k*Math.PI)*7;pos.push(q.x,q.y,q.z);u.push(i+k)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('u',new T.Float32BufferAttribute(u,1));
  return add(new T.LineSegments(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:chU,vertexShader:'attribute float u;varying float a;void main(){a=u;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t,f;varying float a;void main(){float w=exp(-pow(fract(a*.25-t*.09)-.5,2.)*90.);gl_FragColor=vec4(.86,.72,1.,f*(.55+1.6*w));}'})))})();
 const halos=tops.map((p,i)=>{const h=sprite(0xe6c0ff,i%2?52:70,.5);h.position.copy(p);root.add(h);return h});

 let stars=[],piece,pieceM,glP;
 function build(src,mech){
  const get=getter(src);tops.forEach((p,i)=>{const o=get('star',mech);o.position.copy(p);o.scale.setScalar(i%2?.85:1.1);stars.push(o)});
  const f=get('fork',mech);f.position.set(stand.x,W.floor+4.9,stand.z);f.rotation.y=-.5;piece=get('piece',mech);piece.position.set(stand.x,W.floor+7.2,stand.z);
  pieceM=new T.MeshStandardMaterial({color:0xc8c0ff,metalness:.6,roughness:.12,envMapIntensity:1.6,emissive:0x9a7cff,emissiveIntensity:.5,side:T.DoubleSide});pieceM.name='sanct_odlamek';piece.traverse(x=>{if(x.isMesh)x.material=pieceM});
  glP=sprite(0xd8c0ff,26,.4);glP.position.copy(stand);glP.position.y+=2.5;mech.add(glP)}

 const pearls=D.pearls.map(p=>{const h=sprite(0xffd2ec,24,.32);h.position.set(p[0],p[2]+9.6,p[1]);root.add(h);return h});
 let jit=0,k=0;const aim=Math.atan2(mid.x-stand.x,mid.z-stand.z);
 return {
  surfaces:materials,build,miss(){jit=1},sea:seaU,shoal:fish,glass:glU,
  sky:{figure:CAS,scale:30,pos:[0,400,-820]},beams:[[stand.clone().setY(stand.y+2),V(mid.x,mid.c,mid.z+1)]],beamCol:[.9,.78,1],
  sound:{noise:[[260,.5,.05],[900,.9,.020],[3400,1.2,.005]],drone:[[110,.020],[164.8,.018],[165.4,.016]],every:[2.6,3.4],notes:[659.3,740,880,987.8],bell:[[1,.024],[2,.010],[3.01,.004],[5.2,.0015]]},
  motes:{n:460,box:[520,110,520],at:[0,-26,110],col:[1,.82,.96],wind:3},
  guardian(m){m.traverse(o=>{if(o.isMesh&&o.material?.color){o.material.color.setRGB(.66,.62,.68);o.material.emissiveIntensity=.12}})},
  show(d){sea.visible=chain.visible=d<9000;shoal.visible=d<1600;shards.visible=d<5000;for(const h of pearls)h.visible=d<2600;for(const h of halos)h.visible=d<9000},
  tick(dt,{lit,pulse,ev,want},d){
   const p=s.local(H.pos,q),inSea=d<2600&&Math.hypot(p.x-W.x,p.z-W.z)<W.r+30,w=inSea?1-sm(p.y,W.y+4,W.y+30):0;k+=(w-k)*(1-Math.exp(-dt*3.4));if(!w&&k<.002)k=0;
   seaU.k.value=k;seaU.he.value.set(p.x-W.x,0,p.z-W.z);seaU.fear.value=pulse;seaU.lit.value=lit;
   if(d<1600){for(let i=0;i<FN;i++){const f=fish[i],dx=W.x+f.r*Math.sin(f.a)-p.x,dz=W.z+f.r*Math.cos(f.a)-p.z,l=Math.hypot(dx,dz)||1,near=k*(1-sm(l,48,78));f.e+=(near-f.e)*(1-Math.exp(-dt*4));f.a+=dt*f.v*(1+2.5*f.e)*(i%2?1:-1);
     f.o.copy(f.p);const push=Math.max(0,56-l)*f.e;let x=f.r*Math.sin(f.a)+dx/l*push,z=f.r*Math.cos(f.a)+dz/l*push;const L=Math.hypot(x,z);if(L>110){x*=110/L;z*=110/L}f.p.set(W.x+x,W.y+f.y+.6*Math.sin(S.t*1.3+i),W.z+z);
     const yaw=Math.atan2(f.p.x-f.o.x,f.p.z-f.o.z),hid=f.p.z<58||Math.hypot(f.p.x-p.x,f.p.z-p.z)<46*k;m4.makeRotationY(yaw+.18*Math.sin(S.t*9+i));m4.scale(V(1,1,1).multiplyScalar(hid?1e-3:1.15));m4.setPosition(f.p);shoal.setMatrixAt(i,m4)}shoal.instanceMatrix.needsUpdate=true}
   glU.k.value=want?ev>20?1:sm(ev,1.6,4.4):0;glU.f.value=pulse;chU.f.value=.22+.35*lit+.6*pulse;
   stars.forEach((o,i)=>{o.rotation.y=S.t*.3+i;halos[i].material.opacity=(i===2&&!lit?.22:.5)+.12*Math.sin(S.t*1.4+i*2)+.3*pulse;halos[i].scale.setScalar((i%2?52:70)*(1+.5*pulse))});
   for(const [i,h] of pearls.entries())h.material.opacity=.28+.08*Math.sin(S.t*1.1+i);
   // odłamek błądzi, dopóki nikt nie skieruje go ku pustej ramie
   jit=Math.max(0,jit-dt*.8);piece.rotation.y=(1-lit)*(.8*Math.sin(S.t*.37)+.5*jit*Math.sin(S.t*22))+aim*lit;pieceM.emissiveIntensity=.45+.9*lit+.8*pulse;glP.material.opacity=.34+.25*lit+.3*pulse}}}
cassioView.beacon={col:0xe6c0ff,at:[0,138,-102]};
