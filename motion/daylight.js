import {weatherCycle,mokro,klimat} from './weather-cycle.js';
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
uniform mat4 invP,toWorld,toSun,toSun2;uniform sampler2D shadowTex2;
uniform vec3 sun,axis,air;
uniform float time,day,dusk,fade,density,aoN,moon,snow;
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
// druga mapa cieni (Ultra): 480 j. wokół bohatera, dla promienia mgły jedna próbka, dla gruntu pięć
#if CASC>0
#define SPAN 540.
float shadowFar(vec3 q){vec2 a=abs(q.xy-.5);return mix(step(q.z,texture2D(shadowTex2,q.xy).x),1.,smoothstep(.43,.5,max(a.x,a.y)));}
#else
#define SPAN 295.
#endif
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
 vec3 v=positionAt(uv0);float len=min(length(v),SPAN);
 vec3 ray=mat3(toWorld)*normalize(v);
 float jitter=hash(gl_FragCoord.xy),flux=0.;
 vec3 start=(toSun*vec4(0.,0.,0.,1.)).xyz,delta=mat3(toSun)*ray*len;
#if CASC>0
 vec3 start2=(toSun2*vec4(0.,0.,0.,1.)).xyz,delta2=mat3(toSun2)*ray*len;
#endif
 for(int i=0;i<RAYS;i++){
  float t=(float(i)+jitter)/float(RAYS);
  vec3 p=ray*(len*t);
  float veil=exp(-max(0.,dot(p,axis))*.018);
  float lit=shadow(start+delta*t);
#if CASC>0
  if(lit>.5)lit*=shadowFar(start2+delta2*t);
#endif
  flux+=lit*veil;
 }
 gl_FragColor=vec4(flux/float(RAYS)*(1.-exp(-len*.008)),len/SPAN,0.,1.);
}`;
const resolve=common+`
uniform sampler2D sceneTex,volume;
uniform vec3 lamps[8],sky,dark;uniform float lit,haze,gain;uniform sampler2D grit;uniform vec4 cloudU,cloudV;uniform float ms,leaf,soft;
// pogoda: wx = mokro, chmury, deszcz, błysk; wc = barwa i siła pokrywy (śnieg, pył); motion/weather-cycle.js
uniform vec4 wx,wc,seaC,hero,lotnik;uniform float zimny;uniform vec2 mist;uniform vec3 mistC;
float dropRing(vec2 p,float s){vec2 i=floor(p),f=fract(p)-.5;float h=hash(i*7.+s),t=fract(time*(1.1+.5*h)+h*9.),d=length(f+.28*vec2(h-.5,fract(h*17.)-.5));return sin((d-t*.46)*44.)*smoothstep(.09,0.,abs(d-t*.46))*(1.-t);}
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
 vec3 result=c,c0=c;
 // postać gracza (hero = punkt gruntu pod stopami, siła): w śniegu i mgle musi odcinać się od tła i stać na ziemi, a nie wisieć w bieli
 float body=0.,spot=0.;
 if(hero.w>0.&&len<160.){vec3 h=mat3(toWorld)*v-hero.xyz;float hy=dot(h,axis),hr=length(h-axis*hy);
  body=hero.w*(1.-smoothstep(3.,4.4,hr))*smoothstep(-.05,.45,hy)*(1.-smoothstep(8.8,9.8,hy));spot=hero.w*exp(-hr*hr/5.5)*(1.-smoothstep(.25,1.1,abs(hy)));}
 // w powietrzu (świat zimny) maska jest kulą wokół ciała: blask słońca we mgle leży za bohaterem, a nie na nim
 float air1=0.;if(lotnik.w>0.&&len<160.){air1=lotnik.w*(1.-smoothstep(6.5,9.,length(mat3(toWorld)*v-lotnik.xyz)));body=max(body,air1);}
 if(len<850.){
  vec3 n=normalize(cross(slope(v,vec2(pixel.x,0.)),slope(v,vec2(0.,pixel.y))));
  vec3 w=mat3(toWorld)*v,N=mat3(toWorld)*n;
  float occlusion=1.,upN=dot(N,axis),pud=0.;vec2 gp=vec2(dot(w,cloudU.xyz)+cloudU.w,dot(w,cloudV.xyz)+cloudV.w);
  float al=texture2D(sceneTex,uv0).a,still=1.-smoothstep(.2,.4,al)*(1.-smoothstep(.6,.8,al));
  bool tafla=seaC.w>0.&&length(w+seaC.xyz)<seaC.w; // dno pod wodą: bez śniegu, pyłu i kałuż, inaczej bielała cała tafla
  if(wc.a>0.&&!tafla){float g=texture2D(grit,gp/31.).b*.6+texture2D(grit,gp/7.).b*.4;c=mix(c,wc.rgb*(.86+.28*g)*mix(.55,1.,day),smoothstep(.98-wc.a*.75,1.20-wc.a*.62,upN*(.62+.55*g))*.92*still);}
  if(wx.x>0.&&!tafla){
   // mokry grunt ciemnieje i nasyca się, w zagłębieniach stoją kałuże
   float g=texture2D(grit,gp/47.).b*.62+texture2D(grit,gp/15.+.4).b*.38;pud=smoothstep(.70-.26*wx.x,.76-.26*wx.x,g)*smoothstep(.93,.985,upN)*wx.x*still;
   float soak=wx.x*(.45+.55*clamp(upN,0.,1.)),l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,max(vec3(0.),mix(vec3(l),c,1.18))*mix(.64,.42,pud),soak);
  }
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
#if CONT>0
  // szerokie AO: zagłębienia wielkości krzewu i głazu (do ok. 26 j.), osobno od drobnych szczelin
  float wide=0.,rw=clamp(15./-v.z,.014,.17);vec2 dw=vec2(.924,.383);
  for(int i=0;i<14;i++){vec2 uv=uv0+dw*vec2(pixel.x/pixel.y,1.)*rw*(.12+.063*float(i));vec3 d=positionAt(uv)-v;float l=length(d);wide+=max(0.,dot(n,d)/max(.001,l)-.14)*(1.-smoothstep(7.,27.,l));dw=mat2(-.73737,.67549,-.67549,-.73737)*dw;}
  float open=clamp(1.-wide*.125,.55,1.);
