import * as T from 'three';
import {V,surfaces,named,sprite,NOISE,nodeGeo} from '../sanctuary-kit.js';
/* Sanktuarium Acruxa, „Cztery Strony”: Krzyż Południa z bazaltowych słupów pośród ciemnego morza nieba; długie ramię wskazuje południe.
   Na filarach znaki strażników stron: północ Polaris, wschód Orion, zachód Lew, południe Krzyż; zapalają się, gdy bohater do nich dojdzie. W środku lustro wody, po którym się chodzi.
   Po sekrecie nad wodą staje mapa z pamięci nawigatora: dwa lody, pole głazów, czarna dziura z oczami i gwiazda za nią. Części wspólne: sanctuary-view.js. */
const {smoothstep:sm}=T.MathUtils,RAD=Math.PI/180;
/* Krzyż Południa: Acrux (0), Gacrux (1), Mimosa (2), Delta (3), Epsilon (4); x rośnie na wschód, jak na niebie */
const CRU={y:-60,first:[0,1,2,3],s:[[-.43,-63.1,.62,'#cfe0ff'],[.14,-57.1,.54,'#ff9a6a'],[2.2,-59.7,.56,'#bcd8ff'],[-1.86,-58.75,.44,'#dbe8ff'],[-1.05,-60.4,.30,'#ffd2a0']],l:[[0,1],[2,3]]};
// znaki stron w płaszczyźnie filaru [punkty], [linie]
const SIGN={N:[[[0,6.4],[-1,4.4],[-1.5,2.2],[-1,-.2],[1.3,-.6],[1.7,-3.2],[-.7,-3]],[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]]],
 E:[[[-2.1,5],[1.9,4.4],[-.75,.1],[0,.45],[.75,.8],[-2,-5],[2.1,-4.4]],[[0,2],[1,4],[2,3],[3,4],[2,5],[4,6],[0,1],[5,6]]],
 W:[[[.4,-5],[.9,-2.4],[-.2,-.4],[1,1.7],[2.2,2.4],[2.5,1.2],[-2.3,2.2],[-2.6,-3.4]],[[0,1],[1,2],[2,3],[3,4],[4,5],[2,6],[6,7],[7,0]]],
 S:[[[0,-6],[.3,5],[-2.4,1.2],[2.3,2]],[[0,1],[2,3]]]};

function materials(dir,lm){
 const {std,nm,map}=surfaces(dir,lm,[.62,.92,1.36],[1.30,1.10,.86]);
 return named({
  // mokry bazalt: chłodny odblask na krawędziach
  basalt:std('basalt',{map:map('tex_basalt.webp',true),...nm('tex_basalt_n.webp',.9),roughness:.50,metalness:0,envMapIntensity:.9,glsl:'totalEmissiveRadiance+=vec3(.05,.16,.24)*pow(1.-abs(dot(normalize(vViewPosition),normal)),4.)*.8;'}),
  wood:std('wood',{map:map('tex_wood.webp',true),...nm('tex_wood_n.webp',.8),roughness:.72,metalness:0,envMapIntensity:.6}),
  sail:std('sail',{map:map('tex_sail.webp',true),...nm('tex_sail_n.webp',.7),roughness:.92,metalness:0,envMapIntensity:.6,glsl:'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.22,.14,.08);'}),
  shell:std('shell',{roughness:.32,metalness:.05,envMapIntensity:.9,glsl:'{float nv=abs(dot(normalize(vViewPosition),normal));totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.30,.10,.34),vec3(.06,.24,.26),nv)*.4;}'}),
  glass:std('glass',{color:0x9ab0b0,roughness:.10,metalness:0,envMapIntensity:1.1,glsl:'totalEmissiveRadiance+=vColor.rgb*(.16+.5*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.));'}),
  glow:new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(1,1,1)})})}

