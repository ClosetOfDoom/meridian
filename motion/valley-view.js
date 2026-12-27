// DOLINY: obraz kanionu i doliny lodowca. Bryły z tablicy przekrojów (valley-plan.js) i rozstawienia (valley-props.js); trzy materiały na miejsce:
// skała/lód, dno, rośliny z kryształami. Barwa to samo albedo: światło, cienie i AO liczy daylight.js. Mapa cieni sięga jednak tylko 191 j. od bohatera,
// a światło dnia 850 j. od kamery, więc bez poprawki przeciwległa ściana kanionu stała w pełnym słońcu i zmieniała barwę w miarę podchodzenia.
// Słońce planet fabularnych jest nieruchome: widoczność słońca każdego wierzchołka liczymy raz i materiał sam gasi to, czego mapa cieni nie obejmuje.
import * as T from 'three';
import {mineral} from './mineral.js';
import {masonry,thin,TERRA,TD} from './relief.js';
import {gfx} from './gfx.js';
import {clearView} from './sight.js';
import {model,random} from './grove.js';
import {noise} from './verdure.js';
const V=(...a)=>new T.Vector3(...a),{smoothstep:S,lerp,clamp}=T.MathUtils,tau=2*Math.PI,HI=220;
/* ——— barwy warstw: jedna tabela dla ścian, łuków i iglic; szum przesuwa odczyt, więc warstwy falują, a nie są linijką ——— */
function strata(D,seed){
 const N=1024,a=new Uint8Array(N*4),r=random(seed*131+5),c=new T.Color(),q=new T.Color();r();
 const rock=[0xa2583a,0xc98a5a,0x96492f,0xdcb888,0xb86a42,0x83402c,0xcf8f58,0xe6caa0,0xac5b3a,0xd8a674,0x9a4c34],ice=[0x35859c,0x63b3c4,0x4a9db2,0x8fcbd6,0x68b4c6,0xa9dbe3,0xc4e6ec],pal=D.ice?ice:rock;
 for(let i=0;i<N;i++){
  const y=i/N*HI;let j=0;while(j<D.bands.length-1&&y>D.bands[j][0])j++;
  const lo=j?D.bands[j-1][0]:0,hi=D.bands[j][0],f=clamp((y-lo)/(hi-lo),0,1);
  c.setHex(pal[j%pal.length]);
  // cienkie warstewki: nieregularna grubość, kilka jasnych i ciemnych żyłek
  const t1=noise(y*.55,seed,1.5),t2=noise(y*1.7,seed,4.5),t3=noise(y*.16,seed,7.5);
  if(D.ice){c.lerp(q.setHex(0x1d6f8c),.34*S(t1,.5,.8));c.lerp(q.setHex(0xe4f6fa),.42*S(t2,.62,.85));if(t3>.72&&t1>.55)c.lerp(q.setHex(0x35505e),.55);c.multiplyScalar(lerp(.86,1.08,f))}
  else{c.lerp(q.setHex(0x6d2a1c),.42*S(t1,.52,.78));c.lerp(q.setHex(0xf0d3a6),.36*S(t2,.64,.86));c.multiplyScalar(lerp(.84,1.10,S(f,0,.7))*(.92+.2*t3))}
  a[4*i]=255*Math.sqrt(Math.min(1,c.r));a[4*i+1]=255*Math.sqrt(Math.min(1,c.g));a[4*i+2]=255*Math.sqrt(Math.min(1,c.b));a[4*i+3]=255
 }
 const t=new T.DataTexture(a,N,1);t.wrapS=T.ClampToEdgeWrapping;t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t
}
const chain=(mat,tag,edit)=>{const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey();mat.onBeforeCompile=(sh,r)=>{prev.call(mat,sh,r);edit(sh)};mat.customProgramCacheKey=()=>key+tag;return mat};
const after=(s,at,x)=>s.replace(at,()=>at+'\n'+x),before=(s,at,x)=>s.replace(at,()=>x+'\n'+at);
/* zmienne wspólne: vqP położenie w ramce doliny, vqY wysokość nad poziomem odniesienia, vqN normalna w świecie, vqU jej składowa w górę, vqS słońce */
const VERT=(small)=>`attribute vec3 aS;varying vec3 vqP,vqN,vqW,vqE;varying float vqY,vqU,vqS,vqT;uniform vec3 vqO;
`+(small?'uniform float vqFar;\n':'');
function vary(mat,small,origin){return chain(mat,'-vq'+(small?'s':''),sh=>{
 sh.uniforms.vqO=origin;if(small)sh.uniforms.vqFar={value:small};
 sh.vertexShader=VERT(small)+after(sh.vertexShader,'#include <project_vertex>',`{vec3 no=normal;vec4 lp=vec4(transformed,1.);vqS=aS.x;vqY=aS.y;vqT=aS.z;
 #ifdef USE_INSTANCING
 vqY+=transformed.y*length(instanceMatrix[1].xyz);no=mat3(instanceMatrix)*(no/vec3(dot(instanceMatrix[0],instanceMatrix[0]),dot(instanceMatrix[1],instanceMatrix[1]),dot(instanceMatrix[2],instanceMatrix[2])));lp=instanceMatrix*lp;
 #endif
 vqW=(modelMatrix*lp).xyz;vqP=lp.xyz+vec3(modelMatrix[3].xyz-vqO)*mat3(modelMatrix);no=normalize(no);vqU=no.y;vqN=mat3(modelMatrix)*no;vqE=mvPosition.xyz;}`);
 if(small)sh.vertexShader=after(sh.vertexShader,'#include <begin_vertex>',`{float fd=distance(cameraPosition,(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz);transformed*=1.-smoothstep(vqFar*.8,vqFar,fd);}`);
 sh.fragmentShader='varying vec3 vqP,vqN,vqW,vqE;varying float vqY,vqU,vqS,vqT;\n'+sh.fragmentShader})}