#else
  float open=1.;
#endif
  occlusion=mix(1.,clamp(1.-ao*2.16/aoN,.41,1.)*open,kL.x);
#endif
  occlusion*=1.-.68*spot;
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
#if CASC>0
  // za krawędzią bliskiej mapy cień przejmuje daleka: drzewa i skały w głębi polany nie stoją już bez cienia
  {vec2 qa=abs(p.xy-.5);float edge=smoothstep(.38,.47,max(qa.x,qa.y));
   if(edge>0.){vec3 p2=(toSun2*vec4(w+N*1.1+sun*.9,1.)).xyz;float vf=shadowFar(p2)*.28;for(int i=0;i<4;i++)vf+=shadowFar(p2+vec3(float(i%2)*2.-1.,float(i/2)*2.-1.,0.)*vec3(.00042,.00042,0.))*.18;vis*=mix(1.,vf,edge);}}
#endif
#if CONT>0
  // cień kontaktowy: krótki marsz po głębi ekranu w stronę słońca domyka szczelinę, której mapa cieni nie łapie (źdźbła, stopy, kamyki)
  if(len<240.&&vis>.05){vec3 sv=sun*mat3(toWorld);float reach=.55+len*.016,j=hash(gl_FragCoord.xy+17.),hit=0.;
   for(int i=0;i<10;i++){vec3 q=v+n*(.03+len*.0009)+sv*reach*(float(i)+j+.15)/10.;if(q.z>-.3)break;vec2 uv=.5+.5*vec2(q.x/(-q.z*invP[0][0]),q.y/(-q.z*invP[1][1]));if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)break;float dz=positionAt(uv).z-q.z;if(dz>.02+len*.0006&&dz<.35+reach*.6){hit=1.-float(i)*.055;break;}}
   vis*=1.-.72*hit*(1.-smoothstep(150.,240.,len))*step(0.,dot(N,sun));}
#endif
  vis=mix(1.,vis,kL.y);
