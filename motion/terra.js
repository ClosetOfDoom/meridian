import * as T from 'three';
const V=(...a)=>new T.Vector3(...a),tau=2*Math.PI,sm=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
export const unfinished=b=>b.made&&b.birth<1;
const density=b=>b.density??(b.n==='ZIELONA'?1:b.n==='LODOWA'?.84:.19);
export function air(b,h){
 const u=Math.max(0,h/b.R);
 return density(b)*Math.exp(-u/.051)*(1-sm(.16,.29,u))
}
export function gravity(b,d){
 const mass=b.mass??1,r=b.R*(b.size??1);
 return b.g*mass*(b.R/Math.max(r,d,1))**2*Math.min(1,d/Math.max(.001,r))*(1-sm(2.4,3.3,d/b.R))
}
export function skyLayer(G,F){
 const u={eco:{value:0},axis:{value:V()},sun:{value:G.sunDir},opacity:{value:0},color:{value:new T.Color()},horizon:{value:new T.Color()},time:{value:0},low:{value:0},day:{value:1}};
 const sky=new T.Mesh(new T.SphereGeometry(1,48,32),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.BackSide,uniforms:u,
  vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 d;uniform vec3 axis,sun,color,horizon;uniform float time,opacity,day,low,eco;
   float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
   float noise(vec3 p){vec3 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec3 i=vec3(1,0,0);
    return mix(mix(mix(hash(a),hash(a+i),f.x),mix(hash(a+i.yxz),hash(a+i+i.yxz),f.x),f.y),
    mix(mix(hash(a+i.zyx),hash(a+i.zyx+i),f.x),mix(hash(a+i.zyx+i.yxz),hash(a+1.),f.x),f.y),f.z);}
   void main(){
    vec3 v=normalize(d);float h=dot(axis,v),s=max(dot(v,sun),0.);
    float horizonK=exp(-max(0.,h)*4.3);
    vec3 air=mix(color,horizon,horizonK);
    air=mix(vec3(.006,.013,.046)+.029*horizonK,air,day);
    air+=vec3(1.,.51,.18)*pow(s,9.)*horizonK*(1.-abs(2.*day-1.));
    air+=vec3(1.,.87,.57)*(pow(s,5000.)*4.+pow(s,49.)*.29)*day;
    vec3 q=v*3.1/(.37+max(h,0.))+vec3(time*.015,0.,0.);
    float n=noise(q)*.55+noise(q*2.15)*.27+noise(q*5.)*.13+noise(q*11.)*.05;
    float clouds=smoothstep(.53,.72,n)*smoothstep(.0,.17,h)*low;
    air=mix(air,mix(vec3(.045,.065,.14),vec3(.52,.63,.74)+.08*n,day),clouds*.85);
    if(eco>.5){
     float e=dot(axis,sun),tw=1.-smoothstep(.012,.39,abs(e));
     float haze=exp(-max(0.,h)*3.3);
     vec3 rose=mix(vec3(.81,.196,.084),vec3(1.,.47,.135),s);
     vec3 sunset=mix(vec3(.062,.061,.17),rose,pow(haze,.72));
     sunset+=pow(s,14.)*vec3(1.,.41,.115)*.92;
     air=mix(air,sunset,tw*(.68+.21*s));
     air+=clouds*tw*(.25+.75*s)*vec3(.39,.11,.06);
     air+=vec3(1.,.78,.42)*smoothstep(.99951,.99969,s)*smoothstep(-.04,.02,e)*2.8;
     air+=vec3(.022,.048,.077)*(1.-day)*haze;
    }
    gl_FragColor=vec4(air,clamp(opacity*(1.+.45*horizonK),0.,1.));}`
 }));
 sky.frustumCulled=false;sky.renderOrder=18;G.scene.add(sky);
 return function(){
  const cam=G.camera;let planet=null,best=1;
  for(const b of F.planets){
   if(b.absT>0||b.cutT>0||unfinished(b))continue;
   const h=cam.position.distanceTo(b.ctr)/b.R-1;
   if(h<best){best=h;planet=b}
  }
  sky.visible=false;F.air=null;
  if(!planet||best>.32)return;
  const b=planet,n=u.axis.value.subVectors(cam.position,b.ctr).normalize();
  u.eco.value=b.eco||+(b.n==='ZIELONA');u.sun.value=b.sun||G.sunDir;const day=sm(-.21,.23,n.dot(u.sun.value)),a=1-sm(.055,.32,best);
  const thick=b.n!=='PIASKOWA';
  u.opacity.value=a*(b.eco?.68+.32*day:thick?(.78+.22*day):.19+.23*day);
  u.day.value=day;u.time.value=G.S.t;u.low.value=(1-sm(.045,.12,best))*(thick?1:.27);
  u.color.value.setHex(b.eco?b.atm:!thick?0xbb6044:b.n==='ZIELONA'?0x2376d5:0x5b8abd);
  u.horizon.value.setHex(b.eco?b.horizon:!thick?0xffca8b:b.n==='ZIELONA'?0xb8deef:0xdaecff);
  sky.position.copy(cam.position);sky.scale.setScalar(Math.max(320,b.R*.32));sky.visible=true;
  F.air={world:b.n,opacity:u.opacity.value,layer:b.eco?(best<.14?'TROPOSFERA':best<.195?'STRATOSFERA':best<.24?'MEZOSFERA':best<.29?'TERMOSFERA':'EGZOSFERA'):best<.055?'TROPOSFERA':best<.12?'STRATOSFERA':best<.17?'MEZOSFERA':best<.255?'TERMOSFERA':'EGZOSFERA'};
 }
}
// Lookup on the rendered Three SphereGeometry grid, including polar triangles.
const ray=new T.Ray(),aa=V(),bb=V(),cc=V(),point=V();
export function ground(b,n,fallback){
 if(!b.mesh||unfinished(b))return fallback(b,n);
 const g=b.reference||b.mesh.geometry,p=g.attributes.position;
 const {widthSegments:w,heightSegments:h}=g.parameters;
 const col=Math.min(w-1,Math.floor(((Math.atan2(n.z,-n.x)/tau+1)%1)*w));
 const row=Math.min(h-1,Math.floor(Math.acos(T.MathUtils.clamp(n.y,-1,1))/Math.PI*h));
 const a=row*(w+1)+col;
 ray.direction.copy(n);
 function test(i,j,k){
  return ray.intersectTriangle(aa.fromBufferAttribute(p,i),bb.fromBufferAttribute(p,j),cc.fromBufferAttribute(p,k),false,point)
 }
 let r=(test(a+1,a,a+w+2)||test(a,a+w+1,a+w+2))?point.length():fallback(b,n);
 for(const c of b.pits||[])r+=offset(c,n,b.R);
 return b.sea===undefined?r:Math.max(r,b.R*(1+b.sea))
}
/* przesunięcie gruntu przez jeden krater (j.); osady osiadają o tę samą wartość (habitat.js sink) */
export const pitOffset=(c,n,R)=>offset(c,n,R);
function offset(c,n,R){
 let q=n.distanceTo(c.n)*R/c.r;
 if(q>1.3)return 0;
 const a=Math.atan2(c.v.dot(n),c.u.dot(n)),rough=.019*Math.sin(a*7)+.024*Math.sin(13*a)+.031*Math.cos(a*4);
 q*=1+rough*1.52+.049*Math.sin(5*a+q*4)+.021*Math.cos(a*27+q*7);
 if(q>1.3)return 0;
 return c.r*((.113+rough*1.6)*Math.exp(-((q-.88-rough)**2)/.018)-.235*(1-sm(.13,.85,q))+.032*Math.sin(7*a+q*13+2*Math.cos(a*9))*sm(.17,.61,q)*(1-sm(.75,1.22,q)))*(1-sm(1.16,1.3,q))
}
export function excavate(b,normal,power,G,water){
 if(!b||b.sanct||unfinished(b)||b.cutT>0)return;
 const r=33+power*78,base=G.H.pos.clone(),n=normal.clone();
 if(!water){
  b.reference??=b.mesh.geometry;b.pits??=[];
  if(!b.pits.some(c=>n.distanceTo(c.n)*b.R<c.r*.55)){
   if(b.pits.length===8)b.pits.shift();
   const ax=V().crossVectors(n,Math.abs(n.y)<.9?V(0,1,0):V(1,0,0)).normalize();b.pits.push({n,r,u:ax,v:V().crossVectors(n,ax)});b.pitRev=(b.pitRev||0)+1;retessellate(b)
  }
 }
 const u=V().crossVectors(n,Math.abs(n.y)<.94?V(0,1,0):V(1,0,0)).normalize(),v=V().crossVectors(n,u);
 for(let i=0;i<96;i++){
  const a=i/96*tau,d=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
  const pos=base.clone().addScaledVector(d,r*(.2+.65*Math.random()));
  const vel=d.multiplyScalar(24+power*74+Math.random()*39).addScaledVector(n,10+Math.random()*48);
  G.emit(...pos.toArray(),...vel.toArray(),.38+Math.random()*.54,1+Math.random()*3,water?0x9bdcff:i%6?0x98704d:0xffbc56,.85)
 }
}
function retessellate(b){
 const src=b.reference,p=src.attributes.position,c=src.attributes.color,I=src.index.array;
 const pts=Array.from(p.array),colors=Array.from(c.array),indices=[];
 const A=V(),B=V(),C=V(),d=V(),q=V(),N=V(),step=Math.min(60,Math.max(22,Math.ceil(b.R*6/src.parameters.widthSegments/9)));
 const margin=b.R*8/src.parameters.widthSegments;
 for(let j=0;j<I.length;j+=3){
  const ia=I[j],ib=I[j+1],ic=I[j+2];A.fromBufferAttribute(p,ia);N.copy(A).normalize();
  if(!b.pits.some(h=>N.distanceTo(h.n)*b.R<h.r*1.35+margin)){indices.push(ia,ib,ic);continue}
  B.fromBufferAttribute(p,ib);C.fromBufferAttribute(p,ic);
  let prev=[];
  for(let a=0;a<=step;a++){
   const row=[];
   for(let z=0;z<=step-a;z++){
    const u=a/step,v=z/step,w=1-u-v;
    q.copy(A).multiplyScalar(w).addScaledVector(B,u).addScaledVector(C,v);
    d.copy(q).normalize();let shade=1,rock=0,light=0;
    for(const pit of b.pits){const y=offset(pit,d,b.R);q.addScaledVector(d,y);const radius=d.distanceTo(pit.n)*b.R/pit.r;
    const ang=Math.atan2(pit.v.dot(d),pit.u.dot(d));
    const x=pit.u.dot(d)*b.R/pit.r,z=pit.v.dot(d)*b.R/pit.r;
    const grit=.45+.23*Math.cos(17*x+12*z+Math.sin(z*12))+.25*Math.sin(34*z-6*Math.cos(x*9));
    const vein=Math.abs(Math.sin(5.5*ang+2.6*radius+Math.sin(7*ang-5*radius)+.32*Math.sin(24*radius+9*ang)));
    const rim=Math.exp(-((radius-.89-.074*Math.sin(ang*5)-.08*grit)**2)/.02);
    light=Math.max(light,.16*rim*(.37+grit)+.065*grit*sm(.22,.62,radius)*(1-sm(.66,.93,radius))+.69*(1-sm(.01,.17,vein))*(1-sm(.45,.88,radius))+.22*(1-sm(.02,.2,radius)));
    rock=Math.max(rock,1-sm(.86,1.09+.18*grit,radius));shade*=1-.7*(1-sm(.45,1.17,radius))}
    row.push(pts.length/3);pts.push(q.x,q.y,q.z);
    for(let k=0;k<3;k++){
      const original=(c.array[3*ia+k]*w+c.array[3*ib+k]*u+c.array[3*ic+k]*v)*shade;
      colors.push(T.MathUtils.lerp(original,(light+.028)*[1.65,.55,.19][k],rock))
    }
    if(a){indices.push(prev[z],row[z],prev[z+1]);if(z)indices.push(prev[z],row[z-1],row[z])}
   }prev=row
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
 if(b.mesh.geometry!==b.reference)b.mesh.geometry.dispose();
 b.mesh.geometry=g
}