/* światło, którego nie widzi przebieg dnia: cień poza mapą cieni (od 150 j. od bohatera) i pełne oświetlenie dalej niż 850 j. od kamery */
function lit(mat,hero){return chain(mat,'-vl',sh=>{const u=gfx.light?.u||{},z=v=>({value:v});
 Object.assign(sh.uniforms,{vlF:u.fade||z(0),vlSky:u.sky||z(V(.5,.5,.55)),vlSun:u.sun||z(V(0,1,0)),vlD:u.dusk||z(0),vlG:u.gain||z(1),vlW:u.wx||z(new T.Vector4()),vlH:u.haze||z(0),vlP:hero});
 sh.fragmentShader=before(after(sh.fragmentShader,'#include <common>',`uniform float vlF,vlD,vlG,vlH;uniform vec3 vlSky,vlSun,vlP;uniform vec4 vlW;
 vec3 vlL(float v,float inc){vec3 s=mix(vlSky,vec3(dot(vlSky,vec3(.333)))*vec3(1.10,1.16,1.22),vlW.y*.75),t=mix(vec3(1.,.98,.93),vec3(1.48,.61,.27),vlD);return (s+t*(.16+.81*inc)*v*(1.-.86*vlW.y))*vlG;}`),
 '#include <opaque_fragment>',`{vec3 w=vqW-vlP;w-=vlSun*dot(w,vlSun);float o=max(smoothstep(148.,186.,length(w)),1.-vlF),inc=max(0.,dot(normalize(vqN),vlSun)),len=length(vqE);
 vec3 L=vlL(mix(1.,vqS,o),inc);outgoingLight*=L/(len<850.?mix(vec3(1.),vlL(1.,inc),vlF):mix(vec3(1.),vec3(1.12,1.08,1.),min(1.,vlH*4.)*vlF));}`)})}
/* ——— skała i lód ——— */
const ROCK=`{vec3 P=vqP;float gA=texture2D(vqG,P.xz*.0061).b,gB=texture2D(vqG,vec2((P.x+P.z)*.019,P.y*.016)).b,gC=texture2D(vqG,vec2((P.x-P.z)*.083,P.y*.09)).b;
 float yy=vqY+11.*(gA-.5)+2.6*(gB-.5);vec3 st=texture2D(vqL,vec2(yy/${HI}.,.5)).rgb;st*=st;
 float steep=1.-smoothstep(.30,.72,vqU);
 float rx=P.x+P.z*.8,run=.5*texture2D(vqG,vec2(rx*.0113+.012*gB,vqY*.0023)).b+.5*texture2D(vqG,vec2(rx*.0371,vqY*.0043+.4)).b;st*=mix(1.,.60,smoothstep(.54,.70,run)*steep);st=mix(st,st*vec3(1.22,1.02,.84),smoothstep(.56,.40,run)*steep*.7);
 st*=.72+.56*gC;
 float g=.65*texture2D(vqG,P.xz*.047).b+.35*texture2D(vqG,P.xz*.21).b;vec3 sand=mix(vec3(.375,.172,.046),vec3(.560,.320,.086),smoothstep(.2,.8,g));sand=mix(sand,vec3(.33,.120,.042),smoothstep(.55,.75,gA)*.5);
 float cv=mix(smoothstep(.60,.84,vqU+.22*(g-.5)),max(smoothstep(.50,.72,vqU+.34*(gA-.5)+.2*(g-.5)),smoothstep(17.,1.,vqY+16.*(gB-.5))),vqT);
 diffuseColor.rgb*=mix(st,sand,cv);}`;
const ICE=`{vec3 P=vqP;float gA=texture2D(vqG,P.xz*.0061).b,gB=texture2D(vqG,vec2((P.x+P.z)*.019,P.y*.012)).b,gC=texture2D(vqG,vec2((P.x-P.z)*.061,P.y*.034)).b;
 float yy=vqY+9.*(gA-.5)+1.3*(gB-.5);vec3 st=texture2D(vqL,vec2(yy/${HI}.,.5)).rgb;st*=st;
 float rx=P.x+P.z*.8,fl=.55*texture2D(vqG,vec2(rx*.0137+.02*gB,vqY*.0021)).b+.45*texture2D(vqG,vec2(rx*.0531,vqY*.0052)).b;st=mix(st,vec3(.045,.235,.330),smoothstep(.50,.36,fl)*.66);st=mix(st,vec3(.50,.70,.76),smoothstep(.55,.70,fl)*.55);
 {float len=length(vqE);vec2 cp=vec2(rx*.021,vqY*.016);float aw=fwidth(cp.x)+fwidth(cp.y);if(len<520.){vec3 a=cells(cp);st*=1.+.20*(a.z-.5)*(1.-smoothstep(380.,520.,len));st=mix(st,vec3(.66,.83,.88),(1.-smoothstep(.002+aw*.3,.012+aw,a.x))*step(.45,a.z)*.34*(1.-smoothstep(300.,520.,len)));}}
 vec3 E=normalize(vqE);st+=vec3(.10,.20,.23)*pow(1.-abs(dot(E,normalize((viewMatrix*vec4(vqN,0.)).xyz))),3.);st*=.80+.40*gC;
 float g=.6*texture2D(vqG,P.xz*.047).b+.4*texture2D(vqG,P.xz*.21).b;vec3 snow=mix(vec3(.50,.58,.68),vec3(.62,.66,.70),smoothstep(.25,.75,g));
 diffuseColor.rgb*=mix(st,snow,smoothstep(mix(.40,.10,vqT),mix(.66,.34,vqT),vqU+.30*(g-.5)+.5*vqT*(gA-.4)));}`;