#endif
  // ZIELONA2: miękkie cienie chmur płynące po gruncie (stałe w świecie: rzut na dwie osie planety)
  vec2 cu=vec2(dot(w,cloudU.xyz)+cloudU.w,dot(w,cloudV.xyz)+cloudV.w)/1900.+time*vec2(.0021,.0008);
  float cloud=smoothstep(.50,.60,texture2D(grit,cu,2.).b*.62+texture2D(grit,cu*2.7+.31,1.).b*.38);
  vis*=1.-.5*cloud*(1.-dusk*.6);
  vis*=1.-.86*wx.y;
  float incidence=max(dot(N,sun),0.);
  vec3 tint=mix(vec3(1.,.98,.93),vec3(1.48,.61,.27),dusk);
  // AO gasi światło nieba i odbite, nie promień słońca (kAo=0: dawne mnożenie całości)
  vec3 sky1=mix(sky,vec3(dot(sky,vec3(.333)))*vec3(1.10,1.16,1.22),wx.y*.75)+wx.w*vec3(1.1,1.25,1.6);vec3 irradiance=sky1*occlusion+tint*(.16*occlusion+.81*incidence*mix(occlusion,1.,kAo))*vis;
  result=c*mix(dark*(1.+moon*(1.-smoothstep(.06,.34,dot(c,vec3(.3,.5,.2)))))*(1.+.75*min(1.,haze*4.))*occlusion+wx.w*vec3(1.6,1.8,2.3),irradiance*gain,day);
  // przeświecanie (motion/relief.js thin): liść oddaje żółtozielone słońce padające od tyłu, śnieg i lód rozpraszają światło w głąb cienia
  float tr=leaf*clamp(-texture2D(sceneTex,uv0).a,0.,1.);
  if(tr>.02){
   float hiC=max(c.r,max(c.g,c.b)),cold=1.-smoothstep(.16,.34,(hiC-min(c.r,min(c.g,c.b)))/max(hiC,.001)),nl=dot(N,sun);
   float back=max(0.,-nl)*.8+.55*pow(max(0.,dot(ray,sun)),5.);
   vec3 green=c*vec3(1.30,1.20,.55)*tint*back*vis;
   vec3 ice=c*vec3(.62,.86,1.20)*((max(0.,(nl+.45)/1.45)-incidence)*.62*vis+.10*occlusion+.35*back*vis);
   result+=tr*day*mix(green,ice,cold);
  }
  // śnieg w słońcu zostaje pod progiem poświaty (0,82): duża biała połać świeciła jak lampa i zalewała bielą bohatera; miecz, pierścień i latarnie (barwa > 1) bez zmian
  if(snow>0.){
   float Lr=dot(result,vec3(.2126,.7152,.0722)),hc=max(c.r,max(c.g,c.b));
   if(Lr>.64)result*=mix(1.,(.64+.15*(1.-exp((.64-Lr)/.42)))/Lr,snow*smoothstep(.35,.6,min(c.r,min(c.g,c.b)))*(1.-smoothstep(1.02,1.2,hc)));
  }
  // ciemniejszy skraj sylwetki na jasnym tle: biały hełm i złoto nie zlewają się ze śniegiem i mgłą
  // biały hełm w pełnym słońcu przestaje świecić jak lampa (ten sam limit co śnieg); złoto, klinga i pierścień (barwa > 1) bez zmian
  if(body>.2){float Lh=dot(result,vec3(.2126,.7152,.0722)),hc=max(c.r,max(c.g,c.b));if(Lh>.6)result*=mix(1.,(.6+.17*(1.-exp((.6-Lh)/.42)))/Lh,body*smoothstep(.4,.65,min(c.r,min(c.g,c.b)))*(1.-smoothstep(1.02,1.2,hc)));}
  if(body>.05&&snow+wx.y>0.){
   float rim=0.;for(int i=0;i<8;i++){float a=float(i)*.7854;rim+=step(positionAt(uv0+pixel*vec2(cos(a),sin(a))*(i%2==0?1.6:3.4)).z,v.z-2.6);}
   result*=1.-body*min(1.,snow+wx.y*.6)*day*max(.62*pow(1.-max(0.,-dot(N,ray)),2.2),.66*smoothstep(0.,3.5,rim));}
  if(wx.x>0.&&!tafla){
   // odbicie w wodzie: niebo z barwy powietrza, otoczenie z ekranu (tylko kałuże), blask słońca; deszcz marszczy taflę
   vec3 M=normalize(mix(N,axis,pud));
   if(wx.z>0.&&len<95.){float q=(dropRing(gp*.9,1.)+dropRing(gp*1.7+3.1,5.))*wx.z*(1.-smoothstep(35.,95.,len));M=normalize(M+(cloudU.xyz+cloudV.xyz)*q*.10*max(pud,.25));}
   vec3 R=reflect(ray,M);float nv=max(0.,-dot(M,ray)),F0=.035+.965*pow(1.-nv,mix(5.,3.4,pud)),up1=clamp(dot(R,axis)*1.5,0.,1.);
   vec3 mirror=mix(air*1.05,mix(sky*1.25,air*.8,wx.y),up1)*mix(.22,1.,day)+wx.w*.6;
#if WSSR>0
   if(pud>.05&&len<240.){vec3 rv=R*mat3(toWorld),q=v;float st=.5;
    for(int i=0;i<WSSR;i++){q+=rv*st;if(q.z>-.3)break;vec2 uv=.5+.5*vec2(q.x/(-q.z*invP[0][0]),q.y/(-q.z*invP[1][1]));if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)break;
     float dz=positionAt(uv).z-q.z;if(dz>0.&&dz<st*1.4+.5){vec2 e=smoothstep(vec2(0.),vec2(.09),min(uv,1.-uv));mirror=mix(mirror,clean(sceneTex,uv,pixel)*mix(dark*.9,sky1+.45*vis*tint,day),e.x*e.y*(1.-float(i)/float(WSSR)*.5));break;}st*=1.34;}}
