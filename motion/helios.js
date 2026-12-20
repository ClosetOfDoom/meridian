import * as T from 'three';
const V=()=>new T.Vector3();
export function entry(o,d,c,r){
 const v=V().subVectors(c,o),a=v.dot(d),q=r*r-v.lengthSq()+a*a;
 if(q<0||a+Math.sqrt(q)<0)return Infinity;
 return Math.max(0,a-Math.sqrt(q));
}
const frag=`
uniform float uT,uA,cut;
uniform vec3 tint;
varying vec2 v;
void main(){
 float x=v.x,y=v.y*2.-1.,t=uT;
 float edge=pow(max(0.,sin(3.141593*x)),.5);
 float a=sin(21.*x-t*12.+sin(13.*x+t*4.));
 float b=sin(56.*x-t*21.+a*2.);
 float z=y-(.078*a+.038*b)*edge;
 float fil=exp(-92.*abs(z-.31*a*edge))* .8+exp(-73.*abs(z+.39*b*edge))*.43;
 float h=exp(-5.*abs(z))*(.67+.27*b+.13*sin(x*135.-t*33.));
 float core=exp(-abs(z)*36.);
 float mask=mix(1.,smoothstep(.0,.13,edge)*edge,cut)*(1.-smoothstep(.68,1.,abs(y)));
 gl_FragColor=vec4(tint*(h*1.7+fil)+vec3(1.,.96,.81)*core*2.7,uA*mask);
}`;
export function ribbon(cut=false){
 const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
 uniforms:{uT:{value:0},uA:{value:1},cut:{value:+cut},tint:{value:new T.Color(0xff9a28)}},
 vertexShader:`varying vec2 v;uniform float uT,cut;void main(){
 v=uv;float x=uv.x*2.-1.;vec3 p=position;
 if(cut>.5){float k=1.-x*x;p=vec3(x*170.,(uv.y-.5)*53.*(.16+.84*k)+k*32.+k*5.*sin(x*6.+uT*14.),-x*x*72.+(uv.y-.5)*21.);}
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:frag});
 mat.forceSinglePass=true;
 const m=new T.Mesh(new T.PlaneGeometry(1,1,112,1),mat);m.frustumCulled=false;return m;
}
export function solar(G,F,targets){
 const {scene,S,H,camera,emit,burst}=G,W=F.W;
 const colors=[0xff9928,0x26dcff,0xbf64ff],beam=ribbon(),cloud=new T.Group();
 scene.add(beam,cloud);beam.visible=cloud.visible=false;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
 const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
 for(const [x,a] of [[0,1],[.09,1],[.21,.56],[.46,.17],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
 const map=new T.CanvasTexture(canvas);
 function glow(parent){
 const s=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 parent.add(s);return s}
 const orb=glow(cloud),hot=glow(cloud),tip=glow(scene);tip.visible=false;
 function swarm(parent,n){
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(n*3),3),amp=new T.BufferAttribute(new Float32Array(n),1);
 geo.setAttribute('position',pos);geo.setAttribute('amp',amp);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 uniforms:{tint:{value:new T.Color()},px:{value:1}},
 vertexShader:`attribute float amp;uniform float px;varying float h;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
 gl_PointSize=clamp(amp*px/max(.1,-p.z),1.,40.);h=amp;}`,
 fragmentShader:`uniform vec3 tint;varying float h;void main(){float r=length(gl_PointCoord-.5)*2.;
 gl_FragColor=vec4(tint+vec3(.8)*exp(-9.*r),h>0.?pow(max(0.,1.-r),2.):0.);}`});
 const obj=new T.Points(geo,mat);obj.frustumCulled=false;parent.add(obj);
 return (col,fn)=>{mat.uniforms.tint.value.setHex(col);mat.uniforms.px.value=G.renderer.domElement.height*.84;
 for(let i=0;i<n;i++)fn(i,pos,amp);pos.needsUpdate=amp.needsUpdate=true}
 }
 const dust=swarm(cloud,72),trail=swarm(beam,520);
 const decals=Array.from({length:10},()=>{const m=glow(scene);m.visible=false;return m});
 let stamp=0,last=-1,blend=0,rig;
 const restore=[],pt=V(),dir=V(),side=V(),top=V(),end=V(),ray=new T.Raycaster(),basis=new T.Matrix4();
 function save(b){restore.push([b,b.quaternion.clone()])}
 function aim(b,child,d,w){
 const inv=b.parent.getWorldQuaternion(new T.Quaternion()).invert();
 const cur=child.getWorldPosition(V()).sub(b.getWorldPosition(V())).normalize().applyQuaternion(inv);
 const q=new T.Quaternion().setFromUnitVectors(cur,d.clone().normalize().applyQuaternion(inv));
 save(b);b.quaternion.premultiply(new T.Quaternion().slerp(q,w));b.updateWorldMatrix(true,true);
 }
 function hands(dt,on){
 if(!rig){
 const bone=n=>G.heroModel?.getObjectByName('mixamorig'+n)||G.heroModel?.getObjectByName('mixamorig:'+n);
 rig=['Left','Right'].map(s=>['Arm','ForeArm','Hand','HandMiddle1'].map(k=>bone(s+k)));
 if(rig.flat().some(x=>!x)){rig=null;return false}}
 blend=T.MathUtils.damp(blend,+on,on?22:14,dt);
 if(blend<.002)return false;
 camera.getWorldDirection(dir);
 const shoulders=rig.map(a=>a[0].getWorldPosition(V()));
 const center=shoulders[0].clone().lerp(shoulders[1],.5);
 side.subVectors(shoulders[1],shoulders[0]).normalize();
 pt.setScalar(0);
 rig.forEach(([a,b,c,f],i)=>{
 const l=a.getWorldPosition(V()).distanceTo(b.getWorldPosition(V()))+b.getWorldPosition(V()).distanceTo(c.getWorldPosition(V()));
 const goal=center.clone().addScaledVector(dir,l*.81).addScaledVector(side,(i-.5)*l*.32).addScaledVector(G.up,-.16*l);
 const to=goal.clone().sub(shoulders[i]),pole=G.up.clone().negate().addScaledVector(side,(i-.5)*1.6).projectOnPlane(to).normalize();
 const u=a.getWorldPosition(V()).distanceTo(b.getWorldPosition(V())),v=l-u,h=Math.min(l*.998,to.length()),x=(h*h+u*u-v*v)/(2*h);
 aim(a,b,to.normalize().multiplyScalar(x).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-x*x))),blend);
 aim(b,c,goal.sub(b.getWorldPosition(V())),blend);
 aim(c,f,dir,blend);
 pt.add(c.getWorldPosition(V()).lerp(f.getWorldPosition(V()),.78).multiplyScalar(.5));
 });return true}
 function update(dt){
 for(const m of decals)if(m.visible){m.material.opacity=Math.max(0,(m.userData.until-S.t)*.65);if(!m.material.opacity)m.visible=false}
 const z=W.lz,charging=W.wpn===2&&S.aim&&W.mode===1&&W.ch&&W.cd<=0;
 beam.visible=cloud.visible=tip.visible=false;
 if(!hands(dt,!!z||charging)||!(z||charging))return;
 const tier=z?.tier??W.tier,col=colors[tier],k=z?1:W.lzK,t=S.t;
 cloud.visible=true;cloud.position.copy(pt);cloud.scale.setScalar((S.grow||1)*(.35+k*.75));
 orb.material.color.setHex(col);orb.scale.setScalar(5+.28*Math.sin(t*31));hot.scale.setScalar(1.25);
 dust(col,(i,p,size)=>{const a=i*2.4+t*3,r=(1-(t*1.8+i*.618)%1)*3;
 p.setXYZ(i,Math.sin(a)*r,Math.cos(a)*r,Math.sin(i*17+t*6)*r);
 size.setX(i,.08+.25*(1-r/3))});
 if(!z)return;
 z.t+=dt;
 if(z.t>=z.dur){W.lz=null;cloud.visible=false;return}
 const reach=Math.min(4200,16000*z.t);
 const target=camera.position.clone().addScaledVector(dir,4200);
 if(Number.isFinite(G.lock?.depth))target.copy(camera.position).addScaledVector(dir,G.lock.depth);
 dir.subVectors(target,pt).normalize();
 let len=reach,hit=null;
 function test(type,o,c,r){const d=entry(pt,dir,c,r);if(d<len){len=d;hit={type,o}}}
 for(const [i,o] of G.A.entries())if(o.alive)test('rock',i,o.p,o.s);
 F.solids?.each((o,c,r)=>test("solid",o,c,r));
 for(const e of targets.ships())if(e!==F.dock&&e.m.visible&&!e.dying&&!e.suck)test('ship',e,e.m.position,(e.hr??e.m.scale.x)*1.1);
 for(const e of targets.beasts)if(targets.ok(e))test('beast',e,e.pos,e.L*.34);
 if(F.life?.zone?.root.visible)for(const o of F.life.zone.sky.actors)if(o.hostile&&o.hp>0)test('manta',o,o.world,7);
 for(const o of F.life?.zone?.people||[])if(o.hostile&&o.hp>0&&o.world)test('local',o,o.world,7);
 ray.set(pt,dir);ray.near=.04;
 for(const b of F.planets){
 if(b.cutT>0||!b.mesh?.visible||entry(pt,dir,b.ctr,b.R*1.3)>len)continue;
 ray.far=len;b.mesh.updateWorldMatrix(true,false);
 const q=ray.intersectObject(b.mesh,false)[0];
 if(q&&q.distance<len){len=q.distance;hit={type:'planet',o:b}}}
 end.copy(pt).addScaledVector(dir,len);
 side.crossVectors(dir,camera.position.clone().sub(pt));if(side.lengthSq()<1e-6)side.crossVectors(dir,G.up);
 side.normalize();top.crossVectors(dir,side).normalize();
 beam.visible=true;beam.position.copy(pt).lerp(end,.5);beam.quaternion.setFromRotationMatrix(basis.makeBasis(dir,side,top));
 const env=Math.min(1,z.t*14,(z.dur-z.t)*4),width=(10+tier*4)*env;
 beam.scale.set(len,width,1);
 const u=beam.material.uniforms;u.uT.value=t;u.uA.value=env;u.tint.value.setHex(col);
 trail(col,(i,p,size)=>{const x=(i*.618+t*1.65)%1, spiral=tier>0&&i%3===0;
 const a=spiral?x*33-t*12+(tier===2?Math.PI*(i%2):0):i*17+t*7,r=spiral?.43:.14+.36*Math.sin(i*19+x*7);
 const f=x*x;
 p.setXYZ(i,f-.5,r*Math.cos(a),r*Math.sin(a)*width);
 size.setX(i,env*(.2+.65*(i%9)/9)*Math.min(1,8*x))});
 tip.visible=true;tip.position.copy(end);tip.scale.setScalar(width*(hit?2.6:1.3));tip.material.color.setHex(col);
 z.hit=hit?.type;z.len=len;
 if(hit&&t-last>.065){
 last=t;const m=decals[stamp++%decals.length];m.visible=true;m.position.copy(end).addScaledVector(dir,-.3);
 m.userData.until=t+1.15;m.scale.setScalar(15+8*tier);m.material.color.setHex(col);m.material.opacity=.85;
 burst(end,8,66,.34,1.8,col)}
 z.acc+=dt;
 while(z.acc+1e-8>=.2){z.acc-=.2;if(!hit)continue;
 const mult=[1,1.35,1.8][tier],o=hit.o;
 if(hit.type==='manta')F.life.zone?.sky.harm(o,2*mult);
 if(hit.type==='local')F.life.hit(o.world,1,2*mult);
 if(hit.type==='rock')G.astBreak(o,0);
 if(hit.type==='solid')F.solids.hit(o,2*mult,end);
 if(hit.type==='ship')targets.ship(o,2*mult,end,'beam');
 if(hit.type==='beast')targets.beast(o,1.4*mult,end)}
 }
 return {update,cloud,beam,reset(){for(const [b,q] of restore)b.quaternion.copy(q);restore.length=0}};
}