function massMat(P,lut,hero,origin){
 const m=vary(new T.MeshBasicMaterial({vertexColors:true}),0,origin);
 chain(m,'-vm'+(P.ice?'i':'r'),sh=>{sh.uniforms.vqG={value:mineral()};sh.uniforms.vqL={value:lut};sh.fragmentShader='uniform sampler2D vqG,vqL;\n'+(P.ice?CELLS:'')+after(sh.fragmentShader,'#include <color_fragment>',P.ice?ICE:ROCK)});
 masonry(m,P.ice?{grain:.07,amp:.02,gloss:.42}:{grain:.12,amp:.05,gloss:.12});lit(m,hero);if(P.ice)thin(m,.8,'snow');return m}
/* ——— dno: suche koryto z popękanym mułem i nawianym piaskiem albo jęzor lodu ze szczelinami i zaspami ——— */
// komórki: x = odległość do granicy płyty, z = losowa liczba płyty; drugi przebieg 3×3 zamiast 5×5 wokół płyty (przy samej granicy wynik ten sam, połowa kosztu)
const CELLS=`vec2 ch(vec2 p){p=fract(p*vec2(.1031,.1030)+.37);p+=dot(p,p.yx+33.33);return fract((p.xx+p.yx)*p.xy);}
vec3 cells(vec2 p){vec2 i=floor(p),f=fract(p),mg=vec2(0.),mr=vec2(0.);float md=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),r=g+ch(i+g)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
 md=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=mg+vec2(float(x),float(y)),r=g+ch(i+g)-f;if(dot(mr-r,mr-r)>.00001)md=min(md,dot(.5*(mr+r),normalize(r-mr)));}return vec3(md,0.,ch(i+mg+.5).x);}
`;
const SAND=`{vec3 P=vqP;vec2 q=vqF.xy;float au=abs(q.x)-vqF.z,g=.65*texture2D(vqG,P.xz*.047).b+.35*texture2D(vqG,P.xz*.21).b,big=texture2D(vqG,P.xz*.0062).b;
 vec3 sand=mix(vec3(.385,.178,.044),vec3(.565,.322,.082),smoothstep(.2,.8,g));sand=mix(sand,vec3(.34,.125,.040),smoothstep(.52,.72,big)*.5);sand=mix(sand,sand*vec3(.92,.80,.86),smoothstep(.5,1.,vqF.w));
 float near=1.-smoothstep(70.,230.,length(vqE)),crk=0.,plate=.5;vec2 cp=q*.19+1.2*(texture2D(vqG,q*.0041,3.).rg-.5);if(near>0.&&au<8.){vec3 a=cells(cp),b=cells(cp*3.1+7.);crk=max(1.-smoothstep(.02,.085,a.x),.55*(1.-smoothstep(.02,.12,b.x)));plate=a.z;}
 vec3 clay=mix(vec3(.40,.235,.110),vec3(.56,.375,.200),smoothstep(.25,.75,.5*texture2D(vqG,mat2(.8,.6,-.6,.8)*P.xz*.031).b+.5*big));clay*=(1.-.60*near*crk*smoothstep(.30,.52,big+.25*g))*(1.+.16*near*(plate-.5));
 float wet=1.-smoothstep(-7.,3.,au+7.*(texture2D(vqG,q*.017).b-.5));vec3 col=mix(sand,clay,wet*.86);
 col*=1.-.30*smoothstep(2.5,.0,abs(au-1.5+4.*(big-.5)))*(1.-smoothstep(260.,700.,length(vqE)));diffuseColor.rgb*=col*(.80+.40*g);}`;
const RIVER=`{vec3 P=vqP;vec2 q=vqF.xy;float au=abs(q.x)-vqF.z,g=.6*texture2D(vqG,P.xz*.047).b+.4*texture2D(vqG,P.xz*.21).b,big=texture2D(vqG,P.xz*.0062).b,len=length(vqE);
 vec3 snow=mix(vec3(.47,.55,.66),vec3(.61,.645,.69),smoothstep(.25,.75,.5*g+.5*big));
 vec2 w=q+9.*(texture2D(vqG,q*.0123).rg-.5),ws=q+14.*(texture2D(vqG,q*.0041,4.).rg-.5);float flow=texture2D(vqG,vec2(w.x*.030,w.y*.0042)).b,cl=texture2D(vqG,w*.0105+.37).b;
 vec3 ice=mix(vec3(.050,.235,.330),vec3(.215,.520,.590),smoothstep(.30,.68,flow));ice=mix(ice,vec3(.42,.66,.72),smoothstep(.55,.80,cl)*.6);
 // pęknięcia w głębi lodu: proste, ostre rysy na granicach wielkich płyt i drobniejsze blisko kamery
 {vec2 cp=ws*vec2(.024,.0135);vec3 a=cells(cp);float aw=fwidth(cp.x)+fwidth(cp.y),k=(1.-smoothstep(.003+aw*.3,.012+aw,a.x))*mix(.35,.75,a.z);ice*=1.+.22*(a.z-.5);if(len<260.){vec3 b=cells(ws*vec2(.105,.082)+3.);k=max(k,(1.-smoothstep(.01,.045+aw,b.x))*.42*(1.-smoothstep(130.,260.,len))*step(.45,b.z));}ice=mix(ice,vec3(.62,.80,.86),k);}
 // szczeliny w poprzek jęzora
 float cv=abs(fract(ws.y/63.+.10*sin(ws.x*.05+ws.y*.013))-.5)*63.,has=smoothstep(.50,.60,texture2D(vqG,vec2(w.y*.0036,.21)).b)*smoothstep(-3.,-13.,au);ice=mix(ice,vec3(.012,.085,.140),has*(1.-smoothstep(.5,1.5,cv)));ice=mix(ice,vec3(.62,.74,.80),has*smoothstep(1.3,1.9,cv)*(1.-smoothstep(1.9,3.6,cv))*.8);
 vec3 E=normalize(vqE);float fr=pow(1.-clamp(-dot(E,normalize((viewMatrix*vec4(vqN,0.)).xyz)),0.,1.),4.);ice=mix(ice,vec3(.46,.58,.68),fr*.62);
 float dr=smoothstep(-9.,5.,au+16.*(texture2D(vqG,q*.0135).b-.5)+5.*(g-.5)),dust=smoothstep(.56,.74,.6*texture2D(vqG,vec2(w.x*.021,w.y*.0075)+.7).b+.4*g)*.75;
 diffuseColor.rgb*=mix(ice,snow,max(dr,dust))*(.84+.32*g);}`;
