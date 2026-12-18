import * as T from 'three';

// World coordinates, one dynamic instance buffer per attribute, one transparent pass.
// Pass a scene whose world matrix is identity. Keep root scale uniform. Units of dt are seconds.
const vertexShader=`
attribute vec3 centre;
attribute vec3 drift;
attribute vec4 shape; // core radius, length cap, intensity, 0..1 cool dust / 1..2 gold
uniform vec2 pixels;
varying vec2 vUv;
varying vec3 vColour;
varying float vAlpha;
varying float vRatio;
void main(){
  vec4 v = modelViewMatrix * vec4(centre,1.);
  vec4 clip = projectionMatrix*v;
  vec4 tip = projectionMatrix*(v + modelViewMatrix*vec4(drift,0.));
  float w = max(0.01,clip.w);
  vec2 ndc=clip.xy/w;
  vec2 vel=(tip.xy/max(0.01,tip.w)-ndc)*pixels*0.5;
  float stretch = length(vel);
  vec2 axis = stretch>0.0001 ? vel/stretch : vec2(1.,0.);
  float dust=1.-step(1.,shape.w);
  float unit=clamp(pixels.y/850.,.78,2.1);
  float rad=max(.8,shape.x*unit);
  float len = min(stretch,shape.y*unit);
  vRatio = len / rad;
  vec2 local=position.xy;
  vec2 xy=vec2(mix(-3.*rad-len,3.*rad,local.x*.5+.5),local.y*3.*rad);
  vUv=xy/rad;
  clip.xy += (axis*xy.x+vec2(-axis.y,axis.x)*xy.y)*2./pixels*w;
  float edge=smoothstep(.22,.79,length(ndc*vec2(1.2,1.)));
  float safe=smoothstep(.22,1.4,w)*smoothstep(.01,.3,tip.w);
  vAlpha=shape.z*safe*mix(1.,.025+.975*edge,dust);
  float h=fract(shape.w);
  vec3 warm=mix(vec3(1.,.104,.004),vec3(1.,.62,.105),h);
  vec3 cool=mix(vec3(.24,.50,1.),vec3(.86,.95,1.),h);
  vColour=mix(warm,cool,dust);
  gl_Position=clip;
}`;
const fragmentShader=`
varying vec2 vUv;
varying vec3 vColour;
varying float vAlpha;
varying float vRatio;
void main(){
  float along=clamp(-vUv.x/max(.001,vRatio),0.,1.);
  vec2 q=vec2(vUv.x+along*vRatio,vUv.y);
  float d2=dot(q,q);
  float envelope=(1.-along)*(1.-along*.62);
  float core=exp(-2.8*d2);
  float haze=exp(-.51*d2);
  float a=vAlpha*envelope*(1.05*core+.26*haze);
  if(a<.002) discard;
  vec3 col=mix(vColour,vColour+vec3(.29,.145,.12),core*.68);
  gl_FragColor=vec4(col,min(1.,a));
  #include <colorspace_fragment>
}`;
const V=()=>new T.Vector3(),clamp=T.MathUtils.clamp,smooth=T.MathUtils.smoothstep;
export function makeSolarWake(scene,renderer,{limit=720,seed=1432}={}){
  if(!Number.isInteger(limit)||limit<1||limit>4096)throw RangeError('1..4096 instances');
  let random=seed>>>0;
  function rand(){random=(Math.imul(random,1664525)+1013904223)>>>0;return random/4294967296}
  const pixels=new T.Vector2(1,1);
  const geom=new T.InstancedBufferGeometry();
  geom.setIndex([0,1,2,2,3,0]);
  geom.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  function attr(name,n){
    const a=new T.InstancedBufferAttribute(new Float32Array(limit*n),n);
    a.setUsage(T.DynamicDrawUsage);geom.setAttribute(name,a);return a;
  }
  const pos=attr('centre',3),vec=attr('drift',3),cfg=attr('shape',4);
  const mat=new T.ShaderMaterial({uniforms:{pixels:{value:pixels}},vertexShader,fragmentShader,
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,depthTest:true,toneMapped:false});
  const mesh=new T.Mesh(geom,mat);
  mesh.name='MeridianSolarWake';mesh.frustumCulled=false;mesh.visible=false;
  geom.instanceCount=0;scene.add(mesh);
  const pool=Array.from({length:limit},()=>({p:V(),v:V(),dir:V(),age:0,ttl:1,r:0,h:0,gain:0,len:0}));
  const last=V(),now=V(),scl=V(),rot=new T.Quaternion(),prev=new T.Quaternion(),q=new T.Quaternion();
  const back=V(),velocity=V(),off=V(),rel=V();
  let active=0,credit=0,ice=0,ready=false,thrust=0,lit=false,emitted=0,quality=-1;
  function reset(){
    active=0;credit=ice=thrust=0;lit=ready=false;mesh.visible=false;geom.instanceCount=0;
  }
  function update(dt,root,{speed=0,boost=0,ringScale=1,aim=0,flying=true,reduced=false}={}){
    if(!flying||!Number.isFinite(speed+boost+ringScale+aim+dt)||dt<0||dt>.10){reset();return}
    if(dt===0)return;
    root.updateWorldMatrix(true,false);root.matrixWorld.decompose(now,rot,scl);
    const scale=scl.x;
    if(!(scale>0)||!Number.isFinite(now.x+now.y+now.z+scale+rot.w)){reset();return}
    const sp=Math.max(0,speed),flow=smooth(sp,4,162),target=smooth(boost,.06,.96);
    const low=reduced?.36:1;
    if(now.distanceTo(last)>Math.max(6*scale,sp*dt*2.7)||quality!==low)reset();
    if(!ready){last.copy(now);prev.copy(rot);ready=true;quality=low}
    velocity.subVectors(now,last).multiplyScalar(1/dt);
    thrust=T.MathUtils.damp(thrust,target,9.5,dt);
    const push=thrust,focus=1-.80*clamp(aim,0,1);
    back.set(0,0,-1).applyQuaternion(rot);
    for(let i=active-1;i>=0;i--){
      const p=pool[i];p.age+=dt;
      if(p.age>=p.ttl){pool[i]=pool[--active];pool[active]=p;continue}
      p.p.addScaledVector(p.v,dt);
    }
    function spawn(isDust,t,flare=false){
      if(active>=limit)return;
      const p=pool[active++];emitted++;
      const age=(1-t)*dt;
      p.age=age;
      q.copy(prev).slerp(rot,t);
      p.p.lerpVectors(last,now,t);
      const side=rand()<.5?1:-1;
      if(!isDust){
        // Rear arcs of a sun ring. The parent's yaw/bank matters, the spinning ring's UV phase does not.
        const theta=side*(.35+rand()*.98),sn=Math.sin(theta),cs=Math.cos(theta);
        const r=(1.48+rand()*.06)*ringScale;
        off.set(sn*r,(rand()-.5)*.094,-cs*r);
        const spray=flare?2.45:.61+rand()*.63;
        rel.set(sn*spray,(rand()-.45)*spray+.19,-.24-flow*(1.3+rand()*1.9)-push*(3.3+rand()*6.2));
        if(!reduced&&rand()<.075){rel.x*=2.6;rel.y*=2.6}
        p.v.copy(velocity).addScaledVector(rel.applyQuaternion(q),scale);
        p.dir.copy(rel).multiplyScalar(scale*(.011+.035*push));
        p.ttl=flare?.16+rand()*.21:.28+rand()*(.65-.45*push);
        p.h=1.04+rand()*.91;
        p.r=(1.28+Math.pow(rand(),3)*2.49)*(flare?1.38:1);
        p.len=reduced?2:1.5+flow*4+push*(11+22*rand());
        p.gain=(.61+rand()*.91)*(flare?1.38:1);
      }else{
        // Fine, cooler points with inertial parallax. They stay in world space as the rider passes.
        const phi=rand()*6.28318530718,r=1.85+rand()*(5+flow*10);
        off.set(Math.cos(phi)*r,Math.sin(phi)*r+.6,(rand()-.29)*(6+flow*14+push*29));
        p.v.set((rand()-.5)*.28,.05+rand()*.3,(rand()-.5)*.23).applyQuaternion(q).multiplyScalar(scale);
        p.ttl=.39+rand()*(1.8-flow*.89-push*.73);
        p.h=.03+rand()*.93;p.r=1.02+rand()**3*1.27;
        p.len=reduced?1:1+4*flow+push*(14+rand()*48);
        p.gain=.28+rand()*.61;
        p.dir.copy(back).multiplyScalar((.004+.012*push)*sp);
      }
      p.p.addScaledVector(off.applyQuaternion(q),scale).addScaledVector(p.v,age);
    }
    // Integrate rates and interpolate within a frame, including when FPS falls.
    const feed=(dust,carry,rate)=>{
      const count=rate*focus*low*dt,sum=carry+count,n=Math.floor(sum);
      for(let j=1;j<=n;j++)spawn(dust,(j-carry)/count);
      return sum-n;
    };
    credit=feed(false,credit,18+flow*130+push*379);
    ice=feed(true,ice,23+flow*135+push*518);
    if(!lit&&push>.48){
      lit=true;
      if(!reduced&&focus>.75)for(let k=0;k<34;k++)spawn(false,rand(),true);
    }
    if(push<.18)lit=false;
    for(let i=0;i<active;i++){
      const p=pool[i],u=p.age/p.ttl;
      const a=smooth(u,0,p.h<1?.14:.067)*(1-smooth(u,.22,1))*p.gain*focus;
      pos.setXYZ(i,p.p.x,p.p.y,p.p.z);
      vec.setXYZ(i,p.dir.x,p.dir.y,p.dir.z);
      cfg.setXYZW(i,p.r*(1-u*.35),p.len,a,p.h);
    }
    pos.needsUpdate=vec.needsUpdate=cfg.needsUpdate=true;
    renderer.getDrawingBufferSize(pixels);geom.instanceCount=active;mesh.visible=active>0;
    last.copy(now);prev.copy(rot);
  }
  function dispose(){reset();mesh.removeFromParent();geom.dispose();mat.dispose()}
  return {update,reset,dispose,get count(){return active},get total(){return emitted},mesh};
}
