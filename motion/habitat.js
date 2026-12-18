import * as T from 'three';
import {catalog,V,random,tau,model} from './grove.js';
const UP=V(0,1,0),sm=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
export function habitat(b,G,F,ground){
 const {scene,S,H}=G,root=new T.Group(),bank=catalog(b),mats=[],clock={value:0},light={value:new T.Color()},groups={},offset=new T.Object3D();
 scene.add(root);
 const J=b.eco===1,D=b.eco===2;
 let site=null,center=null,people=[],tokens=[],colliders=[],chief,fall,refresh=0,frame=new T.Matrix4(),inv=new T.Matrix4();
 function batch(name,count,anim=0){
  const glow=['flame','lights','gem','beacon'].includes(name);
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:name==='shadow',depthWrite:name!=='shadow',opacity:.34});
  if(!mat.transparent)mat.opacity=1;
  mat.onBeforeCompile=sh=>{
   sh.uniforms.clock=clock;sh.vertexShader='uniform float clock;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 base=instanceMatrix[3].xyz;
   float flow=clock*2.+base.x*.065+base.z*.11;
   transformed.x+=${anim.toFixed(3)}*max(0.,position.y)*(sin(flow)+.44*sin(flow*1.77));
   `)
  };mat.customProgramCacheKey=()=>name;
  mats.push(mat);
  const o=groups[name]=new T.InstancedMesh(bank[name],mat,count);o.frustumCulled=false;o.count=0;o.userData.glow=glow;root.add(o)
 }
 for(const k in bank)batch(k,k==='paver'?390:k.startsWith('grass')?2100:k.startsWith('tree')?200:160,k.startsWith('grass')?.21:k.startsWith('tree')?.017:0);
 function add(k,x,y,z,s=1,yaw=0,rx=0,rz=0){
  const o=groups[k];if(o.count>=o.instanceMatrix.count)return;
  offset.position.set(x,y,z);offset.rotation.set(rx,yaw,rz,'YXZ');offset.scale.setScalar(s);offset.updateMatrix();o.setMatrixAt(o.count++,offset.matrix)
 }
 function flush(){for(const o of Object.values(groups))o.instanceMatrix.needsUpdate=true}
 function height(x,z){
  const d=V(x,b.R*(site?1.013:1),z).transformDirection(frame),r=ground(b,d);
  return V().copy(d).multiplyScalar(r).add(b.ctr).applyMatrix4(inv).y
 }
 function solid(x,y,z,r,h){
  const p=V(x,y,z).applyMatrix4(frame);colliders.push(p.x,p.y,p.z,r,h)
 }
 function rebuild(s,n){
  if(root.userData.river){const m=root.userData.river;m.removeFromParent();m.geometry.dispose();m.material.dispose();root.userData.river=null}site=s;center=n.clone();colliders=[];people=[];tokens=[];chief=null;fall=null;
  const axis=s?s.axis:n,e=s?s.east:V(0,1,0).cross(axis);
  if(e.lengthSq()<.001)e.set(1,0,0).cross(axis);e.normalize();
  const south=e.clone().cross(axis),r=ground(b,axis);
  frame.makeBasis(e,axis,south).setPosition(axis.clone().multiplyScalar(r).add(b.ctr));inv.copy(frame).invert();
  root.position.setFromMatrixPosition(frame);root.quaternion.setFromRotationMatrix(frame);
  for(const o of Object.values(groups))o.count=0;
  const rand=random(s?s.seed:b.seed);
  const homes=[];
  if(s){
   for(let j=0;j<10;j++){
    const a=1.02+j*.462+rand()*.07,r=(j%2&&D?92:68)+rand()*25;
    const x=Math.sin(a)*r,z=Math.cos(a)*r,y=height(x,z),sc=.75+rand()*.52;
    homes.push({x,z});add('house',x,y-.35,z,sc,a+Math.PI);add('lights',x,y-.35,z,sc,a+Math.PI);
    add('shadow',x,y+.05,z,15*sc);solid(x,y,z,11.86*sc,27*sc)
   }
   const h=height(0,-121);
   add('tower',0,h,-121);solid(0,h,-121,11,54);
   if(!J)add('beacon',0,h+50,-121);
   for(let i=0;i<34;i++)for(let j=-2;j<3;j++){
    const x=j*4.8+rand(),z=142-i*4.74;
    add('paver',x,height(x,z)-.06,z,.88+.25*rand(),rand()*.44)
   }
   for(let i=0;i<114;i++){
    const a=i/114*tau,r=38+rand()*3,x=Math.sin(a)*r,z=Math.cos(a)*r;
    add('paver',x,height(x,z)-.08,z,1.28,a)
   }
   for(let j=0;j<8;j++){
    const x=j%2?14:-14,z=17+Math.floor(j/2)*30,y=height(x,z);
    add('lamp',x,y,z);add('flame',x,y,z);solid(x,y,z,.51,9)
   }
   for(let j=0;j<11;j++){
    const h=homes[j%10];
    people.push({id:j,x:j?h.x*.59:0,z:j?h.z*.59:21,home:h,person:true,phase:j*1.86,yaw:0,walk:0,sc:.94+rand()*.19})
   }
   chief=people[0];
   for(const [x,z] of [[-117,48],[76,133],[39,-136]])tokens.push(V(x,height(x,z)+3,z));
   if(!D)fall=waterfall(add,solid,height,b)
  }
  for(let i=0;i<16;i++){
   const a=tau*i/16,d=s?125+rand()*92:42+rand()*124;
   const x=d*Math.sin(a),z=d*Math.cos(a),hostile=i>0&&i<=(D?5:J?2:3);
   if(s?.defeated.has(i)||(!s&&ground(b,V(x,b.R,z).transformDirection(frame))<=b.R+.65))continue;
   people.push({x,z,id:i,home:{x,z},hostile,phase:a,yaw:a,sc:hostile?1.4:1,walk:0,hp:3,cool:0,warn:0})
  }
  b.col=colliders;refresh=0;flush()
 }
 function scatter(n){
  for(const [key,o] of Object.entries(groups))if(/^(grass|stone|tree)/.test(key))o.count=0;
  const cols=colliders.slice(),origin=H.pos.clone().applyMatrix4(inv);
  // Stable global directions on a cube grid around the current view.
  const major=Math.abs(n.x)>Math.abs(n.y)?0:1,ax=Math.abs(n.getComponent(major))>Math.abs(n.z)?major:2;
  const i=(ax+1)%3,j=(ax+2)%3,a=Math.abs(n.getComponent(ax)),sign=Math.sign(n.getComponent(ax));
  const d=V(),pos=V();
  for(const grass of [false,true]){
   const step=grass?3.7:D?36:J?22:27,N=b.R/step,X=Math.floor(n.getComponent(i)/a*N),Y=Math.floor(n.getComponent(j)/a*N);
   const lim=grass?38:17;
   for(let x=X-lim;x<=X+lim;x++)for(let y=Y-lim;y<=Y+lim;y++){
    const rand=random(Math.imul(x,73856093)^Math.imul(y,19349663)^b.seed);
    if(rand()<(grass?(D?.78:.19):.21))continue;
    d.setComponent(ax,sign).setComponent(i,(x+rand())/N).setComponent(j,(y+rand())/N).normalize();
    const r=ground(b,d);if(r<b.R+.6)continue;
    pos.copy(d).multiplyScalar(r).add(b.ctr).applyMatrix4(inv);
    const X0=pos.x,Z0=pos.z,dist=Math.hypot(X0-origin.x,Z0-origin.z);
    if(dist>step*lim)continue;
    if(site&&((Math.abs(Math.hypot(X0,Z0)-39)<6)||(Math.abs(X0)<(grass?13:43)&&Z0>0&&Z0<214)||Math.hypot(X0,Z0)<(grass?21:110)||(!D&&Math.abs(X0+49)<18&&Z0<103&&Z0> -156)))continue;
    const k=rand()*4|0,tree=!grass&&rand()<(J?.9:D?.23:.68),scale=(.74+rand()*.82)*(tree&&J?1.43:1);
    add((grass?'grass':tree?'tree':'stone')+k,X0,pos.y-(tree?.85:.06),Z0,scale,rand()*tau);
    if(tree&&dist<204){const q=pos.applyMatrix4(frame);cols.push(q.x,q.y,q.z,scale*1.43,scale*18)}
   }
  }
  b.col=cols;refresh=1;last.copy(n);flush()
 }
 const last=V(),actorKeys=['body0','body1','body2','arm','leg','beast0','beast1','shadow','gem'];
 function hit(p,r,dmg=1,dir=null){
  for(const o of people){
   if(!root.visible||!o.hostile||o.hp<=0||!o.world)continue;
   const v=o.world.clone().sub(p);if(v.length()>r+6||dir&&v.normalize().dot(dir)<.12)continue;
   o.hp-=dmg;G.burst(o.world,5,21,.23,1.3,0xff8844);
   if(o.hp<=0){site?.defeated.add(o.id);F.res+=6;G.SFX.hit?.()}
   return true
  }
  return false
 }
 function update(dt,n,day,use,alt){
  clock.value=S.t;
  const s=b.sites.reduce((a,x)=>x.axis.distanceToSquared(n)<a.axis.distanceToSquared(n)?x:a);
  const distance=n.distanceTo(s.axis)*b.R,here=distance<590?s:null;
  root.visible=alt<1120;
  const toward=s.axis.clone().sub(n);
  const bearing=Math.atan2(-toward.dot(G.right),toward.dot(G.fwd));
  const hint='Osada  '+['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(bearing*4/Math.PI)+8)%8]+' '+Math.round(Math.acos(Math.min(1,n.dot(s.axis)))*b.R)+' m';
  if(!root.visible){b.col=[];refresh=0;return hint}
  if(!center||here!==site||(!site&&n.distanceTo(center)*b.R>215))rebuild(here,n);
  if(!refresh||last.distanceTo(n)*b.R>42)scatter(n);
  light.value.setRGB(.116+.98*day,.18+.89*day,.32+.61*day);
  for(const o of Object.values(groups)){
   if(o.userData.glow)o.material.color.setScalar(1.37+1.6*(1-day));else o.material.color.copy(light.value)
  }
  for(const k of actorKeys)groups[k].count=0;groups.flame.count=site?8:0;
  const local=H.pos.clone().applyMatrix4(inv),t=S.t;let warn=false;
  for(const o of people){
   if(o.hp<=0)continue;
   const h=o.home,dx=local.x-o.x,dz=local.z-o.z,L=Math.hypot(dx,dz),close=L<83&&F.landed===b;
   let tx=h.x*(o.person?.53:1)+Math.sin(t*.21+o.phase)*17,tz=h.z*(o.person?.53:1)+Math.cos(t*.17+o.phase)*14,speed=o.person?5:7;
   if(o.person&&day<.23){tx=h.x*.75;tz=h.z*.75}
   if(o===chief){tx=0;tz=21}
   if(!o.person&&close){
    if(o.hostile){
     tx=local.x;tz=local.z;speed=23;o.cool=Math.max(0,o.cool-dt);
     if(L<14&&!o.cool&&!o.warn)o.warn=.74;
     if(o.warn){speed=0;warn=true;o.warn=Math.max(0,o.warn-dt);if(!o.warn){o.cool=2.1;if(L<16&&F.ja<7&&!S.over)G.hurt(7)}}
    }else if(L<37){tx=o.x-dx;tz=o.z-dz;speed=29}
   }else o.warn=0;
   const len=Math.hypot(tx-o.x,tz-o.z),yaw=Math.atan2(tx-o.x,tz-o.z),ds=Math.min(speed*dt,len);
   const angle=o===chief&&L<48?Math.atan2(dx,dz):len>.25?yaw:o.yaw;
   o.yaw+=Math.atan2(Math.sin(angle-o.yaw),Math.cos(angle-o.yaw))*(1-Math.exp(-7*dt));
   const x=o.x+Math.sin(yaw)*ds,z=o.z+Math.cos(yaw)*ds;
   const probe=V(x,0,z).applyMatrix4(frame);let blocked=false;
   for(let k=0;k<colliders.length;k+=5)if((probe.x-colliders[k])**2+(probe.y-colliders[k+1])**2+(probe.z-colliders[k+2])**2<(colliders[k+3]+2)**2){blocked=true;break}
   if(!site&&ground(b,V(x,b.R,z).transformDirection(frame))<b.R+.6)blocked=true;
   if(!blocked){o.x=x;o.z=z;o.walk+=ds*.46}
   const y=height(o.x,o.z),sc=o.sc,phase=ds>.01&&!blocked?Math.sin(o.walk)*.68:0;
   o.world=V(o.x,y+4,o.z).applyMatrix4(frame);
   const put=(name,a,h,z,rx=0,rz=0)=>add(name,o.x+sc*(a*Math.cos(o.yaw)+z*Math.sin(o.yaw)),y+h*sc,o.z+sc*(z*Math.cos(o.yaw)-a*Math.sin(o.yaw)),sc,o.yaw,rx,rz);
   const bob=.12*Math.sin(t*2+o.phase)+.29*Math.abs(phase);
   put(o.person?'body'+o.id%3:o.hostile?'beast1':'beast0',0,3.05+bob,0,o.warn?-.32:0);
   add('shadow',o.x,y+.12,o.z,o.person?2.54:4.38);
   for(const side of [-1,1]){
    if(o.person){put('leg',side*.75,3,0,phase*side);put('arm',side*1.71,5.75+bob,0,-phase*side,o===chief&&side===1&&L<34?2.17+.27*Math.sin(t*6):side*.14)}
    else for(const pair of [-1,1])put('leg',side*1.28,3,pair*2.35,phase*side*pair)
   }
   if(o.warn)add('flame',o.x,y+6,o.z,.99);
  }
  groups.sails.count=groups.wing.count=0;
  if(site&&D)add('sails',0,height(0,-121)+36,-110,1,0,0,t*.53);
  if(site&&day>.24)for(let j=0;j<9;j++){
   const a=t*.3+j*.14,flap=Math.sin(t*7+j)*.58;
   for(let side=0;side<2;side++)add('wing',Math.sin(a)*100+j*6,56+Math.sin(j)*5+3*Math.sin(a*4),Math.cos(a)*84,1,a+side*Math.PI,0,flap)
  }
  groups.wing.instanceMatrix.needsUpdate=groups.sails.instanceMatrix.needsUpdate=true;
  if(fall)fall(t,day);
  let text=hint;
  if(site&&F.landed===b){
   const count=site.taken.toString(2).split('1').length-1,near=chief.world.distanceTo(H.pos)<19;
   text=['','Przystań Korzeni','Studnie Ochry','Port Mgieł'][b.eco]+'  ·  '+(site.id+1);
   if(use&&near){
    if(!site.quest){site.quest=1;G.msg('Strażnik osady','Odszukaj trzy turkusowe nasiona i wróć do mnie')}
    else if(count===3&&site.quest===1){site.quest=2;F.res+=55;S.hp=Math.min(100,S.hp+30);G.SFX.win?.();G.msg('Osada wdzięczna','+55 materii   ·   +30 zdrowia')}
   }
   let dest=chief.world.clone().applyMatrix4(inv),best=Infinity;
   if(site.quest===1)tokens.forEach((v,i)=>{
    if(site.taken&(1<<i))return;
    const d=v.distanceTo(local);
    if(d<9){site.taken|=1<<i;G.SFX.seal?.();return}
    if(d<best){best=d;dest=v}
    add('gem',v.x,v.y+Math.sin(3*t+i),v.z,1.5,t);
   });
   const vec=dest.clone().applyMatrix4(frame).sub(H.pos),a=Math.atan2(-vec.dot(G.right),vec.dot(G.fwd));
   const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(a*4/Math.PI)+8)%8];
   const dist=arrow+' '+Math.round(vec.length())+' m';
   text+='\n'+(site.quest===2?'Szlak odnowiony':site.quest&&count<3?'Nasiona '+count+'/3   '+dist:near?'G  ·  Porozmawiaj':'Strażnik   '+dist)
  }
  if(warn)text+='\n⚠  Atak! Odskocz';
  for(const k of [...actorKeys,'flame'])groups[k].instanceMatrix.needsUpdate=true;
  return text
 }
 return {update,hit,get people(){return people},get site(){return site},get tokens(){return tokens},frame,root,dispose(){
  b.col=[];root.removeFromParent();for(const o of root.children){o.geometry.dispose();o.material.dispose();o.dispose?.()}
 }}
 function waterfall(add,solid,height,b){
  const x=-49,z=-129,y=height(x,z);
  add('cliff',x,y,z);
  solid(x,y,z,24,39);for(const d of [-19,19])solid(x+d,y,z-4,12,31);
  const pts=[],uv=[],ix=[];
  for(let j=0;j<=128;j++){
   const f=j/128,v=z+22+f*240,u=x+9*Math.sin(f*11),w=4+3*Math.sin(f*9)**2+5*Math.exp(-f*22);
   for(const side of [-1,1]){
    const q=u+side*w;
    pts.push(q,height(q,v)+.49,v);uv.push((side+1)/2,f*12)
   }
   const i=j*2;if(j)ix.push(i-2,i-1,i,i,i-1,i+1)
  }
  const i=pts.length/3;
  pts.push(x-6,y+34,z+12,x+6,y+34,z+12,x-6,y+.37,z+24,x+6,y+.37,z+24);
  uv.push(0,0,1,0,0,3,1,3);ix.push(i,i+1,i+2,i+1,i+3,i+2);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:clock,light},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 v;uniform vec3 light;uniform float t;void main(){float a=v.y*16.-t*9.+sin(64.*v.x+sin(v.y*6.))*1.3+sin(v.x*91.-v.y*9.);
   float k=.36+.23*sin(a)+.11*sin(v.y*47.-t*12.+v.x*30.);
   float f=smoothstep(.93,1.13,abs(v.x-.5)*2.+k*.25);
   gl_FragColor=vec4(mix(mix(vec3(.015,.23,.32),vec3(.051,.46,.54),k),vec3(.65,.77,.81),f)*light,1.);}`});
  const m=new T.Mesh(g,mat);root.add(m);root.userData.river=m;
  return (t,day)=>{if(Math.random()<.54&&m.visible){const p=V(x+Math.sin(t*41)*6,y+1,z+24).applyMatrix4(frame);G.emit(p.x,p.y,p.z,...site.axis.clone().multiplyScalar(5).toArray(),.64,.8,0xb4ffff)}}
 }
}
