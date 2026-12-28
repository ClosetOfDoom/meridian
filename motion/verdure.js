// ZIELONA2: dżungla ZIELONEJ jako wzorzec środowiska – polany i gęstwina z jednego pola szumu (CPU = GLSL), skóra gruntu,
// poszycie (paprocie, krzewy, mech na skałach, kłody, grzyby, kwiaty) i punkty orientacyjne: strumień z wodospadem,
// ruiny kręgu, monumentalne drzewa. Wszystko zależy tylko od ziarna planety i stałej siatki kierunków, nigdy od klatki
// ani drogi bohatera: po odlocie i powrocie te same obiekty stoją w tych samych miejscach (test/glade/determinizm.cjs).
import * as T from 'three';
import {V,tau,random,model} from './grove.js';
import {channel,RIVER} from './green.js';
import {kurtyna,skaly} from './wodospad.js';
import {atmosphere} from './nemea-atmo.js';
import {mineral} from './mineral.js';
import {terrain} from './relief.js';
const {smoothstep:S,lerp}=T.MathUtils,fr=x=>x-Math.floor(x);
/* ——— pole lasu ——— */
export const NOISE=`
float vdH(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vdN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec3 e=vec3(1.,0.,0.);
return mix(mix(mix(vdH(i),vdH(i+e),f.x),mix(vdH(i+e.yxz),vdH(i+e+e.yxz),f.x),f.y),mix(mix(vdH(i+e.zyx),vdH(i+e.zyx+e),f.x),mix(vdH(i+e.zyx+e.yxz),vdH(i+1.),f.x),f.y),f.z);}`;
function hash(x,y,z){x=fr(x*.1031);y=fr(y*.1031);z=fr(z*.1031);const d=x*(z+31.32)+y*(y+31.32)+z*(x+31.32);x+=d;y+=d;z+=d;return fr((x+y)*z)}
export function noise(x,y,z){
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);x-=i;y-=j;z-=k;x*=x*(3-2*x);y*=y*(3-2*y);z*=z*(3-2*z);
 return lerp(lerp(lerp(hash(i,j,k),hash(i+1,j,k),x),lerp(hash(i,j+1,k),hash(i+1,j+1,k),x),y),lerp(lerp(hash(i,j,k+1),hash(i+1,j,k+1),x),lerp(hash(i,j+1,k+1),hash(i+1,j+1,k+1),x),y),z)
}
const BIG=210,SMALL=88,LO=.36,HI=.46;
// 0 = gęsty las, 1 = środek polany
export function clearing(b,d){
 const R=b.R,s=b.seed*3.7;
 return 1-S(.68*noise(d.x*R/BIG+s,d.y*R/BIG,d.z*R/BIG)+.32*noise(d.x*R/SMALL,d.y*R/SMALL+s,d.z*R/SMALL),LO,HI)
}
export const patch=(b,d)=>noise(d.x*b.R/64,d.y*b.R/64+b.seed,d.z*b.R/64);
/* ——— skóra gruntu (materiał toon planety, tylko blisko kamery) ——— */
export function groundSkin(mat,b,wiek=''){ // wiek: GLSL pola starodrzewu (motion/biome-zielona.js) przy nowym lesie; puste = dawny grunt (?las=0)
 const prev=mat.onBeforeCompile,pits=Array.from({length:8},()=>new T.Vector4(0,0,0,0));b.skinPits=pits;
 mat.onBeforeCompile=function(sh,r){
  prev.call(this,sh,r);
  sh.uniforms.vdGrain={value:mineral()};sh.uniforms.vdPits={value:pits};
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vdNo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvdNo=normal;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
  varying vec3 vdNo;uniform sampler2D vdGrain;uniform vec4 vdPits[8];${NOISE}`).replace('#include <alphatest_fragment>',`
  {float vd=length(vViewPosition),near=1.-smoothstep(3500.,9000.,vd);
  if(near>0.){
   const float R=${b.R.toFixed(1)};
   vec3 D=normalize(vLP),P=D*R,W=pow(abs(D),vec3(5.));W/=W.x+W.y+W.z;
   // kafel tekstury ma 5 i 21 j.: bez przesunięcia dziedziny grunt układał się w regularną szachownicę plam
   P+=8.*(vec3(vdN(P/19.),vdN(P/23.+5.),vdN(P/21.+9.))-.5);
   vec4 g1=texture2D(vdGrain,P.yz*.047)*W.x+texture2D(vdGrain,P.zx*.047)*W.y+texture2D(vdGrain,P.xy*.047)*W.z;
   vec4 g2=texture2D(vdGrain,P.zy*.0062)*W.x+texture2D(vdGrain,P.xz*.0062)*W.y+texture2D(vdGrain,P.yx*.0062)*W.z;
   vec4 g3=texture2D(vdGrain,P.yz*.21)*W.x+texture2D(vdGrain,P.zx*.21)*W.y+texture2D(vdGrain,P.xy*.21)*W.z;
   vec4 g4=texture2D(vdGrain,mat2(.8,.6,-.6,.8)*P.yz*.083)*W.x+texture2D(vdGrain,mat2(.8,.6,-.6,.8)*P.zx*.083)*W.y+texture2D(vdGrain,mat2(.8,.6,-.6,.8)*P.xy*.083)*W.z;
   g3=mix(g3,g4,.25+.6*smoothstep(.3,.7,vdN(P/11.+3.)));
   P=D*R;float f=.68*vdN(P/${BIG}.+vec3(${(b.seed*3.7).toFixed(3)},0.,0.))+.32*vdN(P/${SMALL}.+vec3(0.,${(b.seed*3.7).toFixed(3)},0.));
   float open=1.-smoothstep(${LO-.03},${HI},f);
   float hgt=(length(vLP)/R-1.-(${b.sea.toFixed(7)}))*R,slope=1.-dot(normalize(vdNo),D);
   vec3 moss=mix(vec3(.045,.115,.022),vec3(.12,.24,.035),g1.b);
   vec3 litter=mix(vec3(.085,.052,.024),vec3(.21,.13,.052),smoothstep(.3,.75,g3.b));
   vec3 grass=mix(vec3(.10,.235,.03),vec3(.27,.42,.07),smoothstep(.25,.8,.55*g1.b+.45*g2.b));
   grass=mix(grass,vec3(.38,.40,.10),.45*smoothstep(.55,.8,g2.b));
   vec3 floorC=mix(litter,moss,smoothstep(.40,.60,.55*g2.b+.45*g1.b));
   vec3 col=mix(floorC,grass,open);
   ${wiek?`{float old=${wiek},plama=smoothstep(.36,.62,.6*g2.b+.4*vdN(P/7.+2.)),dr=smoothstep(.25,.75,g3.b);
   // starodrzew: rudy dywan zeszłorocznych liści z kobiercami mchu; gęstwina: ciemna próchnica z zielonym nalotem; polana: świeża murawa z płowymi kępami
   vec3 lisc=mix(vec3(.105,.050,.018),mix(vec3(.30,.165,.055),vec3(.36,.24,.09),g1.g),dr),mchy=mix(vec3(.050,.105,.018),vec3(.165,.255,.045),.55*g1.b+.45*dr);
   vec3 stary=mix(lisc,mchy,plama*.85),mlody=mix(vec3(.060,.045,.024),mix(vec3(.17,.12,.055),mchy,.55+.45*plama),dr);
   vec3 laka=mix(vec3(.085,.185,.022),vec3(.235,.36,.055),smoothstep(.2,.8,.5*g1.b+.5*g3.b));laka=mix(laka,vec3(.36,.37,.12),.35*smoothstep(.56,.8,g2.b));
   // podszyt gaśnie ok. 130 j. od kamery: dalej grunt przejmuje jego średnią barwę, inaczej z lotu las stał na gołej ziemi
   vec3 runo=mix(vec3(.060,.120,.020),vec3(.150,.225,.045),smoothstep(.25,.75,.5*g2.b+.5*g1.b));
   col=mix(mix(mix(mlody,stary,old),runo,.68*smoothstep(60.,240.,vd)),laka,open);}`:''}
   vec3 rock=mix(vec3(.13,.13,.115),vec3(.33,.32,.27),g1.b);rock=mix(rock,moss,smoothstep(.5,.75,g2.b)*.6);
   ${wiek?`// zbocze: murawa i mech trzymają się do ok. 40°, wyżej wychodzą skalne żebra; zieleń zostaje na półkach
   float zebro=smoothstep(.20,.46,slope+.22*(g2.b-.5)+.10*(g1.b-.5));rock=mix(rock,mix(moss,grass,.45),.42+.45*smoothstep(.42,.62,g2.b));
   col=mix(col,mix(grass*.86,moss,.35),.55*smoothstep(.04,.12,slope)*(1.-zebro));col=mix(col,rock,zebro*.78);`:'col=mix(col,rock,smoothstep(.045,.11,slope+.035*(g1.b-.5)));'}
   float sandK=1.-smoothstep(5.,15.,hgt+9.*(g2.b-.5));
   vec3 sand=mix(vec3(.45,.36,.21),vec3(.66,.55,.35),g1.b);sand*=mix(.52,1.,smoothstep(.6,3.6,hgt+g1.b));
   col=mix(col,sand,sandK);
   col*=(.72+.56*g3.b)*(1.+.5*(g1.r-.5)+.35*(g3.g-.5));
   float detail=1.-smoothstep(700.,1900.,vd);
   vec3 canopyC=vec3(.052,.125,.026)*(.55+.9*vdN(P/31.))*(.7+.6*g2.b);
   vec3 far=mix(diffuseColor.rgb,mix(canopyC,grass*.7,open*.8),.86*(1.-sandK)*(1.-${wiek?'.5*smoothstep(.24,.5,slope)':'smoothstep(.05,.13,slope)'}));
   col=mix(far,col,detail);
   for(int i=0;i<8;i++)if(vdPits[i].w>0.)near*=smoothstep(vdPits[i].w*.95,vdPits[i].w*1.35,distance(D,vdPits[i].xyz)*R);
   diffuseColor.rgb=mix(diffuseColor.rgb,col,near);
  }}
  #include <alphatest_fragment>`)
 };
 mat.__key='verdant'+(wiek?'-las':'');mat.customProgramCacheKey=()=>mat.__key;terrain(mat,0)
}
export function syncPits(b){const q=b.skinPits;if(!q)return;for(let i=0;i<8;i++){const p=b.pits?.[i];if(p)q[i].set(p.n.x,p.n.y,p.n.z,p.r);else q[i].w=0}}
/* ——— modele poszycia ——— */
const SUN=V(-.5,1,.42).normalize();
function pack(pos,rgb){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));return g}
// gładkie głazy: zniekształcony icosahedron, mech od góry, wilgotny ciemny spód
function rocks(seed,list,detail=2){
 const pos=[],rgb=[],stone=new T.Color(0x6f746a),pale=new T.Color(0x9d9b86),moss=new T.Color(0x4d7a2b),lush=new T.Color(0x86a83c),dark=new T.Color(0x2b2f28),c=new T.Color(),v=V(),n=V(),e1=V(),e2=V();
 for(const [cx,cy,cz,sx,sy,sz,yaw,mossy=1] of list){
  const g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position,s=seed+cx*7.3+cz*3.1,ca=Math.cos(yaw),sa=Math.sin(yaw);
  const at=(d,out)=>{const k=.74+.42*noise(d.x*1.7+s,d.y*1.7,d.z*1.7)+.16*noise(d.x*4.3,d.y*4.3+s,d.z*4.3);const x=d.x*sx*k,z=d.z*sz*k;return out.set(cx+x*ca+z*sa,cy+d.y*sy*k*(d.y<0?.6:1),cz+z*ca-x*sa)};
  const q=V();
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).normalize();at(v,q);
   e1.set(-v.z,0,v.x);if(e1.lengthSq()<1e-4)e1.set(1,0,0);e1.normalize();e2.crossVectors(v,e1);
   const a=at(n.copy(v).addScaledVector(e1,.06).normalize(),V()).sub(q),b=at(n.copy(v).addScaledVector(e2,.06).normalize(),V()).sub(q);
   n.crossVectors(a,b).normalize();if(n.dot(v)<0)n.negate();
   const k=noise(q.x*1.9+s,q.y*1.9,q.z*1.9);
   c.copy(stone).lerp(pale,k).lerp(dark,S(-v.y,-.1,.5)*.8);
   const m=S(n.y+.5*(k-.5),.38,.72)*mossy;c.lerp(k>.5?lush:moss,m*.9);
   const f=.5+.62*Math.max(0,n.dot(SUN))+.1*n.y;
   pos.push(q.x,q.y,q.z);rgb.push(c.r*f,c.g*f,c.b*f)
  }
  g.dispose()
 }
 return pack(pos,rgb)
}
// paproć: łukowate liście z parami listków zwężającymi się ku końcowi
function fern(seed,fronds){
 const r=random(seed),pos=[],rgb=[],base=new T.Color(0x1d5a2a),tip=new T.Color(0x8fc24a),c=new T.Color();
 for(let i=0;i<fronds;i++){
  const a=i*tau/fronds+r()*.5,L=3.1+r()*2,up=1.9+r()*1.3,ca=Math.cos(a),sa=Math.sin(a),N=9,sh=.8+r()*.4;
  const P=t=>[ca*L*t,up*Math.sin(t*2.35)*.95+.1,sa*L*t];
  for(let k=0;k<N;k++){
   const t=(k+.6)/N,A=P(t),B=P(t+.8/N),w=1.25*Math.sin(Math.PI*Math.pow(t,.72)*.96+.06)*(.9+.2*r());
   for(const s of [-1,1]){
    const X=[A[0]-sa*w*s+ca*.42*w,A[1]-.2*w,A[2]+ca*w*s+sa*.42*w];
    for(const [q,f] of [[A,.62],[X,1.1],[B,.8]]){c.copy(base).lerp(tip,t*.75).multiplyScalar(f*sh*(s>0?1:.8));pos.push(...q);rgb.push(c.r,c.g,c.b)}
   }
  }
 }
 return pack(pos,rgb)
}
// krzew: kopuła z zaostrzonych liści (dwa trójkąty na liść), jaśniejsza u góry
function bush(seed,leaf,lit,berry){
 const r=random(seed),pos=[],rgb=[],a=new T.Color(leaf),b=new T.Color(lit),c=new T.Color();
 for(let i=0;i<86;i++){
  const t=i/86,h=Math.sqrt(1-t)*1.9,rad=1.95*Math.sqrt(Math.max(.05,t)),az=i*2.39996+r()*.4,u=Math.cos(az),v=Math.sin(az),l=.8+r()*.7,w=.24+r()*.13,x=u*rad*.8,z=v*rad*.8,y=h+.1+r()*.3;
  const tx=x+u*l,ty=y+(.55-t*.75)*l,tz=z+v*l,mx=(x+tx)/2,my=(y+ty)/2+.12,mz=(z+tz)/2;
  c.copy(a).lerp(b,(1-t)*.6+r()*.35);
  for(const [q,f] of [[[x,y,z],.45],[[mx-v*w,my,mz+u*w],.9],[[tx,ty,tz],1.18],[[x,y,z],.45],[[tx,ty,tz],1.12],[[mx+v*w,my,mz-u*w],.75]]){pos.push(...q);rgb.push(c.r*f,c.g*f,c.b*f)}
 }
 if(berry){const g=model(p=>{for(let i=0;i<9;i++){const z=i*2.4;p('bud',berry,1.55*Math.cos(z),.9+.13*i,1.55*Math.sin(z),.2,.24,.2)}});pos.push(...g.attributes.position.array);rgb.push(...g.attributes.color.array);g.dispose()}
 return pack(pos,rgb)
}
// kwiaty: łodygi z pięcioma płatkami i środkiem, między nimi trawa
function flowers(seed,cols,n,h0){
 const r=random(seed),pos=[],rgb=[],c=new T.Color(),green=new T.Color(0x3f8a34),mid=new T.Color(0xffc84a);
 const tri=(A,B,C,col,f)=>{for(const q of [A,B,C])pos.push(...q);for(const k of f)rgb.push(col.r*k,col.g*k,col.b*k)};
 for(let i=0;i<n;i++){
  const a=i*2.39996,d=.35+1.55*Math.sqrt(i/n),x=Math.cos(a)*d,z=Math.sin(a)*d,h=h0*(.7+r()*.6),lx=(r()-.5)*.5,lz=(r()-.5)*.5,X=x+lx,Z=z+lz;
  tri([x-.045,0,z],[x+.045,0,z],[X,h,Z],green,[.5,.5,1]);tri([x,0,z],[x+.5*Math.cos(a+1),h*.5,z+.5*Math.sin(a+1)],[x+.09,h*.2,z],green,[.55,1.1,.7]);
  c.setHex(cols[i%cols.length]).multiplyScalar(.85+r()*.3);const s=.14+r()*.07;
  for(let k=0;k<5;k++){const q=k*tau/5+a,u=Math.cos(q),v=Math.sin(q);
   tri([X,h,Z],[X+u*s*1.5-v*s*.6,h+.1,Z+v*s*1.5+u*s*.6],[X+u*s*1.5+v*s*.6,h+.1,Z+v*s*1.5-u*s*.6],c,[.7,1.1,1])}
  tri([X-.08,h+.09,Z-.06],[X+.08,h+.09,Z-.06],[X,h+.13,Z+.09],mid,[1,1,1])
 }
 return pack(pos,rgb)
}
export const EXTRA=['bush0','bush1','bluet','log','shroom','ruin','rune'];
export const VCAP={bush0:420,bush1:300,bluet:1500,log:90,shroom:160,ruin:8,rune:8};
export const VSWAY={bush0:.03,bush1:.03,bluet:.1};
export function undergrowth(bank,b){
 if(b.eco!==1)return;
 const put=(k,g)=>{bank[k]?.dispose();bank[k]=g};
 put('stone0',rocks(3,[[0,.7,0,3.6,2.9,3,.3],[3.4,.2,1.8,1.7,1.3,1.5,1],[-2.9,.1,-1.9,1.4,1,1.6,2]]));
 put('stone1',rocks(8,[[0,1.4,0,2.6,4.4,2.3,.8],[2.3,.4,-1.4,1.8,1.7,1.6,2],[-2,.1,1.7,1.5,.9,1.2,.2]]));
 put('stone2',rocks(15,[[0,.2,0,4.6,1.5,3.5,1.7],[2.8,1.2,.5,2,1.2,1.7,.4],[-3.6,.1,1,1.2,.9,1.1,1.3]]));
 put('stone3',rocks(21,[[-1.2,.5,0,2.2,2.3,2.4,.1],[2,.3,.6,1.9,1.6,1.7,2.6],[.4,.2,-2.6,1.4,1.1,1.3,.7],[.6,.1,2.9,.9,.7,1,.4]]));
 put('fern1',fern(41,11));put('fern3',fern(57,9));
 put('grass3',flowers(5,[0xfff6e0,0xffd75e,0xfff6e0,0xff9a62],9,1.35));
 put('bluet',flowers(9,[0x8d7bf0,0xb48af5,0x6fa0ff],11,1.6));
 put('bush0',bush(12,0x17502a,0x6fae3a));put('bush1',bush(19,0x255c22,0xa9c040,0xe0483a));
 put('log',(()=>{const g=model(p=>{
   p('.82,1,1,9',0x5b4330,0,1.05,0,1.15,13,1.15,Math.PI/2);p('.9,.9,1,9',0xa98455,0,1.05,6.52,.86,.1,.86,Math.PI/2);p('.9,.9,1,9',0x2c2018,0,1.05,6.58,.5,.06,.5,Math.PI/2);
   p('.4,1,1,5',0x5b4330,1.2,1.9,-2,.32,2.6,.32,0,0,-.9);p('.3,1,1,5',0x5b4330,-1.1,1.6,2.4,.27,2,.27,.3,0,1);
   for(let i=0;i<6;i++)p('bud',i%2?0x5f8f2f:0x3f7030,Math.sin(i*3)*.4,1.9,-5.3+i*2.1,.75,.36,1.25);
   for(let i=0;i<5;i++)p('.5,1,1,8',i%2?0xe8a24a:0xf3cf8a,1.05,1+.24*(i%3),-4+i*1.5,.52,.14,.42)});return g})());
 put('shroom',model(p=>{for(let i=0;i<7;i++){const a=i*2.4,d=.3+i*.24,h=.5+((i*37)%10)*.085,x=Math.cos(a)*d,z=Math.sin(a)*d;
   p('.7,1,1,6',0xe9dcc0,x,h*.5,z,.11,h,.11);p('.15,1,1,9',i%3?0xc8502f:0xe7b25a,x,h+.1,z,.42,.34,.42);p('bud',0xfff0d8,x+.13,h+.27,z+.1,.07,.05,.07)}}));
 // ruiny: krąg kolumn (część złamana), dwa łuki, zapadnięty bruk i obelisk z runami
 const stoneC=0x8b8c7c,paleC=0xaaa892,mossC=0x4d7a2b;
 put('ruin',(()=>{const g=model(p=>{
  for(let i=0;i<8;i++){
   const a=i*tau/8,x=22*Math.sin(a),z=22*Math.cos(a),full=[1,1,.45,.8,1,1,.3,.62][i],h=15*full;
   p('box',stoneC,x,.5,z,2.5,1,2.5,0,a);p('.88,1,1,10',paleC,x,1+h/2,z,1.55,h,1.55,.02*(i%3-1),a);
   for(let k=1;k<h/4;k++)p('1,1,1,10',stoneC,x,1+k*4,z,1.62,.22,1.62,0,a);
   if(full===1)p('box',stoneC,x,16.4,z,2.1,.65,2.1,0,a);
   p('bud',mossC,x+.6,1.5,z+.5,2.3,.62,2.1);if(full<1)p('bud',mossC,x,1+h,z,1.4,.42,1.4)
  }
  for(const i of [0,4]){const a=(i+.5)*tau/8,x=20.4*Math.sin(a),z=20.4*Math.cos(a);
   p('box',paleC,x,17.9,z,10.2,.85,1.6,0,a,i?0:.012);p('box',stoneC,x,19,z,9.4,.35,1.9,0,a);for(let k=-2;k<3;k++)p('bud',mossC,x+k*3.2*Math.cos(a),19.4,z-k*3.2*Math.sin(a),1.7,.34,1.3);
   for(let k=0;k<5;k++)p('0,1,1,4',k%2?0x3f7d33:0x5a9a3a,x+(k-2)*3.4*Math.cos(a),15.4-k%3,z-(k-2)*3.4*Math.sin(a),.5,5+k%3*2,.24,Math.PI)}
  // przewrócona kolumna
  p('.9,1,1,10',paleC,9,1.2,13,1.5,11,1.5,Math.PI/2,1.1);p('1,1,1,10',stoneC,15.4,1.2,16.2,1.62,1.4,1.62,Math.PI/2,1.1);
  for(let i=0;i<26;i++){const a=i*2.39996,d=3.4*Math.sqrt(i+1.5);p('box',i%3?0x8a8772:0x77796a,d*Math.sin(a),.08+.05*(i%4),d*Math.cos(a),1.7,.22,1.45,.03*(i%3-1),a*1.7)}
  p('1,1.15,1,8',stoneC,0,1,0,4,1.7,4);p('box',paleC,0,8.4,0,1.35,6.6,1.35,0,.4);p('0,1,1,4',paleC,0,16.2,0,1.9,2.4,1.9,0,.4+Math.PI/4);
  p('bud',mossC,.5,1.9,.7,3.4,.42,3.2)
 });return g})());
 put('rune',model(p=>{for(let k=0;k<4;k++){const a=.4+k*Math.PI/2;for(let i=0;i<5;i++){const y=4.6+i*2;p('box',0x49e8cf,1.38*Math.sin(a)+(i%2?.45:-.3)*Math.cos(a),y,1.38*Math.cos(a)-(i%2?.45:-.3)*Math.sin(a),i%3===1?.62:.13,i%3===1?.12:.62,.03,0,a)}}p('0,1,1,4',0x8ffff0,0,17.9,0,.6,1.5,.6);p('1,0,1,4',0x49e8cf,0,16.9,0,.6,.7,.6)}))
}
/* ——— punkty orientacyjne: stała siatka sześcianu, jeden obiekt na oczko ok. 640 j. ——— */
const CELL=640;
export const RUIN_R=25,FALL=[-49,-129];
export function landmarks(b,ground){
 const cells=new Map(),tide=b.sea===undefined?-Infinity:b.R*(1+b.sea),N=b.R/CELL;
 const frameAt=(n,yaw)=>{const e=V(0,1,0).cross(n);if(e.lengthSq()<.001)e.set(1,0,0).cross(n);e.normalize();const s=e.clone().cross(n);
  const X=e.clone().multiplyScalar(Math.cos(yaw)).addScaledVector(s,-Math.sin(yaw)),Z=e.clone().multiplyScalar(Math.sin(yaw)).addScaledVector(s,Math.cos(yaw));
  return new T.Matrix4().makeBasis(X,n,Z).setPosition(n.clone().multiplyScalar(ground(b,n)).add(b.ctr))};
 const heightIn=frame=>{const inv=frame.clone().invert(),d=V();return (x,z)=>{d.set(x,b.R,z).transformDirection(frame);return d.multiplyScalar(ground(b,d)).add(b.ctr).applyMatrix4(inv).y}};
 function cell(ax,sg,x,y){
  const key=ax+'/'+sg+'/'+x+'/'+y;let c=cells.get(key);if(c!==undefined)return c;
  const r=random(Math.imul(x+977*ax+31*sg,92837111)^Math.imul(y,689287499)^b.seed*7919);r();r();c=null;
  const n=V(),i=(ax+1)%3,j=(ax+2)%3;let want=r();
  for(let t=0;t<9&&!c;t++){
   n.setComponent(ax,sg).setComponent(i,(x+.2+.6*r())/N).setComponent(j,(y+.2+.6*r())/N).normalize();const yaw=r()*tau;
   if(ground(b,n)<tide+16)continue;
   if(want<.4){ // strumień: spadek terenu wzdłuż koryta, bez przechyłu w poprzek
    for(let a=0;a<12&&!c;a++){
     const f=frameAt(n,yaw+a*tau/12),h=heightIn(f),q=[-136,-80,-20,50,128].map(z=>h(FALL[0],z));
     if(q[0]-q[4]<3||q[0]-q[4]>46||q.some((v,k)=>k&&v>q[k-1]+.6)||q.some((v,k)=>Math.abs(h(FALL[0]-15,[-136,-80,-20,50,128][k])-h(FALL[0]+15,[-136,-80,-20,50,128][k]))>4.5))continue;
     if(ground(b,V(FALL[0],b.R,133).transformDirection(f))<tide+5)continue;
     c={kind:'fall',n:V(FALL[0],b.R,0).transformDirection(f),frame:f,r:175,key}}
    if(!c&&t>5)want=.5}
   else if(want<.68){const f=frameAt(n,yaw),h=heightIn(f);if([0,1,2,3].some(k=>Math.abs(h(22*Math.sin(k*1.57),22*Math.cos(k*1.57)))>3.2)){if(t>5)want=.8;continue}
    c={kind:'ruin',n:n.clone(),frame:f,yaw,r:44,key}}
   else c={kind:'giant',n:n.clone(),frame:frameAt(n,yaw),yaw,scale:3.1+r()*.9,r:58,key,which:r()<.7?0:1}
  }
  cells.set(key,c);return c
 }
 // punkty w promieniu D od kierunku n, zawsze w tej samej kolejności (klucze oczek)
 function near(n,D){
  const out=[],lim=Math.ceil(D/CELL)+1;
  const axs=[0,1,2].filter(k=>Math.abs(n.getComponent(k))>.45);
  for(const ax of axs){const a=Math.abs(n.getComponent(ax)),sg=Math.sign(n.getComponent(ax)),X=Math.floor(n.getComponent((ax+1)%3)/a*N),Y=Math.floor(n.getComponent((ax+2)%3)/a*N),E=Math.floor(N);
   for(let x=X-lim*2.5|0;x<=X+lim*2.5;x++)for(let y=Y-lim*2.5|0;y<=Y+lim*2.5;y++){
    if(x<-E||x>=E||y<-E||y>=E)continue;
    // odległość oczka bez liczenia terenu
    const c0=V();c0.setComponent(ax,sg).setComponent((ax+1)%3,(x+.5)/N).setComponent((ax+2)%3,(y+.5)/N).normalize();if(c0.distanceTo(n)*b.R>D+CELL*.8)continue;
    const c=cell(ax,sg,x,y);if(c&&c.n.distanceTo(n)*b.R<D)out.push(c)}}
  return out
 }
 const q=V();
 // 1 = tu nie rośnie drzewo/głaz; dla trawy: tylko koryto i rumosz
 function blocked(list,d,grass){
  for(const c of list){
   const r=c.n.distanceTo(d)*b.R;if(r>c.r+40)continue;
   if(c.kind==='fall'){
    q.copy(d).applyMatrix4(c.rot??=new T.Matrix4().extractRotation(c.frame).invert()).multiplyScalar(b.R);
    const x=q.x-FALL[0],z=q.z;
    if(z>-150&&z<152&&Math.abs(x)<(grass?17:27))return true;
    if(!grass&&Math.hypot(x-20,z+62)<58)return true; // polana przy kotle, widok na wodospad
    if(z<-104&&z>-160&&Math.abs(x)<34)return true
   }else if(r<(grass?(c.kind==='ruin'?17:0):c.r))return true
  }
  return false
 }
 return {near,blocked,frameAt,heightIn,cells}
}
/* ——— strumień z wodospadem: jedna aktywna sztuka, osobna grupa w korzeniu strefy ——— */
function merge(list){
 let n=0;const src=list.map(e=>[e[0].index?e[0].toNonIndexed():e[0],...e.slice(1)]);for(const [g] of src)n+=g.attributes.position.count;
 const pos=new Float32Array(n*3),col=new Float32Array(n*3),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=V(),s=V(),v=V();let at=0;
 for(const [g,x,y,z,sc,yaw] of src){m.compose(p.set(x,y,z),q.setFromEuler(e.set(0,yaw,0)),s.setScalar(sc));const a=g.attributes.position,c=g.attributes.color;
  for(let i=0;i<a.count;i++,at+=3){v.fromBufferAttribute(a,i).applyMatrix4(m);pos[at]=v.x;pos[at+1]=v.y;pos[at+2]=v.z;col[at]=c.getX(i);col[at+1]=c.getY(i);col[at+2]=c.getZ(i)}}
 for(const [k,[g]] of src.entries())if(g!==list[k][0])g.dispose();
 const o=new T.BufferGeometry();o.setAttribute('position',new T.BufferAttribute(pos,3));o.setAttribute('color',new T.BufferAttribute(col,3));return o
}
// lasy: funkcja zwracająca silnik lasu (motion/forest.js) albo null; z nim urwisko, kamienie i kurtyna wody są z motion/wodospad.js
export function glen(G,root,b,bank,clock,light,lasy=()=>null){
 const grp=new T.Group(),walker={value:V()},water=channel(),inv=new T.Matrix4(),local=V();grp.name='glen';grp.matrixAutoUpdate=false;root.add(grp);
 const dry=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),stones=new T.Mesh(pack([0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0]),dry);stones.name='glenRocks';stones.frustumCulled=false;grp.add(stones);
 const river=water.mesh(()=>0,0,clock,light,walker,G.sunDir);river.name='glenWater';river.frustumCulled=false;grp.add(river);
 const atmo=new URLSearchParams(location.search).get('atmo')!=='0'?atmosphere(G,grp):null;
 let now=null,height=null,sk=null,kt=null,mode=null;grp.visible=false;
 const bezKurtyny=g=>{kt?.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});kt?.removeFromParent();kt=null;return g};
 function build(c,lm){
  now=c;mode=lm;const L0=lasy();if(L0)return buduj(c,lm,L0);height=lm.heightIn(c.frame);inv.copy(c.frame).invert();
  const [x0,z0]=FALL,y=height(x0,z0),w=water.mesh(height,y,clock,light,walker,G.sunDir);river.geometry.dispose();river.geometry=w.geometry;w.material.dispose();
  const r=random(b.seed^hashKey(c.key)),L=[[bank.cliff,x0,y,z0,1,0]];
  for(const [x,z,k,s] of [[-22,-126,1,2.6],[-76,-127,0,2.7],[-33,-112,3,1.3],[-66,-111,2,1.4],[-14,-138,0,2.4],[-86,-140,1,2.5]])L.push([bank['stone'+k],x,height(x,z)-1,z,s,r()*tau]);
  for(let z=-100;z<132;z+=5.2){const f=(z+107)/240,[mid,wd]=water.cross(f);
   for(const s of [-1,1]){const x=mid+s*(wd+.4+r()*1.8);if(r()<.62)L.push([bank['stone'+(r()*4|0)],x,height(x,z)-.35,z,.24+r()*.3,r()*tau]);
    const x2=mid+s*(wd+1.6+r()*4);if(r()<.6)L.push([bank['fern'+(r()<.5?1:3)],x2,height(x2,z)-.15,z,.7+r()*.6,r()*tau]);
    if(r()<.3){const x3=mid+s*(wd+3+r()*4);L.push([bank.bluet,x3,height(x3,z),z+r()*3,.9+r()*.5,r()*tau])}}}
  for(const z of [14,18,22,26])L.push([bank.stone2,water.cross((z+107)/240)[0]+(z-20)*1.5,height(-49,z)-.05,z,.42,r()*tau]); // bród
  stones.geometry.dispose();stones.geometry=merge(L);atmo?.place({fall:water,height,chimneys:[]});place()
 }
 // wersja z lasem: urwisko z modelu, głazy w korycie i na bród, rzeka bez dawnej wstęgi spadku, trzy warstwy wody
 function buduj(c,lm,L0){
  height=lm.heightIn(c.frame);inv.copy(c.frame).invert();const [x0,z0]=FALL,y=height(x0,z0),w=water.mesh(height,y,clock,light,walker,G.sunDir,false);river.geometry.dispose();river.geometry=w.geometry;w.material.dispose();river.material.uniforms.lesna.value=1;
  sk??=skaly(L0,grp);bezKurtyny();kt=kurtyna(y,clock,light,G.sunDir,RIVER.sun);grp.add(kt);stones.visible=false;
  const r=random(b.seed^hashKey(c.key)),L=[[0,x0,y,z0,1,0]];
  for(let z=-98;z<130;z+=3.4){const [mid,wd]=water.cross((z+107)/240);if(Math.abs(z-20)<8)continue;
   for(const s of [-1,1])if(r()<.66){const g=r(),x=mid+s*(wd+.2+r()*1.7),q=.16+.42*g*g;L.push([1+(r()*2|0),x,height(x,z)-.30*q*3,z,q*(z<-80?1.5:1),r()*tau,(r()-.5)*.5])}
   if(r()<.22){const x=mid+(r()-.5)*wd*1.1,q=.16+.16*r();L.push([2,x,height(x,z)-.1,z,q*1.5,r()*tau,0])}}
  for(const z of [14,17,20,23,26])L.push([2,water.cross((z+107)/240)[0]+(z-20)*1.5,height(-49,z)+.05,z,.46+.12*r(),r()*tau,0]); // bród
  for(const [x,z,q] of [[-61,-103,1],[-38,-102,1.15],[-56.5,-101,.55],[-43,-99.5,.5]])L.push([1,x,height(x,z)-.4,z,q*.8,r()*tau,0]); // przy kotle
  sk.ustaw(L);atmo?.place({fall:water,height,chimneys:[]});place()}
 // ta sama pozycja w świecie po przebudowie układu strefy
 function place(){if(now){root.updateMatrix();grp.matrix.copy(root.matrix).invert().multiply(now.frame);grp.matrixWorldNeedsUpdate=true}}
 return {las(){if(now)build(now,mode)},place,grp,water,atmo,get now(){return now},get height(){return height},get inv(){return inv},local,
  select(list,n,lm){let best=null,d=now?now.n.distanceTo(n)*b.R-110:1e9;if(now&&d>1050){now=null;d=1e9}
   for(const c of list)if(c.kind==='fall'&&c!==now){const q=c.n.distanceTo(n)*b.R;if(q<900&&q<d){best=c;d=q}}
   if(best)build(best,lm);grp.visible=!!now;if(!now)atmo?.place(null)},
  update(dt,t,hero,day,sun,landed){if(!now){return}local.copy(hero).applyMatrix4(inv);walker.value.copy(local);dry.color.copy(light.value);sk?.swiatlo(light.value);atmo?.update(dt,t,local,day,light.value,landed,sun)},
  flow(pos){if(!now)return;const v=water.flow(pos.clone().applyMatrix4(inv));if(!v)return;const y=pos.clone().applyMatrix4(inv);if(y.y-height(y.x,y.z)>4)return;const l=v.length();return v.transformDirection(now.frame).multiplyScalar(l)},
  // kolizje: urwisko (jak w osadzie) – [x,y,z,r,h] w świecie
  cols(out){if(!now)return;for(const [x,z,r,h] of [[-49,-129,24,39],[-68,-133,12,31],[-30,-133,12,31]]){const q=V(x,height(x,z),z).applyMatrix4(now.frame);out.push(q.x,q.y,q.z,r,h)}},
  dispose(){bezKurtyny();sk?.dispose();for(const o of [stones,river]){o.geometry.dispose();o.material.dispose()}atmo?.dust?.dispose?.();atmo?.halo?.geometry.dispose();atmo?.halo?.material.dispose()}}
}
export const hashKey=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
