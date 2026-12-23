// GAIA2: życie atmosferyczne osad eko 1 (NEMEA): mgiełka i pył wodny u podnóża wodospadu, smuga mgły nad progiem
// (punkt orientacyjny z traktu), lekka poświata z tęczowym refleksem w południe, dym z kominów chat.
// Budżet: 2 wywołania rysowania (warstwa cząstek + poświata), obie tylko w głównym przebiegu (przezroczyste: daylight ich nie taguje).
// Cząstki: ten sam shader co NovaDust z motion/vfx/particles.js (kłąb z szumem, ruch w shaderze, bufor kołowy),
// więc program jest wspólny z pulą NOVA – bez nowej kompilacji. Poświata ma własny mały program, kompilowany razem
// ze strefą (frontier.js warm(root)) i przez motion/warmup.js (cała scena, także obiekty ukryte).
// Obie siatki są dziećmi root strefy (układ osady, y w górę) i są tworzone raz na habitat: liczba obiektów sceny stała.
// Odcięcie: brak emisji i siatki ukryte, gdy bohater nie stoi na planecie strefy albo jest > RANGE od emitera.
import * as T from 'three';
import {particleLayer} from './vfx/particles.js';
export const RANGE=600;
const FOOT=[-49,-104]; // podnóże wodospadu (green.js: spadek kończy się w z=-104, oś x=-49)
const haloVert=`uniform vec2 uSize;varying vec2 vU;varying float vNear;
void main(){vU=vec2(position.x*2.,position.y+.5);
 vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);
 vec3 up=normalize(mat3(modelViewMatrix)*vec3(0.,1.,0.)),side=normalize(cross(up,normalize(c.xyz)));
 c.xyz+=side*position.x*uSize.x+up*(position.y+.5)*uSize.y;
 vNear=smoothstep(10.,36.,length(c.xyz));gl_Position=projectionMatrix*c;}`;
const haloFrag=`uniform vec3 uLight;uniform float uHaze,uRain,uT;varying vec2 vU;varying float vNear;
void main(){
 float x=vU.x,y=vU.y;
 float g=exp(-(x*x*4.+y*y*4.5))*(.82+.18*sin(uT*1.7+y*9.-x*4.));
 float d=length(vec2(x*.92,y+.42)),k=(d-.7)/.16;
 float band=smoothstep(0.,.25,k)*smoothstep(1.,.75,k)*smoothstep(.12,.42,y)*(1.-smoothstep(.55,.95,abs(x)));
 vec3 hue=clamp(abs(fract(clamp(1.-k,0.,1.)*.76+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.);
 vec3 haze=vec3(.84,.93,.96)*uLight;
 float a=(g*uHaze*.13+band*uRain*.42)*vNear;
 vec3 c=haze*g*uHaze*.13+hue*band*uRain*.42;
 c=c/(1.+.45*max(c.r,max(c.g,c.b)));
 if(a<.002)discard;gl_FragColor=vec4(c*vNear,a);}`;
