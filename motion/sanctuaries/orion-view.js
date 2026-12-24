import * as T from 'three';
import {V,surfaces,named,sprite,glowTex,NOISE,tilt,getter} from '../sanctuary-kit.js';
/* Sanktuarium Oriona: kamień, marmur i złoto, sfera armilarna, latarnie Pasa, mapy gwiazd, ogień w misach. Części wspólne: sanctuary-view.js. */
const {smoothstep:sm}=T.MathUtils;
/* gwiazdy w płaszczyźnie (jednostki dowolne) – wspólne dla map na tarasie i nieba po sekrecie */
const ORION={y:1.6,first:[2,3,4],s:[[-2.7,3.4,1.25,'#ffb38a'],[2.1,3.1,.85,'#cfe0ff'],[-.95,-.25,.95,'#dbe8ff'],[0,.05,1,'#e4eeff'],[.95,.4,.9,'#dbe8ff'],[-2.1,-3.5,.8,'#cfe0ff'],[2.7,-3.2,1.2,'#bcd6ff'],[-.35,5.1,.6,'#e8eeff'],[-.2,-1.6,.45,'#ffc9e0'],[5.0,3.6,.5,'#dfe8ff'],[5.3,2.1,.5,'#dfe8ff'],[5.0,.6,.45,'#dfe8ff'],[-4.2,6.1,.5,'#dfe8ff'],[-4.9,8.2,.45,'#dfe8ff']],
 l:[[0,1],[0,7],[1,7],[0,2],[1,4],[2,3],[3,4],[2,5],[4,6],[5,6],[3,8],[1,10],[9,10],[10,11],[0,12],[12,13]]};

function mapTexture(kind){
 const n=512,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),h=n/2;let a=kind*7919+17;const r=()=>{a=(a*16807)%2147483647;return a/2147483647};
 const g=x.createRadialGradient(h,h,20,h,h,h);g.addColorStop(0,'rgba(38,58,120,.95)');g.addColorStop(.8,'rgba(14,20,58,.93)');g.addColorStop(1,'rgba(8,10,34,.95)');x.fillStyle=g;x.beginPath();x.arc(h,h,h-2,0,7);x.fill();
 x.strokeStyle='rgba(255,206,120,.55)';x.lineWidth=2;for(const q of [.33,.6,.85,.97]){x.beginPath();x.arc(h,h,h*q-2,0,7);x.stroke()}
 for(let i=0;i<24;i++){const t=i*Math.PI/12,p=i%6?.85:.12;x.globalAlpha=i%6?.3:.65;x.beginPath();x.moveTo(h+Math.cos(t)*h*p,h+Math.sin(t)*h*p);x.lineTo(h+Math.cos(t)*h*.95,h+Math.sin(t)*h*.95);x.stroke()}x.globalAlpha=1;
 x.beginPath();x.ellipse(h+20,h-12,h*.72,h*.5,.5+kind,0,7);x.stroke();
 for(let i=0;i<170;i++){const t=r()*7,q=Math.sqrt(r())*h*.93,s=.6+r()*r()*2.6;x.fillStyle=['#fff','#cfe0ff','#ffe3b0'][i%3];x.globalAlpha=.35+.65*r();x.beginPath();x.arc(h+Math.cos(t)*q,h+Math.sin(t)*q,s,0,7);x.fill()}x.globalAlpha=1;
 const dot=(px,py,s,col)=>{const q=x.createRadialGradient(px,py,0,px,py,s*4);q.addColorStop(0,'#fff');q.addColorStop(.25,col);q.addColorStop(1,'rgba(80,120,255,0)');x.fillStyle=q;x.beginPath();x.arc(px,py,s*4,0,7);x.fill()};
 const pts=kind===0?ORION.s.map(s=>[h-s[0]*30,h-(s[1]-1.6)*30,s[2]*6,s[3]]):Array.from({length:6+kind},(_,i)=>[h+Math.cos(i*1.9+kind)*h*(.25+.4*r()),h+Math.sin(i*1.9+kind)*h*(.25+.4*r()),4+3*r(),'#bcd6ff']);
 const ln=kind===0?ORION.l:pts.slice(1).map((_,i)=>[i,i+1]);x.strokeStyle='rgba(170,205,255,.85)';x.lineWidth=2.5;for(const [i,j] of ln){x.beginPath();x.moveTo(pts[i][0],pts[i][1]);x.lineTo(pts[j][0],pts[j][1]);x.stroke()}
 pts.forEach((p,i)=>dot(p[0],p[1],p[2]*(kind===0&&i>1&&i<5?1.35:1),kind===0&&i>1&&i<5?'#ffe6a0':p[3]));
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.userData.own=true;return t}

