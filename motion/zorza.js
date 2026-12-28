// ZORZA nad lodowymi światami: pięć zasłon światła wysoko nad bohaterem, widocznych od zmierzchu. Jedna siatka, jedno wywołanie, sam shader:
// fałdy z sumy fal o niewspółmiernych okresach, promienie pionowe, zielony dół przechodzący w fiolet. Bez zapisu głębi, więc mgła i chmury jej nie liczą jako bryły.
import * as T from 'three';
export function zorza(root,{dol=[.10,.95,.42],gora=[.48,.16,.92],sila=1}={}){
 const N=5,M=72,p=[],a=[],ix=[];for(let k=0;k<N;k++)for(let i=0;i<=M;i++)for(let j=0;j<2;j++){p.push(0,0,0);a.push(i/M,j,k);if(i<M&&!j){const o=(k*(M+1)+i)*2;ix.push(o,o+1,o+2,o+2,o+1,o+3)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('za',new T.Float32BufferAttribute(a,3));g.setIndex(ix);
 const u={t:{value:0},k:{value:0},eye:{value:new T.Vector3()},dol:{value:new T.Color(...dol)},gora:{value:new T.Color(...gora)}};
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:`attribute vec3 za;uniform float t;uniform vec3 eye;varying vec3 vz;varying float vf;
  void main(){float x=(za.x-.5)*7600.,k=za.z,s=x*.0011+k*2.1;
   float z=-2300.+k*1050.+430.*sin(s+t*.021)+210.*sin(s*2.7-t*.034+k)+80.*sin(s*6.1+t*.06);
   vf=cos(s+t*.021)*.47+cos(s*2.7-t*.034+k)*.62;float h=mix(760.,1500.+260.*sin(s*1.7+k+t*.05),za.y);
   vec3 q=vec3(x+eye.x,h+eye.y*.6-(x*x+z*z)*.000032,z+eye.z);vz=vec3(x,za.y,k);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
  fragmentShader:`uniform float t,k;uniform vec3 dol,gora;varying vec3 vz;varying float vf;
  float h1(float x){return fract(sin(x*127.1)*43758.5453);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
  void main(){float x=vz.x,y=vz.y,ray=.35+.65*n1(x*.021+t*.35+vz.z*9.)*(.5+.5*n1(x*.067-t*.5+vz.z*5.)),plat=smoothstep(.30,.75,n1(x*.0011+t*.03+vz.z*3.7));
   float v=smoothstep(0.,.10,y)*pow(1.-y,1.7)*(.7+.9*exp(-y*9.)),b=smoothstep(3800.,2700.,abs(x))*(.65+.35*abs(vf));
   gl_FragColor=vec4(mix(dol,gora,smoothstep(.12,.75,y+.18*ray))*v*ray*plat*b*k,1.);}`}));
 m.name='zorza';m.frustumCulled=false;m.renderOrder=-2;m.visible=false;root.add(m);
 return {mesh:m,update(t,eye,day,w){const c=w?1-.8*Math.max(w.cloud||0,w.fog||0):1,q=T.MathUtils.smoothstep(1-day,.35,.95)*c*sila;u.t.value=t%6000;u.k.value=q*1.05;u.eye.value.copy(eye);m.visible=q>.01},dispose(){m.removeFromParent();g.dispose();m.material.dispose()}}
}
