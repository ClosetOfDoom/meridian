import * as T from 'three';
/* Wygląd sanktuarium: GLB z Blendera (geometria), wspólne tekstury, mapa światła, mechanizmy, ogień, mapy gwiazd, osłona, sekret, dźwięk.
   Bez nowych świateł sceny: słońce i cienie są w mapie światła (R = okluzja, G = widoczność słońca), blask to materiały i sprite'y.
   LOD: 0 do 900 j., 1 do 4000 j., 2 dalej; mechanizmy do 6500 j.; dalej tylko latarnia (sprite). */
const V=(...a)=>new T.Vector3(...a),{clamp,smoothstep:sm,lerp}=T.MathUtils,LOD=[900,4000,70000],MECH=6500;
const loader=new T.TextureLoader(),texs=new Map();
const tex=(url,srgb,rep=true)=>{if(texs.has(url))return texs.get(url);const t=loader.load(url);if(srgb)t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.flipY=false;t.anisotropy=8;texs.set(url,t);return t};
const NOISE='float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';

function materials(dir,lmUrl){
 const lm=lmUrl&&tex(lmUrl,false,false);if(lm)lm.channel=1;
 const std=(name,o)=>{const m=new T.MeshStandardMaterial({vertexColors:true,...o});m.name='sanct_'+name;
  if(lm){m.aoMap=lm;m.aoMapIntensity=1}
   m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <aomap_fragment>',`
#ifdef USE_AOMAP
 vec2 lmS=texture2D(aoMap,vAoMapUv).rg;float ao=lmS.r*lmS.r*.35+lmS.r*.65,sunV=mix(.10,1.,smoothstep(.03,.95,lmS.g));
 reflectedLight.directDiffuse*=sunV*mix(.75,1.,ao)*.8;reflectedLight.directSpecular*=sunV*.5; // nisko stojące słońce: bez prześwietlonych wstawek w posadzce
 reflectedLight.indirectDiffuse*=ao*mix(vec3(.86,.9,1.12),vec3(1.12,1.04,.92),lmS.g);reflectedLight.indirectSpecular*=ao;
#endif
 reflectedLight.directSpecular/=1.+max(reflectedLight.directSpecular.r,reflectedLight.directSpecular.g)*1.6;reflectedLight.indirectSpecular/=1.+max(reflectedLight.indirectSpecular.r,reflectedLight.indirectSpecular.g)*.9; // odblask słońca i nieba na złocie nasyca się łagodnie
`)};m.customProgramCacheKey=()=>'sanct-lm4';
  return m};
 const nm=(f,k)=>({normalMap:tex(dir+f,false),normalScale:new T.Vector2(k,k)});
 const M={
  stone:std('stone',{map:tex(dir+'tex_stone.webp',true),...nm('tex_stone_n.webp',.9),roughness:.9,metalness:0,envMapIntensity:.55}),
  marble:std('marble',{map:tex(dir+'tex_marble.webp',true),...nm('tex_marble_n.webp',.7),roughness:.78,metalness:0,envMapIntensity:.55}),
  gold:std('gold',{map:tex(dir+'tex_gold.webp',true),...nm('tex_gold_n.webp',1),roughnessMap:tex(dir+'tex_gold_mr.webp',false),metalnessMap:tex(dir+'tex_gold_mr.webp',false),roughness:1.15,metalness:.82,envMapIntensity:1.35,emissive:0x5a2c08,emissiveIntensity:.14,color:0xe0d6c8}),
  leaf:std('leaf',{roughness:.85,metalness:0,side:T.DoubleSide,emissive:0x2a3210,emissiveIntensity:.35}),
  dark:std('dark',{color:0x1a1420,roughness:.95,metalness:0}),
  glow:new T.MeshBasicMaterial({color:new T.Color(2.1,1.15,.42),vertexColors:false}),
  inlay:new T.MeshBasicMaterial({color:new T.Color(.75,1.15,1.9)}),
  star:new T.MeshBasicMaterial({color:new T.Color(.2,.26,.4)}),
  glass:new T.MeshStandardMaterial({color:0x2a4a78,roughness:.08,metalness:.3,envMapIntensity:2.2,emissive:0x16305a,emissiveIntensity:.6})};
 for(const k in M){M[k].name='sanct_'+k}
 return M}

const glowTex=(()=>{let t;return()=>{if(t)return t;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.12,'rgba(255,255,255,.75)');g.addColorStop(.35,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);
 x.globalCompositeOperation='lighter';for(const v of [0,1]){const q=v?x.createLinearGradient(64,0,64,128):x.createLinearGradient(0,64,128,64);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.5,'rgba(255,255,255,.8)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;v?x.fillRect(63,4,2,120):x.fillRect(4,63,120,2)}
 t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}})();
const sprite=(col,size,op=1)=>{const s=new T.Sprite(new T.SpriteMaterial({map:glowTex(),color:col,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:op}));s.scale.setScalar(size);return s};

/* Orion: gwiazdy w płaszczyźnie (jednostki dowolne) – wspólne dla map na tarasie i nieba po sekrecie */
export const ORION={s:[[-2.7,3.4,1.25,'#ffb38a'],[2.1,3.1,.85,'#cfe0ff'],[-.95,-.25,.95,'#dbe8ff'],[0,.05,1,'#e4eeff'],[.95,.4,.9,'#dbe8ff'],[-2.1,-3.5,.8,'#cfe0ff'],[2.7,-3.2,1.2,'#bcd6ff'],[-.35,5.1,.6,'#e8eeff'],[-.2,-1.6,.45,'#ffc9e0'],[5.0,3.6,.5,'#dfe8ff'],[5.3,2.1,.5,'#dfe8ff'],[5.0,.6,.45,'#dfe8ff'],[-4.2,6.1,.5,'#dfe8ff'],[-4.9,8.2,.45,'#dfe8ff']],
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
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}

export function sanctView(G,F,s){
 const {D,be}=s,{S,camera}=G,root=new T.Group();root.name='Sanct_'+s.id;be.g.add(root);
 const dir=D.files.lod[0].replace(/[^/]+$/,''),M=materials(dir,dir+'lm.webp'),MM=materials(dir,null);
 const lod=[null,null,null],mechs={},spin=[];let shown=-1,mech=null,ready=0;
 const adopt=(g,set)=>{g.traverse(o=>{if(!o.isMesh)return;const k=o.material.name.replace(/\.\d+$/,'');o.material=set[k]||set.stone;o.matrixAutoUpdate=true})};
 D.files.lod.forEach((url,i)=>G.gl.load(url,gt=>{const g=gt.scene;adopt(g,M);g.visible=false;g.name='sanct_lod'+i;g.traverse(o=>{if(o.isMesh)o.frustumCulled=i<2});lod[i]=g;root.add(g);g.updateMatrixWorld(true);F.warm?.add?.(g);ready++},undefined,e=>console.error('sanktuarium',url,e)));
 G.gl.load(D.files.mech,gt=>{const src={};gt.scene.traverse(o=>{if(o.name)src[o.name]??=o});adopt(gt.scene,MM);build(src);root.add(mech);mech.updateMatrixWorld(true);F.warm?.add?.(mech);ready++},undefined,e=>console.error('sanktuarium',D.files.mech,e));

 /* ————— mechanizmy ————— */
 const lantern=[],frames=[],astro=[],planets=[];let core,coreGlow;
 const starM=new T.MeshBasicMaterial({color:new T.Color(.2,.26,.4)}),astroM=new T.MeshBasicMaterial({color:new T.Color(.12,.14,.2)});
 function build(src){
  mech=new T.Group();mech.name='sanct_mech';const A=D.armillary,arm=new T.Group();arm.position.set(A.x,A.y,A.z);mech.add(arm);
  // węzeł z pliku ma skalę i przesunięcie kwantyzacji, więc siedzi w czystej grupie (zagnieżdżanie pierścieni jej nie mnoży)
  const get=(n,p)=>{const o=new T.Group();o.name=n;o.add(src[n].clone());p.add(o);return o};
  // pierścienie: każdy w swojej osi, zagnieżdżone jak w prawdziwej sferze armilarnej
  const tilt=(p,rx,rz)=>{const g=new T.Group();g.rotation.set(rx,0,rz);p.add(g);return g};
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
   const p=new T.Mesh(geo,new T.MeshBasicMaterial({map:mapTexture(i),side:T.DoubleSide,transparent:true,depthWrite:false,color:new T.Color(1.35,1.35,1.45)}));p.name='sanct_mapa';g.add(p);frames.push(g);spin.push(()=>{g.rotation.z=Math.sin(S.t*.35+i*2)*.05;p.rotation.z=S.t*.01*(i%2?1:-1)})});
  mech.traverse(o=>{if(o.isMesh)o.frustumCulled=true});mech.visible=false}

 /* ————— hologram nieba nad cokołem map: gwiazdy na kuli i linie Oriona ————— */
 const holo=new T.Group();holo.position.set(D.solids.find(o=>o.k==='mapbase').x,18,D.maps[1]);root.add(holo);
 {const n=260,p=new Float32Array(n*3),c=new Float32Array(n*3),k=new T.Color();for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,a=i*2.39996,r=Math.sqrt(1-y*y);p.set([Math.cos(a)*r*13,y*13,Math.sin(a)*r*13],i*3);k.set(i%5?0x9fc4ff:0xffd890);c.set([k.r,k.g,k.b],i*3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));
  holo.add(new T.Points(g,new T.PointsMaterial({size:1.1,map:glowTex(),vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
  const ring=new T.LineBasicMaterial({color:0xffcf80,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false});for(const a of [0,1.05,2.1]){const q=new T.LineLoop(new T.BufferGeometry().setFromPoints(Array.from({length:64},(_,i)=>V(Math.cos(i/64*6.2832)*13.6,Math.sin(i/64*6.2832)*13.6,0))),ring);q.rotation.set(a,a*.7,0);holo.add(q)}
  const u=V(),L=[];const at=p=>V(p[0]*.16,p[1]*.16-.25,1).normalize().multiplyScalar(13);for(const [a,b] of ORION.l)L.push(at(ORION.s[a]),at(ORION.s[b]));holo.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(L),new T.LineBasicMaterial({color:0xcfe2ff,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false})))}

 /* ————— ogień w misach: karty zwrócone do kamery, jeden materiał ————— */
 const fireU={t:{value:0}},fireM=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:fireU,
  vertexShader:'attribute float ph;varying vec2 v;varying float p;void main(){v=uv;p=ph;vec4 m=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vec3 up=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz),r=normalize(cross(up,vec3(0.,0.,1.)));m.xyz+=r*position.x*13.+up*(position.y+.5)*21.;gl_Position=projectionMatrix*m;}',
  fragmentShader:NOISE+'uniform float t;varying vec2 v;varying float p;void main(){vec2 q=v;float n=n2(vec2(q.x*4.+p,q.y*3.-t*2.4))*.6+n2(vec2(q.x*9.-p,q.y*7.-t*4.))*.4;float w=abs(q.x-.5+(n-.5)*.35*q.y)*2.;float f=smoothstep(1.-q.y*.9,.0,w+q.y*.55)*smoothstep(0.,.06,q.y);f*=smoothstep(.12,.6,n+(1.-q.y)*.55);vec3 c=mix(vec3(1.,.22,.03),vec3(1.,.78,.3),clamp(f*1.5-q.y*.5,0.,1.));gl_FragColor=vec4(c*2.2,f);}'});
 const bz=D.solids.filter(o=>o.k==='brazier'),fg=new T.PlaneGeometry(1,1);fg.setAttribute('ph',new T.InstancedBufferAttribute(new Float32Array(bz.map((_,i)=>i*3.7)),1));
 const fire=new T.InstancedMesh(fg,fireM,bz.length);fire.frustumCulled=false;bz.forEach((b,i)=>fire.setMatrixAt(i,new T.Matrix4().makeTranslation(b.x,-15.2,b.z)));root.add(fire);
 const fireGl=bz.map(b=>{const g=sprite(0xff8a30,46,.5);g.position.set(b.x,-8,b.z);root.add(g);return g});

 /* ————— pył w słońcu ————— */
 const dustU={t:fireU.t,k:{value:1}},dn=420,dp=new Float32Array(dn*3);{let a=91;const r=()=>{a=(a*16807)%2147483647;return a/2147483647};for(let i=0;i<dn;i++)dp.set([(r()-.5)*560,r()*120-26,(r()-.5)*640+60],i*3)}
 const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(dp,3));
 const dust=new T.Points(dg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:dustU,
  vertexShader:'uniform float t;varying float a;void main(){vec3 p=position;float s=fract(sin(dot(position.xz,vec2(12.9,78.2)))*43758.5);p+=vec3(sin(t*.13+s*40.),sin(t*.21+s*17.)*.6,cos(t*.11+s*63.))*9.;vec4 m=modelViewMatrix*vec4(p,1.);float d=-m.z;a=(.25+.75*s)*(.5+.5*sin(t*(.4+s)+s*50.))*smoothstep(6.,40.,d)*(1.-smoothstep(260.,520.,d));gl_PointSize=clamp((1.2+s*1.6)*420./d,1.,7.);gl_Position=projectionMatrix*m;}',
  fragmentShader:'uniform float k;varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.84,.5,smoothstep(.5,.0,r)*a*.6*k);}'}));dust.frustumCulled=false;root.add(dust);

 /* ————— osłona: sześciokątna fala od miejsca trafienia (odpowiedź na atak) ————— */
 const wardU={p:{value:V()},a:{value:9},k:{value:0},t:fireU.t},ward=new T.Mesh(new T.SphereGeometry(1,64,40),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:wardU,
  vertexShader:'varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 p;uniform float a,k;varying vec3 q;float hx(vec2 c){c=abs(c);return max(dot(c,vec2(.5,.8660254)),c.x);}void main(){vec3 d=normalize(q);vec2 u=vec2(atan(d.x,d.z)*9.,asin(clamp(d.y,-1.,1.))*10.);vec2 r=vec2(1.,1.7320508),h=r*.5;vec2 A=mod(u,r)-h,B=mod(u-h,r)-h;vec2 g=dot(A,A)<dot(B,B)?A:B;float e=smoothstep(.40,.49,hx(g)),s=distance(d,normalize(p)),w=a*1.5;float f=exp(-pow((s-w)*4.2,2.))+.9*exp(-s*5.)*exp(-a*3.)+.16*exp(-a*1.6);gl_FragColor=vec4(mix(vec3(1.,.62,.2),vec3(1.,.93,.7),e),f*(.16+.84*e)*k*exp(-a*1.1));}'}));
 ward.scale.set(350,250,410);ward.position.set(0,20,60);ward.visible=false;ward.frustumCulled=false;root.add(ward);

 /* ————— sekret: promienie z astrolabium do latarni i gwiazdozbiór na niebie ————— */
 const sky=new T.Group(),SK=74,skyC=V(-40,470,-900);sky.position.copy(skyC);sky.visible=false;root.add(sky);
 const skyU={k:{value:0},t:fireU.t};
 {const pos=[],col=[],size=[],ord=[],c=new T.Color();ORION.s.forEach((q,i)=>{pos.push(-q[0]*SK,(q[1]-1.6)*SK,0);c.set(q[3]);col.push(c.r,c.g,c.b);const belt=i>1&&i<5;size.push(q[2]*(belt?1.45:1));ord.push(belt?0:.25+.05*i)});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('sz',new T.Float32BufferAttribute(size,1));g.setAttribute('od',new T.Float32BufferAttribute(ord,1));
  const st=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...skyU,m:{value:glowTex()}},vertexShader:'attribute vec3 color;attribute float sz,od;uniform float k,t;varying vec3 c;varying float a;void main(){c=color;a=smoothstep(od,od+.25,k)*(.85+.15*sin(t*2.+od*40.));vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(sz*150000./-q.z,2.,220.);gl_Position=projectionMatrix*q;}',fragmentShader:'uniform sampler2D m;varying vec3 c;varying float a;void main(){gl_FragColor=vec4(c*1.7,texture2D(m,gl_PointCoord).a*a);}'}));st.frustumCulled=false;
  const lp=[],lo=[];ORION.l.forEach(([a,b],i)=>{const belt=a>1&&a<4&&b<5&&b>2,A=ORION.s[a],B=ORION.s[b],o=belt?.12:.35+.035*i;lp.push(-A[0]*SK,(A[1]-1.6)*SK,0,-B[0]*SK,(B[1]-1.6)*SK,0);lo.push(o,o+.1)});
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(lp,3));lg.setAttribute('od',new T.Float32BufferAttribute(lo,1));
  const ln=new T.LineSegments(lg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:skyU,vertexShader:'attribute float od;uniform float k;varying float a;void main(){a=smoothstep(od,od+.12,k);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.7,.86,1.25,a*.75);}'}));ln.frustumCulled=false;sky.add(st,ln)}
 const beamM=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{k:{value:0},f:{value:0},t:fireU.t},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float k,f,t;varying vec2 v;void main(){float a=step(v.y,k)*(.55+.45*sin(v.y*60.-t*14.))+.9*exp(-abs(v.y-k)*22.);gl_FragColor=vec4(1.,.86,.5,a*f);}'});
 const beams=new T.Group();beams.visible=false;root.add(beams);
 {const a=V(D.astrolabe.x,D.astrolabe.y+27,D.astrolabe.z),geo=new T.CylinderGeometry(.55,.55,1,6,1,true);geo.translate(0,.5,0);
  const link=(p,q)=>{const m=new T.Mesh(geo,beamM),d=q.clone().sub(p),L=d.length();m.position.copy(p);m.scale.set(1,L,1);m.quaternion.setFromUnitVectors(V(0,1,0),d.divideScalar(L));m.frustumCulled=false;beams.add(m)};
  const L=D.lanterns.map(p=>V(...p));link(a,L[1]);link(L[1],L[0]);link(L[1],L[2])}
 let on=0,want=0,ev=99;
 function wake(show){want=1;if(show)ev=0;else{on=1;ev=99}}

 /* ————— latarnia z daleka ————— */
 const beacon=sprite(0xffd890,900,.0);beacon.position.y=60;beacon.material.sizeAttenuation=true;root.add(beacon);

 /* ————— dźwięk: szyna otoczenia AU.amb, bez nowych plików ————— */
 let bus=null,cx=null,next=0;const amb={gain:0};
 function sound(k){
  const a=G.AU;if(!a?.ctx||!a.m||!a.nb)return;
  if(!bus){if(k<=0)return;cx=a.ctx;bus=cx.createGain();bus.gain.value=0;bus.connect(a.amb||a.fx||a.m);
   const noise=(f,q,g)=>{const s=cx.createBufferSource(),b=cx.createBiquadFilter(),v=cx.createGain();s.buffer=a.nb;s.loop=true;b.type='bandpass';b.frequency.value=f;b.Q.value=q;v.gain.value=g;s.connect(b).connect(v).connect(bus);s.start(0,Math.random()*.5)};noise(240,.7,.05);noise(900,2.2,.012);
   for(const [f,g] of [[73.4,.05],[110,.035],[110.6,.03],[164.8,.014]]){const o=cx.createOscillator(),v=cx.createGain();o.frequency.value=f;v.gain.value=g;o.connect(v).connect(bus);o.start()}}
  const now=cx.currentTime,act=a.on&&!globalThis.__PAUSE&&!S.over?k:0;amb.gain=act;bus.gain.cancelScheduledValues(now);bus.gain.setTargetAtTime(act,now,.35);bus.gain.setTargetAtTime(0,now+.6,.2);
  if(act>.05&&now>next){next=now+1.6+Math.random()*2.6;const f=[293.7,440,587.3,659.3,880][Math.random()*5|0];for(const [m,g] of [[1,.03],[2.76,.012],[5.4,.005]]){const o=cx.createOscillator(),v=cx.createGain();o.frequency.value=f*m;v.gain.setValueAtTime(0,now);v.gain.linearRampToValueAtTime(g,now+.01);v.gain.exponentialRampToValueAtTime(.0001,now+2.6/m**.5);o.connect(v).connect(bus);o.start(now);o.stop(now+2.7)}}}
 let sT=0;

 const _p=V(),lite=new T.Color(.2,.26,.4),full=new T.Color(1.5,1.9,2.9),a0=new T.Color(.12,.14,.2),a1=new T.Color(2.4,1.9,1.0);
 function update(dt){
  const d=camera.position.distanceTo(s.O);
  let w=d<LOD[0]?0:d<LOD[1]?1:d<LOD[2]?2:-1;if(shown===0&&d<LOD[0]*1.08)w=0;
  if(w>=0&&!lod[w])w=lod[2]?2:lod[1]?1:lod[0]?0:-1;
  if(w!==shown){for(let i=0;i<3;i++)if(lod[i])lod[i].visible=i===w;shown=w}
  const near=d<MECH;if(mech)mech.visible=near;
  holo.visible=fire.visible=dust.visible=d<2600;for(const g of fireGl)g.visible=d<5000;
  beacon.material.opacity=.42*sm(d,3500,12000);beacon.scale.setScalar(lerp(500,2600,sm(d,4000,40000)));beacon.visible=d>3500;
  if(!near){if(d<LOD[2])fireU.t.value=S.t;sT=0;if(bus)sound(0);return}
  fireU.t.value=S.t;for(const f of spin)f(dt);
  holo.rotation.y+=dt*.14;fireGl.forEach((g,i)=>{g.material.opacity=.42+.1*Math.sin(S.t*11+i*2)+.06*Math.sin(S.t*23+i)});
  if(coreGlow)coreGlow.material.opacity=.5+.07*Math.sin(S.t*1.7);
  if(ward.visible){wardU.a.value+=dt;if(wardU.a.value>1.9)ward.visible=false}
  // sekret: 0–1 pierścienie się rozpędzają, 1–2,2 promienie, 2–6 gwiazdozbiór; potem stan trwały
  if(ev<20){ev+=dt;on=Math.max(on,sm(ev,.2,1.4))}
  const pulse=ev<20?sm(ev,0,.8)*(1-sm(ev,7,11)):0;
  for(const a of astro){a.o.rotation.y+=dt*a.w*(on*.35+pulse*4)*2;a.g.rotation.x+=dt*on*.05*Math.sign(a.w)}
  astroM.color.lerpColors(a0,a1,on);
  const lit=want?ev<20?sm(ev,1.3,2.6):1:0;starM.color.lerpColors(lite,full,.1+.9*lit);
  lantern.forEach((L,i)=>{L.gl.material.opacity=.12+.65*lit+.05*Math.sin(S.t*2+i);L.gl.scale.setScalar(44+46*lit+pulse*22)});
  beams.visible=pulse>.01||lit>0;beamM.uniforms.k.value=ev<20?sm(ev,.8,2.4):1;beamM.uniforms.f.value=.12*lit+.85*pulse;
  sky.visible=want>0;skyU.k.value=want?ev<20?clamp((ev-1.9)/3.2,0,1.2):1.2:0;
  sT-=dt;if(sT<=0){sT=.25;sound(.9*(1-sm(d,260,1100)))}}
 return {root,update,wake,ward(p,k){wardU.p.value.copy(p).sub(ward.position).divide(ward.scale);if(wardU.p.value.lengthSq()<1e-4)wardU.p.value.set(0,1,0);wardU.a.value=0;wardU.k.value=k*1.25;ward.visible=true},
  get ready(){return ready===4},get lod(){return shown},get on(){return on},get sky(){return skyU.k.value},amb,get wardOn(){return ward.visible},get mech(){return mech},lods:lod}}
