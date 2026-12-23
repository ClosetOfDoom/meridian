import {serpentRig} from './pantheon-serpent.js';
import {skinAttributes,skinUniforms,skinChunk} from './pantheon-skin.js';
// Spotkanie z Lewiatanem (PANTHEON). Osobliwość gracza trafia naturalną czarną dziurę:
// ZAPAŚĆ (destabilizacja i zanik) → PRZEBUDZENIE (rozdarcie przestrzeni, cień stwora za rozdarciem,
// wynurzenie głowy, ciało podąża, opłata arenę) → trzy fazy walki.
// Każdy atak: antycypacja → telegraf (pierścień, napis) → okno uniku (Y) → okno obrażeń → odpoczynek
// (ODSŁONIĘTY ×2 = okno kontry). Źródło opuszcza rejestr grawitacji przy uderzeniu; wraca po przegranej.
export const EMERGE=7,SINK=1.6,REACH=.3;
export function breach(G,F,b,source,animate,finish){
 const {THREE:T,H,S,scene,burst,SFX,hurt}=G;
 const V=(...a)=>new T.Vector3(...a),worldUp=V(0,1,0),origin=source.ctr.clone();
 const initial=source.g.quaternion.clone();
 const out=H.pos.clone().sub(origin).normalize(),side=V().crossVectors(worldUp,out).normalize();
 if(side.lengthSq()<.5)side.set(1,0,0);
 const up=V().crossVectors(out,side).normalize();
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const at=(a,h,d)=>origin.clone().addScaledVector(side,a).addScaledVector(up,h).addScaledVector(out,d);
 // trasa wynurzenia: z wnętrza przez płaszczyznę rozdarcia, potem ciało opłata arenę (ok. 230° wokół gracza)
 const route=new T.CatmullRomCurve3([
  at(0,0,-3100),at(0,0,-650),at(0,0,0),at(40,70,420),at(150,230,800),
  // dalej okrąg R=1000 wokół gracza (d=2250): od prawego przodu, za plecami, do lewej flanki
  at(643,330,1484),at(985,260,2076),at(866,180,2750),at(342,100,3190),at(-342,60,3190),at(-866,100,2750),at(-1000,160,2250),at(-940,200,1908)
 ],false,'centripetal');
 route.arcLengthDivisions=2048;
 const length=route.getLength();
 // długość łuku w punkcie przecięcia płaszczyzny rozdarcia
 let sP=0;{const pts=route.getSpacedPoints(2048);for(let i=1;i<pts.length;i++)if(pts[i].clone().sub(origin).dot(out)>=0){sP=length*i/2048;break}}
 // klucze (czas → łuk); interpolacja Hermite'a monotoniczna, bez zatrzymań na kluczach
 const keys=[[0,sP-300],[.8,sP-40],[1.5,sP+330],[2.3,sP+450],[EMERGE-1.2,length-700],[EMERGE,length-200]];
 const slopes=keys.map((k,i)=>{
  if(i===0||i===keys.length-1)return 0;
  const a=(k[1]-keys[i-1][1])/(k[0]-keys[i-1][0]),c=(keys[i+1][1]-k[1])/(keys[i+1][0]-k[0]);
  return a*c<=0?0:2/(1/a+1/c);
 });
 function headArc(t){
  t=Math.max(0,Math.min(EMERGE,t));let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;
  const [t0,s0]=keys[i],[t1,s1]=keys[i+1],h=t1-t0,x=(t-t0)/h,x2=x*x,x3=x2*x;
  return (2*x3-3*x2+1)*s0+(x3-2*x2+x)*h*slopes[i]+(-2*x3+3*x2)*s1+(x3-x2)*h*slopes[i+1];
 }
 const rig=serpentRig(T,b,{out,side,up});
 const plane=new T.Vector4(out.x,out.y,out.z,-origin.dot(out));
 const cut={value:plane},edge={value:1},ghost={value:0},flick={value:0};
 const sk=skinUniforms(T);
 b.g.traverse(o=>{
  if(!o.isMesh)return;
  if(o.isSkinnedMesh)skinAttributes(T,o);
  o.material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{abyPlane:cut,abyEdge:edge,abyGhost:ghost,abyFlick:flick});
   if(o.isSkinnedMesh)skinChunk(s,sk);
   s.vertexShader='varying float abyssD; uniform vec4 abyPlane;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n abyssD=dot(abyPlane,modelMatrix*vec4(transformed,1.));');
   s.fragmentShader='varying float abyssD; uniform float abyEdge,abyGhost,abyFlick;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
    // za rozdarciem: ciemny cień z fioletową poświatą (stwór częściowo widoczny), głębiej nic
    'if(abyEdge>0.){if(abyssD<0.){if(abyssD<-abyGhost)discard;float gk=1.+abyssD/max(abyGhost,1.);outgoingLight=outgoingLight*.06+vec3(.25,.05,.55)*gk*gk;}else outgoingLight+=vec3(2.,.57,3.)*exp(-abyssD*.043)*abyEdge;}\n'+
    // faza III: niestabilność, pasma rozpadu biegnące po ciele
    'if(abyFlick>0.){float band=sin(abyssD*.021-abyFlick*7.)*sin(abyssD*.0057+abyFlick*3.1);outgoingLight+=vec3(1.6,.42,.12)*smoothstep(.82,.98,band)*min(1.,abyFlick);}\n#include <opaque_fragment>');
  };
  o.material.customProgramCacheKey=()=> 'pantheon-abyss';
  o.material.needsUpdate=true;
 });
 // --- rozdarcie przestrzeni ---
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
 tear.position.copy(origin);tear.lookAt(H.pos);scene.add(tear);tear.visible=false;
 // PERF: stałe światło z gry (G.abyssLight, intensywność 0 poza walką): dodanie/usunięcie światła zmienia liczbę świateł,
 // a z nią klucz programu każdego oświetlanego materiału = rekompilacja całej sceny przy wejściu i wyjściu z Otchłani
 const shared=G.abyssLight,light=shared||new T.PointLight(0xb27aff,1,2500,1.3);
 if(shared){light.color.set(0xb27aff);light.intensity=1;light.distance=2500;light.decay=1.3}else scene.add(light);
 const mark=new T.Mesh(new T.RingGeometry(.92,1,64),new T.MeshBasicMaterial({color:0xff6934,side:T.DoubleSide,transparent:true,depthWrite:false}));
 scene.add(mark);mark.visible=false;
 // wir grawitacyjny przed paszczą (faza II)
 const vortex=new T.Mesh(new T.RingGeometry(.35,1,64,1),new T.ShaderMaterial({uniforms:{t:{value:0},k:{value:0}},transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float t,k;void main(){float r=length(p),a=atan(p.y,p.x);float s=.5+.5*sin(a*7.+8./(r+.15)+t*9.);
   float m=smoothstep(.35,.5,r)*(1.-smoothstep(.75,1.,r));gl_FragColor=vec4(vec3(.62,.25,1.)*s*m*k*1.4+vec3(1.,.6,.3)*pow(s,8.)*m*k,1.);}`}));
 scene.add(vortex);vortex.visible=false;
 const balls=[],shards=[],old=H.pos.clone(),from=V(),target=V(),end=V(),axis=V(),dest=V(),mouth=V();
 const geo=new T.IcosahedronGeometry(20,1),mat=new T.MeshBasicMaterial({color:0xffd998});
 const halo=new T.MeshBasicMaterial({color:0xff287f,transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false});
 const shardGeo=new T.OctahedronGeometry(26,0),shardMat=new T.MeshBasicMaterial({color:0xc58cff});
 // pancerz fazy II: płyty na kościach, które promień i strzały trafiają osobno (Spine05/10/15)
 const plateGeo=new T.OctahedronGeometry(.032,0),plateMat=new T.MeshStandardMaterial({color:0x1c1226,emissive:0x5a2cc0,emissiveIntensity:.35,metalness:.7,roughness:.3,flatShading:true});
 const coreMat=new T.MeshBasicMaterial({color:0xffb25a,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 const coreGeo=new T.SphereGeometry(.03,16,12);
 const plates=[];
 let age=0,phase=1,count=0,done=false,hit=false,away=0,pulse=0,chain=0,theta=0,jaw=0,shock=-1,shed=0,seeded=false;
 let dodged=false,xHeld=false,dashTime=.32,firstCircle=true;
 const dash=V(),vel=V(),acc=V(),tmp=V(),tmp2=V(),lookV=V().copy(out).negate();
 function evade(dt){
  const down=!!G.keys.KeyY;
  if(down&&!xHeld&&!dodged&&mark.visible){
   dodged=true;dashTime=0;
   const lateral=V().crossVectors(axis,worldUp).normalize();
   if(lateral.lengthSq()<.5)lateral.copy(side);
   if(b.state==='volley')dash.crossVectors(lateral,axis).normalize();
   else if(b.state==='nova')dash.copy(up);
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
 const api={update,hit:damage,cancel:()=>close(b.hp<=0),open:false,source,rig,route,
  get phase(){return phase},get plates(){return plates},get shards(){return shards},get shock(){return shock},
  timeline:{sink:SINK,emerge:EMERGE,sP,length},fx:{ghost,edge,flick,tear:u,tearMesh:tear,vortex,mark,light}};
 const names={sink:'ZAPAŚĆ',tele:'SZARŻA  ·  Y UNIK W BOK',lunge:'KŁY',recover:'ODSŁONIĘTY  ·  ×2',
  volley:'SALWA  ·  Y W GÓRĘ',well:'GRAWITACJA  ·  UCIEKAJ',nova:'ROZBŁYSK  ·  Y W GÓRĘ',fall:'ROZPAD'};
 const circleNames=['','OBSERWACJA','KRĄŻENIE','POŚCIG'];
 function pick(){
  // rotacja ataków zależna od fazy; licznik zerowany przy zmianie fazy
  const seq=phase===1?['tele']:phase===2?['volley','well','tele']:['tele','nova','tele','volley'];
  return seq[count++%seq.length];
 }
 function enter(state){
  b.state=state;b.t=0;
  if(state==='tele'||state==='volley'||state==='nova'||state==='well'){
   dodged=false;target.copy(H.pos);from.copy(b.pos);axis.copy(target).sub(from).normalize();
   end.copy(target).addScaledVector(axis,40);SFX.roar?.();
  }
  // kości czaszki (Spine19) leżą z tyłu głowy; pysk sięga REACH dalej. Szczęki zamykają się tuż za celem,
  // głowa nie przelatuje przez gracza ani kamerę.
  if(state==='lunge'){hit=false;from.copy(b.pos);axis.copy(target).sub(from).normalize();end.copy(target).addScaledVector(axis,40-REACH*b.L);SFX.boom?.(.6)}
  if(state==='nova'){shock=-1;hit=false}
  if(state==='fall'){
   api.open=false;clear();SFX.roar?.();from.copy(b.pos);dest.copy(b.pos);
   plane.set(out.x,out.y,out.z,-out.dot(from)+2750);edge.value=1;ghost.value=0;
  }
 }
 function close(win){
  if(done)return;done=true;clear();F.rift=null;
  for(const x of [tear,mark,vortex]){scene.remove(x);x.material.dispose();x.geometry.dispose()}
  if(shared)light.intensity=0;else scene.remove(light);for(const x of [geo,mat,halo,shardGeo,shardMat,plateGeo,plateMat,coreMat,coreGeo])x.dispose();
  b.g.traverse(o=>{if(o.isMesh)o.material.dispose();if(o.isSkinnedMesh)o.skeleton.dispose()});
  b.mx?.stopAllAction();
  source.g.visible=source.halo.visible=!win;if(source.swarm)source.swarm.mesh.visible=!win;
  if(source.disk?.userData.uB!==undefined)source.disk.material.uniforms.uB.value=source.disk.userData.uB;
  if(!win){source.g.quaternion.copy(initial);source.g.scale.setScalar(1);source.halo.scale.setScalar(1);source.consumed=false;F.bhs.push(source)}
  finish(win);
 }
 function plateAt(p){
  if(!rig||phase<2||!p)return null;
  if(p.distanceTo(b.pos)<b.L*.3)return null;
  let best=null,bd=b.L*.2;
  for(const q of plates){const d=rig.joint(q.i,tmp2).distanceTo(p);if(d<bd){bd=d;best=q}}
  return best;
 }
 function damage(n,p){
  if(!api.open||done||n<=0)return;
  const q=plateAt(p);
  if(q&&q.hp>0){
   // płyta pancerza przyjmuje trafienie; po rozbiciu odsłania rdzeń (słaby punkt ×2)
   q.hp=Math.max(0,q.hp-Math.min(8,n));q.flash=.2;burst(p,10,120,.35,4,0xb98cff);SFX.hit?.();
   if(!q.hp){
    q.bone.remove(q.shell);burst(rig.joint(q.i,tmp2),60,420,.9,9,0xd7a0ff);SFX.boom?.(.5);
    q.core=new T.Mesh(coreGeo,coreMat);q.bone.add(q.core);
   }
   return;
  }
  const k=b.state==='recover'||(q&&!q.hp)?2:1;
  b.hp=Math.max(0,b.hp-Math.min(8,n)*k);
  pulse=.15;burst(p||b.pos,14,140,.43,5,k>1?0xffe08a:0xffbb60);SFX.hit?.();
  if(!b.hp)enter('fall');
 }
 function armor(){
  if(!rig)return;
  for(const i of [5,10,15]){
   const bone=rig.bone[i],shell=new T.Group();
   for(let k=0;k<6;k++){const m=new T.Mesh(plateGeo,plateMat);const a=k/6*6.283;m.position.set(Math.cos(a)*.03,.012*(k%2),Math.sin(a)*.03);m.scale.set(1.3,1.9,.45);m.lookAt(0,m.position.y,0);shell.add(m)}
   bone.add(shell);plates.push({i,bone,shell,hp:4,flash:0,core:null});
  }
 }
 function clear(){
  for(const q of balls)scene.remove(q.o);balls.length=0;
  for(const q of shards)scene.remove(q.o);shards.length=0;
  for(const q of plates){q.bone.remove(q.shell);if(q.core)q.bone.remove(q.core)}
 }
 function fire(){
  const right=V().crossVectors(axis,worldUp).normalize();if(right.lengthSq()<.5)right.copy(side);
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
 // ruch głowy: tłumiona sprężyna z ograniczeniem przyspieszenia i prędkości (organiczne przyspieszanie)
 function steer(dt,w,vmax,amax=2600){
  const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;
  // głowa omija własne ciało (bez przenikania przez tułów przy zawracaniu)
  if(rig&&b.g.visible)for(let k=0;k<=13;k++){
   tmp.subVectors(b.pos,rig.joint(k,tmp2));const d=tmp.length();
   if(d<420&&d>1)dest.addScaledVector(tmp,(420-d)*2.2/d);
  }
  acc.setScalar(0);
  for(let k=0;k<n;k++){
   tmp.subVectors(dest,b.pos).multiplyScalar(w*w).addScaledVector(vel,-2*w);
   const a=tmp.length();if(a>amax)tmp.multiplyScalar(amax/a);
   acc.addScaledVector(tmp,1/n);
   vel.addScaledVector(tmp,h);const v=vel.length();if(v>vmax)vel.multiplyScalar(vmax/v);
   b.pos.addScaledVector(vel,h);
  }
 }
 function orbit(dt,R,h,rate){
  // okrąg wokół gracza w płaszczyźnie areny; przód (theta=0) = w stronę dawnej czarnej dziury
  theta+=rate*dt;
  dest.copy(H.pos).addScaledVector(out,-R*Math.cos(theta)).addScaledVector(side,R*Math.sin(theta)).addScaledVector(up,h);
 }
 function update(dt){
  if(done||dt<=0)return;
  away=origin.distanceTo(H.pos)>9500?away+dt:0;
  if(S.over||away>3||F.landed||F.dock){api.cancel();return}
  age+=dt;b.t+=dt;pulse=Math.max(0,pulse-dt);
  const t=b.t,st=b.state,prev=b.pos.clone();
  const next=b.hp<=b.max*.3?3:b.hp<=b.max*.6?2:1;
  if(api.open&&next>phase){
   phase=next;count=0;burst(b.pos,88,540,1,12,0xff8844);SFX.roar?.();S.shake=Math.max(S.shake,.5);
   if(phase===2)armor();
  }
  const wind=phase===3?.82:1.24;
  mark.visible=st==='tele'||st==='volley'||(st==='nova'&&t<1.1)||(st==='well'&&t<1);
  evade(dt);
  let wave=80,heave=30,speed=2.4,coil=0,bank=0,headRate=7,stiff=.5,jt=-.12;
  lookV.lerp(tmp.subVectors(H.pos,b.pos).normalize(),1-Math.exp(-dt*3)).normalize();
  if(st==='sink'){
   // destabilizacja: drżenie, przyspieszający wir, rozjarzony dysk, potem zanik
   const k=t<1.15?1+.11*Math.sin(t*38)*ease(t/1.15):1-ease((t-1.15)/.45);
   source.g.scale.setScalar(Math.max(0,k));source.halo.scale.setScalar(Math.max(0,k*(1+.25*ease(t/1.15))));source.g.rotateY(dt*(4+t*16));
   if(source.disk){source.disk.userData.uB??=source.disk.material.uniforms.uB.value;source.disk.material.uniforms.uB.value=source.disk.userData.uB*(1+1.6*ease(t/1.15)*(.6+.4*Math.sin(t*61)))}
   F.rift={pos:origin,r:source.Rs*(2.2+2.6*ease(t/SINK)),k:.4+.6*ease(t/SINK),swirl:2.5*ease(t/SINK)};
   S.shake=Math.max(S.shake,.12*ease(t/1.15));
   if(t>=SINK){
    source.g.visible=source.halo.visible=false;if(source.swarm)source.swarm.mesh.visible=false;enter('emerge');
    burst(origin,155,720,1.5,11,0xdf92ff);SFX.roar?.();S.shake=Math.max(S.shake,.42);
   }
  }else if(st==='emerge'){
   b.g.visible=true;
   if(rig){
    if(!seeded){seeded=true;const n=Math.ceil(length/12);rig.seed(route.getSpacedPoints(n).filter((p,i)=>i*length/n<=headArc(0)))}
    const s=Math.min(1,headArc(t)/length);
    route.getPointAt(s,b.pos);rig.push(b.pos);
    const tan=route.getTangentAt(s);
    // przy wynurzeniu głowa patrzy wzdłuż trasy, w zawahaniu (1.5–2.6 s) na gracza
    const stare=ease((t-1.3)/.5)*(1-ease((t-2.5)/.5));
    lookV.copy(tan).lerp(tmp.subVectors(H.pos,b.pos).normalize(),stare).normalize();
    wave=70*ease((t-2.4)/1.6);heave=24*ease((t-2.4)/1.6);stiff=.8;headRate=5;
    jt=t<1.2?-.05:t<2.5?.24:-.1;vel.setScalar(0);
   }else b.pos.copy(origin).addScaledVector(out,-910+ease(t/EMERGE)*1630);
   ghost.value=520*ease((t-.1)/.6)*(1-ease((t-1.6)/.8));
   F.rift={pos:origin,r:source.Rs*(4.8-3.2*ease(t/2.5)),k:1-ease((t-1.5)/1.6),swirl:2.5*(1-ease(t/2.5))};
   if(t>=EMERGE){
    edge.value=0;ghost.value=0;F.rift=null;api.open=true;
    tmp.subVectors(b.pos,H.pos);theta=Math.atan2(tmp.dot(side),-tmp.dot(out));
    enter('circle');
   }
  }else if(st==='circle'){
   const R=phase===1?1500-250*ease(t/2):phase===2?1300:950;
   const rate=phase===1?.26+.12*Math.cos(age*.4):phase===2?.45:.8;
   orbit(dt,R,(phase===3?120:260)*Math.sin(age*.6),rate);
   if(phase===3)dest.addScaledVector(H.gv,.6);
   steer(dt,phase===1?1.05:phase===2?1.3:1.8,phase===1?650:phase===2?900:1300);
   if(vel.lengthSq()>100)lookV.lerp(tmp.copy(vel).normalize(),.35);
   lookV.lerp(tmp.subVectors(H.pos,b.pos).normalize(),.45).normalize();
   wave=phase===1?95:phase===2?110:125;speed=phase===1?2.2:phase===2?2.8:3.6;jt=-.12+.06*Math.sin(age*1.3);
   const hold=firstCircle?1.3:phase===3?1.05:phase===2?1.8:2.2;
   if(t>hold){firstCircle=false;chain=phase===3?1:0;enter(pick())}
  }else if(st==='tele'){
   // antycypacja: głowa cofa się i skręca ciało w S, paszcza otwiera się do ataku
   const k=ease(t/wind),k0=ease((t-dt)/wind);
   // głowa cofa się po własnej ścieżce (ciało zbiera się jak sprężyna), potem lekko unosi
   if(rig){rig.retract(220*(k-k0));vel.setScalar(0);dest.copy(b.pos)}
   else{dest.copy(from).addScaledVector(axis,-220*k);steer(dt,3.2,700,5000)}
   lookV.copy(axis);coil=.8*k;wave=40;speed=1.4;jt=.05+.2*k;headRate=12;
   if(t>=wind)enter('lunge');
  }else if(st==='lunge'){
   const x=Math.min(1,t/.84),f=1-Math.pow(1-x,3);
   b.pos.lerpVectors(from,end,f);vel.copy(axis).multiplyScalar(300);
   if(!hit&&touches(tmp2.copy(prev).addScaledVector(axis,REACH*b.L),tmp.copy(b.pos).addScaledVector(axis,REACH*b.L),118)){hit=true;strike(32)}
   lookV.copy(axis);wave=15;speed=4.7;headRate=14;stiff=.9;
   jt=x<.72?.26:-.34;
   if(t>=.85){if(chain>0&&!hit){chain--;enter('tele')}else enter('recover')}
  }else if(st==='recover'){
   // okno kontry: głowa cofa się powoli, opada, paszcza bezwładna
   if(rig&&t<.7){rig.retract(1700*(1-t/.7)*dt);vel.setScalar(0);dest.copy(b.pos).addScaledVector(up,-120)}
   else steer(dt,1.1,200,700);
   lookV.lerp(tmp.copy(axis).addScaledVector(up,-.45).normalize(),.1).normalize();
   wave=45;speed=1.1;jt=.12+.05*Math.sin(t*9)*Math.exp(-t*1.5);bank=.25*Math.sin(t*2.3);
   if(t>2.05)enter('circle')
  }else if(st==='volley'){
   const k=ease(t/wind);
   dest.copy(from).addScaledVector(up,260*k).addScaledVector(axis,-90*k);
   steer(dt,2.6,600,4000);
   lookV.copy(axis);heave=160*k;wave=50;jt=.06+.18*k;
   if(t>=wind){fire();enter('circle')}
  }else if(st==='well'){
   // manipulacja grawitacją: wir w paszczy wciąga gracza; odłamki krążą wokół wiru
   dest.copy(from);steer(dt,2,300,1500);lookV.subVectors(H.pos,b.pos).normalize();
   mouth.copy(b.pos).addScaledVector(lookV,b.L*REACH);
   jt=.26;wave=60;
   const pull=t<1||t>=3.4?0:ease((t-1)/.4);
   if(t>=1&&t<3.4&&!shards.length){
    for(let i=0;i<5;i++){const o=new T.Mesh(shardGeo,shardMat);scene.add(o);shards.push({o,a:i/5*6.283,r:420})}
   }
   if(pull>0){
    tmp.subVectors(mouth,H.pos);const d=tmp.length();
    if(d>1)H.pos.addScaledVector(tmp.normalize(),Math.min(d-1,210*pull*dt));
   }
   const e1=V().crossVectors(lookV,worldUp).normalize();if(e1.lengthSq()<.5)e1.copy(side);const e2=V().crossVectors(lookV,e1);
   for(let i=shards.length-1;i>=0;i--){
    const q=shards[i];q.a+=dt*1.5;q.r=Math.max(140,q.r-dt*70);
    q.o.position.copy(mouth).addScaledVector(e1,Math.cos(q.a)*q.r).addScaledVector(e2,Math.sin(q.a)*q.r);q.o.rotation.x+=dt*4;
    if(q.o.position.distanceTo(H.pos)<62){strike(8);scene.remove(q.o);shards.splice(i,1)}
   }
   if(t>=3.4){
    if(mouth.distanceTo(H.pos)<260)strike(20);
    for(const q of shards)scene.remove(q.o);shards.length=0;
    target.copy(H.pos);axis.subVectors(target,b.pos).normalize();enter('recover');
   }
  }else if(st==='nova'){
   // desperacki atak fazy III: skręt na wysokości gracza, potem fala w płaszczyźnie areny (unik w górę)
   if(t<1.1)dest.copy(from).addScaledVector(up,tmp.subVectors(H.pos,from).dot(up));
   steer(dt,2.4,400,2500);
   coil=t<1.1?ease(t/1.1):1-ease((t-1.1)/.4);wave=30;jt=t<1.1?.2:.3;
   if(t>=1.1){
    const r0=shock<0?0:shock;shock=(t-1.1)*1500;
    if(r0===0){burst(b.pos,120,900,1,14,0xff9050);S.shake=Math.max(S.shake,.6);SFX.boom?.(1)}
    tmp.subVectors(H.pos,b.pos);const h=tmp.dot(up),d=tmp.addScaledVector(up,-h).length();
    if(!hit&&Math.abs(h)<140&&d>=r0-60&&d<=shock+60){hit=true;strike(18)}
   }
   if(t>=2.6){target.copy(H.pos);axis.subVectors(target,b.pos).normalize();shock=-1;enter('recover')}
  }else if(st==='fall'){
   plane.w=-out.dot(from)+2750-5500*ease(t/1.65);
   steer(dt,.6,200,400);
   if(t>1.65){close(true);return}
  }
  if(age<SINK+EMERGE+1){
   const e=age-SINK;
   u.t.value=age;u.fade.value=.62*ease((e+.6)/.5)*(1-ease((e-4.4)/1.2));
   tear.scale.setScalar(.05+.58*ease((e+.5)/.8));tear.visible=u.fade.value>.001
  }else tear.visible=false;
  for(let i=balls.length-1;i>=0;i--){
   const q=balls[i],p=q.o.position,a=p.clone();p.addScaledVector(q.v,dt);q.age+=dt;
   const contact=touches(a,p,42);if(contact)strike(15);
   if(contact||q.age>5){scene.remove(q.o);balls.splice(i,1)}
  }
  old.copy(H.pos);
  if(st==='lunge'||mark.visible)b.fwdv.copy(axis);else b.fwdv.lerp(lookV,1-Math.exp(-dt*4)).normalize();
  b.sc=api.open?1:0;
  // przechył głowy proporcjonalny do przyspieszenia poprzecznego
  if(st!=='lunge'&&st!=='emerge'&&vel.lengthSq()>1){tmp.crossVectors(vel,up).normalize();bank+=Math.max(-.5,Math.min(.5,-acc.dot(tmp)/1800))}
  jaw=T.MathUtils.damp(jaw,jt,st==='lunge'?18:7,dt);sk.uJaw.value=jaw;
  sk.uFinT.value+=dt*(3.2+vel.length()/260+(phase===3?2:0));sk.uFinA.value=st==='sink'?0:phase===3?1.4:.9;
  if(st!=='sink'){
   if(rig){if(st!=='emerge')rig.push(b.pos);rig.pose(dt,{look:lookV,wave,heave,speed,coil,bank,headRate,stiff})}
   else{b.g.position.copy(b.pos);b.g.lookAt(b.pos.clone().add(b.fwdv));if(b.mx)animate(b,dt)}
  }
  // faza III: niestabilność, ciało gubi iskry
  flick.value=phase===3&&api.open?age:0;
  if(phase===3&&rig&&api.open){shed+=dt*14;while(shed>=1){shed--;burst(rig.joint(Math.floor(Math.random()*19),tmp),2,160,.5,5,0xff8a3a)}}
  let fl=0;for(const q of plates){q.flash=Math.max(0,q.flash-dt);fl+=q.flash;if(q.core)q.core.scale.setScalar(1+.35*Math.sin(age*9))}
  plateMat.emissiveIntensity=.35+fl*4;
  vortex.visible=st==='well';
  if(vortex.visible){vortex.position.copy(mouth);vortex.lookAt(H.pos);const k=ease(t);vortex.scale.setScalar(70+170*k);vortex.material.uniforms.t.value=age;vortex.material.uniforms.k.value=.55*k}
  if(mark.visible){
   if(st==='nova'){mark.position.copy(b.pos);mark.lookAt(tmp.copy(b.pos).add(up));mark.scale.setScalar(80+900*ease(t/1.1));mark.material.color.set(0xff5a2a)}
   else if(st==='well'){mark.position.copy(mouth);mark.lookAt(H.pos);mark.scale.setScalar(260);mark.material.color.set(0xb46bff)}
   else{
    mark.position.copy(from).lerp(target,.6);mark.lookAt(target);
    mark.scale.setScalar(70+200*(1-ease(t/wind)));mark.material.color.set(st==='tele'?0xff8238:0xff3899)
   }
  }
  light.position.copy(b.pos).addScaledVector(out,690).addScaledVector(side,440);
  light.intensity=17000*(1+pulse*10);light.color.set(phase===1?0xbbaaff:phase===2?0xff4188:0xff912d);
  for(const m of b.mats){m.emissive.copy(light.color);m.emissiveIntensity=.024+pulse*1.6+(mark.visible?.11*ease(t/wind):0)+(phase===3?.05+.05*Math.sin(age*23):0)}
  const label=st==='circle'?circleNames[phase]:st==='emerge'?(b.t<1.2?'ROZDARCIE':b.t<2.6?'PRZEBUDZENIE':'OPLATA ARENĘ'):names[st];
  b.nm='LEWIATAN   /   '+['','I','II','III'][phase]+'   ·   '+label+(b.pos.clone().sub(H.pos).dot(G.fwd)<0?'  ↶ ZA TOBĄ':'');
 }
 b.fwdv.copy(out);b.g.visible=false;enter('sink');SFX.boom?.(.9);
 return api;
}
