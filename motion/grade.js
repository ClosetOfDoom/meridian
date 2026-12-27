// Gradacja barw świata i rozmycie ruchu z wektorów kamery. Bez osobnego przebiegu: kawałki shadera wchodzą do ostatniego przebiegu
// (komiksowego) w game.js, więc nie dochodzi żadna kopia ekranu. Siła 0 = obraz co do piksela jak bez tego modułu.
// G.gfx.blur (suwak „Rozmycie ruchu”) × G.gfx.motion („Efekty ruchu”) = siła rozmycia; G.gfx.grade (suwak „Barwy światów”) = siła gradacji; w każdym presecie 1 (koszt pomijalny).
import * as T from 'three';
import {mirror,uniforms as waterUniforms,HEAD as WATER_HEAD,TAP as WATER_TAP} from './water-mirror.js';

/* Wygląd światów w przestrzeni ekranu (po tone mappingu).
   sh / hi .. mnożnik barwy cieni / świateł (wokół 1), con .. siła krzywej S na jasności (barwa i końce 0 i 1 stoją),
   vib .. >0 nasyca barwy przygaszone (żywe prawie bez zmian), <0 uspokaja barwy przesycone (przygaszone bez zmian).
   Każdy świat ma własny kierunek cieni i świateł; nie ma wspólnego schematu „pomarańcz + turkus”. */
export const LOOKS={
 NEMEA:   {sh:[.94,1.02,1.0],hi:[1.02,1.0,.985],con:.42,vib:.12},  // wilgotny las: cień butelkowy, światło prawie neutralne (niebo zostaje niebieskie)
 LODOWA:  {sh:[.92,.97,1.08],hi:[.955,.975,1.0],con:.36,vib:.12},  // lód: cień kobaltowy, półtony śniegu ciemniejsze, żeby biel miała rysunek
 PIASKOWA:{sh:[1.0,.98,1.07],hi:[1.01,1.0,.98],con:.24,vib:0}, // pustynia: barwę gruntu naprawia motion/skins.js, gradacja zostawia cień śliwkowy i głębię
 ZIELONA: {sh:[.95,.99,1.06],hi:[1.02,1.01,.97],con:.36,vib:.12},  // łąki: cień niebieskawy, światło słoneczne
 SARGA:   {sh:[1.03,.97,1.0],hi:[.965,.95,.94],con:.34,vib:-.12},  // rdza: cień bordowy, jasny piasek przygaszony (słońce i mgła już go wybielają)
 VELIN:   {sh:[.97,.96,1.07],hi:[1.0,.995,1.01],con:.38,vib:.14},  // tajga i wrzos: cień fioletowoniebieski
 KOSMOS:  {sh:[.95,.95,1.06],hi:[1.01,1.0,1.0],con:.26,vib:.08},   // próżnia: czerń w stronę indygo
 OBCY:    {sh:[1,1,1],hi:[1,1,1],con:.2,vib:.06}                   // światy stworzone przez gracza i sanktuaria: tylko głębia
};

