import * as T from 'three';
import {PX,gfx} from './gfx.js';
export function motes(G){
 let seed=8123;
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 const geo=new T.BufferGeometry(),p=[];
 for(let i=0;i<2600;i++)p.push(rand(),rand(),rand());
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 const u={t:{value:0},world:{value:1},night:{value:0},rich:{value:0},eye:{value:new T.Vector3()},uG:PX,calm:{value:1}};
 const material=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
 vertexShader:`uniform float t,world,night,uG,rich,calm;uniform vec3 eye;varying float alpha,flatK;varying vec3 tint;
 void main(){
  float a=position.x*131.,s=position.z;
  bool snow=world>2.5,dust=world>1.5&&!snow;
  // planety fabularne (rich): gęstszy śnieg bliżej bohatera, a na pustyni co szósta drobina to niska, szeroka smuga pyłu nad gruntem
  bool wisp=dust&&rich>.5&&fract(a*7.31)<.17;
  vec3 size=snow&&rich>.5?vec3(96.,46.,96.):vec3(151.,snow?65.:wisp?4.:32.,151.);
  vec3 wind=vec3(wisp?21.:dust?9.:1.8,snow?-4.1:dust?.2:-.47,.77);
  vec3 q=position*size+wind*t+vec3(2.*sin(t*.56+a),sin(t*1.34+a)*1.6,2.1*cos(t*.81+a));
  q=mod(q-eye+.5*size,size)-size*.5;
  float fade=1.-smoothstep(.33,.50,max(max(abs(q.x/size.x),abs(q.y/size.y)),abs(q.z/size.z)));
  vec4 v=modelViewMatrix*vec4(q+eye,1.);
  // smuga: niski, szeroki płat (flatK spłaszcza ją w pionie), głębia bliżej o połowę szerokości, żeby grunt nie ucinał jej prostą krawędzią
  flatK=wisp?4.2:1.;gl_Position=projectionMatrix*v;if(wisp){vec4 near=projectionMatrix*vec4(v.xy,min(v.z+9.,-1.),1.);gl_Position.z=near.z/near.w*gl_Position.w;}
  float glow=!snow&&!dust?night:0.;
  float r=mix(36.,114.,s)*(1.+glow);
  r*=snow?1.+2.*rich:wisp?46.:1.+1.3*rich;gl_PointSize=uG*clamp(r/max(1.,-v.z),1.,wisp?230.:12.+6.*rich);
  alpha=fade*smoothstep(wisp?14.:2.,wisp?34.:11.,-v.z)*(.25+.55*s)*(.48+.52*pow(.5+.5*sin(a+t*1.6),2.));
  alpha*=wisp?.22:1.+.9*rich;if(alpha>.95)alpha=.95;alpha*=calm;
  tint=snow?mix(vec3(.77,.91,1.),vec3(1.15,1.2,1.28),rich):wisp?vec3(1.,.66,.38):dust?vec3(1.,.55,.18):mix(vec3(1.,.93,.44),vec3(1.7,2.1,.22),glow);
  tint*=1.-night*(snow?.58:dust?.84:0.);
 }`,
 fragmentShader:`varying float alpha,flatK;varying vec3 tint;
 void main(){vec2 p=gl_PointCoord*2.-1.;p.y=p.y*flatK+(flatK>1.?.45*sin(p.x*3.+alpha*40.):0.);float r=dot(p,p);float k=exp(-r*3.4)*(1.-smoothstep(.62,1.,r));
 gl_FragColor=vec4(tint,alpha*k);}`});
 const swarm=new T.Points(geo,material);swarm.frustumCulled=false;swarm.visible=false;swarm.renderOrder=10;G.scene.add(swarm);
 return Object.assign((b,zone,day)=>{
  swarm.visible=!!b&&zone.root.visible;
  if(!swarm.visible)return;
  geo.setDrawRange(0,Math.round((b.story?2600:1150)*gfx.particles));
  swarm.position.copy(zone.root.position);swarm.quaternion.copy(zone.root.quaternion);
  swarm.updateMatrixWorld();swarm.worldToLocal(u.eye.value.copy(G.H.pos));
  const w=G.F?.weather??globalThis.F?.weather;u.calm.value=b.eco===1?1-.95*Math.min(1,(w?.on(b)?.precip||0)*1.4):1; // deszcz strąca pyłki
  u.world.value=b.eco;u.rich.value=+!!b.story;u.night.value=1-day;u.t.value=G.S.t
 },{swarm})
}
