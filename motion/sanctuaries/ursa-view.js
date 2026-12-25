import * as T from 'three';
import {V,surfaces,named,sprite,NOISE,getter} from '../sanctuary-kit.js';
/* Sanktuarium Niedźwiedzia, „Moje Sanie, ten Wielki Wóz”: dębowe dyle, góralska snycerka, żelazo, śnieg na burtach; za płozami urywają się świetlne tory (Pustka zjadła pół drogi).
   Po sekrecie miód z komet spływa rowkami, zapala po kolei siedem latarni i odnawia tory aż po horyzont. Części wspólne: sanctuary-view.js. */
const {smoothstep:sm}=T.MathUtils;
/* Wielka Niedźwiedzica: Wielki Wóz (0–6: Dubhe, Merak, Phecda, Megrez, Alioth, Mizar, Alkaid) i łapy z głową; x rośnie na wschód, jak na niebie */
const UMA={y:52,first:[0,1,2,3,4,5,6],s:[[-9.2,61.8,.38,'#ffcf98'],[-9.4,56.4,.32,'#eef3ff'],[-1.6,53.7,.32,'#eef3ff'],[2.0,57,.25,'#eef3ff'],[7.8,56,.40,'#eaf0ff'],[12.4,54.9,.35,'#eef3ff'],[16.0,49.3,.38,'#d6e4ff'],[-21,63,.22,'#fff0cf'],[-31,60.7,.25,'#ffe0b0'],[-22,51.7,.24,'#fff3dd'],[-28,48,.24,'#eef3ff'],[-14.6,44.5,.22,'#ffcf98'],[-18,42,.22,'#ffb87c'],[-7,33,.21,'#ffcf98']],
 l:[[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6],[0,7],[7,8],[7,9],[9,10],[1,11],[11,12],[2,13]]};

function materials(dir,lm){
 const {std,nm,map}=surfaces(dir,lm,[.80,.92,1.30],[1.32,1.10,.84]);
 return named({
  wood:std('wood',{map:map('tex_plank.webp',true),...nm('tex_plank_n.webp',.9),color:0xffffff,roughness:.78,metalness:0,envMapIntensity:.8,emissive:0x140a06,emissiveIntensity:1}),
  carve:std('carve',{map:map('tex_carve.webp',true),...nm('tex_carve_n.webp',1),roughness:.70,metalness:0,envMapIntensity:.55}),
  metal:std('metal',{map:map('tex_metal.webp',true),...nm('tex_metal_n.webp',.8),roughness:.42,metalness:.7,envMapIntensity:1.3,emissive:0x4a2a0c,emissiveIntensity:.45}),
  snow:std('snow',{...nm('tex_snow_n.webp',.6),color:0xc9d6e6,roughness:.88,metalness:0,envMapIntensity:.5}),
  ice:std('ice',{...nm('tex_snow_n.webp',.4),color:0xa9cde8,roughness:.12,metalness:.05,envMapIntensity:1.4,emissive:0x3c7ab0,emissiveIntensity:.35}),
  lamp:new T.MeshBasicMaterial({color:new T.Color(1.4,1.0,.5)}),
  glow:new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(1,1,1)})})}

