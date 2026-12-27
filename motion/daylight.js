import {motes} from './motes.js';
import {mineral} from './mineral.js';
import {RL} from './relief.js';
import {skylight} from './skylight.js';
import * as T from 'three';
import {gfx,SHADOW,RAYS,AO,MSAA} from './gfx.js';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
const vertexShader='varying vec2 uv0; void main(){uv0=uv; gl_Position=vec4(position.xy,0.,1.);}';
const common=`
varying vec2 uv0;
uniform sampler2D depthTex,shadowTex;
uniform mat4 invP,toWorld,toSun;
uniform vec3 sun,axis,air;
uniform float time,day,dusk,fade,density,aoN;
uniform float kAo;uniform vec4 kL; // siła: AO, cienie, smugi, mgła (1 = zwykły obraz; zmienia je tylko laboratorium)
uniform vec2 pixel;
vec3 positionAt(vec2 uv){
 vec4 p=invP*vec4(uv*2.-1.,texture2D(depthTex,uv).r*2.-1.,1.);
 return p.xyz/p.w;
}
float shadow(vec3 q){
#if SMAP==0
 return 1.;
#else
 vec2 a=abs(q.xy-.5);
 return mix(step(q.z,texture2D(shadowTex,q.xy).x),1.,smoothstep(.41,.5,max(a.x,a.y)));
#endif
}
// MSAA: próbki na krawędzi trójkąta mają wartości spoza jego zakresu (ujemna podstawa potęgi = NaN); bez łaty jeden taki piksel gasi pół ekranu w bloomie
bool bad(vec3 c){return any(equal(floatBitsToUint(c)&uvec3(0x7f800000u),uvec3(0x7f800000u)));}
vec3 clean(sampler2D t,vec2 uv,vec2 px){
 vec3 c=texture2D(t,uv).rgb;
 for(int i=0;i<4&&bad(c);i++)c=texture2D(t,uv+px*vec2(i<2?float(i*2-1):0.,i<2?0.:float(i*2-5))).rgb;
 return bad(c)?vec3(0.):c;
}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
`;
// Half-resolution integration of the illuminated part of the view ray.
const shafts=common+`
void main(){
 vec3 v=positionAt(uv0);float len=min(length(v),295.);
 vec3 ray=mat3(toWorld)*normalize(v);
 float jitter=hash(gl_FragCoord.xy),flux=0.;
 vec3 start=(toSun*vec4(0.,0.,0.,1.)).xyz,delta=mat3(toSun)*ray*len;
 for(int i=0;i<RAYS;i++){
  float t=(float(i)+jitter)/float(RAYS);
  vec3 p=ray*(len*t);
  float veil=exp(-max(0.,dot(p,axis))*.018);
  flux+=shadow(start+delta*t)*veil;
 }
 gl_FragColor=vec4(flux/float(RAYS)*(1.-exp(-len*.008)),len/295.,0.,1.);
}`;
const resolve=common+`
uniform sampler2D sceneTex,volume;
uniform vec3 lamps[8],sky,dark;uniform float lit,haze,gain;uniform sampler2D grit;uniform vec4 cloudU,cloudV;uniform float ms,leaf,soft;
// MSAA: liść ustawiony kantem trafia w jedną próbkę i zostawia własną głębię pod barwą nieba (ciemne kropki). Samotny bliski piksel dostaje głębię tła
vec3 surfaceAt(){
 vec3 v=positionAt(uv0);if(ms<.5)return v;
 float same=0.;vec3 far=v;
 for(int i=0;i<8;i++){int k=i<4?i:i+1;vec3 q=positionAt(uv0+pixel*vec2(float(k%3-1),float(k/3-1)));same+=step(-q.z,-v.z*1.06+.3);if(q.z<far.z)far=q;}
 return same<1.5?far:v;
}
vec3 slope(vec3 v,vec2 off){
 vec3 a=positionAt(uv0+off)-v,b=v-positionAt(uv0-off);
 return abs(a.z)<abs(b.z)?a:b;
}
void main(){
 vec3 c=clean(sceneTex,uv0,pixel);
 vec3 v=surfaceAt();float len=length(v);
 vec3 ray=mat3(toWorld)*normalize(v);
 vec3 result=c;
 if(len<850.){
  vec3 n=normalize(cross(slope(v,vec2(pixel.x,0.)),slope(v,vec2(0.,pixel.y))));
  vec3 w=mat3(toWorld)*v,N=mat3(toWorld)*n;
  float occlusion=1.;
#if AON>0
  float ao=0.,r=clamp(2.6/-v.z,.006,.105);
  vec2 dir=vec2(.707,.707);
  for(int i=0;i<AON;i++){
   if(float(i)>=aoN)break;
   vec2 uv=uv0+dir*vec2(pixel.x/pixel.y,1.)*r*(.07+.078*12./float(AON)*float(i));
   vec3 d=positionAt(uv)-v;float l=length(d);
   ao+=max(0.,dot(n,d)/max(.001,l)-.08)*(1.-smoothstep(.35,6.8,l));
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  occlusion=mix(1.,clamp(1.-ao*2.16/aoN,.41,1.),kL.x);
#endif
  vec3 p=(toSun*vec4(w+N*.29+sun*.21,1.)).xyz;
  float vis=0.;
#if SMAP==0
  vis=.86;
#else
  if(soft>0.){
   // półcień rośnie z odległością od tego, co rzuca cień: średnia głębokość zasłony wokół punktu, potem krążek próbek o promieniu z tej odległości
   float turn=hash(gl_FragCoord.xy)*6.2832,zb=0.,n0=0.,nl0=max(.12,dot(N,sun)),lean=min(2.6,sqrt(1.-nl0*nl0)/nl0);
   for(int i=0;i<8;i++){float k=(float(i)+.5)/8.,a=turn+float(i)*2.39996;float z=texture2D(shadowTex,p.xy+vec2(cos(a),sin(a))*sqrt(k)*3.2/382.).x;if(z<p.z-.0011*lean){zb+=z;n0++;}}
   if(n0<.5)vis=1.;
   else{
    float r=clamp((p.z-zb/n0)*949.*.026,.24,1.9)*soft;vec3 c0=p-vec3(0.,0.,r*.45*lean/949.);
    for(int i=0;i<14;i++){float k=(float(i)+.5)/14.,a=turn+float(i)*2.39996;vis+=shadow(c0+vec3(vec2(cos(a),sin(a))*sqrt(k)*r/382.,0.))/14.;}
   }
  }else for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
   vis+=shadow(p+vec3(float(i),float(j),0.)/float(SMAP))/9.;
  vis=mix(1.,vis,kL.y);
#endif
  // ZIELONA2: miękkie cienie chmur płynące po gruncie (stałe w świecie: rzut na dwie osie planety)
  vec2 cu=vec2(dot(w,cloudU.xyz)+cloudU.w,dot(w,cloudV.xyz)+cloudV.w)/1900.+time*vec2(.0021,.0008);
  float cloud=smoothstep(.50,.60,texture2D(grit,cu,2.).b*.62+texture2D(grit,cu*2.7+.31,1.).b*.38);
  vis*=1.-.5*cloud*(1.-dusk*.6);
  float incidence=max(dot(N,sun),0.);
  vec3 tint=mix(vec3(1.,.98,.93),vec3(1.48,.61,.27),dusk);
  // AO gasi światło nieba i odbite, nie promień słońca (kAo=0: dawne mnożenie całości)
  vec3 irradiance=sky*occlusion+tint*(.16*occlusion+.81*incidence*mix(occlusion,1.,kAo))*vis;
  result=c*mix(dark*(haze>0.?1.75:1.)*occlusion,irradiance*gain,day);
  // przeświecanie (motion/relief.js thin): liść oddaje żółtozielone słońce padające od tyłu, śnieg i lód rozpraszają światło w głąb cienia
  float tr=leaf*clamp(-texture2D(sceneTex,uv0).a,0.,1.);
  if(tr>.02){
   float hiC=max(c.r,max(c.g,c.b)),cold=1.-smoothstep(.16,.34,(hiC-min(c.r,min(c.g,c.b)))/max(hiC,.001)),nl=dot(N,sun);
   float back=max(0.,-nl)*.8+.55*pow(max(0.,dot(ray,sun)),5.);
   vec3 green=c*vec3(1.30,1.20,.55)*tint*back*vis;
   vec3 ice=c*vec3(.62,.86,1.20)*((max(0.,(nl+.45)/1.45)-incidence)*.62*vis+.10*occlusion+.35*back*vis);
   result+=tr*day*mix(green,ice,cold);
  }
  if(lit>0.){
   for(int i=0;i<8;i++){
    vec3 d=lamps[i]-w;
    float l=length(d),a=max(0.,dot(N,d/max(.01,l)));
    result+=lit*vec3(1.,.40,.085)*(.25+a)*pow(max(0.,1.-l/21.),2.)*(.46+2.6*c);
   }
  }
  float fog=(1.-exp(-density*max(0.,len-16.)*.00126))*(1.-smoothstep(530.,850.,len));
  result=mix(result,air,(haze>0.?max(fog,haze*(1.-exp(-max(0.,len-60.)*.00062))):fog)*kL.w);
 }else if(haze>0.&&len<9000.){
  // perspektywa powietrzna aż po grzbiety (bez niej za 850 j. las wracał do pełnego kontrastu); statki i ciała dalej niż 9000 j. bez zmian
  result=mix(c*mix(vec3(.79,.91,1.08),vec3(1.12,1.08,1.),day),air,haze*(1.-exp(-(len-60.)*.00062))*(1.-smoothstep(6500.,9000.,len))*kL.w);
 }
 float sum=0.,wt=0.;
#if MARCH==0
 sum=.6*(1.-exp(-min(len,295.)*.008));wt=1.; // bez całkowania smug: średnia jasność mgły
#else
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 f=texture2D(volume,uv0+vec2(float(i),float(j))*pixel*1.35).rg;
  float k=1./(.016+abs(f.g-min(len/295.,1.)));sum+=k*f.r;wt+=k;
 }
#endif
 float phase=pow(max(0.,dot(ray,sun)),6.);
 result+=mix(vec3(1.,.89,.61),vec3(1.,.41,.12),dusk)*day*density*(.019+(haze>0.?.22:.56)*phase+.047*dusk)*sum/wt*kL.z;
 gl_FragColor=vec4(mix(c,result,fade),1.);
}`;
function target(size,depth){
 const rt=new T.WebGLRenderTarget(size,size,{type:T.HalfFloatType,depthBuffer:depth});
 if(depth)rt.depthTexture=new T.DepthTexture(size,size,T.UnsignedIntType);
 return rt
}
const PERF=new URLSearchParams(location.search).get('perf')!=='0'; // ?perf=0 albo window.__perfOff=true: poprzednia ścieżka (porównania wydajności)
export function daylight(G,F){
 const {composer,scene,camera,H,S}=G;
 const index=composer.passes.findIndex(x=>x.scene===scene&&x.camera===camera);
 if(index<0||!G.renderer.capabilities.isWebGL2)return ()=>{};
 const dust=motes(G);
 const ibl=skylight(G);
 const base=composer.passes[index],color=target(1,true),map=target(SHADOW[gfx.shadows]||4,true),vol=target(1,false);
 const ortho=new T.OrthographicCamera(-191,191,191,-191,1,950);
 ortho.layers.set(27);
 const V=()=>new T.Vector3(),cam=V(),M=new T.Matrix4(),bias=new T.Matrix4().makeScale(.5,.5,.5).setPosition(.5,.5,.5);
 const u={};for(const [k,value] of Object.entries({depthTex:color.depthTexture,shadowTex:map.depthTexture,sceneTex:color.texture,volume:vol.texture,
 invP:camera.projectionMatrixInverse,toWorld:camera.matrixWorld,toSun:new T.Matrix4(),sun:V(),axis:V(),air:new T.Color(),pixel:new T.Vector2(),lamps:Array.from({length:8},V),lit:0,day:0,dusk:0,fade:0,density:1,time:0,haze:0,aoN:12,kAo:1,sky:V(),dark:V(),gain:1,kL:new T.Vector4(1,1,1,1),ms:0,leaf:1,soft:0,grit:mineral(),cloudU:new T.Vector4(),cloudV:new T.Vector4()}))u[k]={value};
 // jakość z ustawień grafiki: stałe kompilowane w shaderze; wyłączone przebiegi nie są rysowane
 // gfx.light: siła składników dla laboratorium (0 = składnik nie jest liczony), `twin` = druga połowa podziału ekranu w tej samej klatce gry
 const K=gfx.light={ao:1,shadows:1,rays:1,fog:1,aoSky:1,story:1,leaf:1,air:1,soft:1,twin:false,u,color,relight(){if(active?.story)dust.swarm.visible=!!K.air&&active.zone.root.visible;u.kAo.value=K.aoSky;u.kL.value.set(K.ao,K.shadows,K.rays,K.fog);if(tune())march.material.needsUpdate=finish.material.needsUpdate=true}};
 const defines={},march1=()=>gfx.atmo>0&&gfx.shadows>0&&K.rays>0&&K.shadows>0;
 const tune=()=>{const d={SMAP:K.shadows>0?SHADOW[gfx.shadows]:0,RAYS:RAYS[gfx.atmo]||1,AON:K.ao>0?AO[gfx.ao]:0,MARCH:march1()?1:0};const diff=Object.keys(d).some(k=>d[k]!==defines[k]);Object.assign(defines,d);return diff};tune();gfx.day=()=>({...defines,map:map.width});
 function quad(fragmentShader){return new FullScreenQuad(new T.ShaderMaterial({vertexShader,fragmentShader,defines,uniforms:u,depthWrite:false,depthTest:false}))}
 const march=quad(shafts),finish=quad(resolve),copy=quad(common+'uniform sampler2D sceneTex;void main(){gl_FragColor=vec4(clean(sceneTex,uv0,pixel),1.);}');
 // wygładzanie krawędzi (MSAA) tylko na buforze sceny: przebiegi ekranowe composera zostają bez próbek, więc nie płacą za nie
 K.msaa=n=>{if(color.samples!==n){color.samples=n;color.dispose()}u.ms.value=+(n>0)};K.msaa(MSAA[gfx.msaa]);
 gfx.on(()=>{K.msaa(MSAA[gfx.msaa]);if(!tune())return;march.material.needsUpdate=finish.material.needsUpdate=true;const s=SHADOW[gfx.shadows]||4;if(map.width!==s)map.setSize(s,s);mapAt.setScalar(1e9)});
 // PERF2: programy obu przebiegów pełnoekranowych (promienie, resolve) i bufor mapy cieni przygotowane po starcie, a nie w klatce,
 // w której bohater pierwszy raz schodzi poniżej 1120 j. nad planetą eko (było: 2 programy + bufory w jednej klatce, 150–210 ms).
 // Klucz programu jak przy rysowaniu: siatka quada bez świateł, cel = render target (liniowo, bez tone mappingu).
 if(new URLSearchParams(location.search).get('perf')!=='0'&&new URLSearchParams(location.search).get('perf2')!=='0')setTimeout(()=>{
  const r=G.renderer,rt=r.getRenderTarget();
  // bufory w rozmiarze bufora composera (przy pierwszym użyciu setSize nic nie zmienia) i rysowanie próbne obu przebiegów:
  // ANGLE/D3D11 tworzy wykonywalne shadery przy pierwszym rysowaniu, nie przy kompilacji
  const rb=G.composer.readBuffer,probe=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType});
  try{
   color.setSize(rb.width,rb.height);vol.setSize(Math.ceil(rb.width/2),Math.ceil(rb.height/2));
   for(const q of [march,finish,copy])r.compile(q._mesh||new T.Mesh(new T.PlaneGeometry(2,2),q.material),ortho);
   r.setRenderTarget(map);r.setRenderTarget(color);r.setRenderTarget(vol);march.render(r);r.setRenderTarget(probe);finish.render(r);copy.render(r);ibl.warm()
  }catch(e){console.warn('[daylight] prekompilacja',e)}finally{r.setRenderTarget(rt);probe.dispose()}
 },0);
 const lights=scene.children.filter(x=>x.isDirectionalLight||x.isHemisphereLight).filter(x=>x.intensity>0);
 const save=lights.map(x=>[x.position.clone(),x.color.clone(),x.intensity]);
 const flags=new Set(),temp=new T.Color();
 const comic=composer.passes.find(x=>x.uniforms?.uHero&&x.uniforms.uSpeed);
 if(comic&&comic.material.fragmentShader.includes('col*=1.-dots;')){
  comic.uniforms.planetBlend=u.fade;
  comic.material.fragmentShader='uniform float planetBlend;\n'+comic.material.fragmentShader.replace('col*=1.-dots;','col*=1.-dots*(1.-planetBlend);').replace('/7.,.25*uInk);','/7.,.25*uInk*(1.-planetBlend));');
  comic.material.needsUpdate=true
 }
 const light=l=>lights.forEach((x,i)=>{const [p,c,a]=l[i];x.position.copy(p);x.color.copy(c);x.intensity=a});
 let active=null,tick=0,due=false;const mapAt=V().setScalar(1e9),mapSun=V(),rel=[0,0,0],ctr=[0,0,0];
 const pass={enabled:true,needsSwap:false,setSize(){},render(renderer,write,read,dt,mask){
  // głębia sceny dla rozmycia ruchu; `own` = z własnego bufora, którego nie nadpisują dalsze przebiegi
  const off=active?.story&&!K.story; // laboratorium: LODOWA i PIASKOWA bez światła dnia, jak przed zmianą
  u.fade.value=active&&!off?active.fade:0;K.day=!!active&&S.mode==='free'&&!off;K.own=K.day||color.samples>0;K.depth=K.own?color.depthTexture:read.depthTexture;u.leaf.value=gfx.mat>0?K.leaf:0;u.soft.value=gfx.shadows>1?K.soft:0;RL.tr.value=+(K.day&&u.leaf.value>0);ibl.tick(K.day?active:null,u,S.t);
  const plain=()=>{ // bez światła dnia: wprost do bufora composera albo, z MSAA, przez własny bufor sceny
   if(!color.samples)return base.render(renderer,write,read,dt,mask);
   color.setSize(read.width,read.height);u.pixel.value.set(1/read.width,1/read.height);base.render(renderer,write,color,dt,mask);renderer.setRenderTarget(read);copy.render(renderer)};
  if(off&&S.mode==='free'){
   const now=lights.map(x=>[x.position.clone(),x.color.clone(),x.intensity]);light(save);
   try{return plain()}finally{light(now)}
  }
  if(!K.day)return plain();
  const w=read.width,h=read.height;
  color.setSize(w,h);vol.setSize(Math.ceil(w/2),Math.ceil(h/2));u.pixel.value.set(1/w,1/h);
  camera.updateMatrixWorld();cam.copy(camera.position);
  const sun=u.sun.value;
  // dzika planeta (słońce stałe): mapa cieni co drugą klatkę; stara mapa zostaje poprawna, bo toSun liczy się z jej własnej pozycji.
  // Skok bohatera (przeniesienie) odświeża ją od razu. Osady eko: co klatkę, jak dotąd.
  const stale=K.twin?due:due=!active.wild||!!(tick^=1)||mapAt.distanceTo(H.pos)>12||mapSun.dot(sun)<.9999;
  if(stale){mapAt.copy(H.pos);mapSun.copy(sun);ortho.position.copy(H.pos).addScaledVector(sun,465);
  ortho.up.copy(active.east);ortho.lookAt(H.pos);ortho.updateMatrixWorld()}
  u.toSun.value.copy(bias).multiply(ortho.projectionMatrix).multiply(ortho.matrixWorldInverse).multiply(M.makeTranslation(cam.x,cam.y,cam.z));
  const root=active.zone.root,extra=active.extra?.();
  {const C=active.ctr,A=u.axis.value,k=Math.abs(A.x)>Math.abs(A.y)?(Math.abs(A.x)>Math.abs(A.z)?0:2):Math.abs(A.y)>Math.abs(A.z)?1:2; // osie rzutu cieni chmur: dwie niedominujące
   cam.toArray(rel);C.toArray(ctr);for(const [q,ax] of [[u.cloudU.value,(k+1)%3],[u.cloudV.value,(k+2)%3]]){q.set(0,0,0,rel[ax]-ctr[ax]);q.setComponent(ax,1)}}
  // mapa cieni obejmuje 191 j. wokół bohatera: partie stojące zawsze dalej (sylwetki, dalekie drzewa, piarg, kępy) nic do niej nie wnoszą
  // tak samo pojedyncze siatki (stada w locie, zwierzęta) dalej niż krawędź mapy
  const wild=active.wild,out=x=>{const e=x.matrixWorld.elements;return !x.isInstancedMesh&&(e[12]-H.pos.x)**2+(e[13]-H.pos.y)**2+(e[14]-H.pos.z)**2>(x.frustumCulled?320:460)**2||!x.isInstancedMesh&&x.frustumCulled&&(e[12]-H.pos.x)*u.axis.value.x+(e[13]-H.pos.y)*u.axis.value.y+(e[14]-H.pos.z)*u.axis.value.z>45};
  function tag(x){if(!active.far.test(x.name)&&!(wild&&out(x))&&x.isMesh&&!x.material?.transparent&&!x.userData.smallGrass&&!x.userData.glow&&!x.layers.isEnabled(27)){x.layers.enable(27);flags.add(x)}}
  const shade=gfx.shadows>0&&K.shadows>0;if(shade&&stale){root.traverseVisible(tag);extra?.traverseVisible(tag);G.heroRoot.traverseVisible(tag)}
  const lamps=root.children.find(x=>x.userData.lanterns);
  u.lit.value=0;
  if(lamps&&active.zone.site&&lamps.count>=8){
   root.updateMatrixWorld(true);
   for(let i=0;i<8;i++){lamps.getMatrixAt(i,M);u.lamps.value[i].set(0,9,0).applyMatrix4(M).applyMatrix4(root.matrixWorld).sub(cam)}
   // ZIELONA2: ognisko na placu świeci zamiast latarni najdalszej od kamery (limit 8 świateł w shaderze bez zmian)
   const fire=active.zone.vill?.fire;if(fire){let far=0;for(let i=1;i<8;i++)if(u.lamps.value[i].lengthSq()>u.lamps.value[far].lengthSq())far=i;u.lamps.value[far].set(fire[0],fire[1]+2.4,fire[2]).applyMatrix4(root.matrixWorld).sub(cam)}
   u.lit.value=1-u.day.value
  }
  // PERF: macierze świata całej sceny liczone raz na klatkę (wcześniej dwa razy: w przebiegu cieni i w głównym renderze),
  // a przebieg cieni obchodzi tylko strefę i bohatera (jedyne obiekty z warstwą 27) zamiast ok. 3 tys. obiektów sceny.
  // Lista rysowania cieni i stan renderera bez zmian: ta sama scena (mgła, otoczenie = te same programy), ta sama kamera.
  const lean=PERF&&!window.__perfOff;if(lean)scene.updateMatrixWorld();
  const kids=scene.children,auto=scene.matrixWorldAutoUpdate;
  try{
   if(lean)scene.matrixWorldAutoUpdate=false;
   // te same światła co w głównym renderze: inaczej ich liczba zmienia się dwa razy na klatkę i three liczy od nowa program każdego oświetlonego materiału
   if(shade&&stale){const lit=kids.filter(x=>x.isLight);for(const x of lit)x.layers.enable(27);
    if(lean)scene.children=[root,extra,G.heroRoot,...lit].filter(x=>x?.parent===scene);renderer.setRenderTarget(map);renderer.clear();renderer.render(scene,ortho)}
  }finally{scene.children=kids;for(const x of flags)x.layers.disable(27);flags.clear()}
  try{base.render(renderer,write,color,dt,mask)}finally{scene.matrixWorldAutoUpdate=auto}
  if(march1()){renderer.setRenderTarget(vol);march.render(renderer)}renderer.setRenderTarget(read);finish.render(renderer);
 }};
 for(const t of [composer.renderTarget1,composer.renderTarget2]){t.depthTexture=new T.DepthTexture(t.width,t.height,T.UnsignedIntType);t.dispose()} // ta sama głębia co dotąd, ale czytelna w ostatnim przebiegu
 composer.passes[index]=pass;
 return (b,zone,n,alt)=>{
  RL.sun.value.copy(b?.sun||G.sunDir);if(n&&b)RL.up.value.copy(n);
  if(!b?.eco||alt>1120||!zone){
   if(active)light(save);
   dust(null);active=null;return
  }
  const fade=1-T.MathUtils.smoothstep(alt,510,1120),e=n.dot(b.sun),day=T.MathUtils.smoothstep(e,-.17,.23),dusk=1-T.MathUtils.smoothstep(Math.abs(e),.02,.37);
  dust(b.story&&!K.air?null:b,zone,day);active={name:b.n,zone,fade,east:b.sites[0].north,ctr:b.ctr,extra:b.extra,wild:!!b.wild,story:!!b.story,far:/^(skyline|scree|treeFar|tuft)/};u.aoN.value=b.wild?Math.round(AO[gfx.ao]*.6):AO[gfx.ao];u.haze.value=b.haze??(b.wild?.72:0);u.sky.value.set(...(b.sky||[.39,.49,.64]));u.dark.value.set(...(b.night||[.79,.91,1.08]));u.gain.value=b.gain??(b.wild?1.14:1);
  u.axis.value.copy(n);u.sun.value.copy(b.sun);u.time.value=S.t;
  u.day.value=day;u.dusk.value=dusk;u.density.value=b.dens??(b.wild?.66:[0,1.03,.82,.96][b.eco]);
  u.air.value.setHex(b.horizon).multiplyScalar(.68).lerp(temp.setHex(0xff9061),dusk*.68).lerp(temp.setHex(0x162544),1-day);
  lights.forEach((l,i)=>{
   const [p,c,a]=save[i];l.color.copy(c);l.position.copy(p);
   if(i===0){l.position.lerp(b.sun.clone().multiplyScalar(1000),fade);l.color.lerp(temp.setHex(0xff8745),dusk*fade)}
   l.intensity=T.MathUtils.lerp(a,i===0?day*2.35:.10+day*.21,fade)
  });
 }
}