export function atmosphere(G,root){
 const {renderer,camera}=G;
 const dust=particleLayer(root,{limit:512,additive:false,name:'NemeaAtmo'});
 dust.mesh.visible=false;
 const uni={uSize:{value:new T.Vector2(58,44)},uLight:{value:new T.Color(1,1,1)},uHaze:{value:0},uRain:{value:0},uT:{value:0}};
 const halo=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({uniforms:uni,vertexShader:haloVert,fragmentShader:haloFrag,transparent:true,depthWrite:false,side:T.DoubleSide,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,toneMapped:false}));
 halo.name='NemeaHalo';halo.frustumCulled=false;halo.renderOrder=5;halo.visible=false;root.add(halo);
 let foot=null,chimneys=[],acc={mist:0,plume:0,smoke:0},on=false;
 const size=new T.Vector2(),wind=new T.Vector3(),lit=new T.Color(),rnd=Math.random;
 // place(null) = strefa bez osady albo bez wodospadu; chimneys: [[x,y,z],...] (wierzchołki kominów, układ osady)
 function place(cfg){
  dust.clear();foot=null;chimneys=[];halo.visible=false;on=false;
  if(!cfg)return;
  chimneys=cfg.chimneys||[];
  if(cfg.fall){const y=cfg.height(FOOT[0],FOOT[1]);foot=new T.Vector3(FOOT[0],y,FOOT[1]);halo.position.set(FOOT[0],y-3,FOOT[1]+5)}
 }
 const stats={mist:0,plume:0,smoke:0,on:false,refills:0};
 // day: 0 noc … 1 dzień (frontier.js, nasycone już przy niskim słońcu); sun: wysokość słońca nad bohaterem (n·sun, -1…1).
 // Dym najgęstszy rano i wieczorem (słońce nisko), rzadszy w południe i w nocy; tęczowy refleks tylko przy wysokim słońcu.
 function update(dt,t,hero,day,light,active,sun=day){
  const near=active&&(foot&&hero.distanceTo(foot)<RANGE||chimneys.some(c=>Math.hypot(hero.x-c[0],hero.y-c[1],hero.z-c[2])<RANGE));
  const was=on;on=!!near;stats.on=on;
  renderer.getDrawingBufferSize(size);
  if(!on){dust.update(dt,size.x,size.y);halo.visible=false;if(dust.mesh.visible&&!active)dust.clear();return}
  // kolor cząstek jest ustalany przy emisji (wspólny shader NovaDust nie ma uniformu światła): skok oświetlenia
  // (zmiana godziny, przewijanie doby klawiszem N) odświeża warstwę, żeby jasna mgła z południa nie świeciła w nocy
  const jump=Math.abs(light.r-lit.r)+Math.abs(light.g-lit.g)+Math.abs(light.b-lit.b)>.24;
  if(!was||jump){lit.copy(light);dust.clear();stats.refills++;
   // wejście w zasięg: dym i mgła już stoją (symulacja 12 s w krokach 0,25 s, jednorazowo), zamiast rosnąć od zera na oczach gracza
   for(let i=0;i<48;i++){dust.update(.25,size.x,size.y);emit(.25,t-12+i*.25,hero,day,light,sun)}}
  dust.update(dt,size.x,size.y);emit(dt,t,hero,day,light,sun)
 }
 function emit(dt,t,hero,day,light,sun){
  const gust=.8+.4*Math.sin(t*.13)+.15*Math.sin(t*.71);
  wind.set(2.1,0,1.1).multiplyScalar(gust);
  const L=light;
  if(foot&&hero.distanceTo(foot)<RANGE){
   // pył wodny przy kotle: szeroki, nisko, odpychany od spadku i znoszony wiatrem
   acc.mist+=dt*18;
   while(acc.mist>=1){acc.mist--;stats.mist++;
    const a=rnd()*6.283,r=2+rnd()*9,x=foot.x+Math.cos(a)*r,z=foot.z+2+Math.sin(a)*r*.6,k=.82+rnd()*.12;
    dust.emit(x,foot.y+.8+rnd()*2,z, Math.cos(a)*2.6+wind.x*.3,1.2+rnd()*1.8,Math.sin(a)*1.8+wind.z*.3, 3+rnd()*2, 3.2+rnd()*1.6,2.3,
     .86*k*L.r,.95*k*L.g,.98*k*L.b,.36, 0,1, wind.x*.25,.15,wind.z*.25,.6)
   }
   // smuga mgły nad kotłem: wolno wznosi się ponad korony drzew (widać ją z traktu i z bramy)
   acc.plume+=dt*3;
   while(acc.plume>=1){acc.plume--;stats.plume++;
    const x=foot.x+(rnd()-.5)*14,z=foot.z+5+rnd()*6;
    dust.emit(x,foot.y+3+rnd()*5,z, wind.x*.35+(rnd()-.5),5+rnd()*2,wind.z*.35+(rnd()-.5), 11+rnd()*3, 9+rnd()*4,3,
     .88*L.r,.95*L.g,.98*L.b,.2, 0,1, wind.x*.1,.5,wind.z*.1,.15)
   }
   const noon=T.MathUtils.smoothstep(sun,.62,.86);
   uni.uLight.value.copy(L);uni.uHaze.value=.35+.65*day;uni.uRain.value=noon;uni.uT.value=t;halo.visible=true
  }else halo.visible=false;
  if(chimneys.length){
   const dense=.55+1.25*Math.exp(-(((sun-.18)/.26)**2));stats.dense=+dense.toFixed(2);stats.sun=+sun.toFixed(2);
   acc.smoke+=dt*2.2*dense*chimneys.length;
   while(acc.smoke>=1){acc.smoke--;
    const c=chimneys[Math.floor(rnd()*chimneys.length)];
    if(Math.hypot(hero.x-c[0],hero.y-c[1],hero.z-c[2])>RANGE)continue;stats.smoke++;
    const g=.62+rnd()*.12;
    dust.emit(c[0]+(rnd()-.5)*.5,c[1]+.2,c[2]+(rnd()-.5)*.5, wind.x*.2,2.4+rnd()*1.2,wind.z*.2, 8.5+rnd()*2.5, 1.7+rnd()*.6,4.6,
     g*L.r,g*.97*L.g,g*.93*L.b,.7, 0,1, wind.x*.32,.18,wind.z*.32,.35)
   }
  }
 }
 return {place,update,stats,dust,halo,get on(){return on},get chimneys(){return chimneys},get foot(){return foot}}
}
