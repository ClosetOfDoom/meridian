import * as T from 'three';
import {V,surfaces,named,sprite,glowTex,NOISE,getter} from '../sanctuary-kit.js';
/* Sanktuarium Polaris, „Oś Świata”: lód z głębią, śnieg, łupek, srebro; gwiazda na osi, łuki śladów gwiazd, promień latarni, zorza,
   lampki na kopcach drogowskazowych (zapalają się, gdy ktoś idzie drogą), kompas przy wraku. Części wspólne: sanctuary-view.js. */
const {smoothstep:sm,clamp}=T.MathUtils,RAD=Math.PI/180;
/* Mała Niedźwiedzica: gwiazda 0 = Polaris, koniec dyszla; reszta ku czworokątowi */
const URSA={first:[0],s:[[0,0,1.5,'#eef6ff'],[.95,-1.05,.6,'#dfe8ff'],[2.1,-1.75,.6,'#dfe8ff'],[3.45,-2.1,.65,'#e8eeff'],[4.75,-1.75,.6,'#dfe8ff'],[5.45,-3.05,.85,'#cfe0ff'],[4.0,-3.55,1.15,'#ffc890']],l:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]]};

function materials(dir,lm){
 const {std,nm,map}=surfaces(dir,lm,[.62,.84,1.28],[1.0,1.02,1.08]);
 // lód: spękania i pęcherzyki w dwóch głębokościach (paralaksa z kierunku patrzenia), chłodna poświata na krawędziach
 const ice={u:{deep:{value:map('tex_ice_d.webp',false)}},head:'uniform sampler2D deep;',glsl:`
#ifdef USE_NORMALMAP_TANGENTSPACE
 {vec3 iv=normalize(vViewPosition),tv=vec3(dot(iv,normalize(tbn[0])),dot(iv,normalize(tbn[1])),max(dot(iv,normalize(tbn[2])),.28));vec2 pu=-tv.xy/tv.z;
  float c1=texture2D(deep,vNormalMapUv*1.1+pu*.045).r,c2=texture2D(deep,vNormalMapUv*.55+pu*.10+.37).r,b1=texture2D(deep,vNormalMapUv*1.7+pu*.075).g,fr=pow(1.-max(dot(iv,normal),0.),3.);
  float li=.45;
  #ifdef USE_AOMAP
   li=(.25+.75*lmS.g)*(.35+.65*lmS.r);
  #endif
  totalEmissiveRadiance+=(vec3(.05,.15,.23)*c1+vec3(.02,.11,.21)*c2+vec3(.08,.16,.21)*b1*.6+vec3(.008,.045,.085))*(.35+.65*li)*vColor.rgb+vec3(.05,.14,.24)*fr*.7;}
#endif
`};
 return named({
  ice:std('ice',{map:map('tex_ice.webp',true),...nm('tex_ice_n.webp',.8),roughness:.34,metalness:0,envMapIntensity:.8,...ice}),
  // brzeg zaspy (kanał B barwy wierzchołków poniżej R) przechodzi ziarnem w szron na lodzie, zamiast kończyć się ostrą linią
  snow:std('snow',{head:NOISE,pre:'{float ed=clamp((vColor.b/max(vColor.r,.01)-.52)/.52,0.,1.);vec2 sp=vNormalMapUv*26.;float sn=n2(sp*.32)*.45+n2(sp*1.3)*.33+n2(sp*7.)*.22,fz=smoothstep(-.10,.16,ed-sn*.95);diffuseColor.b=diffuse.b*vColor.r*1.06;diffuseColor.rgb=mix(vec3(.17,.32,.44)*vColor.r,diffuseColor.rgb,fz);}',...nm('tex_snow_n.webp',.75),color:0xd3def0,roughness:.96,metalness:0,envMapIntensity:.45}),
  slate:std('slate',{map:map('tex_slate.webp',true),...nm('tex_slate_n.webp',1),roughness:.8,metalness:0,envMapIntensity:.7}),
  silver:std('silver',{map:map('tex_silver.webp',true),...nm('tex_silver_n.webp',.8),roughness:.36,metalness:.78,envMapIntensity:1.3,emissive:0x2c5078,emissiveIntensity:.42}),
  wood:std('wood',{map:map('tex_wood.webp',true),...nm('tex_wood_n.webp',.9),roughness:.9,metalness:0,side:T.DoubleSide,envMapIntensity:.5}),
  glow:new T.MeshBasicMaterial({color:new T.Color(1.5,1.95,2.6)}),
  frost:new T.MeshBasicMaterial({color:new T.Color(.42,.75,1.15)})})}

