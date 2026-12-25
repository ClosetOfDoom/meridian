import * as T from 'three';
/* Wspólne części wyglądu sanktuariów: tekstury, materiały z mapą światła, poświaty, gwiazdozbiory, promienie, drobiny w powietrzu.
   Używają ich sanctuary-view.js i widoki poszczególnych miejsc (motion/sanctuaries/<id>-view.js). Nic tu nie zależy od konkretnego sanktuarium. */
export const V=(...a)=>new T.Vector3(...a);
const loader=new T.TextureLoader(),texs=new Map();
export const tex=(url,srgb,rep=true)=>{if(texs.has(url))return texs.get(url);const t=loader.load(url);if(srgb)t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.flipY=false;t.anisotropy=8;texs.set(url,t);return t};
// zwolnienie tekstur z katalogu sanktuarium po odlocie
export const untex=dir=>{for(const [u,t] of texs)if(u.startsWith(dir)){t.dispose();texs.delete(u)}};
export const NOISE='float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';

/* materiały kamienia, metalu, lodu: mapa światła lm (R = okluzja, G = widoczność słońca) na drugim kanale UV; lm=null dla mechanizmów.
   shade/lit: barwa światła odbitego w cieniu i w słońcu; o.pre: kod GLSL po barwie wierzchołków, o.glsl: po oświetleniu (o.u: jego uniformy, o.head: deklaracje) */
export function surfaces(dir,lmUrl,shade=[.86,.9,1.12],lit=[1.12,1.04,.92]){
 const lm=lmUrl&&tex(lmUrl,false,false);if(lm)lm.channel=1;const v3=a=>'vec3('+a.map(x=>x.toFixed(3)).join()+')';
 const std=(name,{glsl='',pre='',head='',u=null,...o})=>{const m=new T.MeshStandardMaterial({vertexColors:true,...o});m.name='sanct_'+name;
  if(lm){m.aoMap=lm;m.aoMapIntensity=1}
   m.onBeforeCompile=sh=>{if(u)Object.assign(sh.uniforms,u);if(head)sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+head);if(pre)sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+pre);sh.fragmentShader=sh.fragmentShader.replace('#include <aomap_fragment>',`
#ifdef USE_AOMAP
 vec2 lmS=texture2D(aoMap,vAoMapUv).rg;float ao=lmS.r*lmS.r*.35+lmS.r*.65,sunV=mix(.10,1.,smoothstep(.03,.95,lmS.g));
 reflectedLight.directDiffuse*=sunV*mix(.75,1.,ao)*.8;reflectedLight.directSpecular*=sunV*.5; // nisko stojące słońce: bez prześwietlonych wstawek w posadzce
 reflectedLight.indirectDiffuse*=ao*mix(${v3(shade)},${v3(lit)},lmS.g);reflectedLight.indirectSpecular*=ao;
#endif
 reflectedLight.directSpecular/=1.+max(reflectedLight.directSpecular.r,reflectedLight.directSpecular.g)*1.6;reflectedLight.indirectSpecular/=1.+max(reflectedLight.indirectSpecular.r,reflectedLight.indirectSpecular.g)*.9; // odblask słońca i nieba na złocie nasyca się łagodnie
${glsl}`)};m.customProgramCacheKey=()=>'sanct-lm5'+v3(shade)+v3(lit)+(glsl||pre?name:'');
  return m};
 const nm=(f,k)=>({normalMap:tex(dir+f,false),normalScale:new T.Vector2(k,k)});
 return {std,nm,map:(f,srgb)=>tex(dir+f,srgb)}}
export const named=M=>{for(const k in M)M[k].name='sanct_'+k;return M};

export const glowTex=(()=>{let t;return()=>{if(t)return t;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.12,'rgba(255,255,255,.75)');g.addColorStop(.35,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);
 x.globalCompositeOperation='lighter';for(const v of [0,1]){const q=v?x.createLinearGradient(64,0,64,128):x.createLinearGradient(0,64,128,64);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.5,'rgba(255,255,255,.8)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;v?x.fillRect(63,4,2,120):x.fillRect(4,63,120,2)}
 t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}})();
export const sprite=(col,size,op=1)=>{const s=new T.Sprite(new T.SpriteMaterial({map:glowTex(),color:col,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:op}));s.scale.setScalar(size);return s};