function floorMat(P,hero,origin){
 const m=vary(new T.MeshBasicMaterial({vertexColors:true}),0,origin),kind=P.ice?2:1;m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-1;
 const sun=V();m.userData.sun=sun;
 chain(m,'-vf'+kind,sh=>{sh.uniforms.vqG={value:mineral()};sh.uniforms.tdG={value:mineral()};sh.uniforms.tdK=TD;sh.uniforms.vfS={value:sun};
  sh.vertexShader='attribute vec4 aF;varying vec4 vqF;varying vec3 vqL0;\n'+after(sh.vertexShader,'#include <begin_vertex>','vqF=aF;vqL0=normal;');
  sh.fragmentShader='uniform sampler2D vqG;uniform vec3 vfS;varying vec4 vqF;varying vec3 vqL0;\n'+CELLS+before(after(after(sh.fragmentShader,'#include <common>',TERRA),'#include <color_fragment>',P.ice?RIVER:SAND),'#include <opaque_fragment>',
   `{vec3 E=normalize(-vqE)*mat3(viewMatrix);vec3 tw=terra(outgoingLight,vqP+vec3(0.,${P.R0.toFixed(1)},0.),normalize(vqL0),vfS,E,length(vqE),1.,${kind});outgoingLight=mix(outgoingLight,tw,.25+.75*smoothstep(-2.,14.,abs(vqF.x)-vqF.z));}`);
  // u wylotów dno przechodzi w grunt planety nieregularnymi płatami nawianego piasku albo śniegu
  sh.fragmentShader=after(sh.fragmentShader,'#include <clipping_planes_fragment>','if(vqF.w<.999){float h=.08+.62*smoothstep(.22,.78,.62*texture2D(vqG,vqP.xz*.0135).b+.38*texture2D(vqG,vqP.xz*.071).b)+.28*texture2D(vqG,vqP.xz*.31).b;if(h>=vqF.w)discard;}')});
 lit(m,hero);if(P.ice)thin(m,.8,'snow');return m}
/* ——— drobnica: rośliny kanionu, kryształy i sople ——— */
function floraMat(P,hero,origin,far){const m=vary(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),far,origin);lit(m,hero);thin(m,P.ice?.9:.7,P.ice?'snow':'leaf');return clearView(m,{pos:hero.value},P.ice?2.5:1.6,P.ice?11:7)} // kryształ albo kaktus między kamerą a bohaterem rozrzedza się jak liście
const pack=(pos,rgb,nor)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));if(nor)g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));else g.computeVertexNormals();return g};
// iglica: słup o wysokości 1 z przewężeniami w miękkich warstwach i twardą czapą; na LODOWEJ ostry, graniasty szpic
function spire(seed,ice){
 const M=ice?7:13,N=ice?9:21,pos=[],rgb=[],idx=[],r=random(seed*977+3);r();const tw=r()*6,cap=.80+r()*.08;
 for(let j=0;j<=N;j++){const y=j===N?1:j/(N-1)*.985;for(let i=0;i<=M;i++){const a=i%M/M*tau,ca=Math.cos(a),sa=Math.sin(a);let q;
   if(ice)q=.165*Math.pow(1-y,.72)*(1+.42*(noise(ca*1.6+seed*9,y*2.1,sa*1.6)-.5))*(j===N?0:1);
   else{const b=noise(y*8+seed*3.3,seed,.5),c=noise(y*21,seed*7.1,2.5);q=lerp(.172,.088,S(y,0,.55))*(.70+.52*b+.22*c)*(1+.44*(noise(ca*1.25+seed*5,y*3.4,sa*1.25)-.5));if(y>cap)q=lerp(.135,.10,(y-cap)/(1-cap))*(.86+.3*noise(ca+seed,y*6,sa));if(j===N)q=0}
   const lean=.05*Math.sin(tw+y*2.2)*y;pos.push(ca*q+lean,y,sa*q*(ice?.82:.92));const f=ice?lerp(.82,1.12,y):(.78+.3*S(y,0,.35))*(y>cap-.06&&y<cap?.66:1);rgb.push(f,f,f)}}
 const w=M+1;for(let j=0;j<N;j++)for(let i=0;i<M;i++){const o=j*w+i;idx.push(o,o+w,o+1,o+1,o+w,o+w+1)}
 const g=pack(pos,rgb);g.setIndex(idx);g.computeVertexNormals();return g}