#endif
   // rozprysk kropli na każdej mokrej powierzchni zwróconej w górę: krótki błysk w losowym polu siatki
   if(wx.z>0.&&len<70.&&upN>.6){vec2 sp=gp*1.3,si=floor(sp),sf=fract(sp)-.5;float sh=hash(si*3.7+2.),sc=time*(2.6+sh)+sh*17.,st=fract(sc),so=hash(si+floor(sc)*1.7);
    result+=mix(air,vec3(1.),.4)*mix(.18,1.,day)*wx.z*still*step(.45,so)*smoothstep(.10+.22*st,.0,length(sf-.5*vec2(so-.72,fract(so*31.)-.5)))*(1.-st)*(1.-st)*.42*(1.-smoothstep(35.,70.,len));}
   float shine=wx.x*mix(.30*clamp(upN*.7+.3,0.,1.),1.,pud);
   result=mix(result,mirror,min(1.,F0*shine))+tint*pow(max(0.,dot(R,sun)),mix(38.,420.,pud))*vis*day*shine*mix(.16,1.5,pud);
  }
  if(lit>0.){
   for(int i=0;i<8;i++){
    vec3 d=lamps[i]-w;
    float l=length(d),a=max(0.,dot(N,d/max(.01,l)));
    result+=lit*vec3(1.,.40,.085)*(.25+a)*pow(max(0.,1.-l/21.),2.)*(.46+2.6*c);
   }
  }
  // przejście w daleki plan (gałąź niżej) stopniowo: z lotu nie widać już kręgu o promieniu 850 j. z inną barwą światła ani krawędzi osadu i mokrego gruntu (c0 = barwa sprzed pogody)
  if(haze>0.)result=mix(result,c0*mix(vec3(1.),mix(vec3(.79,.91,1.08),vec3(1.12,1.08,1.),day),min(1.,haze*4.)),smoothstep(560.,850.,len));
  float fog=(1.-exp(-density*max(0.,len-16.)*.00126))*(1.-smoothstep(530.,850.,len));
  result=mix(result,air,(haze>0.?max(fog,haze*(1.-exp(-max(0.,len-60.)*.00062))):fog)*kL.w);
 }else if(haze>0.&&len<9000.){
  // perspektywa powietrzna aż po grzbiety (bez niej za 850 j. las wracał do pełnego kontrastu); statki i ciała dalej niż 9000 j. bez zmian
  result=mix(c*mix(vec3(1.),mix(vec3(.79,.91,1.08),vec3(1.12,1.08,1.),day),min(1.,haze*4.)),air,haze*(1.-exp(-(len-60.)*.00062))*(1.-smoothstep(6500.,9000.,len))*kL.w);
 }
 // pułap chmur na niebie: dwie warstwy szumu płynące z wiatrem, gęstsze ku horyzontowi
 if(wx.y>.01&&len>2500.){
  float e=dot(ray,axis);vec2 q=vec2(dot(ray,cloudU.xyz),dot(ray,cloudV.xyz))/(max(e,0.)+.17);
  float k=texture2D(grit,q*.052+time*vec2(.0011,.0006)).b*.58+texture2D(grit,q*.15+time*vec2(.0023,-.0004)+.3).b*.42;
  float a=smoothstep(.74-.72*wx.y,1.02-.70*wx.y,k)*smoothstep(-.09,.06,e)*smoothstep(2500.,9000.,len)*(.35+.65*wx.y);
  vec3 body=mix(air*1.12,air*.52,smoothstep(.35,.85,k)*wx.y)+vec3(1.,.55,.28)*.22*dusk*(1.-wx.y)+wx.w*vec3(.75,.85,1.15)*(.35+1.3*smoothstep(.45,.8,k));
  result=mix(result,body,a);
 }
 // mgła przyziemna: gęstość maleje z wysokością (całka wzdłuż promienia), płaty płyną z wiatrem
 if(mist.x>.004){
  float e=dot(ray,axis),L=min(len,2600.)*(1.-max(.72*body,.55*spot)),k=e/24.,x=clamp(L*k,-9.,60.),od=exp(-max(0.,mist.y)/24.)*(abs(x)<.002?L:(1.-exp(-x))/k);
  vec3 w=ray*min(L,170.);vec2 g=vec2(dot(w,cloudU.xyz)+cloudU.w,dot(w,cloudV.xyz)+cloudV.w)/210.+time*vec2(.010,.004);
  float puff=.45+1.1*(texture2D(grit,g,1.).b*.65+texture2D(grit,g*2.3+.2,1.).b*.35);
  result=mix(result,mistC+wx.w*.3,min(.92,mist.x*1.1)*(1.-exp(-od*mist.x*.0085*puff/min(.92,mist.x*1.1))));
 }
 float sum=0.,wt=0.;
