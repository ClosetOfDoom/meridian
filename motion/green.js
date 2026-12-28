import {mineral} from './mineral.js';
import * as T from 'three';
import {V,tau,random} from './grove.js';
// Curved leaf strips with a central crease, a darker base and tapered tips.
function leaves(seed,count,large,eco,variant){
 const pos=[],rgb=[],idx=[],r=random(seed);
 const shade=new T.Color([0,0x125540,0x916337,0x254655][eco]),lit=new T.Color([0,[0x97c63d,0x5ca92d,0x69be70,0xb7d050][variant],0xf5c05b,0x80ceb6][eco]);
 for(let j=0;j<count;j++){
  const a=j*2.39996+r()*.36,d=r()*(large?.42:1.55),h=large?3+r()*5:1.1+r()*1.75;
  const x=d*Math.cos(a),z=d*Math.sin(a),reach=large?2.3+r()*4:r()*.94,w=large?.48+r()*.65:.07+.083*r(),steps=large?8:3;
  const tint=lit.clone().multiplyScalar(.7+r()*.48);
  for(let k=0;k<=steps;k++){
   const t=k/steps,rad=reach*t*t,span=w*Math.pow(Math.sin(Math.PI*(.08+t*.92)),.7)*(large&&k%3===0?.73:1);
   const stem=h*t-(large?reach*.61:.12)*t*t*t;
   const base=pos.length/3,colour=shade.clone().lerp(tint,t*.86);
   for(let v=-1;v<=1;v++){
    pos.push(x+Math.cos(a)*rad-Math.sin(a)*span*v,stem-.15+(v===0?.29*span:0),z+Math.sin(a)*rad+Math.cos(a)*span*v);
    const f=v<0?.69:v===0?1.19:.93;rgb.push(colour.r*f,colour.g*f,colour.b*f)
   }
   if(k)for(let l=0;l<2;l++){const n=base+l;idx.push(n-3,n-2,n,n,n-2,n+1)}
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(idx);return geo
}
export function grow(bank,b){
 for(let k=0;k<4;k++){
  if(k!==3){bank['grass'+k].dispose();bank['grass'+k]=leaves(b.seed+k,12,false,b.eco,k)}
  bank['fern'+k]=leaves(72+k*13,12,true,b.eco,k)
 }
}
// widoczność słońca w wodzie (pogoda): we mgle i pod chmurami rzeka nie łapie odbłysków
export const RIVER={sun:{value:1}};
export function channel(){
 const pos=[],tex=[],idx=[],min=-107,len=240;
 // koniec strumienia to zaokrąglona zatoka (f>.925), nie prosto ucięta wstęga
 function cross(f){const e=Math.max(0,(f-.925)/.075);return [-49+9*Math.sin(f*11),(6+3*Math.sin(f*9)**2+7*Math.exp(-f*22)+10*Math.exp(-((Math.min(f,.965)-1)**2)*180))*Math.sqrt(Math.max(1e-5,1-e*e))]}
 function mesh(height,y,clock,light,walker,sun,spad=true){ // spad=false: sama rzeka, kurtynę wody rysuje motion/wodospad.js
  pos.length=tex.length=idx.length=0; // każde wywołanie to osobna siatka
  for(let j=0;j<=128;j++){
   const f=j/128,z=min+f*len,[x,width]=cross(f);
   for(let l=0;l<=10;l++){
    const u=l/10,q=x+(2*u-1)*width;
    pos.push(q,height(q,z)+.52+.08*(1-f),z);tex.push(u,f*12);
    const i=j*11+l;if(j&&l)idx.push(i-12,i-11,i-1,i-1,i-11,i)
   }
  }
  const i=pos.length/3;
  if(spad)for(let j=0;j<=24;j++)for(let l=0;l<2;l++){
   const f=j/24;pos.push(-49+(l*2-1)*(6+f*1.6),y+34.46-f*f*34,-119+15*f);tex.push(l,13+f*3);
   const q=i+2*j+l;if(j&&l)idx.push(q-3,q-2,q-1,q-1,q-2,q)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.setIndex(idx);
  const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,uniforms:{grit:{value:mineral()},t:clock,light,walker,lesna:{value:spad?0:1},sunny:RIVER.sun,sun:{value:sun||V(0,1,0)}},vertexShader:`
    varying vec2 v; varying vec3 p,viewL,sunL;uniform vec3 sun;uniform float t;uniform vec3 walker;
    void main(){p=position;v=uv;
    float d=distance(p.xz,walker.xz);
    p.y+=.078*sin(1.7*p.x+t*2.)+.07*sin(p.z*.8-t*5.)+.17*sin(d*2.6-t*9.)*exp(-d*.26);
    viewL=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz)-p;sunL=transpose(mat3(modelMatrix))*sun;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
   fragmentShader:`varying vec2 v;varying vec3 p,viewL,sunL;uniform float t,sunny,lesna;uniform vec3 light,walker;uniform sampler2D grit;
    void main(){
     float x=v.x,s=v.y,drop=step(12.5,s),edge=abs(x*2.-1.);
     float d=distance(p.xz,walker.xz),wave=sin(2.6*d-9.*t)*exp(-d*.17)*(.5+.5*step(abs(walker.y-p.y),3.));
     float a=sin(71.*x+sin(s*4.-3.*t))+sin(19.*s-8.*t+sin(62.*x-t))+sin(x*157.+sin(s*9.));
     float rip=sin(s*46.-11.*t+sin(x*42.+t)*3.+a);
     float glint=smoothstep(.71,1.,rip*.46+a*.28+wave);
     float foam=smoothstep(.88,1.05,edge+.047*a)+smoothstep(.72,.98,wave+.12*rip)+.48*exp(-s*4.);
     vec3 col=mix(vec3(.006,.126,.19),vec3(.039,.6,.54),.22+.55*edge+.08*a);
     col=mix(col,vec3(.28,.65,.76)+a*.055,drop);
     col=mix(col,vec3(.79,.93,.91),clamp(foam+.39*glint+.16*drop*rip,0.,1.));
     col*=1.-.36*drop;
     if(drop<.5){
      vec3 eye=normalize(viewL);
      vec2 wr=texture2D(grit,p.xz*vec2(.056,.116)-vec2(.018,.21)*t).rg+
        texture2D(grit,p.zx*vec2(.074,.029)-vec2(.077,-.004)*t).gr-1.;
      vec3 N=normalize(vec3(.28*wr.x+.11*wave,1.,.31*wr.y-.16*wave));
      glint=smoothstep(.22,.41,wr.y+.06*rip);
      vec3 R=reflect(-eye,N),T=refract(-eye,N,.751);
      float depth=((1.-edge*edge)*2.3+.14)*(1.-.42*lesna);
      vec2 bed=p.xz+T.xz*depth/max(.2,-T.y);
      float stones=texture2D(grit,bed*.14).b*2.-1.;
      vec3 bottom=vec3(.39,.29,.145)*(.86+.26*stones);
      vec3 trans=exp(-depth*vec3(1.7,.61,.58));
      vec3 water=mix(mix(vec3(.008,.22,.21),vec3(.016,.070,.052),lesna),bottom*(1.-.25*lesna),trans); // strumień w lesie: brunatnozielona głębia, widać żwir
      float fresnel=.04+.96*pow(1.-clamp(dot(N,eye),0.,1.),5.);
      vec3 sky=mix(mix(vec3(.17,.43,.49),vec3(.16,.24,.17),lesna),vec3(.10,.32,.54),smoothstep(.0,.52+.3*lesna,R.y));
      float flash=pow(max(0.,dot(R,normalize(sunL))),185.);
      col=mix(water,sky,fresnel*.86)+flash*sunny*vec3(2.,1.54,.9)+.23*glint;
      col=mix(col,vec3(.78,.97,.94),clamp(foam*(.54+.33*rip)+exp(-s*2.6)*smoothstep(-.4,.85,a+.54*rip+sin(s*16.-t*5.))*.83+.16*glint+wave*(.37-.24*lesna),0.,1.));
     }
     // ZIELONA2: spadek nie przepala się w bloom (w południe był białą plamą bez struktury)
     vec3 lit=col*light;if(drop>.5){lit*=.74+.26*smoothstep(-.6,.9,a);lit/=1.+.62*max(lit.r,max(lit.g,lit.b));}
     // brzeg przechodzi w grunt miękko: przy linii wody prześwituje dno
     float shore=drop>.5?1.:1.-smoothstep(.86+.03*a,1.,edge)*.92;
     gl_FragColor=vec4(lit,shore);}`});
  return new T.Mesh(g,mat)
 }
 function flow(p){
  const u=(p.z-min)/len;if(u<0||u>1)return;
  const [x,w]=cross(u),d=Math.abs(x-p.x)/w;if(d>1)return;
  return V(.4125*Math.cos(u*11),0,1).multiplyScalar((1-d*d)*(5.2+9*Math.exp(-u*16)))
 }
 return {mesh,flow,cross}
}