function materials(dir,lm){
 const {std,nm,map}=surfaces(dir,lm);
 const M={
  stone:std('stone',{map:map('tex_stone.webp',true),...nm('tex_stone_n.webp',.9),roughness:.9,metalness:0,envMapIntensity:.55}),
  marble:std('marble',{map:map('tex_marble.webp',true),...nm('tex_marble_n.webp',.7),roughness:.78,metalness:0,envMapIntensity:.55}),
  gold:std('gold',{map:map('tex_gold.webp',true),...nm('tex_gold_n.webp',1),roughnessMap:map('tex_gold_mr.webp',false),metalnessMap:map('tex_gold_mr.webp',false),roughness:1.15,metalness:.82,envMapIntensity:1.35,emissive:0x5a2c08,emissiveIntensity:.14,color:0xe0d6c8}),
  leaf:std('leaf',{roughness:.85,metalness:0,side:T.DoubleSide,emissive:0x2a3210,emissiveIntensity:.35}),
  dark:std('dark',{color:0x1a1420,roughness:.95,metalness:0}),
  glow:new T.MeshBasicMaterial({color:new T.Color(2.1,1.15,.42),vertexColors:false}),
  inlay:new T.MeshBasicMaterial({color:new T.Color(.75,1.15,1.9)}),
  star:new T.MeshBasicMaterial({color:new T.Color(.2,.26,.4)}),
  glass:new T.MeshStandardMaterial({color:0x2a4a78,roughness:.08,metalness:.3,envMapIntensity:2.2,emissive:0x16305a,emissiveIntensity:.6})};
 return named(M)}