/* gwiazdozbiór: {s:[[x,y,jasność,barwa]…], l:[[i,j]…], y: środek w pionie, first: gwiazdy zapalane najpierw}; k 0→1,2 zapala gwiazdy i linie po kolei */
export function figure(F,SK,t){
 const g0=new T.Group(),u={k:{value:0},t},Y=F.y||0,first=new Set(F.first||[]),pos=[],col=[],size=[],ord=[],c=new T.Color();
 F.s.forEach((q,i)=>{pos.push(-q[0]*SK,(q[1]-Y)*SK,0);c.set(q[3]);col.push(c.r,c.g,c.b);const b=first.has(i);size.push(q[2]*(b?1.45:1));ord.push(b?0:.25+.05*i)});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('sz',new T.Float32BufferAttribute(size,1));g.setAttribute('od',new T.Float32BufferAttribute(ord,1));
 const st=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...u,m:{value:glowTex()}},vertexShader:'attribute vec3 color;attribute float sz,od;uniform float k,t;varying vec3 c;varying float a;void main(){c=color;a=smoothstep(od,od+.25,k)*(.85+.15*sin(t*2.+od*40.));vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(sz*150000./-q.z,2.,220.);gl_Position=projectionMatrix*q;}',fragmentShader:'uniform sampler2D m;varying vec3 c;varying float a;void main(){gl_FragColor=vec4(c*1.7,texture2D(m,gl_PointCoord).a*a);}'}));st.frustumCulled=false;
 const lp=[],lo=[];F.l.forEach(([a,b],i)=>{const A=F.s[a],B=F.s[b],o=first.has(a)&&first.has(b)?.12:.35+.035*i;lp.push(-A[0]*SK,(A[1]-Y)*SK,0,-B[0]*SK,(B[1]-Y)*SK,0);lo.push(o,o+.1)});
 const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(lp,3));lg.setAttribute('od',new T.Float32BufferAttribute(lo,1));
  const ln=new T.LineSegments(lg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:u,vertexShader:'attribute float od;uniform float k;varying float a;void main(){a=smoothstep(od,od+.12,k);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.7,.86,1.25,a*.75);}'}));ln.frustumCulled=false;g0.add(st,ln);g0.visible=false;return {g:g0,u}}

/* promienie światła między punktami: k = czoło (0–1), f = jasność */
export function beams(list,t,col=[1,.86,.5]){
 const beamM=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{k:{value:0},f:{value:0},t},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float k,f,t;varying vec2 v;void main(){float a=step(v.y,k)*(.55+.45*sin(v.y*60.-t*14.))+.9*exp(-abs(v.y-k)*22.);gl_FragColor=vec4('+col.map(x=>x.toFixed(3)).join()+',a*f);}'});
 const g=new T.Group(),geo=new T.CylinderGeometry(.55,.55,1,6,1,true);geo.translate(0,.5,0);g.visible=false;
 for(const [p,q] of list){const m=new T.Mesh(geo,beamM),d=q.clone().sub(p),L=d.length();m.position.copy(p);m.scale.set(1,L,1);m.quaternion.setFromUnitVectors(V(0,1,0),d.divideScalar(L));m.frustumCulled=false;g.add(m)}
 return {g,u:beamM.uniforms}}

/* drobiny w powietrzu: pył w słońcu albo śnieg niesiony wiatrem (wind: j./s wzdłuż osi X, z zawijaniem w pudle) */
export function motes({n=420,box=[560,120,640],at=[0,-26,60],col=[1,.84,.5],wind=0},t){
 const dustU={t,k:{value:1}},dn=n,dp=new Float32Array(dn*3);{let a=91;const r=()=>{a=(a*16807)%2147483647;return a/2147483647};for(let i=0;i<dn;i++)dp.set([(r()-.5)*box[0]+at[0],r()*box[1]+at[1],(r()-.5)*box[2]+at[2]],i*3)}
 const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(dp,3));
 const dust=new T.Points(dg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:dustU,
  vertexShader:'uniform float t;varying float a;void main(){vec3 p=position;float s=fract(sin(dot(position.xz,vec2(12.9,78.2)))*43758.5);'+(wind?`p.x=mod(p.x-(${(at[0]-box[0]/2).toFixed(1)})+t*${wind.toFixed(1)}*(.5+s),${box[0].toFixed(1)})+(${(at[0]-box[0]/2).toFixed(1)});`:'')+'p+=vec3(sin(t*.13+s*40.),sin(t*.21+s*17.)*.6,cos(t*.11+s*63.))*9.;vec4 m=modelViewMatrix*vec4(p,1.);float d=-m.z;a=(.25+.75*s)*(.5+.5*sin(t*(.4+s)+s*50.))*smoothstep(6.,40.,d)*(1.-smoothstep(260.,520.,d));gl_PointSize=clamp((1.2+s*1.6)*420./d,1.,7.);gl_Position=projectionMatrix*m;}',
  fragmentShader:'uniform float k;varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4('+col.map(x=>x.toFixed(3)).join()+',smoothstep(.5,.0,r)*a*.6*k);}'}));dust.frustumCulled=false;return dust}

// pusta grupa pochylona o (rx,rz) i kopia węzła z pliku mechanizmów (węzeł ma skalę i przesunięcie kwantyzacji, więc siedzi w czystej grupie)
export const tilt=(p,rx,rz)=>{const g=new T.Group();g.rotation.set(rx,0,rz);p.add(g);return g};
export const getter=src=>(n,p)=>{const o=new T.Group();o.name=n;o.add(src[n].clone());p.add(o);return o};
// geometria węzła mechanizmów ze skalą kwantyzacji zapieczoną w kopii (pod InstancedMesh); sx=-1: odbicie lustrzane
export const nodeGeo=(src,n,sx=1)=>{const o=src[n];o.updateMatrixWorld(true);let m;o.traverse(x=>{if(x.isMesh)m??=x});const g=new T.BufferGeometry(),p=m.geometry.attributes.position,P=new Float32Array(p.count*3),v=V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);P.set([v.x*sx,v.y,v.z],i*3)}g.setAttribute('position',new T.BufferAttribute(P,3));g.setIndex(m.geometry.index.clone());return g};