export function ursaView({G,F,s,root,time}){
 const {D}=s,{S,H}=G,Q=D.secret,add=(o,p=root)=>{o.frustumCulled=false;o.userData.cull=false;p.add(o);return o},q=V(),c=new T.Color(),LN=D.lanterns,by=n=>LN.findIndex(l=>l[3]===n);
 const ORD=['dubhe','merak','phecda','megrez','alioth','mizar','alkaid'].map(by),FL=Object.fromEntries(D.floors.map(f=>[f.id,f]));

 /* ————— rowek z miodem: od beczki przez cztery rogi pokładu i dyszel do ostatniej latarni ————— */
 const HU={t:time,k:{value:0},f:{value:0}},groove=(()=>{
  // boczna krawędź schodów (żerdź dyszla), po której miód schodzi w dół
  const rail=(id,e)=>{const f=FL[id],L=Math.hypot(f.b[0]-f.a[0],f.b[1]-f.a[1]),x=(f.b[0]-f.a[0])/L,z=(f.b[1]-f.a[1])/L,o=e*(f.w+1.6);return [V(f.b[0]+x*2+z*o,f.y1+1.2,f.b[1]+z*2-x*o),V(f.a[0]-x*7+z*o,f.y0+1.2,f.a[1]-z*7-x*o)]};
  const y=.12,P=[V(Q.x-8,y,Q.z+9),V(Q.x+4,y,164),V(100,y,163)],mark=[];const at=n=>{let l=0;for(let i=1;i<P.length;i++)l+=P[i].distanceTo(P[i-1]);mark.push(l)};
  P.push(V(105,y,155));at();P.push(V(105,y,-90));at();P.push(V(-105,y,-93));at();P.push(V(-105,y,155));at();
  P.push(V(-98,y,163),V(-80,y,163));const r1=rail('st1',1),r2=rail('st2',1),r3=rail('st3',1);P.push(r1[0].clone().setY(y),...r1);at();P.push(...r2);at();P.push(...r3,V(LN[ORD[6]][0]+5,FL.alkaid.y+y,LN[ORD[6]][1]-7));at();
  const pos=[],uv=[],id=[];let l=0;const d=V(),n=V(),w=.75;for(let i=0;i<P.length;i++){if(i)l+=P[i].distanceTo(P[i-1]);d.set(0,0,0);if(i)d.add(q.copy(P[i]).sub(P[i-1]).normalize());if(i<P.length-1)d.add(q.copy(P[i+1]).sub(P[i]).normalize());n.set(d.z,0,-d.x).normalize();for(const e of [-1,1]){pos.push(P[i].x+n.x*e*w,P[i].y,P[i].z+n.z*e*w);uv.push(e,l)}if(i){const b=i*2;id.push(b-2,b-1,b,b-1,b+1,b)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(id);
  const o=add(new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:HU,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:NOISE+`uniform float t,k,f;varying vec2 v;void main(){float L=${l.toFixed(1)},on=1.-smoothstep(k*L-3.,k*L,v.y),n=n2(vec2(v.x*1.4,v.y*.16-t*.9)),e=1.-abs(v.x);vec3 dry=vec3(.055,.035,.028)*(.6+.8*e);vec3 h=mix(vec3(.80,.30,.03),vec3(1.7,.95,.22),smoothstep(.15,.9,n*.7+e*.5))*(1.+.35*f);h+=vec3(1.4,1.,.5)*exp(-abs(v.y-k*L)*.12)*step(k,.999);gl_FragColor=vec4(mix(dry,h,on),1.);}`})));o.name='sanct_miod';return {o,mark:mark.map(m=>m/l)}})();

 /* ————— świetlne tory za płozami: urwane; po sekrecie znów sięgają horyzontu ————— */
 const TU={t:time,k:{value:0}},tracks=(()=>{const pos=[],uv=[],id=[],K=60,Z0=-110,L=1900;for(const e of [-1,1])for(let i=0;i<=K;i++){const u=i/K,z=Z0-L*u,x=e*D.runner.x+130*Math.sin(u*2.2)*u,y=D.runner.y-6.8+150*u*u*u-24*Math.sin(u*5)*u,b=pos.length/3;for(const w of [-1,1]){pos.push(x+w*4.6,y,z);uv.push(w,L*u)}if(i<K)id.push(b,b+1,b+2,b+1,b+3,b+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(id);
  const o=add(new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:TU,vertexShader:'varying vec2 v;varying vec3 p;void main(){v=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:NOISE+`uniform float t,k;varying vec2 v;varying vec3 p;void main(){float end=mix(330.,1900.,k),j=n2(vec2(v.x*2.2+p.x*.01,3.))*34.,cut=1.-smoothstep(end-6.,end,v.y+j*(1.-k)),bit=step(.66,h1(floor(vec2(v.x*1.5,v.y*.10))))*(1.-smoothstep(end,end+170.,v.y))*(1.-k);
  float e=1.-abs(v.x),core=exp(-pow((abs(v.x)-.62)*7.,2.)),fl=.6+.4*sin(v.y*.05+t*3.),sl=smoothstep(.80,.92,fract(v.y*.045))*.5;vec3 cold=vec3(.42,.70,1.1),gold=vec3(1.25,.80,.30);vec3 c=mix(cold,gold,k);
  float a=(core*.95+.16*e+sl*e)*fl*max(cut,bit*.55)*(1.-.75*smoothstep(900.,1900.,v.y))*smoothstep(0.,14.,v.y);a+=.9*(1.-k)*exp(-abs(v.y+j-end)*.09)*e*(.5+.5*sin(t*7.+v.y));gl_FragColor=vec4(c,a*.85);}`})));o.name='sanct_tory';return o})();

 /* ————— latarnie: zimny knot, potem miód; para oddechu nad beczką ————— */
 const halo=LN.map(l=>{const h=sprite(0xffb648,42,.1);h.position.set(l[0],l[2],l[1]);root.add(h);return h}),cold=new T.Color(.16,.26,.42),warm=new T.Color(1.9,1.05,.34),lv=LN.map(()=>0);
 let fm=[],bell=null,sw=0,sv=0,ring=0,dr=null;const A=D.duga,glB=sprite(0xffa830,34,.2);glB.position.set(Q.x-9,8,Q.z+1);root.add(glB);
 function chime(k){const a=G.AU;if(!a?.ctx||!a.on||globalThis.__PAUSE)return;const x=a.ctx,n=x.currentTime;for(const [f,g,d] of [[523,.05,2.6],[1087,.028,1.8],[1570,.016,1.1],[2093,.008,.7]]){const o=x.createOscillator(),v=x.createGain();o.frequency.value=f;v.gain.setValueAtTime(0,n);v.gain.linearRampToValueAtTime(g*k,n+.006);v.gain.exponentialRampToValueAtTime(.0001,n+d);o.connect(v).connect(a.amb||a.fx||a.m);o.start(n);o.stop(n+d+.05);o.onended=()=>v.disconnect()}}
 function build(src,mech){
  const get=getter(src);LN.forEach((l,i)=>{const o=get('flame',mech),m=new T.MeshBasicMaterial({color:cold.clone()});m.name='sanct_knot';o.position.set(l[0],l[2]-1.4,l[1]);o.scale.setScalar(l[3]==='alioth'||l[3]==='mizar'||l[3]==='alkaid'?.72:1.05);o.traverse(x=>{if(x.isMesh)x.material=m});fm.push(m)});
  const p=new T.Group();p.position.set(A.x,A.y+A.h-1.6,A.z);p.rotation.y=A.yaw*Math.PI/180;mech.add(p);bell=get('bell',p)}
 return {
  surfaces:materials,build,groove:groove.mark,lights:lv,
  sky:{figure:UMA,scale:17,pos:[0,500,-880]},beams:[],beamCol:[1,.74,.32],
  sound:{noise:[[240,.5,.05],[1100,.8,.012],[4200,1.4,.003]],drone:[[73.4,.030],[110,.018],[110.5,.016]],every:[4,5],notes:[1174.7,1318.5,1568,1760],bell:[[1,.012],[2.76,.006],[5.4,.003]]},
  motes:{n:560,box:[620,150,640],at:[0,-60,90],col:[.86,.93,1],wind:11},
  // lód świeci sam z siebie: mocno przygaszony, żeby było widać futro i rzeźbę tronu
  guardian(m){m.traverse(o=>{if(o.isMesh&&o.material?.color){o.material.color.setRGB(.50,.55,.62);o.material.emissiveIntensity=.07}})},
  show(d){tracks.visible=d<16000;groove.o.visible=d<2600;for(const h of halo)h.visible=d<9000},
  tick(dt,{on,lit,pulse,ev,want},d){
   // miód płynie 5,5 s; latarnia zapala się, gdy czoło do niej dotrze
   const k=want?ev>20?1:sm(ev,.3,6.2)*.6+.4*Math.min(1,Math.max(0,(ev-.3)/5.9)):0;HU.k.value=k;HU.f.value=pulse;TU.k.value=want?ev>20?1:sm(ev,5.2,9):0;
   ORD.forEach((i,j)=>{const w=k>=groove.mark[j]-.002&&want?1:0;lv[i]+=(w-lv[i])*(ev>20?1:1-Math.exp(-dt*4));const f=lv[i],fl=.92+.08*Math.sin(S.t*(5+i)+i*3)*Math.sin(S.t*2.3+i);if(fm[i])fm[i].color.copy(cold).lerp(warm,f).multiplyScalar(fl);halo[i].material.color.setRGB(.45+.55*f,.62+.08*f,1-.72*f);halo[i].material.opacity=(.14+.46*f+.2*pulse*f)*fl;halo[i].scale.setScalar(34+34*f+16*pulse*f)});
   glB.material.opacity=.10+.05*Math.sin(S.t*1.7)+.45*on;
   // dzwon trąca bohater przechodzący pod dugą
   const p=s.local(H.pos,q),near=d<700&&F.landed===s.W&&Math.hypot(p.x-A.x,p.z-A.z)<13;if(near&&!dr){sv+=1.5;dr=true;chime(1)}else if(!near&&dr&&Math.hypot(p.x-A.x,p.z-A.z)>20)dr=false;
   if(ev<20&&ev>4.6&&ring<1){ring=1;sv+=2;chime(.9)}if(!want)ring=0;
   sv+=(-9*sw-.5*sv)*Math.min(.05,dt);sw+=sv*Math.min(.05,dt);if(bell)bell.rotation.x=sw+.03*Math.sin(S.t*.9)}}}
ursaView.beacon={col:0xffc060,at:[0,90,0]};
