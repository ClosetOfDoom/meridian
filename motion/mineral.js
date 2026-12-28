// Tileable packed texture. R,G tangent normal, B albedo variation, A roughness.
import * as T from 'three';
let packed;
export function mineral(){
 if(packed)return packed;
 const N=256,data=new Uint8Array(N*N*4),height=new Float32Array(N*N);
 const at=(x,y)=>(x&255)+256*(y&255);
 let seed=847;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let m=4;m<=256;m*=2){
  const grid=Float32Array.from({length:m*m},()=>rand()-.5),f=(x,y)=>grid[x%m+m*(y%m)];
  for(let i=0;i<N*N;i++){
   const x=(i%N)*m/N,y=(i>>8)*m/N,l=x|0,k=y|0,a=x-l,b=y-k;
   height[i]+=((1-b)*((1-a)*f(l,k)+a*f(l+1,k))+b*((1-a)*f(l,k+1)+a*f(l+1,k+1)))*Math.pow(4/m,.53)
  }
 }
 for(let i=0;i<N*N;i++){
  const x=i%N,y=i>>8;
  const n=new T.Vector3((height[at(x-1,y)]-height[at(x+1,y)])*2.7,(height[at(x,y-1)]-height[at(x,y+1)])*2.7,1).normalize();
  data.set([127+127*n.x,127+127*n.y,Math.min(255,Math.max(0,128+120*height[i])),185+55*Math.sin(height[i]*7)],4*i)
 }
 packed=new T.DataTexture(data,N,N);packed.wrapS=packed.wrapT=T.RepeatWrapping;packed.generateMipmaps=true;packed.minFilter=T.LinearMipmapLinearFilter;packed.magFilter=T.LinearFilter;packed.needsUpdate=true;
 return packed
}
// Runo NEMEI: ściółka, ziemia i ciepły mech w nieregularnych łatach (dawniej jeden miętowy kolor mnożony przez szum). base = kolor bez światła
export const undergrowth=`
vec3 mTri(vec3 p,vec3 W){return texture2D(grain,p.yz).rgb*W.x+texture2D(grain,p.zx).rgb*W.y+texture2D(grain,p.xy).rgb*W.z;}
vec3 runo(vec3 base,vec3 p){
 vec3 W=pow(abs(normalize(p)),vec3(5.));W/=W.x+W.y+W.z;
 vec3 P=p+8.*(vec3(vn(p/19.),vn(p/23.+5.),vn(p/21.+9.))-.5);
 vec3 mid=mTri(P*.047,W),big=mTri(P*.0062,W),fine=mix(mTri(P*.21,W),mTri(vec3(.8*P.x-.6*P.y,.6*P.x+.8*P.y,P.z)*.083,W),.4);
 float gr=smoothstep(.02,.09,base.g-base.r);
 vec3 grass=mix(vec3(.050,.135,.030),vec3(.135,.255,.045),smoothstep(.3,.75,.5*mid.b+.5*big.b));
 grass=mix(grass,base,.34);
 vec3 litter=mix(vec3(.070,.044,.021),vec3(.185,.118,.050),smoothstep(.3,.75,fine.b));
 float bare=smoothstep(.50,.63,.55*vn(p*.019)+.45*vn(p*.071+3.)+.30*(fine.b-.5));
 vec3 col=mix(grass,litter,bare*.85);
 col*=(.70+.60*fine.b)*(1.+.45*(fine.r-.5)+.3*(mid.g-.5));
 return mix(base*(.75+.5*fine.b),col,gr);
}`;
// NEMEA: dno lasu. Pod zwartymi koronami ściółka i cień, na polanach trawa, w wilgotnych miejscach mech; wydeptana ścieżka do serca lasu
// (lasSciezka z forest-plan.js). korony: grunt widziany z daleka między drzewami ma kolor gęstwiny, nie trawnika
export const forestFloor=`
// paleta globu ma na nizinach piasek także w głębi lądu: bladożółte łaty między drzewami. Plaża zostaje tylko tuż nad wodą, dalej grunt jest porośnięty
vec3 zarost(vec3 base,vec3 p,float hgt,float osada){
 float piach=smoothstep(-.02,.05,base.r-base.g)*smoothstep(5.,17.,hgt+9.*(vn(p*.05)-.5));
 vec3 z=mix(vec3(.085,.185,.040),vec3(.225,.345,.075),.55*vn(p*.013)+.45*vn(p*.083+4.));z=mix(z,vec3(.30,.285,.105),.55*smoothstep(.56,.78,vn(p*.031+9.)));
 return mix(base,z,piach*mix(.62,.94,osada));}
vec3 poszycie(vec3 col,vec3 base,vec3 p,vec3 D,float up){
 float gr=smoothstep(.02,.09,base.g-base.r),las=1.-lasGlade(D*LASR),mokro=lasWet(D*LASR);
 vec2 sc=lasSciezka(D);las*=sc.y;
 vec3 W=pow(abs(D),vec3(5.));W/=W.x+W.y+W.z;vec3 f=mTri(p*.19,W),g=mTri(p*.031+.3,W);
 float lisc=smoothstep(.40,.62,.55*f.b+.45*g.b+.10*las-.06*mokro);
 vec3 sciolka=mix(vec3(.058,.040,.021),vec3(.190,.116,.046),smoothstep(.25,.8,f.b))*(.8+.5*f.r);
 vec3 mech=mix(vec3(.036,.105,.028),vec3(.095,.215,.040),smoothstep(.3,.75,g.b))*(.72+.55*f.b);
 vec3 dno=mix(mech,sciolka,lisc*(1.-.45*mokro));
 col=mix(col,dno,.86*las*gr);
 vec3 ziemia=mix(vec3(.105,.068,.036),vec3(.215,.148,.082),smoothstep(.2,.8,.6*f.b+.4*g.b));
 float brzeg=sc.x+(f.b-.5)*1.7+(g.g-.5)*1.3;return mix(col,ziemia,(1.-smoothstep(1.7,3.4,brzeg))*.92);
}
vec3 korony(vec3 col,vec3 base,vec3 p,vec3 D,float d,vec3 L){
 float gr=smoothstep(.02,.09,base.g-base.r),k=(1.-lasGlade(D*LASR))*lasSciezka(D).y*gr*smoothstep(210.,620.,d);
 return mix(col,vec3(.050,.125,.038)*(.7+.6*vn(p*.021))*L,.72*k);
}`;
export const surface=`
vec3 soil(vec3 albedo,vec3 p,vec3 n,vec3 eye){
 vec3 blend=pow(abs(n),vec3(5.));blend/=max(.001,blend.x+blend.y+blend.z);
 vec4 x=texture2D(grain,p.yz*.047),y=texture2D(grain,p.zx*.047),z=texture2D(grain,p.xy*.047);
 vec4 tex=x*blend.x+y*blend.y+z*blend.z;
 vec3 bump=blend.x*vec3(0.,x.rg-.5)+blend.y*vec3(y.g-.5,0.,y.r-.5)+blend.z*vec3(z.rg-.5,0.);
 vec3 N=normalize(n+bump*.92),H=normalize(uSun+eye);
 float nl=max(0.,dot(N,uSun)),nv=max(.04,dot(N,eye)),nh=max(0.,dot(N,H));
 float a2=pow(tex.a,4.),k=pow(tex.a+1.,2.)*.125;
 float D=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.));
 float G=nv/(nv*(1.-k)+k)*nl/(nl*(1.-k)+k);
 float F=.04+.96*pow(1.-clamp(dot(eye,H),0.,1.),5.);
 return albedo*(.62+tex.b*.76)*(.85+.24*nl)+vec3(D*G*F/(4.*nv+.001))*.46;
}`;