export function polarisView({G,F,s,root,time}){
 const {D}=s,{S,H}=G,A=D.axis,Q=D.secret,star=V(A.x,A.y,A.z),q=V(),m4=new T.Matrix4();
 const add=(o,p=root)=>{o.frustumCulled=false;o.userData.cull=false;p.add(o);return o};

 /* ————— ślady gwiazd: łuki na kopule wokół osi; stoi tylko gwiazda na osi ————— */
 const trailU={t:time,rot:{value:0},f:{value:.5},px:{value:1/900}};let a0=7;const rnd=()=>{a0=(a0*16807)%2147483647;return a0/2147483647};
 const trails=(()=>{const R=235,N=34,K=44,pos=[],nxt=[],sd=[],u=[],id=[],hp=[],hs=[];
  for(let i=0;i<N;i++){const th=(9+52*((i+.5)/N)**.8+rnd()*1.2)*RAD,r=R*Math.sin(th),y=-R*(1-Math.cos(th)),p0=rnd()*6.283,L=(26+rnd()*72)*RAD,w=.45+.75*rnd()*rnd(),at=k=>[Math.sin(p0+L*k/K)*r,y,Math.cos(p0+L*k/K)*r],b=pos.length/3;
   for(let k=0;k<=K;k++)for(const e of [-1,1]){pos.push(...at(k));nxt.push(...at(k+1));sd.push(e*w);u.push(k/K)}
   for(let k=0;k<K;k++){const j=b+k*2;id.push(j,j+1,j+2,j+2,j+1,j+3)}
   hp.push(...at(K));hs.push(w)}
  const g=new T.BufferGeometry(),f=(n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k));f('position',pos,3);f('nxt',nxt,3);f('sd',sd,1);f('u',u,1);g.setIndex(id);
  const RT='uniform float rot;vec3 rt(vec3 p){float c=cos(rot),s=sin(rot);return vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);}';
  // szerokość co najmniej ok. 1,2 piksela, więc łuki nie migoczą z daleka
  const ln=add(new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:trailU,
   vertexShader:'attribute vec3 nxt;attribute float sd,u;varying float a;uniform float px;'+RT+'void main(){vec4 p=modelViewMatrix*vec4(rt(position),1.),n=modelViewMatrix*vec4(rt(nxt),1.);vec3 d=normalize(n.xyz-p.xyz),e=normalize(cross(d,normalize(p.xyz)));float w=max(abs(sd)*.55,-p.z*px*.62);p.xyz+=e*sign(sd)*w;a=u*u*(.35+.65*u)*min(1.,abs(sd)*1.4);gl_Position=projectionMatrix*p;}',
   fragmentShader:'uniform float f;varying float a;void main(){gl_FragColor=vec4(mix(vec3(.25,.5,1.),vec3(.85,.95,1.),a),a*f);}'})));
  const hg=new T.BufferGeometry();hg.setAttribute('position',new T.Float32BufferAttribute(hp,3));hg.setAttribute('w',new T.Float32BufferAttribute(hs,1));
  const pt=add(new T.Points(hg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...trailU,m:{value:glowTex()}},
   vertexShader:'attribute float w;uniform float t;varying float a;'+RT+'void main(){vec4 p=modelViewMatrix*vec4(rt(position),1.);a=.75+.25*sin(t*2.+w*90.);gl_PointSize=clamp(w*9000./-p.z,3.,42.);gl_Position=projectionMatrix*p;}',
   fragmentShader:'uniform sampler2D m;uniform float f;varying float a;void main(){gl_FragColor=vec4(.85,.94,1.15,texture2D(m,gl_PointCoord).a*a*min(1.,f*1.5));}'})));
  const o=new T.Group();o.position.copy(star);o.add(ln,pt);root.add(o);return o})();

 /* ————— promień latarni: dwa stożki obracające się wokół osi ————— */
 const rayU={f:{value:.1}},ray=new T.Group();ray.position.copy(star);root.add(ray);
 {const g=new T.CylinderGeometry(34,2.2,620,28,1,true);g.translate(0,310,0);g.rotateX(Math.PI/2-.07);
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:rayU,vertexShader:'varying float v,e;void main(){v=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);e=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));gl_Position=projectionMatrix*p;}',fragmentShader:'uniform float f;varying float v,e;void main(){gl_FragColor=vec4(.62,.84,1.,pow(1.-v,1.6)*pow(e,1.6)*f);}'});
  for(const a of [0,Math.PI]){const o=add(new T.Mesh(g,m),ray);o.rotation.y=a}}

 /* ————— zorza: dwie zasłony światła za osią ————— */
 const aurU={t:time,f:{value:.3}},aur=(()=>{const N=72,pos=[],uv=[],id=[];for(const [z,y,h,a,w] of [[-420,170,250,70,1.0],[-560,230,300,110,1.35]]){const b=pos.length/3;for(let i=0;i<=N;i++){const k=i/N,x=(k-.5)*1150*w,zz=z+Math.sin(k*7+w*3)*a-Math.abs(k-.5)*-160;for(const e of [0,1]){pos.push(x,y+Math.sin(k*5+w)*36+e*h,zz-e*40);uv.push(k*w*6+w*3,e)}}for(let i=0;i<N;i++){const j=b+i*2;id.push(j,j+2,j+1,j+1,j+2,j+3)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(id);
  return add(new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:aurU,vertexShader:'varying vec2 v;varying float e;void main(){v=uv;e=1.-smoothstep(.45,1.,abs(position.x)/(position.z<-500.?776.:575.));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:NOISE+'uniform float t,f;varying vec2 v;varying float e;void main(){float n=n2(vec2(v.x*1.3+t*.05,t*.07)),r=n2(vec2(v.x*9.+n*3.-t*.12,v.y*.6)),s=n2(vec2(v.x*26.-t*.2,3.));float b=smoothstep(.0,.10,v.y)*pow(1.-v.y,1.7)*smoothstep(.2,.9,n)*(.35+.65*r)*(.7+.3*s);gl_FragColor=vec4(mix(vec3(.12,.95,.62),vec3(.42,.35,1.),smoothstep(.1,.75,v.y)),b*f*e);}'})))})();

 /* ————— lampki na kopcach: zimne, a przy przechodniu ciepłe ————— */
 const cairns=D.solids.filter(o=>o.k==='cairn').map(o=>({p:V(o.x,o.y0+8.2,o.z),k:0,w:0})),cold=new T.Color(.16,.34,.60),warm=new T.Color(2.5,1.5,.62),c=new T.Color();
 cairns.map((o,i)=>[o.p.distanceTo(V(Q.x,Q.y??D.ship.y,Q.z)),i]).sort((a,b)=>a[0]-b[0]).forEach(([,i],n)=>cairns[i].d=n*.22);
 const hg=new T.BufferGeometry();hg.setAttribute('position',new T.Float32BufferAttribute(cairns.flatMap(o=>o.p.toArray()),3));const hc=new T.Float32BufferAttribute(new Float32Array(cairns.length*3),3);hg.setAttribute('color',hc);
 const halo=add(new T.Points(hg,new T.PointsMaterial({size:26,map:glowTex(),vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending})));

 let lamps,core,coreGl,rule,ring,shipL,shipM,shipGl,shipP=V(),jit=0,yaw=1;
 function build(src,mech){
  const get=getter(src);
  core=get('star',mech);core.position.copy(star);coreGl=sprite(0xbfe0ff,120,.8);coreGl.position.copy(star);mech.add(coreGl);
  for(const n of ['lamp','lampcage']){let o;src[n].updateWorldMatrix(true,true);src[n].traverse(x=>{if(x.isMesh)o=x});const I=new T.InstancedMesh(o.geometry,n==='lamp'?new T.MeshBasicMaterial():o.material,cairns.length);
   cairns.forEach((k,i)=>{I.setMatrixAt(i,m4.makeTranslation(k.p.x,k.p.y,k.p.z).multiply(o.matrixWorld));if(n==='lamp')I.setColorAt(i,cold)});I.name='sanct_'+n;I.userData.cull=false;mech.add(I);if(n==='lamp')lamps=I}
  const o=D.solids.find(x=>x.k==='dioptra'),g=new T.Group();g.position.set(o.x,o.y0+8.5,o.z);mech.add(g);ring=get('dioring',g);rule=get('diorule',g);
  // latarnia statku na haku dziobnicy: ten sam układ co kadłub w skrypcie Blendera (azymut, przechył 11°, przegłębienie −3°)
  shipP.set(0,21.8,34).applyAxisAngle(V(1,0,0),-3*RAD).applyAxisAngle(V(0,0,1),11*RAD).applyAxisAngle(V(0,1,0),D.ship.yaw*RAD).add(V(D.ship.x,D.ship.y,D.ship.z));
  shipL=new T.Group();shipL.position.copy(shipP);mech.add(shipL);const l=get('shiplamp',shipL);l.position.y=-2.7;shipM=new T.MeshBasicMaterial({color:cold.clone()});l.traverse(x=>{if(x.isMesh&&x.material.name==='sanct_frost')x.material=shipM});
  shipGl=sprite(0xffb560,60,0);shipGl.position.y=-2.7;shipL.add(shipGl)}

 const dio=D.solids.find(x=>x.k==='dioptra'),eye=V(dio.x,dio.y0+8.5,dio.z),dir=star.clone().sub(eye),far=eye.clone().addScaledVector(dir,3.4),course=Math.atan2(dir.x,dir.z);
 const ship=V(0,21.8-2.7,34).applyAxisAngle(V(1,0,0),-3*RAD).applyAxisAngle(V(0,0,1),11*RAD).applyAxisAngle(V(0,1,0),D.ship.yaw*RAD).add(V(D.ship.x,D.ship.y,D.ship.z));
 return {
  surfaces:materials,build,miss(){jit=1},lamps:cairns,
  // gwiazdozbiór stoi tak, że z kompasu jego Polaris pokrywa się z gwiazdą na osi
  sky:{figure:URSA,scale:128,pos:far.toArray(),rot:[Math.atan2(dir.y,Math.hypot(dir.x,dir.z)),Math.atan2(-dir.x,-dir.z),0]},beams:[[eye,ship],[ship,star]],beamCol:[.7,.9,1],
  sound:{noise:[[170,.6,.055],[520,3,.014],[1500,6,.004]],drone:[[55,.032],[82.4,.022],[82.75,.02]],every:[5.5,8],notes:[523.3,784,1046.5],bell:[[1,.022],[2.76,.007],[5.4,.002]]},
  // po namierzeniu kursu wiatr cichnie na kilka sekund
  hush:({ev})=>ev<20?1-.92*sm(ev,0,.6)*(1-sm(ev,5.5,9)):1,
  motes:{n:560,box:[620,120,560],at:[20,-46,100],col:[.86,.94,1],wind:9},
  // białe futro nie prześwietla się w słońcu ani we własnej poświacie
  guardian(m){m.traverse(o=>{if(o.isMesh&&o.material?.color){o.material.color.setRGB(.50,.54,.62);o.material.emissiveIntensity=.07}})},
  show(d){const n=d<6500;trails.visible=aur.visible=n;ray.visible=n;halo.visible=d<2600},
  tick(dt,{on,lit,pulse,ev},d){
   trailU.rot.value=(trailU.rot.value+dt*(.022+.30*pulse))%6.28318;trailU.f.value=.55+.3*lit+.35*pulse;trailU.px.value=2*Math.tan(G.camera.fov*RAD/2)/innerHeight;
   ray.rotation.y+=dt*(.16+.10*lit);rayU.f.value=.10+.16*lit+.22*pulse;aurU.f.value=.20+.42*lit+.25*pulse;
   coreGl.material.opacity=.62+.06*Math.sin(S.t*1.3)+.25*pulse;coreGl.scale.setScalar(118+26*lit+60*pulse);
   if(d<2600){const p=s.local(H.pos,q);
    cairns.forEach((o,i)=>{const w=lit?ev>20||ev-1.2>o.d?1:0:F.landed===s.W&&Math.hypot(o.p.x-p.x,o.p.z-p.z)<62?1:0;o.k+=((o.w=Math.max(w,o.w-dt*.12))-o.k)*(1-Math.exp(-dt*3.2));const fl=1+.07*Math.sin(S.t*7+i*2.3);
     lamps.setColorAt(i,c.copy(cold).lerp(warm,o.k).multiplyScalar(fl));hc.setXYZ(i,.05+.60*o.k*fl,.12+.24*o.k*fl,.22-.10*o.k)});lamps.instanceColor.needsUpdate=true;hc.needsUpdate=true;
    // kompas błądzi, dopóki nikt nie wskaże mu gwiazdy
    jit=Math.max(0,jit-dt*.7);const w=1-on;yaw+=dt*(.35*Math.sin(S.t*.31)+7*jit*Math.sin(S.t*19));const e=Math.atan2(Math.sin(course-yaw),Math.cos(course-yaw));yaw+=e*on*(1-Math.exp(-dt*2.5));rule.rotation.set(-.06*w*Math.sin(S.t*.9),yaw,0,'YXZ');ring.rotation.z=.05*w*Math.sin(S.t*.7);
    shipL.rotation.z=Math.sin(S.t*.8)*.09;shipL.rotation.x=Math.sin(S.t*.63)*.06;shipM.color.lerpColors(cold,warm,lit).multiplyScalar(1+.2*pulse);shipGl.material.opacity=.75*lit;shipGl.scale.setScalar(46+30*pulse)}}}}
polarisView.beacon={col:0xbfe0ff,at:[0,254,-78]};