export function cruxView({G,F,s,root,time}){
 const {D}=s,{S,H,camera}=G,Q=D.secret,add=(o,p=root)=>{o.frustumCulled=false;o.userData.cull=false;p.add(o);return o},q=V(),m4=new T.Matrix4(),c=new T.Color(),PL=D.pillars,COL=[0xffa070,0xb8d4ff,0xc8dcff,0xdcecff].map(x=>new T.Color(x)),tops=PL.map(([,x,z,y,h])=>V(x,y+h+9.5,z));

 /* ————— lustro wody: odbicie nieba, kręgi od stóp, róża wiatrów na dnie ————— */
 const WU={t:time,cam:{value:V()},hp:{value:new T.Vector4(0,0,0,0)},k:{value:0},f:{value:0}},pool=(()=>{const g=new T.CircleGeometry(D.pool.r,72);g.rotateX(-Math.PI/2);
  const o=add(new T.Mesh(g,new T.ShaderMaterial({uniforms:WU,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:NOISE+`uniform float t,k,f;uniform vec3 cam;uniform vec4 hp;varying vec3 p;
 float stars(vec3 d,float n,float th){vec2 u=vec2(atan(d.x,d.z)*1.6,d.y*2.2)*n;vec2 c=floor(u),r=fract(u)-.5;float h=h1(c);return step(th,h)*smoothstep(.34,.0,length(r-(vec2(h1(c+3.),h1(c+9.))-.5)*.6))*(.5+.5*sin(t*(1.+2.*h)+h*50.));}
 vec2 ring(vec2 d,float s,float a){float l=length(d)+.001,w=sin(l*1.5-t*6.)*exp(-l*s)*a;return d/l*w;}
 void main(){vec2 x=p.xz;float r=length(x);vec2 n=vec2(n2(x*.16+t*.25)-.5,n2(x*.16+40.-t*.22)-.5)*.10+vec2(n2(x*.7-t*.5)-.5,n2(x*.7+9.+t*.45)-.5)*.045;n+=ring(x-hp.xy,.16,hp.z*.30)+ring(x,.10,.035);
  vec3 v=normalize(p-cam),N=normalize(vec3(n.x,1.,n.y)),R=reflect(v,N);float fr=.10+.90*pow(1.-max(0.,dot(-v,N)),3.);
  float nb=n2(R.xz*2.4+R.y*3.),nc=n2(R.zx*3.7+7.);vec3 sky=mix(vec3(.015,.03,.09),vec3(.10,.22,.42),smoothstep(.3,.8,nb))+vec3(.26,.10,.36)*smoothstep(.5,.9,nc)+vec3(.9,.95,1.)*(stars(R,26.,.80)+stars(R,11.,.86)*1.4);
  float a=atan(x.x,x.y),oc=abs(fract(a*4./3.14159+.5)-.5)*2.,pt=mix(33.,15.,smoothstep(0.,1.,oc))*(1.+.06*cos(a*4.)),lg=abs(fract(a*2./3.14159+.5)-.5)*2.;vec2 y=x+n*16.;float q=length(y);
  float rose=smoothstep(.5,.0,abs(q-pt))+smoothstep(.35,.0,abs(q-35.))+smoothstep(.3,.0,abs(q-36.4))*step(.5,fract(a*36./3.14159))+smoothstep(.30,.0,abs(q-13.));rose+=smoothstep(.22,.0,abs(oc)*q*.39)*step(13.,q)*step(q,pt);
  vec3 deep=vec3(.012,.045,.075)+vec3(.10,.55,.62)*rose*(.22+.35*k+.4*f)*(.75+.25*sin(t*1.4-q*.2));
  vec3 col=deep*(1.-fr*.7)+sky*fr*1.15;
  float e=smoothstep(${(D.pool.r-2.6).toFixed(1)},${D.pool.r.toFixed(1)},r+1.2*(n2(vec2(a*9.,t*.5))-.5));col+=vec3(.42,.72,.78)*e*(.25+.35*n2(x*1.3+t*.3));gl_FragColor=vec4(col,1.);}`})));o.position.y=.17;o.name='sanct_woda';return o})();

 /* ————— znaki stron na filarach ————— */
 const GU={t:time,L:{value:[0,0,0,0]}},signs=(()=>{const pos=[],id=[],w=[];PL.forEach(([n,x,z,y,h,az,hs],i)=>{const a=az*RAD,cx=x+Math.sin(a)*7.45,cz=z+Math.cos(a)*7.45,cy=y+hs[0]+13,rx=Math.cos(a),rz=-Math.sin(a),P=(u,v)=>[cx+rx*u,cy+v*1.25,cz+rz*u],quad=(a,b,d,e)=>{const k=pos.length/3;pos.push(...a,...b,...d,...e);w.push(i,i,i,i);id.push(k,k+1,k+2,k,k+2,k+3)};
   const [pt,ln]=SIGN[n];for(const [i0,i1] of ln){const A=pt[i0],B=pt[i1],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy),e=.13,nx=-dy/l*e,ny=dx/l*e,g=.75/l;const a0=[A[0]+dx*g,A[1]+dy*g],b0=[B[0]-dx*g,B[1]-dy*g];quad(P(a0[0]-nx,a0[1]-ny),P(b0[0]-nx,b0[1]-ny),P(b0[0]+nx,b0[1]+ny),P(a0[0]+nx,a0[1]+ny))}
   for(const [u,v] of pt)quad(P(u-.55,v),P(u,v-.55),P(u+.55,v),P(u,v+.55))});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('w',new T.Float32BufferAttribute(w,1));g.setIndex(id);
  const o=add(new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:GU,vertexShader:'attribute float w;uniform float L[4];varying float k,y;void main(){k=L[int(w+.5)];y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t;varying float k,y;void main(){vec3 c=mix(vec3(.10,.24,.28),vec3(.62,1.5,1.55),k);gl_FragColor=vec4(c*(.86+.14*sin(t*1.7+y*.5)),1.);}'})));o.name='sanct_znaki';return o})();

 /* ————— mapa z pamięci nad lustrem ————— */
 const map=new T.Group();map.position.set(0,98,0);map.rotation.set(.22,0,.08);map.visible=false;root.add(map);
 const WAY=new T.CatmullRomCurve3([[0,-8,70],[-20,-2,52],[-34,3,34],[-14,5,20],[10,2,16],[34,-2,2],[30,3,-16],[6,8,-22],[-22,12,-30],[-34,6,-48],[-14,0,-62],[8,2,-66]].map(a=>V(...a))),MU={t:time,k:{value:0},a:{value:0}};
 const holo=(col,pow)=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...MU,c:{value:new T.Color(...col)}},vertexShader:'varying vec3 n,v,p;void main(){p=position;vec4 q=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',fragmentShader:NOISE+`uniform float a,t;uniform vec3 c;varying vec3 n,v,p;void main(){float f=pow(1.-abs(dot(n,v)),${pow.toFixed(1)}),i=smoothstep(.45,.6,n2(p.xy*.5+p.z*.4))*.5,l=.75+.25*sin(p.y*5.-t*3.);gl_FragColor=vec4(c*(f*1.3+.16+i*.4)*l,a);}`});
 {const w=add(new T.Mesh(new T.TubeGeometry(WAY,120,.42,5),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:MU,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t,k,a;varying vec2 u;void main(){float d=smoothstep(.35,.5,abs(fract(u.x*34.-t*.7)-.5)*2.);gl_FragColor=vec4(vec3(1.4,1.02,.45)*(d+1.6*exp(-abs(u.x-k)*60.)*step(k,.999)),a*step(u.x,k));}'})),map);w.name='sanct_kurs';
  for(const [x,y,z,r] of [[-44,2,24,7.5],[22,6,34,5.5]]){const o=add(new T.Mesh(new T.IcosahedronGeometry(r,3),holo([.45,.85,1.25],1.6)),map);o.position.set(x,y,z);o.name='sanct_lod_planeta'}
  const g=new T.RingGeometry(9.5,17,56,1);g.rotateX(-Math.PI/2+.35);const o=add(new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:MU,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:NOISE+'uniform float t,a;varying vec3 p;void main(){float r=length(p),b=atan(p.x,p.z),e=1.-smoothstep(9.5,17.,r);float n=n2(vec2(r*1.6,sin(b+r*.3-t*1.2)*3.));gl_FragColor=vec4(mix(vec3(.9,.22,.55),vec3(1.4,.7,.3),e)*(e*.9+.1)*(.45+.9*n),a);}'})),map);o.position.set(-6,4,-44);o.name='sanct_dysk'}
 const hole=add(new T.Mesh(new T.SphereGeometry(8.4,24,16),new T.MeshBasicMaterial({color:0x020206})),map);hole.position.set(-6,4,-44);hole.name='sanct_dziura';
 const eyes=[-3,3].map(x=>{const e=sprite(0xffb030,7,0);e.scale.set(4.2,2.6,1);e.position.set(-6+x,6,-35.4);map.add(e);return e}),prize=sprite(0xffe08a,26,0);prize.position.copy(WAY.getPoint(1));map.add(prize);

 const halo=tops.map((p,i)=>{const h=sprite(COL[i].getHex(),64,.5);h.position.copy(p);root.add(h);return h}),fl=D.glass.map(([x,z,y])=>{const h=sprite(0x70ffe8,13,.16);h.position.set(x,y+2.4,z);root.add(h);return h}),glB=sprite(0x80f0ff,24,.2);glB.position.set(Q.x,-1.5,Q.z);root.add(glB);
 let stars=null,rocks=null;const RK=64,rk=Array.from({length:RK},(_,i)=>{const a=(i*2.399)%6.283,r=Math.sqrt((i*.618)%1);return [18+Math.cos(a)*20*r,1+Math.sin(i*4.1)*4,2+Math.sin(a)*13*r,.4+1.2*((i*.37)%1),i]});
 function build(src,mech){
  const sm_=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide});sm_.name='sanct_gwiazda';stars=add(new T.InstancedMesh(nodeGeo(src,'star'),sm_,4),mech);stars.name='sanct_gwiazdy';stars.setColorAt(0,c.set(0));
  const rm=new T.MeshBasicMaterial({color:0x6ea8c8,transparent:true,opacity:0,wireframe:true});rm.name='sanct_glaz';rocks=add(new T.InstancedMesh(nodeGeo(src,'bergs'),rm,RK),map);rocks.name='sanct_glazy';for(const [x,y,z,k,i] of rk){m4.makeRotationY(i).scale(V(k,k*.8,k)).setPosition(x,y,z);rocks.setMatrixAt(i,m4)}}

 let vis=-1,rip=0,last=V();const lit4=[0,0,0,0],TONE=[293.7,392,349.2,220];
 function tone(f,k){const a=G.AU;if(!a?.ctx||!a.on||globalThis.__PAUSE)return;const x=a.ctx,n=x.currentTime;for(const [m,g] of [[1,.05],[2,.018],[3.01,.008],[.5,.03]]){const o=x.createOscillator(),v=x.createGain();o.frequency.value=f*m;v.gain.setValueAtTime(0,n);v.gain.linearRampToValueAtTime(g*k,n+.12);v.gain.exponentialRampToValueAtTime(.0001,n+3.2);o.connect(v).connect(a.amb||a.fx||a.m);o.start(n);o.stop(n+3.3);o.onended=()=>v.disconnect()}}
 return {
  surfaces:materials,build,signs:lit4,map,
  sky:{figure:CRU,scale:92,pos:[0,520,-880]},beams:[[tops[3],tops[0]],[tops[1],tops[2]],[V(Q.x,-3,Q.z),V(0,98,0)]],beamCol:[.60,.90,1],
  sound:{noise:[[170,.5,.075],[520,.6,.022],[2400,.9,.005]],drone:[[55,.034],[82.4,.020],[110.3,.010]],every:[5,7],notes:[293.7,349.2,440,587.3],bell:[[1,.016],[1.5,.005],[2.01,.005]]},
  motes:{n:460,box:[520,110,620],at:[0,-60,90],col:[.55,.90,1],wind:8},
  guardian(m){m.traverse(o=>{if(o.isMesh&&o.material?.color){o.material.color.setRGB(1,1,1);o.material.emissiveIntensity=.35}})},
  show(d){pool.visible=d<9000;signs.visible=d<2600;for(const h of fl)h.visible=d<2600;for(const h of halo)h.visible=d<12000},
  tick(dt,{on,lit,pulse,ev,want},d){
   s.local(camera.position,WU.cam.value);WU.cam.value.y-=.17;const p=s.local(H.pos,q),land=F.landed===s.W&&d<900;
   // krok po wodzie wzbudza kręgi; dojście do filaru zapala jego znak
   const v=last.distanceTo(p)/Math.max(dt,1e-3);last.copy(p);rip+=((land&&Math.hypot(p.x,p.z)<D.pool.r?.35+Math.min(1,v/30):0)-rip)*(1-Math.exp(-dt*3));WU.hp.value.set(p.x,p.z,rip,0);WU.k.value=lit;WU.f.value=pulse;
   let at=-1;if(land)PL.forEach(([,x,z],i)=>{if(Math.hypot(p.x-x,p.z-z)<36)at=i});if(at>=0&&at!==vis){tone(TONE[at],1);lit4[at]=1}vis=at;
   const GL=GU.L.value;for(let i=0;i<4;i++){const w=want&&(ev>20||ev>1.4+i*.5)?1:lit4[i]?.8:.12;GL[i]+=(w-GL[i])*(ev>20&&want?1:1-Math.exp(-dt*3));halo[i].material.opacity=(.34+.05*Math.sin(S.t*1.6+i*1.4)+.28*GL[i]+.2*pulse)*(i===2?.75:1);halo[i].scale.setScalar(52+20*GL[i]+20*pulse);
    if(stars){m4.makeRotationY(Math.sin(S.t*.35+i)*.5+PL[i][5]*RAD).scale(V(1,1,1).multiplyScalar(1+.04*Math.sin(S.t*2+i))).setPosition(tops[i]);stars.setMatrixAt(i,m4);stars.setColorAt(i,c.copy(COL[i]).multiplyScalar(.95+.7*GL[i]))}}
   if(stars){stars.instanceMatrix.needsUpdate=true;stars.instanceColor.needsUpdate=true}
   fl.forEach((h,i)=>h.material.opacity=.13+.05*Math.sin(S.t*1.2+i*1.9));glB.material.opacity=.16+.05*Math.sin(S.t*1.5)+.40*on;
   const a=want?ev>20?1:sm(ev,1.4,3.4):0;map.visible=a>.01&&d<6000;if(!map.visible)return;
   map.scale.setScalar(.35+.65*a);map.rotation.y=Math.sin(S.t*.08)*.35;MU.a.value=a*(.72+.10*Math.sin(S.t*3)*Math.sin(S.t*1.1));MU.k.value=ev>20?1:sm(ev,2.8,8);if(rocks)rocks.material.opacity=.55*a;
   const bl=Math.sin(S.t*.7)>.985?.1:1,ey=ev>20?1:sm(ev,5,6);for(const e of eyes){e.material.opacity=a*ey*.95;e.scale.y=2.6*bl}prize.material.opacity=a*(ev>20?1:sm(ev,7.4,8.4))*(.75+.2*Math.sin(S.t*2.4))}}}
cruxView.beacon={col:0x9fd8ff,at:[0,90,60]};