export const HEAD=`uniform sampler2D tDepth;uniform mat4 uMB;uniform vec4 uMH,uMN,uGA,uGB;uniform float uMK,uGK;
  // bohater w kadrze: elipsa ekranu i zgodna głębia (uMN.w=0: brak głębi, sama elipsa)
  float heroAt(vec2 p){vec2 a=(p-uMH.xy)*vec2(uRes.x/uRes.y,1.);float k=1.-smoothstep(.75,1.,length(a)/max(uMH.z,1e-4));
   if(k>0.&&uMN.w>0.){float z=uMN.x*uMN.y/(uMN.y-(uMN.y-uMN.x)*texture2D(tDepth,p).r);k*=1.-smoothstep(.7,1.,abs(z-uMH.w)/uMN.z);}return k;}
  // droga piksela na ekranie w czasie otwarcia migawki: jego położenie w świecie rzutowane kamerą z poprzedniej klatki
  vec2 trail(vec2 p){float d=uMN.w>0.?texture2D(tDepth,p).r:1.;vec4 q=uMB*vec4(p*2.-1.,d*2.-1.,1.);if(q.w<=0.)return vec2(0.);
   vec2 v=(p-(q.xy/q.w*.5+.5))*uMK*(1.-heroAt(p));float l=length(v*vec2(uRes.x/uRes.y,1.));return l<.0011?vec2(0.):v*min(1.,.05/l)*smoothstep(.0011,.0025,l);}
  vec3 grade(vec3 c,float hero){vec3 W=vec3(.2126,.7152,.0722),x=clamp(c,0.,1.);
   float L0=dot(x,W),mx=max(x.r,max(x.g,x.b)),sat=mx-min(x.r,min(x.g,x.b)),L=mix(L0,L0*L0*(3.-2.*L0),uGA.w>0.?uGA.w*smoothstep(.03,.30,L0):uGA.w); // najciemniejsze tony (noc, zbroja) nie są dalej przyciemniane
   vec3 s=x*min(L/max(L0,1e-4),max(mx,.97)/max(mx,1e-4)); // kontrast na jasności, żaden kanał nie dobija przez to do bieli
   s=max(vec3(0.),mix(vec3(dot(s,W)),s,1.+(uGB.w>0.?uGB.w*(1.-sat):uGB.w*sat)));
   s*=mix(vec3(1.),uGA.rgb,1.-smoothstep(0.,.55,L));s*=mix(vec3(1.),uGB.rgb,smoothstep(.35,.8,L));
   s=max(s,x*.62);                          // dolna granica: cienie nie zapadają się w czerń
   s=mix(s,c,smoothstep(.80,.98,L0)); // światła wracają do oryginału: nic nowego się nie przepala
   return mix(c,s,uGK*(1.-.45*hero));}
`+WATER_HEAD;
// zastępuje pojedynczą próbkę obrazu; próbki leżące na bohaterze odpadają, więc jego sylwetka nie rozlewa się na tło
export const TAPS=`{vec2 mv=uMK>0.?trail(uv):vec2(0.);col=texture2D(tDiffuse,uv).rgb;
    if(dot(mv,mv)>0.){float w=1.,j=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
     for(int i=0;i<9;i++){vec2 q=uv+mv*((float(i)+.5+j)/9.-.5);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;float k=1.-heroAt(q);col+=texture2D(tDiffuse,q).rgb*k;w+=k;}col/=w;}}`+WATER_TAP;
export const COLOR='if(uGK>0.)col=grade(col,heroAt(vUv));';

export const uniforms=()=>({tDepth:{value:null},uMB:{value:new T.Matrix4()},uMH:{value:new T.Vector4()},uMN:{value:new T.Vector4(1,2,1,0)},uGA:{value:new T.Vector4(1,1,1,0)},uGB:{value:new T.Vector4(1,1,1,0)},uMK:{value:0},uGK:{value:0},...waterUniforms()});