// blok: graniasta bryła o promieniu ok. 1, spękana wzdłuż warstw
function rock(seed,ice){const g0=new T.IcosahedronGeometry(1,2),p=g0.attributes.position,pos=[],rgb=[],v=V(),sc=[1,.82+.2*(seed%3),.86];
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();const m=Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z));let k=lerp(1,1/m,.62)*.80*(1+.55*(noise(v.x*1.5+seed*7,v.y*1.5,v.z*1.5+seed)-.5));const y=v.y*k;k*=1+.10*(noise(y*5+seed*3,seed,1.5)-.5);
  pos.push(v.x*k*sc[0],v.y*k*sc[1]*.86,v.z*k*sc[2]);const f=(ice?.92:.88)+.22*S(v.y,-.7,.6);rgb.push(f,f,f)}
 g0.dispose();return pack(pos,rgb)}
function leafy(kind,seed){ // agawa, kwitnąca agawa, sucha kępa
 const r=random(seed*331+7),pos=[],rgb=[],c=new T.Color(),a=new T.Color(),z=new T.Color();r();
 const tri=(A,B,C,fa,fb,fc)=>{pos.push(...A,...B,...C);for(const f of [fa,fb,fc])rgb.push(c.r*f,c.g*f,c.b*f)};
 if(kind!=='scrub'){const n=kind==='bloom'?15:19;a.setHex(0x5d7a58);z.setHex(0x9db184);
  for(let i=0;i<n;i++){const an=i*2.39996+r()*.3,t=i/n,ca=Math.cos(an),sa=Math.sin(an),L=(2.5-1.1*t)*(.85+r()*.3),up=.35+1.35*t,w=.36-.10*t;c.copy(a).lerp(z,r()*.7);if(r()<.14)c.setHex(0xb08a4e);
   const at=(k,s,d)=>{const q=L*k,h=q*up*.62+.5*Math.sin(k*2.2)*(1-t)-d;return [ca*q-sa*w*s*Math.sin(Math.PI*(.16+.8*k)),.05+h,sa*q+ca*w*s*Math.sin(Math.PI*(.16+.8*k))]};
   const o=at(0,0,0),m1=at(.5,-1,-.12),m0=at(.5,0,.10),m2=at(.5,1,-.12),e=at(1,0,-.1);tri(o,m1,m0,.55,.95,.72);tri(o,m0,m2,.55,.72,1.05);tri(m1,e,m0,.95,1.35,.8);tri(m0,e,m2,.8,1.35,1.05)}
  if(kind==='bloom'){const H=8.6;c.setHex(0x8a6a3a);for(let s=0;s<3;s++){const q=s*tau/3,q1=q+tau/3;tri([.15*Math.cos(q),0,.15*Math.sin(q)],[.15*Math.cos(q1),0,.15*Math.sin(q1)],[.10,H,.1],.7,.8,1.05)}
   for(let i=0;i<13;i++){const an=i*2.4,y=H*(.55+.45*i/13),l=1.5*(1-.72*i/13)+.2,ca=Math.cos(an),sa=Math.sin(an);c.setHex(0x8a6a3a);tri([0,y,0],[0,y+.16,0],[ca*l,y+.35,sa*l],.7,.9,1);c.setHex(i%3?0xc98a3a:0xdca858);const X=ca*l,Y=y+.45,Z=sa*l,w=.42;tri([X-w,Y,Z],[X+w,Y,Z],[X,Y+.4,Z+.1],.9,1.1,1.2);tri([X,Y-.1,Z-w],[X,Y-.1,Z+w],[X,Y+.42,Z],.8,1,1.2)}}
 }else{a.setHex(0x8f6d3c);z.setHex(0xd0ad6c);for(let i=0;i<34;i++){const an=i*2.39996,t=r(),q=.25+r()*.5,h=1.1+1.9*(1-t*.7)*(.7+r()*.5),o=.5+1.5*t,ca=Math.cos(an),sa=Math.sin(an),w=.06+.04*r();c.copy(a).lerp(z,r());tri([ca*q-sa*w,0,sa*q+ca*w],[ca*q+sa*w,0,sa*q-ca*w],[ca*(q+o),h,sa*(q+o)],.55,.6,1.15);if(i%3===0){const m=.6;tri([ca*(q+o*m),h*m,sa*(q+o*m)],[ca*(q+o*m)+.05,h*m+.08,sa*(q+o*m)],[ca*(q+o*m)-sa*.7,h*m+.8,sa*(q+o*m)+ca*.7],.8,.8,1.2)}}}
 return pack(pos,rgb)}
const cactus=()=>model(p=>{const c=0x5f7f4a;p('.86,1,1,9',c,0,3,0,.78,6,.78);p('bud',c,0,6,0,.68,.6,.68);for(const [s,y,h] of [[1,2.6,2.3],[-1,3.4,1.7]]){p('1,1,1,7',c,s*1.1,y,0,.42,1.5,.42,0,0,Math.PI/2);p('.9,1,1,7',c,s*1.75,y+h/2,0,.44,h,.44);p('bud',c,s*1.75,y+h,0,.4,.4,.4)}for(let i=0;i<5;i++)p('bud',i%2?0xd8843c:0xe6b45a,.4*Math.cos(i*2.4),6.45,.4*Math.sin(i*2.4),.17,.2,.17)});
// kryształ: wiązka graniastosłupów z ostrym czubkiem, ciemny turkus u podstawy, prawie biały na końcu
function shard(seed,n){const r=random(seed*613+9),pos=[],rgb=[],c=new T.Color(),A=new T.Color(0x2a93ad),Z=new T.Color(0xdff6fb);r();
 for(let i=0;i<n;i++){const an=i*2.4+r(),d=i?.35+.32*Math.sqrt(i):0,h=(i?.9+r()*1.3:2.5),w=(i?.16+r()*.14:.36),lx=i?Math.cos(an)*(.25+r()*.45):.08,lz=i?Math.sin(an)*(.25+r()*.45):.05,x=Math.cos(an)*d,z=Math.sin(an)*d,P=(k,q,s)=>[x+lx*q*h+Math.cos(k*tau/5+an)*w*s,q*h,z+lz*q*h+Math.sin(k*tau/5+an)*w*s];
  for(let k=0;k<5;k++){const f=.78+.38*(k%5)/4,put=(p,t)=>{c.copy(A).lerp(Z,t);pos.push(...p);rgb.push(c.r*f,c.g*f,c.b*f)};const a=P(k,0,1),b=P(k+1,0,1),e=P(k,.72,.86),g=P(k+1,.72,.86),t=P(0,1,0);put(a,0);put(e,.46);put(b,0);put(b,0);put(e,.46);put(g,.46);put(e,.46);put(t,1);put(g,.46)}}
 return pack(pos,rgb)}
