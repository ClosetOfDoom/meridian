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