export function look(G){
 const {comic,camera,composer,renderer,H,S,gfx}=G,u=comic.uniforms,sm=T.MathUtils.smoothstep;
 const lab={grade:1,blur:1},st={world:null,k:0,cut:0};
 /* — kamera poprzedniej klatki — */
 const cur={P:new T.Matrix4(),R:new T.Matrix4(),p:new T.Vector3(),q:new T.Quaternion(),t:-1},old={P:new T.Matrix4(),R:new T.Matrix4(),p:new T.Vector3(),q:new T.Quaternion(),t:-1};
 const V=new T.Vector3(),M=new T.Matrix4(),hero=new T.Vector3();
 function motion(){
  const same=S.t===cur.t;
  if(same&&V.setFromMatrixPosition(camera.matrixWorld).equals(cur.p))return; // świat stoi (pauza, druga połowa podziału, zrzut): wektory z ostatniej klatki
  old.P.copy(cur.P);old.R.copy(cur.R);old.p.copy(cur.p);old.q.copy(cur.q);old.t=cur.t;
  cur.P.copy(camera.projectionMatrix);cur.p.setFromMatrixPosition(camera.matrixWorld);cur.q.setFromRotationMatrix(cur.R.extractRotation(camera.matrixWorld));cur.t=S.t;
  const dt=cur.t-old.t;st.k=0;if(same||old.t<0||dt<=0||dt>.2)return;
  const step=cur.p.distanceTo(old.p),turn=cur.q.angleTo(old.q)/dt,run=(Math.abs(H.spd)+(H.gv?.length()||0)+90)*dt;
  // teleport, cięcie kamery: bez rozmycia i jeszcze klatka spokoju; nagły obrót: stopniowe wygaszenie, żeby obraz był czytelny w zwrocie
  if(step>run*3+8||turn>14||Math.abs(cur.P.elements[5]/old.P.elements[5]-1)>.12){st.cut=2;return}
  if(st.cut>0){st.cut--;return}
  st.k=Math.min(2.5,1/60/dt)*(1-sm(turn,4,9)); // migawka w czasie, nie w klatkach: przy 144 Hz i 30 Hz smuga ma tę samą długość
  // rzut poprzednią kamerą liczony względem bieżącej: bez wielkich współrzędnych świata
  u.uMB.value.copy(old.P).multiply(M.copy(old.R).transpose()).multiply(M.makeTranslation(cur.p.x-old.p.x,cur.p.y-old.p.y,cur.p.z-old.p.z)).multiply(cur.R).multiply(camera.projectionMatrixInverse);
 }
 function mask(){
  hero.copy(H.pos);const g=S.grow||1,f=window.F,b=f?.landed;if(b){hero.addScaledVector(V.copy(H.pos).sub(b.ctr).normalize(),4*g)}
  const z=-V.copy(hero).applyMatrix4(camera.matrixWorldInverse).z,r=8.5*g;V.copy(hero).project(camera);
  if(z>camera.near)u.uMH.value.set(V.x*.5+.5,V.y*.5+.5,r/(2*Math.tan(camera.fov*Math.PI/360)*z),z);else u.uMH.value.set(-9,-9,.001,1);
  const d=gfx.light?.depth,lens=composer.passes.some(p=>p.enabled&&p.uniforms?.uAsp),ok=!!d&&(gfx.light.own||!lens); // soczewka przesuwa bufory: głębia sceny jest wtedy nadpisana
  u.tDepth.value=ok?d:null;u.uMN.value.set(camera.near,camera.far,r,ok?1:0);
 }
 /* — barwa: najbliższy świat, przejście w kosmos z wysokością, wygładzenie w czasie — */
 const now=new Float32Array(8),aim=new Float32Array(8);let first=true,seen=-1;
 const put=(o,k)=>{for(let i=0;i<3;i++){aim[i]+=o.sh[i]*k;aim[4+i]+=o.hi[i]*k}aim[3]+=o.con*k;aim[7]+=o.vib*k};
 function color(){
  const f=window.F,t=S.t;let best=null,low=1e9;
  for(const b of f.planets){if(!b.ctr||b.absT>0)continue;const a=H.pos.distanceTo(b.ctr)/b.R-1;if(a<low){low=a;best=b}}
  if(f.landed&&f.landed!==best&&!f.planets.includes(f.landed)){best=f.landed;low=0} // sanktuaria
  const k=best?1-sm(low,.05,.45):0;aim.fill(0);put(LOOKS[best?.n]||LOOKS.OBCY,k);put(LOOKS.KOSMOS,1-k);st.world=k>.5?best.n:'KOSMOS';st.near=k;
  const e=first||st.cut>0?1:1-Math.exp(-Math.max(0,Math.min(.1,t-seen))*2.4);seen=t;first=false;
  for(let i=0;i<8;i++)now[i]+=(aim[i]-now[i])*e;u.uGA.value.fromArray(now,0);u.uGB.value.fromArray(now,4)
 }
 const lake=mirror(G,u),draw=comic.render;
 comic.render=function(){
  const live=S.mode==='free'&&!!window.F?.planets;
  if(live){mask();motion();color()}
  lake.update(live);
  u.uGK.value=live?lab.grade*gfx.grade:0;u.uMK.value=live?st.k*gfx.blur*gfx.motion*lab.blur*(1-Math.min(1,u.uStr.value*3)):0; // przy dopalaczu zostają dotychczasowe smugi pędu
  return draw.apply(this,arguments)};
 (window.__LABQ??=[]).push({id:'grade',l:'Gradacja barw świata',group:'Nowe techniki',max:1.5,get:()=>lab.grade,set:v=>{lab.grade=v}},{id:'mblur',l:'Rozmycie ruchu',group:'Nowe techniki',max:2,get:()=>lab.blur,set:v=>{lab.blur=v}});
 return {st,lab,LOOKS,now}
}
