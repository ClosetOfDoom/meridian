import {serpent} from './slither.js';
// The source leaves the live gravity registry at impact. Only its visuals persist briefly.
export function breach(G,F,b,source,animate,finish){
 const {THREE:T,H,S,scene,burst,SFX,hurt,msg}=G;
 const V=(...a)=>new T.Vector3(...a),up=V(0,1,0),origin=source.ctr.clone();
 const initial=source.g.quaternion.clone();
 const out=H.pos.clone().sub(origin).normalize(),side=V().crossVectors(up,out).normalize();
 if(side.lengthSq()<.5)side.set(1,0,0);
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const rig=serpent(T,b,origin,out,side);
 const plane=new T.Vector4(out.x,out.y,out.z,-origin.dot(out));
 const cut={value:plane},edge={value:1};
 b.g.traverse(o=>{
  if(!o.isMesh)return;
  o.material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{abyPlane:cut,abyEdge:edge});
   s.vertexShader='varying float abyssD; uniform vec4 abyPlane;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n abyssD=dot(abyPlane,modelMatrix*vec4(transformed,1.));');
   s.fragmentShader='varying float abyssD; uniform float abyEdge;\n'+s.fragmentShader.replace('#include <opaque_fragment>','if(abyEdge>0.){if(abyssD<0.)discard; outgoingLight+=vec3(2.,.57,3.)*exp(-abyssD*.043)*abyEdge;}\n#include <opaque_fragment>');
  };
  o.material.customProgramCacheKey=()=> 'abyss1';
 });
 const u={t:{value:0},fade:{value:0}};
 const tear=new T.Mesh(new T.PlaneGeometry(2240,2240),new T.ShaderMaterial({
  uniforms:u,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float t,fade;
  void main(){
   float a=atan(p.y,p.x),r=length(p),w=a+1.9*r-t*.93;
   float f=sin(9.*w+t)+.5*sin(23.*w-3.*t)+.24*sin(51.*w+t);
   float d=abs(r-.57-.029*f);
   float k=.5+.5*sin(41.*w+f*7.);
   vec3 col=vec3(.39,.09,.96)*exp(-d*7.)*(.44+k)+vec3(1.,.55,.28)*exp(-d*86.)*(1.+k);
   col+=vec3(.22,.14,.57)*pow(k,9.)*smoothstep(.2,.52,r)*(1.-smoothstep(.6,.99,r));
   gl_FragColor=vec4(col,fade*(1.-smoothstep(.84,1.,r)));
  }`
 }));
 tear.position.copy(origin);tear.lookAt(H.pos);scene.add(tear);
 const light=new T.PointLight(0xb27aff,1,2500,1.3);scene.add(light);
 const mark=new T.Mesh(new T.RingGeometry(.92,1,64),new T.MeshBasicMaterial({color:0xff6934,side:T.DoubleSide,transparent:true,depthWrite:false}));
 scene.add(mark);mark.visible=false;
 const balls=[],old=H.pos.clone(),from=V(),target=V(),end=V(),axis=V();
 const geo=new T.IcosahedronGeometry(20,1),mat=new T.MeshBasicMaterial({color:0xffd998});
 const halo=new T.MeshBasicMaterial({color:0xff287f,transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false});
 let age=0,phase=1,count=0,done=false,hit=false,away=0,pulse=0,chain=0;
 let dodged=false,xHeld=false,dashTime=.32;
 const dash=V();
 function evade(dt){
  const down=!!G.keys.KeyX;
  if(down&&!xHeld&&!dodged&&mark.visible){
   dodged=true;dashTime=0;
   const lateral=V().crossVectors(axis,up).normalize();
   if(lateral.lengthSq()<.5)lateral.copy(side);
   if(b.state==='volley')dash.crossVectors(lateral,axis).normalize();
   else {
    dash.copy(lateral);
    if((dash.dot(G.right)>0)!==!!G.keys.KeyA)dash.negate();
   }
   burst(H.pos,34,100,.32,3,0xffd978);SFX.dive?.()
  }
  xHeld=down;
  if(dashTime<.32){
   const f=ease(dashTime/.32);dashTime+=dt;
   H.pos.addScaledVector(dash,230*(ease(dashTime/.32)-f));
   burst(H.pos,2,34,.21,2,0xffc948)
  }
 }
 const api={update,hit:damage,cancel:()=>close(b.hp<=0),open:false,source,get phase(){return phase}};
 const names={sink:'ZAPAŚĆ',emerge:'PRZEBUDZENIE',circle:'ŁOWY',tele:'SZARŻA  ·  X UNIK W BOK',lunge:'KŁY',recover:'ODSŁONIĘTY  ·  ×2',volley:'SALWA  ·  X W GÓRĘ',fall:'ROZPAD'};
 function enter(state){
  b.state=state;b.t=0;
  if(state==='tele'||state==='volley'){
   dodged=false;target.copy(H.pos);from.copy(b.pos);axis.copy(target).sub(from).normalize();
   end.copy(target).addScaledVector(axis,310);SFX.roar?.();
  }
  if(state==='lunge'){hit=false;SFX.boom?.(.6)}
  if(state==='fall'){
   api.open=false;clear();SFX.roar?.();from.copy(b.pos);
   plane.set(out.x,out.y,out.z,-out.dot(from)+2750);edge.value=1;
  }
 }
 function close(win){
  if(done)return;done=true;clear();
  for(const x of [tear,mark]){scene.remove(x);x.material.dispose();x.geometry.dispose()}
  scene.remove(light);geo.dispose();mat.dispose();halo.dispose();
  b.g.traverse(o=>{if(o.isMesh)o.material.dispose();if(o.isSkinnedMesh)o.skeleton.dispose()});
  b.mx?.stopAllAction();
  source.g.visible=source.halo.visible=!win;
  if(!win){source.g.quaternion.copy(initial);source.g.scale.setScalar(1);source.halo.scale.setScalar(1);source.consumed=false;F.bhs.push(source)}
  finish(win);
 }
 function damage(n,p){
  if(!api.open||done||n<=0)return;
  b.hp=Math.max(0,b.hp-Math.min(8,n)*(b.state==='recover'?2:1));
  pulse=.15;burst(p,14,140,.43,5,0xffbb60);SFX.hit?.();
  if(!b.hp)enter('fall');
 }
 function clear(){for(const q of balls)scene.remove(q.o);balls.length=0}
 function fire(){
  const right=V().crossVectors(axis,up).normalize();if(right.lengthSq()<.5)right.copy(side);
  for(let i=-phase;i<=phase;i++){
   const o=new T.Mesh(geo,mat),h=new T.Mesh(geo,halo);h.scale.setScalar(2);o.add(h);
   o.position.copy(b.pos);scene.add(o);
   balls.push({o,v:axis.clone().addScaledVector(right,i*.145).normalize().multiplyScalar(820),age:0})
  }
  SFX.boom?.(.55);
 }
 function touches(a,z,r){
  const x=a.clone().sub(old),d=z.clone().sub(H.pos).sub(x);
  return x.addScaledVector(d,Math.min(1,Math.max(0,-x.dot(d)/(d.lengthSq()||1)))).lengthSq()<r*r;
 }
 function strike(n){if(!F.slOn&&!S.over)hurt(n);burst(H.pos,24,110,.4,4,F.slOn?0xffcc44:0xff4780)}
 function update(dt){
  if(done||dt<=0)return;
  away=origin.distanceTo(H.pos)>9500?away+dt:0;
  if(S.over||away>3||F.landed||F.dock){api.cancel();return}
  age+=dt;b.t+=dt;pulse=Math.max(0,pulse-dt);
  const t=b.t,st=b.state,prev=b.pos.clone();
  const next=b.hp<=b.max*.3?3:b.hp<=b.max*.6?2:1;
  if(api.open&&next>phase){phase=next;burst(b.pos,88,540,1,12,0xff8844);SFX.roar?.()}
  const wind=phase===3?.82:1.24;
  mark.visible=st==='tele'||st==='volley';
  evade(dt);
  if(mark.visible){
   mark.position.copy(from).lerp(target,.6);mark.lookAt(target);
   mark.scale.setScalar(70+200*(1-ease(t/wind)));mark.material.color.set(st==='tele'?0xff8238:0xff3899)
  }
  if(st==='sink'){
   const k=1-ease(t/.55);
   source.g.scale.setScalar(k);source.halo.scale.setScalar(k);source.g.rotateY(dt*5);
   if(t>=.55){
    source.g.visible=source.halo.visible=false;enter('emerge');
    burst(origin,155,720,1.5,11,0xdf92ff);SFX.roar?.();S.shake=Math.max(S.shake,.42);
   }
  }else if(st==='emerge'){
   b.g.visible=true;
   if(rig)rig.head(t);else b.pos.copy(origin).addScaledVector(out,-910+ease(t/4.15)*1630);
   if(t>=4.15){edge.value=0;api.open=true;enter('circle')}
  }else if(st==='circle'){
   const dest=H.pos.clone().addScaledVector(out,-1560).addScaledVector(side,Math.cos((age-4.7)*2.12)*720);
   dest.addScaledVector(V().crossVectors(out,side),320*Math.sin((age-4.7)*3.25));b.pos.lerp(dest,1-Math.exp(-dt*1.65));
   if(t>(phase===3?1.05:1.85)){chain=phase===3?1:0;enter(phase>1&&count++%2===0?'volley':'tele')}
  }else if(st==='tele'||st==='volley'){
   if(t>=wind){if(st==='volley'){fire();enter('circle')}else enter('lunge')}
  }else if(st==='lunge'){
   b.pos.lerpVectors(from,end,ease(t/.84));
   if(!hit&&touches(prev,b.pos,118)){hit=true;strike(32)}
   if(t>=.85){if(chain>0){chain--;enter('tele')}else enter('recover')}
  }else if(st==='recover'){
   if(t>2.05)enter('circle')
  }else if(st==='fall'){
   plane.w=-out.dot(from)+2750-5500*ease(t/1.65);
   if(t>1.65){close(true);return}
  }
  if(age<6){
   u.t.value=age;u.fade.value=.62*ease((age-.37)/.38)*(1-ease((age-3.68)/.97));
   tear.scale.setScalar(.05+.58*ease((age-.38)/.62));tear.visible=u.fade.value>.001
  }
  for(let i=balls.length-1;i>=0;i--){
   const q=balls[i],p=q.o.position,a=p.clone();p.addScaledVector(q.v,dt);q.age+=dt;
   const contact=touches(a,p,42);if(contact)strike(15);
   if(contact||q.age>5){scene.remove(q.o);balls.splice(i,1)}
  }
  old.copy(H.pos);
  b.fwdv.lerp(st==='lunge'||mark.visible?axis:H.pos.clone().sub(b.pos).normalize(),1-Math.exp(-dt*4)).normalize();
  b.sc=api.open?1:0;
  if(rig){if(st!=='sink')rig.pose(dt,st==='emerge')}
  else{b.g.position.copy(b.pos);b.g.lookAt(b.pos.clone().add(b.fwdv));if(b.mx)animate(b,dt)}
  light.position.copy(b.pos).addScaledVector(out,690).addScaledVector(side,440);
  light.intensity=17000*(1+pulse*10);light.color.set(phase===1?0xbbaaff:phase===2?0xff4188:0xff912d);
  for(const m of b.mats){m.emissive.copy(light.color);m.emissiveIntensity=.024+pulse*1.6+(mark.visible?.11*ease(t/wind):0)}
  b.nm='LEWIATAN   /   '+['','I','II','III'][phase]+'   ·   '+names[b.state]+(b.pos.clone().sub(H.pos).dot(G.fwd)<0?'  ↶ ZA TOBĄ':'');
 }
 b.fwdv.copy(out);b.g.visible=false;enter('sink');SFX.boom?.(.9);
 return api;
}