export function orionView({G,s,root,time}){
 const {D}=s,{S}=G,spin=[];
 const lantern=[],frames=[],astro=[],planets=[];let core,coreGlow,MM;
 const starM=new T.MeshBasicMaterial({color:new T.Color(.2,.26,.4)}),astroM=new T.MeshBasicMaterial({color:new T.Color(.12,.14,.2)});
 function build(src,mech){
  const get=getter(src),A=D.armillary,arm=new T.Group();arm.position.set(A.x,A.y,A.z);mech.add(arm);
  // pierścienie: każdy w swojej osi, zagnieżdżone jak w prawdziwej sferze armilarnej
  const g1=tilt(arm,Math.PI/2,0),r1=get('ring1',g1),g2=tilt(r1,Math.PI/2,.0),r2=get('ring2',g2),g3=tilt(r2,.41,.2),r3=get('ring3',g3),g4=tilt(arm,1.1,.5),r4=get('ring4',g4),g5=tilt(r4,Math.PI/2,.3),r5=get('ring5',g5);
  // r1 obraca się wokół osi X (czopy 90/270 na nieruchomym pierścieniu)
  spin.push(dt=>{g1.rotation.x+=dt*.055},dt=>{g2.rotation.z+=dt*.082},dt=>{r3.rotation.y+=dt*.05},dt=>{r4.rotation.y-=dt*.11;g4.rotation.x+=dt*.02},dt=>{g5.rotation.x+=dt*.17});
  core=get('core',arm);coreGlow=sprite(0xffb450,150,.55);arm.add(coreGlow);spin.push(dt=>{core.rotation.y+=dt*.12;core.rotation.x+=dt*.03});
  [[33,.21,.3,.12],[58,.145,-.35,1.7],[78,-.1,.55,3.1],[108,.07,-.2,4.4],[122,.052,.35,5.5]].forEach(([r,w,i,a],k)=>{const g=tilt(arm,i,i*.6),o=get('planet'+(k+1),g),st={a};planets.push(o);spin.push(dt=>{st.a+=dt*w;o.position.set(Math.sin(st.a)*r*.93,0,Math.cos(st.a)*r*.93);o.rotation.y+=dt*.5})});
  const gear=get('gear',mech);gear.position.y=-52;gear.rotation.x=.06;spin.push(dt=>{gear.rotation.y+=dt*.018});
  // latarnie Pasa
  D.lanterns.forEach((p,i)=>{const o=get('lantern',mech);o.position.set(...p);o.scale.setScalar(i===1?1.25:1.1);o.traverse(q=>{if(q.isMesh&&q.material===MM.star)q.material=starM});const gl=sprite(0x9fc4ff,60,.25);o.add(gl);lantern.push({o,gl,y:p[1]});spin.push(dt=>{o.position.y=p[1]+Math.sin(S.t*.6+i*1.3)*1.6;o.rotation.y+=dt*(.16+.05*i)})});
  // astrolabium: cokół w bryle stałej, pierścienie na wysokości 21 j. nad posadzką
  const as=D.astrolabe,ag=new T.Group();ag.position.set(as.x,as.y+27,as.z);ag.rotation.set(1.15,Math.atan2(-as.x,-as.z),0,'YXZ');mech.add(ag);
  for(const [n,rx,rz,w] of [['astro1',0,0,.5],['astro2',.5,.25,-.8],['astro3',-.35,.7,1.2],['astrocore',0,0,.3]]){const g=tilt(ag,rx,rz),o=get(n,g);o.traverse(q=>{if(q.isMesh&&q.material===MM.star)q.material=astroM});astro.push({g,o,w})}
  // tablice map na masztach
  const masts=D.solids.filter(o=>o.k==='mast'),geo=new T.CircleGeometry(14.2,48);
  masts.forEach((m,i)=>{const g=new T.Group();g.position.set(m.x,34.5,m.z);g.rotation.y=Math.atan2(D.maps[0]-m.x,D.maps[1]-m.z);mech.add(g);get('mapframe',g);
   const p=new T.Mesh(geo,new T.MeshBasicMaterial({map:mapTexture(i),side:T.DoubleSide,transparent:true,depthWrite:false,color:new T.Color(1.35,1.35,1.45)}));p.name='sanct_mapa';g.add(p);frames.push(g);spin.push(()=>{g.rotation.z=Math.sin(S.t*.35+i*2)*.05;p.rotation.z=S.t*.01*(i%2?1:-1)})});}

 /* ————— hologram nieba nad cokołem map: gwiazdy na kuli i linie Oriona ————— */
 const holo=new T.Group();holo.position.set(D.solids.find(o=>o.k==='mapbase').x,18,D.maps[1]);root.add(holo);
 {const n=260,p=new Float32Array(n*3),c=new Float32Array(n*3),k=new T.Color();for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,a=i*2.39996,r=Math.sqrt(1-y*y);p.set([Math.cos(a)*r*13,y*13,Math.sin(a)*r*13],i*3);k.set(i%5?0x9fc4ff:0xffd890);c.set([k.r,k.g,k.b],i*3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));
  holo.add(new T.Points(g,new T.PointsMaterial({size:1.1,map:glowTex(),vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
  const ring=new T.LineBasicMaterial({color:0xffcf80,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false});for(const a of [0,1.05,2.1]){const q=new T.LineLoop(new T.BufferGeometry().setFromPoints(Array.from({length:64},(_,i)=>V(Math.cos(i/64*6.2832)*13.6,Math.sin(i/64*6.2832)*13.6,0))),ring);q.rotation.set(a,a*.7,0);holo.add(q)}
  const u=V(),L=[];const at=p=>V(p[0]*.16,p[1]*.16-.25,1).normalize().multiplyScalar(13);for(const [a,b] of ORION.l)L.push(at(ORION.s[a]),at(ORION.s[b]));holo.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(L),new T.LineBasicMaterial({color:0xcfe2ff,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false})))}

 /* ————— ogień w misach: karty zwrócone do kamery, jeden materiał ————— */
 const fireU={t:time},fireM=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:fireU,
  vertexShader:'attribute float ph;varying vec2 v;varying float p;void main(){v=uv;p=ph;vec4 m=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vec3 up=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz),r=normalize(cross(up,vec3(0.,0.,1.)));m.xyz+=r*position.x*13.+up*(position.y+.5)*21.;gl_Position=projectionMatrix*m;}',
  fragmentShader:NOISE+'uniform float t;varying vec2 v;varying float p;void main(){vec2 q=v;float n=n2(vec2(q.x*4.+p,q.y*3.-t*2.4))*.6+n2(vec2(q.x*9.-p,q.y*7.-t*4.))*.4;float w=abs(q.x-.5+(n-.5)*.35*q.y)*2.;float f=smoothstep(1.-q.y*.9,.0,w+q.y*.55)*smoothstep(0.,.06,q.y);f*=smoothstep(.12,.6,n+(1.-q.y)*.55);vec3 c=mix(vec3(1.,.22,.03),vec3(1.,.78,.3),clamp(f*1.5-q.y*.5,0.,1.));gl_FragColor=vec4(c*2.2,f);}'});
 const bz=D.solids.filter(o=>o.k==='brazier'),fg=new T.PlaneGeometry(1,1);fg.setAttribute('ph',new T.InstancedBufferAttribute(new Float32Array(bz.map((_,i)=>i*3.7)),1));
 const fire=new T.InstancedMesh(fg,fireM,bz.length);fire.frustumCulled=false;bz.forEach((b,i)=>fire.setMatrixAt(i,new T.Matrix4().makeTranslation(b.x,-15.2,b.z)));root.add(fire);
 const fireGl=bz.map(b=>{const g=sprite(0xff8a30,46,.5);g.position.set(b.x,-8,b.z);root.add(g);return g});

 const lite=new T.Color(.2,.26,.4),full=new T.Color(1.5,1.9,2.9),a0=new T.Color(.12,.14,.2),a1=new T.Color(2.4,1.9,1.0),as=V(D.astrolabe.x,D.astrolabe.y+27,D.astrolabe.z),L=D.lanterns.map(p=>V(...p));
 return {
  surfaces:(dir,lm)=>{const M=materials(dir,lm);if(!lm)MM=M;return M},build,
  sky:{figure:ORION,scale:74,pos:[-40,470,-900]},beams:[[as,L[1]],[L[1],L[0]],[L[1],L[2]]],
  sound:{noise:[[240,.7,.05],[900,2.2,.012]],drone:[[73.4,.05],[110,.035],[110.6,.03],[164.8,.014]],every:[1.6,2.6],notes:[293.7,440,587.3,659.3,880],bell:[[1,.03],[2.76,.012],[5.4,.005]]},
  show(d){holo.visible=fire.visible=d<2600;for(const g of fireGl)g.visible=d<5000},
  // st: on 0–1 sekret uruchomiony, lit 0–1 stan trwały, pulse 0–1 rozbłysk przy uruchomieniu
  tick(dt,{on,lit,pulse}){
   for(const f of spin)f(dt);
   holo.rotation.y+=dt*.14;fireGl.forEach((g,i)=>{g.material.opacity=.42+.1*Math.sin(S.t*11+i*2)+.06*Math.sin(S.t*23+i)});
   if(coreGlow)coreGlow.material.opacity=.5+.07*Math.sin(S.t*1.7);
   for(const a of astro){a.o.rotation.y+=dt*a.w*(on*.35+pulse*4)*2;a.g.rotation.x+=dt*on*.05*Math.sign(a.w)}
   astroM.color.lerpColors(a0,a1,on);starM.color.lerpColors(lite,full,.1+.9*lit);
   lantern.forEach((L,i)=>{L.gl.material.opacity=.12+.65*lit+.05*Math.sin(S.t*2+i);L.gl.scale.setScalar(44+46*lit+pulse*22)})}}}