#if MARCH==0
 sum=.6*(1.-exp(-min(len,SPAN)*.008));wt=1.; // bez całkowania smug: średnia jasność mgły
#else
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 f=texture2D(volume,uv0+vec2(float(i),float(j))*pixel*1.35).rg;
  float k=1./(.016+abs(f.g-min(len/SPAN,1.)));sum+=k*f.r;wt+=k;
 }
#endif
 float phase=pow(max(0.,dot(ray,sun)),6.);
 result+=mix(vec3(1.,.89,.61),vec3(1.,.41,.12),dusk)*day*density*(.019+mix(.56,.22,min(1.,haze*4.))*phase+.047*dusk)*(1.-.9*wx.y)*(1.-.85*air1)*sum/wt*kL.z;
 // zimne światy: białe niebo i mgła zostają pod progiem poświaty (0,82), bo szeroka poświata nieba wybielała bohatera lecącego pod słońce; tarcza słońca, klinga, pierścień i latarnie świecą jak dotąd
 if(zimny>0.){float Lz=dot(result,vec3(.2126,.7152,.0722)),hc=max(c0.r,max(c0.g,c0.b));if(Lz>.66)result*=mix(1.,(.66+.14*(1.-exp((.66-Lz)/.4)))/Lz,zimny*day*(1.-(len>2500.?smoothstep(1.9,3.2,hc):smoothstep(1.05,1.6,hc))));}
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
 const dust=motes(G),wea=F.weather=weatherCycle(G,F),COVER={2:[.37,.155,.058],3:[.60,.655,.70],5:[.155,.138,.132]};
 const ibl=skylight(G);
 const base=composer.passes[index],color=target(1,true),map=target(SHADOW[gfx.shadows]||4,true),map2=target(gfx.fine>1?2048:4,true),vol=target(1,false);
 const ortho=new T.OrthographicCamera(-191,191,191,-191,1,950);
 ortho.layers.set(27);const ortho2=new T.OrthographicCamera(-480,480,480,-480,1,2600);ortho2.layers.set(27); // daleka mapa cieni (Ultra)
 const V=()=>new T.Vector3(),cam=V(),M=new T.Matrix4(),bias=new T.Matrix4().makeScale(.5,.5,.5).setPosition(.5,.5,.5);
 const u={};for(const [k,value] of Object.entries({depthTex:color.depthTexture,shadowTex:map.depthTexture,shadowTex2:map2.depthTexture,toSun2:new T.Matrix4(),sceneTex:color.texture,volume:vol.texture,
 invP:camera.projectionMatrixInverse,toWorld:camera.matrixWorld,toSun:new T.Matrix4(),sun:V(),axis:V(),air:new T.Color(),pixel:new T.Vector2(),lamps:Array.from({length:8},V),lit:0,day:0,dusk:0,fade:0,density:1,time:0,haze:0,aoN:12,kAo:1,sky:V(),dark:V(),gain:1,moon:0,snow:0,kL:new T.Vector4(1,1,1,1),ms:0,leaf:1,soft:0,wx:new T.Vector4(),wc:new T.Vector4(),mist:new T.Vector2(),mistC:new T.Color(),seaC:new T.Vector4(),hero:new T.Vector4(),lotnik:new T.Vector4(),zimny:0,grit:mineral(),cloudU:new T.Vector4(),cloudV:new T.Vector4()}))u[k]={value};
 // jakość z ustawień grafiki: stałe kompilowane w shaderze; wyłączone przebiegi nie są rysowane
 // gfx.light: siła składników dla laboratorium (0 = składnik nie jest liczony), `twin` = druga połowa podziału ekranu w tej samej klatce gry
 const K=gfx.light={ao:1,shadows:1,rays:1,fog:1,aoSky:1,story:1,leaf:1,air:1,soft:1,twin:false,u,color,relight(){if(active?.story)dust.swarm.visible=!!K.air&&active.zone.root.visible;u.kAo.value=K.aoSky;u.kL.value.set(K.ao,K.shadows,K.rays,K.fog);if(tune())march.material.needsUpdate=finish.material.needsUpdate=true}};
 const defines={},march1=()=>gfx.atmo>0&&gfx.shadows>0&&K.rays>0&&K.shadows>0;
 const tune=()=>{const d={SMAP:K.shadows>0?SHADOW[gfx.shadows]:0,RAYS:RAYS[gfx.atmo]||1,WSSR:[0,0,12,18][gfx.atmo]||0,AON:K.ao>0?AO[gfx.ao]:0,MARCH:march1()?1:0,CONT:K.shadows>0&&gfx.shadows>0&&gfx.fine>0?1:0,CASC:K.shadows>0&&gfx.shadows>0&&gfx.fine>1?1:0};const diff=Object.keys(d).some(k=>d[k]!==defines[k]);Object.assign(defines,d);return diff};tune();gfx.day=()=>({...defines,map:map.width});
 function quad(fragmentShader){return new FullScreenQuad(new T.ShaderMaterial({vertexShader,fragmentShader,defines,uniforms:u,depthWrite:false,depthTest:false}))}
 const march=quad(shafts),finish=quad(resolve),copy=quad(common+'uniform sampler2D sceneTex;void main(){gl_FragColor=vec4(clean(sceneTex,uv0,pixel),1.);}');
 // wygładzanie krawędzi (MSAA) tylko na buforze sceny: przebiegi ekranowe composera zostają bez próbek, więc nie płacą za nie
 K.msaa=n=>{if(color.samples!==n){color.samples=n;color.dispose()}u.ms.value=+(n>0)};K.msaa(MSAA[gfx.msaa]);
 gfx.on(()=>{K.msaa(MSAA[gfx.msaa]);if(!tune())return;march.material.needsUpdate=finish.material.needsUpdate=true;const s=SHADOW[gfx.shadows]||4;if(map.width!==s)map.setSize(s,s);const s2=gfx.fine>1?2048:4;if(map2.width!==s2)map2.setSize(s2,s2);mapAt.setScalar(1e9);far2.at.setScalar(1e9)});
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
 let active=null,tick=0,due=false;const far2={at:V().setScalar(1e9),sun:V(),n:0},M1=V(),mapAt=V().setScalar(1e9),mapSun=V(),rel=[0,0,0],ctr=[0,0,0];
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
  {const h=u.hero.value,A=u.axis.value,r=F.landed&&F.heightAt&&!F.swim?F.heightAt(F.landed,M1.copy(H.pos).sub(F.landed.ctr).normalize()):0,up=r?H.pos.distanceTo(F.landed.ctr)-r:9;h.w=r?Math.max(0,1-Math.max(0,up-2.4)/5):0;if(h.w){M1.multiplyScalar(r).add(F.landed.ctr).sub(cam);h.x=M1.x;h.y=M1.y;h.z=M1.z}
   u.zimny.value=active.eco===3?1:0;const l=u.lotnik.value;l.w=active.eco===3&&!F.swim?1-h.w:0;if(l.w){M1.copy(H.pos).sub(cam);l.x=M1.x;l.y=M1.y;l.z=M1.z}}
  // daleka mapa: co ósmą klatkę, w tej, w której bliska odpoczywa; po skoku bohatera od razu
  const wantFar=!K.twin&&defines.CASC>0&&(++far2.n>=8&&!(active.wild&&stale)||far2.at.distanceTo(H.pos)>90||far2.sun.dot(sun)<.9998);
  if(wantFar){far2.n=0;far2.at.copy(H.pos);far2.sun.copy(sun);ortho2.position.copy(H.pos).addScaledVector(sun,1300);ortho2.up.copy(active.east);ortho2.lookAt(H.pos);ortho2.updateMatrixWorld()}
  if(defines.CASC>0)u.toSun2.value.copy(bias).multiply(ortho2.projectionMatrix).multiply(ortho2.matrixWorldInverse).multiply(M.makeTranslation(cam.x,cam.y,cam.z));
  const root=active.zone.root,extra=active.extra?.(),more=active.more?.();u.seaC.value.set(cam.x-active.ctr.x,cam.y-active.ctr.y,cam.z-active.ctr.z,active.sea);
  {const C=active.ctr,A=u.axis.value,k=Math.abs(A.x)>Math.abs(A.y)?(Math.abs(A.x)>Math.abs(A.z)?0:2):Math.abs(A.y)>Math.abs(A.z)?1:2; // osie rzutu cieni chmur: dwie niedominujące
   cam.toArray(rel);C.toArray(ctr);for(const [q,ax] of [[u.cloudU.value,(k+1)%3],[u.cloudV.value,(k+2)%3]]){q.set(0,0,0,rel[ax]-ctr[ax]);q.setComponent(ax,1)}}
  // mapa cieni obejmuje 191 j. wokół bohatera: partie stojące zawsze dalej (sylwetki, dalekie drzewa, piarg, kępy) nic do niej nie wnoszą
  // tak samo pojedyncze siatki (stada w locie, zwierzęta) dalej niż krawędź mapy
  const wild=active.wild,out=x=>{const e=x.matrixWorld.elements;return !x.isInstancedMesh&&(e[12]-H.pos.x)**2+(e[13]-H.pos.y)**2+(e[14]-H.pos.z)**2>(x.frustumCulled?320:460)**2||!x.isInstancedMesh&&x.frustumCulled&&(e[12]-H.pos.x)*u.axis.value.x+(e[13]-H.pos.y)*u.axis.value.y+(e[14]-H.pos.z)*u.axis.value.z>45};
  function tag(x){if(!active.far.test(x.name)&&!(wild&&out(x))&&x.isMesh&&!x.material?.transparent&&!x.userData.smallGrass&&!x.userData.glow&&!x.layers.isEnabled(27)){x.layers.enable(27);flags.add(x)}}
  function tagFar(x){if(!active.far.test(x.name)&&x.isMesh&&!x.isSkinnedMesh&&!x.material?.transparent&&!x.userData.smallGrass&&!x.userData.glow&&!x.layers.isEnabled(27)){x.layers.enable(27);flags.add(x)}}
  const shade=gfx.shadows>0&&K.shadows>0;if(shade&&stale){root.traverseVisible(tag);extra?.traverseVisible(tag);more?.traverseVisible(tag);G.heroRoot.traverseVisible(tag)}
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
    if(lean)scene.children=[root,extra,more,G.heroRoot,...lit].filter(x=>x?.parent===scene);renderer.setRenderTarget(map);renderer.clear();renderer.render(scene,ortho)}
   if(shade&&wantFar){for(const x of flags)x.layers.disable(27);flags.clear();root.traverseVisible(tagFar);extra?.traverseVisible(tagFar);more?.traverseVisible(tagFar);const lit=kids.filter(x=>x.isLight);for(const x of lit)x.layers.enable(27);
    if(lean)scene.children=[root,extra,more,...lit].filter(x=>x?.parent===scene);renderer.setRenderTarget(map2);renderer.clear();renderer.render(scene,ortho2)}
  }finally{scene.children=kids;for(const x of flags)x.layers.disable(27);flags.clear()}
  try{base.render(renderer,write,color,dt,mask)}finally{scene.matrixWorldAutoUpdate=auto}
  if(march1()){renderer.setRenderTarget(vol);march.render(renderer)}renderer.setRenderTarget(read);finish.render(renderer);
 }};
 for(const t of [composer.renderTarget1,composer.renderTarget2]){t.depthTexture=new T.DepthTexture(t.width,t.height,T.UnsignedIntType);t.dispose()} // ta sama głębia co dotąd, ale czytelna w ostatnim przebiegu
 composer.passes[index]=pass;
 return (b,zone,n,alt)=>{
  const W=wea.update(b?.eco&&alt<=1120&&zone?b:null,alt),wk=wea.k;
  RL.sun.value.copy(b?.sun||G.sunDir);if(n&&b)RL.up.value.copy(n);
  if(!b?.eco||alt>1120||!zone){
   if(active)light(save);
   dust(null);active=null;return
  }
  const fade=1-T.MathUtils.smoothstep(alt,510,1120),e=n.dot(b.sun),day=T.MathUtils.smoothstep(e,-.17,.23),dusk=1-T.MathUtils.smoothstep(Math.abs(e),.02,.37);
  dust(b.story&&!K.air?null:b,zone,day);active={name:b.n,eco:b.eco,zone,fade,east:b.sites[0].north,ctr:b.ctr,extra:b.extra,more:b.more,wild:!!b.wild,story:!!b.story,sea:b.seaR??(b.sea===undefined?0:b.R*(1+b.sea)-.15),far:/^(skyline|scree|treeFar|tuft)/};u.aoN.value=b.wild?Math.round(AO[gfx.ao]*.6):AO[gfx.ao];u.haze.value=b.haze??(b.wild?.72:0);u.sky.value.set(...(b.sky||[.39,.49,.64]));u.dark.value.set(...(b.night||[.79,.91,1.08]));u.snow.value=+(b.eco===3);u.moon.value=b.story?0:b.wild||b.eco===1?.95:0; /* poświata nieba w nocy: pod koronami ciemne barwy nie wpadają w czerń, jasne (latarnie, chorągwie) bez zmian */u.gain.value=b.gain??(b.wild?1.14:1);
  u.axis.value.copy(n);u.sun.value.copy(b.sun);u.time.value=S.t;
  u.day.value=day;u.dusk.value=dusk;u.density.value=b.dens??(b.wild?.66:[0,1.03,.82,.96][b.eco]);
  u.air.value.setHex(b.horizon).multiplyScalar(.68).lerp(temp.setHex(0xff9061),dusk*.68).lerp(temp.setHex(0x162544),1-day);
  // pogoda: przygaszone, chłodniejsze powietrze, gęstsza mgła, mokro albo pokrywa
  if(wk){const a=u.air.value,l=a.r*.3+a.g*.5+a.b*.2;if(b.eco===2)a.lerp((b.n==='SARGA'?temp.setRGB(.34,.235,.205):temp.setRGB(.60,.31,.125)).multiplyScalar(.25+.75*day),.75*W.cloud);else{a.lerp(temp.setRGB(l*.80,l*.87,l*.95),.72*W.cloud);
    // gruba warstwa chmur zabiera też światło nieba: w ulewie i burzy ciemnieje powietrze, mgła i grunt, nie tylko promień słońca
    const g=mokro(b)?day*Math.min(1,.45*W.precip*W.cloud+.55*W.storm):0;a.multiplyScalar(1-.42*g);u.sky.value.multiplyScalar(1-.30*g)}
   u.density.value*=1+1.9*W.fog;u.haze.value=Math.min(.88,u.haze.value+(.8-.5*u.haze.value)*W.fog*.75);u.wx.value.set(W.wet,W.cloud*(b.eco===2?.8:1),mokro(b)?W.precip:0,W.flash);const c=mokro(b)?null:COVER[klimat(b)];u.wc.value.set(...(c||[0,0,0]),c?W.cover:0);u.mist.value.set(mokro(b)?W.fog:W.fog*.8,alt);
   {const m=u.mistC.value.copy(u.air.value),q=(m.r*.3+m.g*.55+m.b*.15)*1.04;if(b.eco===2)m.multiply(b.n==='SARGA'?temp.setRGB(1.02,.90,.86):temp.setRGB(1.06,.88,.70));else m.lerp(temp.setRGB(q*.98,q,q*1.02),.45);m.multiplyScalar(1+.16*day);
   // świt i zmierzch: mgła przyziemna łapie niskie słońce
   if(b.eco!==2)m.lerp(temp.setRGB(1.18,.76,.42).multiplyScalar(q*1.3),.7*u.dusk.value)}}
  else{u.wx.value.setScalar(0);u.wc.value.setScalar(0);u.mist.value.set(0,0)}
  lights.forEach((l,i)=>{
   const [p,c,a]=save[i];l.color.copy(c);l.position.copy(p);
   if(i===0){l.position.lerp(b.sun.clone().multiplyScalar(1000),fade);l.color.lerp(temp.setHex(0xff8745),dusk*fade)}
   l.intensity=T.MathUtils.lerp(a,i===0?day*2.35:.10+day*.21,fade)
  });
 }
}