function icicle(){const pos=[],rgb=[],c=new T.Color(),A=new T.Color(0xd9f2f8),Z=new T.Color(0x66bfd2);for(let k=0;k<5;k++){const q=k*tau/5,q1=q+tau/5,f=.85+.3*k/4,R=[.115,.075,0],Y=[.06,-.42,-1];for(let j=0;j<2;j++){const P=(a,j)=>[Math.cos(a)*R[j],Y[j],Math.sin(a)*R[j]],put=(a,j)=>{pos.push(...P(a,j));c.copy(A).lerp(Z,j*.45);rgb.push(c.r*f,c.g*f,c.b*f)};put(q,j);put(q1,j);put(q,j+1);if(!j){put(q1,j);put(q1,j+1);put(q,j+1)}}}return pack(pos,rgb)}
const GEO={agave:()=>leafy('agave',1),bloom:()=>leafy('bloom',2),scrub:()=>leafy('scrub',3),cactus,shard0:()=>shard(1,7),shard1:()=>shard(2,5),shard2:()=>shard(3,9),icicle};
const FAR={agave:520,bloom:900,scrub:430,cactus:900,shard0:900,shard1:900,shard2:900,icicle:560};
/* ——— budowa krokami: jedna grupa, kawałki wzdłuż osi (własne granice i własny środek, bo przebieg cieni pomija siatki dalej niż 460 j.) ——— */
export function valleyView(P,X,land,G){
 const {N,K,z0,ice,R0}=P,grp=new T.Group(),hero={value:G.H.pos},origin={value:V()},lut=strata(P.D,P.b.seed),mass=massMat(P,lut,hero,origin),bed=floorMat(P,hero,origin),mats=[mass,bed],geos=[],d=V(),q=V(),Q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(P.X,P.n,P.Z));
 grp.name='dolina';grp.quaternion.copy(Q);const sun=G.sunDir.clone().applyQuaternion(Q.clone().invert());bed.userData.sun.copy(sun);
 // punkt ramki z położenia w dolinie
 const at=(x,z,y,o)=>{P.dir(x,z,d);const r=P.B(z)+y;return o.set(d.dot(P.X)*r,d.dot(P.n)*r-R0,d.dot(P.Z)*r)};
 // jaka część słońca dochodzi do punktu: krok rośnie z odległością, półcień razem z nim
 function light(x,z,y){let v=1,t=3.5;for(let i=0;i<19&&v>0;i++,t*=1.27){const X1=x+sun.x*t,Z1=z+sun.z*t,Y=y+sun.y*t+t*t/(2*P.R);if(Y>216||!P.inZ(Z1))break;const u=P.seat(X1,Z1),h=P.top(u>0?1:0,P.row[0],P.row[1],Math.abs(u));v=Math.min(v,clamp((Y-h)/(t*.055)+.5,0,1))}return v}
 function mesh(name,g,mat,c){g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.name=name;m.position.copy(c);m.matrixAutoUpdate=false;m.updateMatrix();geos.push(g);grp.add(m);return m}
 function part(name,vn,fill,idx,c,mat,extra){const g=new T.BufferGeometry(),p=new Float32Array(vn*3),n=new Float32Array(vn*3),col=new Float32Array(vn*3),s=new Float32Array(vn*3);fill(p,n,col,s);
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('aS',new T.BufferAttribute(s,3));if(extra)g.setAttribute('aF',new T.BufferAttribute(extra,4));g.setIndex(idx);return mesh(name,g,mat,c)}
 function* build(){
  const CH=28,pos=[new Float32Array(N*K*3),new Float32Array(N*K*3)];
  for(let s=0;s<2;s++)for(let i=0;i<N;i++){const z=z0+i*4,cz=P.c(z),k1=(s?1:-1)/P.cs(z);for(let k=0;k<K;k++){at(cz+k1*P.TT[(s*N+i)*K+k],z,P.YY[(s*N+i)*K+k],q);q.toArray(pos[s],(i*K+k)*3)}if(!(i&7))yield}
  const e1=V(),e2=V(),nn=V(),p0=V();
  // od środka na zewnątrz: najpierw to, co widać z wlotu, nie ma znaczenia, bo całość powstaje kilka tysięcy jednostek przed przylotem
  // kawałki zachodzą na siebie o jeden rząd: każdy ma własny środek, a zaokrąglenia zostawiały na styku kropkowany szew
  for(let s=0;s<2;s++)for(let a=0;a<N-1;a+=CH){
   const z1=Math.min(N-1,a+CH+1),rows=z1-a+1,vn=rows*K,A=pos[s],mid=(a+z1)>>1,c=V().fromArray(A,(mid*K+P.KR)*3);c.y=P.B(z0+mid*4)-R0;
   const p=new Float32Array(vn*3),n=new Float32Array(vn*3),col=new Float32Array(vn*3),aS=new Float32Array(vn*3),idx=new Uint16Array((rows-1)*(K-1)*6);let I=0;
   for(let i=a;i<=z1;i++){const z=z0+i*4,o=(s*N+i)*K,cz=P.c(z),k1=(s?1:-1)/P.cs(z),H=P.RH[s*N+i];
    for(let k=0;k<K;k++){const v=(i-a)*K+k,w=(i*K+k)*3,y=P.YY[o+k],t=P.TT[o+k];p0.fromArray(A,w);p0.clone().sub(c).toArray(p,v*3);
     e1.fromArray(A,(i*K+Math.min(K-1,k+1))*3).sub(e2.fromArray(A,(i*K+Math.max(0,k-1))*3));nn.fromArray(A,(Math.min(N-1,i+1)*K+k)*3).sub(e2.fromArray(A,(Math.max(0,i-1)*K+k)*3));
     nn.cross(e1);if(!s)nn.negate();if(nn.lengthSq()<1e-6)nn.set(0,1,0);nn.normalize();nn.toArray(n,v*3);
     // zagłębienia: węzeł głębiej w skale niż jego sąsiedzi w pionie i wzdłuż ściany jest ciemniejszy
     let ao=1;if(k>=P.TAL-1&&k<=P.KR){const L=q=>P.TT[(s*N+clamp(q,0,N-1))*K+k],m=(L(i-3)+L(i+3)+L(i-7)+L(i+7))/4,m2=(P.TT[o+k-1]+P.TT[o+Math.min(K-1,k+1)])/2;ao=clamp(1-Math.max(0,t-m)*.040-Math.max(0,t-m2)*.10+Math.max(0,m-t)*.012,.50,1.14);ao*=lerp(.80,1.05,clamp(y/Math.max(40,H),0,1))}else if(k<P.TAL)ao=lerp(.98,.84,k/3);
     const sh=k<P.KR+3?light(cz+k1*(t-(k<=P.KR?1.2:0)),z,y+1):1;aS[v*3]=sh;aS[v*3+1]=y;aS[v*3+2]=S(k,P.KR+3,P.KR+7);
     // odbite światło: w cieniu ściana kanionu dostaje ciepły blask z naprzeciwka, lód błękit
     const b=1-sh;const e=b*(k<=P.KR?lerp(1,.45,clamp(y/H,0,1)):.4);ice?col.set([ao*(1-.34*e),ao*(1-.16*e),ao*(1-.02*e)],v*3):col.set([ao*(1-.10*e),ao*(1-.27*e),ao*(1-.32*e)],v*3)}
    if(i<z1)for(let k=0;k<K-1;k++){const o1=(i-a)*K+k,o2=o1+K;if(!s)idx.set([o1,o1+1,o2,o2,o1+1,o2+1],I);else idx.set([o1,o2,o1+1,o1+1,o2,o2+1],I);I+=6}
    if(!(i&3))yield}
   part('dolinaSciana',vn,(P1,N1,C1,S1)=>{P1.set(p);N1.set(n);C1.set(col);S1.set(aS)},new T.BufferAttribute(idx,1),c,mass);yield}
  /* dno */
  const M=20,FC=52,lim=new Float32Array(2*N);for(let s=0;s<2;s++)for(let i=0;i<N;i++)lim[s*N+i]=P.TT[(s*N+i)*K+2]+3;
  const F=new Float32Array(N*(M+1)*3),U=new Float32Array(N*(M+1)*2);
  for(let i=0;i<N;i++){const z=z0+i*4,cz=P.c(z);for(let j=0;j<=M;j++){const g=j/M*2-1,s=g>0?1:0,u=Math.sign(g)*Math.pow(Math.abs(g),1.15)*lim[s*N+i];P.dir(cz+u/P.cs(z),z,d);const f=P.floor(u,z,s,Math.min(i,N-2),i===N-1?1:0),r=land(P.b,d)+f,o=i*(M+1)+j;F[o*3]=d.dot(P.X)*r;F[o*3+1]=d.dot(P.n)*r-R0;F[o*3+2]=d.dot(P.Z)*r;U[o*2]=u;U[o*2+1]=r-P.B(z)}if(!(i&7))yield}
  for(let a=0;a<N-1;a+=FC){const z1=Math.min(N-1,a+FC+1),rows=z1-a+1,w=M+1,vn=rows*w,mid=(a+z1)>>1,c=V().fromArray(F,(mid*w+M/2)*3),idx=new Uint16Array((rows-1)*M*6),xf=new Float32Array(vn*4),p=new Float32Array(vn*3),n=new Float32Array(vn*3),col=new Float32Array(vn*3),aS=new Float32Array(vn*3);let I=0;
   for(let i=a;i<=z1;i++){const z=z0+i*4,cz=P.c(z),h=P.half(z);
    for(let j=0;j<w;j++){const v=(i-a)*w+j,o=i*w+j,u=U[o*2],y=U[o*2+1],s=u>0?1:0;p0.fromArray(F,o*3);p0.clone().sub(c).toArray(p,v*3);
     e1.fromArray(F,(i*w+Math.min(M,j+1))*3).sub(e2.fromArray(F,(i*w+Math.max(0,j-1))*3));nn.fromArray(F,(Math.min(N-1,i+1)*w+j)*3).sub(e2.fromArray(F,(Math.max(0,i-1)*w+j)*3)).cross(e1).normalize();if(nn.y<0)nn.negate();nn.toArray(n,v*3);
     const sh=light(cz+u/P.cs(z),z,y+1.2),b=1-sh,ao=lerp(1,.86,S(Math.abs(u)/lim[s*N+i],.7,1));aS[v*3]=sh;aS[v*3+1]=y;ice?col.set([ao*(1-.30*b),ao*(1-.15*b),ao*(1-.02*b)],v*3):col.set([ao*(1-.12*b),ao*(1-.27*b),ao*(1-.30*b)],v*3);
     const E=P.ends[s*N+i];xf.set([u,z,h,S(E,.10,.34)],v*4)}
    if(i<z1)for(let j=0;j<M;j++){const o1=(i-a)*w+j,o2=o1+w;idx.set([o1,o2,o1+1,o1+1,o2,o2+1],I);I+=6}
    if(!(i&3))yield}
   part('dolinaDno',vn,(P1,N1,C1,S1)=>{P1.set(p);N1.set(n);C1.set(col);S1.set(aS)},new T.BufferAttribute(idx,1),c,bed,xf);yield}
  /* łuki */
  for(const a of X.arches){const Nn=Math.ceil(a.len/3.2),M1=20,w=M1+1,vn=(Nn+1)*w,A=new Float32Array(vn*3),Y=new Float32Array(vn),p=V();
   for(let i=0;i<=Nn;i++){for(let j=0;j<=M1;j++){a.surf(i/Nn,j%M1/M1*tau,p);at(p.x,p.z,p.y,q);q.toArray(A,(i*w+j)*3);Y[i*w+j]=p.y}if(!(i&7))yield}
   const c=at(P.c(a.z),a.z,0,V()),idx=new Uint16Array(Nn*M1*6);let I=0;for(let i=0;i<Nn;i++)for(let j=0;j<M1;j++){const o1=i*w+j;idx.set([o1,o1+1,o1+w,o1+w,o1+1,o1+w+1],I);I+=6}
   const m=part('dolinaLuk',vn,(p,n,col,s)=>{for(let v=0;v<vn;v++){p[v*3]=A[v*3]-c.x;p[v*3+1]=A[v*3+1]-c.y;p[v*3+2]=A[v*3+2]-c.z;s[v*3+1]=Y[v]}},new T.BufferAttribute(idx,1),c,mass),g=m.geometry;g.computeVertexNormals();
   const n=g.attributes.normal,col=g.attributes.color,sA=g.attributes.aS;
   {const mid=((Nn>>1)*w+M1/4);if(n.getY(mid)<0){for(let i=0;i<idx.length;i+=3){const h=idx[i];idx[i]=idx[i+1];idx[i+1]=h}for(let i=0;i<n.array.length;i++)n.array[i]*=-1}}
   for(let i=0;i<=Nn;i++){const k0=i*w,k1=k0+M1;e1.set(n.getX(k0)+n.getX(k1),n.getY(k0)+n.getY(k1),n.getZ(k0)+n.getZ(k1)).normalize();n.setXYZ(k0,e1.x,e1.y,e1.z);n.setXYZ(k1,e1.x,e1.y,e1.z)}
   for(let v=0;v<vn;v++){const f=.86+.2*n.getY(v)*(n.getY(v)<0?1:.6);col.setXYZ(v,f*(ice?1:1.04),f,f*(ice?1.03:.97));sA.setX(v,light(A[v*3],A[v*3+2],Y[v]+2)*S(n.getX(v)*sun.x+n.getY(v)*sun.y+n.getZ(v)*sun.z,-.2,.15));if(!(v&127))yield}
   col.needsUpdate=sA.needsUpdate=n.needsUpdate=true}  // z bliska siatka jest już narysowana w trakcie budowy
  /* egzemplarze */
  const o3=new T.Object3D(),up=V(),qa=new T.Quaternion(),qb=new T.Quaternion(),eu=new T.Euler(),flora=new Map();
  for(const [k,list] of Object.entries(X.inst)){
   const big=/^(spire|rock)/.test(k),g=k.startsWith('spire')?spire(+k[5]+1,ice):k.startsWith('rock')?rock(+k[4]+1,ice):GEO[k]();if(!g.attributes.normal)g.computeVertexNormals();
   const far=FAR[k];let mat=mass;if(!big){mat=flora.get(far);if(!mat){flora.set(far,mat=floraMat(P,hero,origin,far));mats.push(mat)}}
   const m=new T.InstancedMesh(g,mat,list.length),s=new Float32Array(list.length*3);
   list.forEach(([x,y,z,sc,yaw,rx,rz,fy],i)=>{at(x,z,y,o3.position);up.copy(o3.position);up.y+=R0;qa.setFromUnitVectors(V(0,1,0),up.normalize());o3.quaternion.copy(qa.multiply(qb.setFromEuler(eu.set(rx,yaw,rz,'YXZ'))));o3.scale.set(sc,sc*(k==='icicle'||k.startsWith('rock')?fy:1),sc);if(k.startsWith('spire'))o3.scale.set(sc*fy,sc,sc*fy);o3.updateMatrix();m.setMatrixAt(i,o3.matrix);s[i*3]=light(x,z,y+(big?sc*.55:1.5));s[i*3+1]=y;s[i*3+2]=k.startsWith('rock')&&ice?.55:0});
   // aS jest tu na egzemplarz: słońce i wysokość podstawy
   g.setAttribute('aS',new T.InstancedBufferAttribute(s,3));m.name='dolina-'+k;m.computeBoundingSphere();m.matrixAutoUpdate=false;geos.push(g);grp.add(m);yield}
 }
 return {grp,it:build(),origin,light,mats,at,lut,place(){grp.position.copy(P.b.ctr).addScaledVector(P.n,R0);origin.value.copy(grp.position)},
  dispose(){grp.removeFromParent();for(const o of grp.children)o.dispose?.();for(const g of geos)g.dispose();lut.dispose();setTimeout(()=>{for(const m of mats)m.dispose()},0)}}
}
