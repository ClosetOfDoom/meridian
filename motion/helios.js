import * as T from 'three';
import {strike} from './strike.js';
import {groundKind} from './ground-react.js';
const V=()=>new T.Vector3();
export function entry(o,d,c,r){
 const v=V().subVectors(c,o),a=v.dot(d),q=r*r-v.lengthSq()+a*a;
 if(q<0||a+Math.sqrt(q)<0)return Infinity;
 return Math.max(0,a-Math.sqrt(q));
}
const frag=`
uniform float uT,uA,cut,uV,uL;
uniform vec3 tint;
varying vec2 v;
void main(){
 float x=v.x,y=v.y*2.-1.,t=uT;
 if(cut<.5)y*=1.15/mix(.5,1.15,smoothstep(0.,45.,x*uL)); // u dłoni wąsko: sylwetka zostaje czytelna, dalej pełna szerokość; liczone w pikselu, bo zwężanie siatki łamało oś promienia
 float edge=pow(max(0.,sin(3.141593*x)),.5);
 float a=sin(21.*x-t*12.+sin(13.*x+t*4.));
 float b=sin(56.*x-t*21.+a*2.);
 float z=y-(.078*a+.038*b)*edge;
 float fil=exp(-92.*abs(z-.31*a*edge))* .8+exp(-73.*abs(z+.39*b*edge))*.43;
 float h=exp(-5.*abs(z))*(.67+.27*b+.13*sin(x*135.-t*33.));
 float core=exp(-abs(z)*mix(23.,36.,cut));
 float mask=mix(1.,smoothstep(.0,.13,edge)*edge,cut)*(1.-smoothstep(.68,1.,abs(y)));
 vec3 col=tint*(h*mix(2.5,1.7,cut)+fil*mix(1.4,1.,cut))+vec3(1.,.96,.81)*core*2.7;float a0=uA*mask;
 // promień (cut=0) częściowo zakrywa tło (uV) zamiast tylko się do niego dodawać: na czerni wynik jest ten sam, a na jasnej planecie
 // energia zostaje złota zamiast sumować się z gruntem do bieli i zalewać kadr poświatą bloom
 gl_FragColor=cut>.5?vec4(col,a0):vec4(col*a0,a0*uV*clamp(h*1.45+fil*.4+core,0.,1.));
}`;
const VEIL=.8;
export function ribbon(cut=false){
 const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,...(cut?{blending:T.AdditiveBlending}:{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}),
 uniforms:{uT:{value:0},uA:{value:1},uL:{value:1},uV:{value:VEIL},cut:{value:+cut},tint:{value:new T.Color(0xff9a28)}},
 vertexShader:`varying vec2 v;uniform float uT,cut;void main(){
 v=uv;float x=uv.x*2.-1.;vec3 p=position;
 if(cut>.5){float k=1.-x*x;p=vec3(x*170.,(uv.y-.5)*53.*(.16+.84*k)+k*32.+k*5.*sin(x*6.+uT*14.),-x*x*72.+(uv.y-.5)*21.);}

 else p.y*=1.15;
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
 // jak promień: poświata zakrywa tło w połowie (kolor x2, krycie /2 = ta sama jasność na czerni)
 const s=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,opacity:.5}));
 s.material.color.setScalar(2);parent.add(s);return s}
 const dye=(s,c)=>s.material.color.setHex(c).multiplyScalar(2);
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
 const restore=[],pt=V(),dir=V(),side=V(),top=V(),end=V(),impact=V(),deep={o:null,t:0,d:0},basis=new T.Matrix4();
 function save(b){restore.push([b,b.quaternion.clone()])}
 function aim(b,child,d,w){
 const inv=b.parent.getWorldQuaternion(new T.Quaternion()).invert();
 const cur=child.getWorldPosition(V()).sub(b.getWorldPosition(V())).normalize().applyQuaternion(inv);
 const q=new T.Quaternion().setFromUnitVectors(cur,d.clone().normalize().applyQuaternion(inv));
 save(b);b.quaternion.premultiply(new T.Quaternion().slerp(q,w));b.updateWorldMatrix(true,true);
 }
 // ciało pracuje z energią: przy ładowaniu dłonie zbierają się przy piersi i tułów cofa się, przy strzale ręce wypychają promień,
 // odrzut szarpie barki do tyłu i gaśnie, a tułów napiera do przodu przez cały czas trwania promienia
 let reach=.81,lean=0,spine=null;
 function twist(b,ax,a){const inv=b.parent.getWorldQuaternion(new T.Quaternion()).invert();save(b);b.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(ax.clone().applyQuaternion(inv).normalize(),a));b.updateWorldMatrix(true,true)}
 function brace(dt,z,k){
 const kick=z?Math.exp(-z.t*7)*Math.min(1,z.t*40):0;
 reach=T.MathUtils.damp(reach,z?.94-.2*kick:.82-.27*T.MathUtils.smoothstep(k,0,.7),z?26:9,dt);
 lean=T.MathUtils.damp(lean,z?.2:-.1*k,z?16:7,dt);
 if(!spine){const bone=n=>G.heroModel.getObjectByName('mixamorig'+n)||G.heroModel.getObjectByName('mixamorig:'+n);spine=['Spine','Spine1','Neck'].map(bone);if(spine.some(b=>!b))spine=[]}
 if(!spine.length)return;const ax=V(1,0,0).applyQuaternion(G.heroModel.getWorldQuaternion(new T.Quaternion())),a=(lean-.24*kick+(z?Math.sin(S.t*47)*.007:0))*blend;
 twist(spine[0],ax,a*.55);twist(spine[1],ax,a*.45);twist(spine[2],ax,-a*.8)}
 function hands(dt,on,z,k=0){
 if(!rig){
 const bone=n=>G.heroModel?.getObjectByName('mixamorig'+n)||G.heroModel?.getObjectByName('mixamorig:'+n);
 rig=['Left','Right'].map(s=>['Arm','ForeArm','Hand','HandMiddle1'].map(k=>bone(s+k)));
 if(rig.flat().some(x=>!x)){rig=null;return false}}
 blend=T.MathUtils.damp(blend,+on,on?22:14,dt);
 if(blend<.002){reach=.81;lean=0;return false}
 camera.getWorldDirection(dir);brace(dt,z,k);
 const shoulders=rig.map(a=>a[0].getWorldPosition(V()));
 const center=shoulders[0].clone().lerp(shoulders[1],.5);
 side.subVectors(shoulders[1],shoulders[0]).normalize();
 pt.setScalar(0);
 rig.forEach(([a,b,c,f],i)=>{
 const l=a.getWorldPosition(V()).distanceTo(b.getWorldPosition(V()))+b.getWorldPosition(V()).distanceTo(c.getWorldPosition(V()));
 const goal=center.clone().addScaledVector(dir,l*reach).addScaledVector(side,(i-.5)*l*.32).addScaledVector(G.up,-.16*l);
 const to=goal.clone().sub(shoulders[i]),pole=G.up.clone().negate().addScaledVector(side,(i-.5)*1.6).projectOnPlane(to).normalize();
 const u=a.getWorldPosition(V()).distanceTo(b.getWorldPosition(V())),v=l-u,h=Math.min(l*.998,to.length()),x=(h*h+u*u-v*v)/(2*h);
 aim(a,b,to.normalize().multiplyScalar(x).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-x*x))),blend);
 aim(b,c,goal.sub(b.getWorldPosition(V())),blend);
 aim(c,f,dir,blend);
 pt.add(c.getWorldPosition(V()).lerp(f.getWorldPosition(V()),.78).multiplyScalar(.5));
 });return true}
 // NOVA (QA 10-beam): czytelna faza zapowiedzi ładowania: energia zbiega się do dłoni od pierwszej klatki,
 // światło rośnie z naładowaniem, sygnał gotowości (błysk + pierścień) w chwili pełnego ładunku, pulsowanie przy trzymaniu.
 let ready=0,acc=0,heldL=0,rt=0;const upL=V();
 // wskaźnik ładowania pod stopami: łuk wypełnia się z ładunkiem (0..1), po naładowaniu pulsuje
 const gauge=new T.Mesh(new T.RingGeometry(.55,1.12,96,1),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false,
  uniforms:{uK:{value:0},uT:{value:0},uC:{value:new T.Color()}},
  vertexShader:'varying vec2 vU;void main(){vU=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 vU;uniform float uK,uT;uniform vec3 uC;
  void main(){float r=length(vU),f=fract(.25-atan(vU.y,vU.x)/6.28319);
   float fill=1.-smoothstep(uK-.006,uK+.006,f),head=exp(-abs(f-uK)*60.)*step(uK,.999);
   float band=exp(-abs(r-.9)/.045),halo=exp(-abs(r-.9)/.16)*.35;
   float beat=step(.999,uK)*(.5+.5*sin(uT*14.));
   float a=(band*(.18+fill*(1.+beat*.8))+halo*fill+head*band*2.5)*(1.-smoothstep(1.05,1.12,r));
   gl_FragColor=vec4(mix(uC,vec3(1.,.95,.8),band*fill*.45)*a*1.5,a);}`}));
 gauge.frustumCulled=false;gauge.visible=false;gauge.renderOrder=6;scene.add(gauge);const cc=new T.Color(),q0=V(),q1=V();
 function anticipate(dt,k,col){
  const fx=F.vfx;if(!fx)return;const g=S.grow||1;cc.setHex(col).convertSRGBToLinear();
  const beat=k>=1?.5+.5*Math.sin(S.t*14):0;
  fx.hold(pt,(6+18*k+6*beat)*g,(50+60*k)*g,col);heldL=1;
  // pierścienie ładowania pod stopami: widoczne także z kamery za plecami (dłonie zasłania tułów)
  const b=F.landed;if(b){upL.copy(H.pos).sub(b.ctr).normalize();
   gauge.visible=true;gauge.position.copy(H.pos).addScaledVector(upL,1.2*g);gauge.quaternion.setFromUnitVectors(q0.set(0,0,1),upL);gauge.scale.setScalar((7+2*k)*g);
   const u=gauge.material.uniforms;u.uK.value=k;u.uT.value=S.t;u.uC.value.copy(cc);
   rt-=dt;if(k>=1&&rt<=0){rt=.32;fx.ring(q1.copy(H.pos).addScaledVector(upL,1.3*g),upL,{size:16*g,life:.5,color:col,prio:1})}}
  acc+=dt*(70+190*k);
  for(let n=Math.min(12,Math.floor(acc));n>0;n--){acc-=1;
   q0.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();
   const r=(8+Math.random()*12)*g*(1.1-.3*k),life=.22+Math.random()*.16;
   q1.copy(pt).addScaledVector(q0,r);
   const v=r/life;
   fx.add.emit(q1.x,q1.y,q1.z,-q0.x*v,-q0.y*v,-q0.z*v,life,(.45+.35*k)*g,.25,cc.r,cc.g,cc.b,.85,1,2.2,0,0,0,0)}
  acc=Math.min(acc,4);
  if(k>=1&&!ready){ready=1;fx.flash(pt,{size:5.5*g,life:.14,color:col,prio:2});camera.getWorldDirection(q0);fx.ring(pt,q0,{size:11*g,life:.3,color:col,prio:2})}
  if(k<1)ready=0;if(k<=0)rt=0;
  orb.scale.setScalar(5*(1+.6*k)+.28*Math.sin(S.t*31)+2.2*beat);hot.scale.setScalar(1.25+1.4*k)
 }
 function update(dt){
 if(heldL){F.vfx?.hold(null);heldL=0}
 gauge.visible=false;
 for(const m of decals)if(m.visible){m.material.opacity=Math.max(0,(m.userData.until-S.t)*.325);if(!m.material.opacity)m.visible=false}
 const z=W.lz,charging=W.wpn===2&&S.aim&&W.mode===1&&W.ch&&W.cd<=0;
 beam.visible=cloud.visible=tip.visible=false;
 if(!hands(dt,!!z||charging,z,W.lzK)||!(z||charging))return;
 const tier=z?.tier??W.tier,col=colors[tier],k=z?1:W.lzK,t=S.t;
 cloud.visible=true;cloud.position.copy(pt);cloud.scale.setScalar((S.grow||1)*(.35+k*.75));
 dye(orb,col);orb.scale.setScalar(5+.28*Math.sin(t*31));hot.scale.setScalar(1.25);
 dust(col,(i,p,size)=>{const a=i*2.4+t*3,r=(1-(t*1.8+i*.618)%1)*3;
 p.setXYZ(i,Math.sin(a)*r,Math.cos(a)*r,Math.sin(i*17+t*6)*r);
 size.setX(i,.08+.25*(1-r/3))});
 if(!z)anticipate(dt,k,col);else ready=0;
 if(!z)return;
 z.t+=dt;
 if(z.t>=z.dur){W.lz=null;cloud.visible=false;return}
 const reach=Math.min(4200,16000*z.t);
 const target=camera.position.clone().addScaledVector(dir,4200);
 if(Number.isFinite(G.lock?.depth))target.copy(camera.position).addScaledVector(dir,G.lock.depth);
 dir.subVectors(target,pt).normalize();
 let len=reach,hit=null;
 const env=Math.min(1,z.t*14,(z.dur-z.t)*4),width=(10+tier*4)*env;
 // połowa jasnej części wiązki (siatka 1,15 szerokości, maska krawędzi .84): cel muśnięty krawędzią obrywa tylko wtedy, gdy oś nie trafia w żaden inny
 const pol=width*1.15/2*.84,mus={d:Infinity,hit:null,c:new T.Vector3()};
 function test(type,o,c,r){const d=entry(pt,dir,c,r);if(d<len){len=d;hit={type,o}}
  else if(type!=='solid'&&!(d<Infinity)){side.subVectors(c,pt);const s=side.dot(dir);if(s>0&&s<mus.d&&side.addScaledVector(dir,-s).lengthSq()<(r+pol)**2){mus.d=s;mus.hit={type,o};mus.c.copy(c)}}}
 for(const [i,o] of G.A.entries())if(o.alive)test('rock',i,o.p,o.s);
 F.solids?.each((o,c,r)=>test("solid",o,c,r));
 for(const e of targets.ships())if(e!==F.dock&&e.m.visible&&!e.dying&&!e.suck)test('ship',e,e.m.position,(e.hr??e.m.scale.x)*1.1);
 for(const e of targets.beasts)if(targets.ok(e))test('beast',e,e.pos,e.L*.34);
 if(F.life?.zone?.root.visible)for(const o of F.life.zone.sky.actors)if(o.hostile&&o.hp>0)test('manta',o,o.world,7);
 for(const o of F.life?.zone?.people||[])if(o.hostile&&o.hp>0&&o.world)test('local',o,o.world,7);
 for(const b of F.planets){
 if(b.cutT>0||!b.mesh?.visible||entry(pt,dir,b.ctr,b.R*1.3)>len)continue;
 b.mesh.updateWorldMatrix(true,false);const q=strike(b.mesh,pt,dir,.04,len);
 if(q<len){len=q;hit={type:'planet',o:b}}}
 const musniecie=mus.hit&&mus.d<len&&(!hit||hit.type==='planet'||hit.type==='solid');if(musniecie){len=mus.d;hit=mus.hit}
 end.copy(pt).addScaledVector(dir,len);
 // trafienie liczy się na kuli wokół celu; obraz dochodzi do kadłuba albo ciała, a nie urywa się w próżni przed nim
 const real=len;impact.copy(end);if(musniecie)impact.addScaledVector(side.subVectors(mus.c,end).normalize(),pol);if(hit&&(hit.type==='ship'||hit.type==='beast')&&F.combat?.surface){
  // przecięcie z siatką kosztuje ok. 1 ms, więc liczone co 0,05 s i przy zmianie celu; pomiędzy ta sama głębokość za kulą trafień
  if(deep.o!==hit.o||t-deep.t>=.05||t<deep.t){deep.o=hit.o;deep.t=t;F.combat.surface(hit.type,hit.o,impact,dir,end);deep.d=side.subVectors(end,impact).dot(dir)}
  len=Math.max(1,len+deep.d);end.copy(pt).addScaledVector(dir,len)}else deep.o=null
 side.crossVectors(dir,camera.position.clone().sub(pt));if(side.lengthSq()<1e-6)side.crossVectors(dir,G.up);
 side.normalize();top.crossVectors(dir,side).normalize();
 beam.visible=true;beam.position.copy(pt).lerp(end,.5);beam.quaternion.setFromRotationMatrix(basis.makeBasis(dir,side,top));
 beam.scale.set(len,width,1);
 const u=beam.material.uniforms;u.uT.value=t;u.uA.value=env;u.uL.value=len;u.tint.value.setHex(col);
 trail(col,(i,p,size)=>{const x=(i*.618+t*1.65)%1, spiral=tier>0&&i%3===0;
 const a=spiral?x*33-t*12+(tier===2?Math.PI*(i%2):0):i*17+t*7,r=spiral?.43:.14+.36*Math.sin(i*19+x*7);
 const f=x*x;
 const w=.4+.6*T.MathUtils.smoothstep(f*len,0,45);
 p.setXYZ(i,f-.5,r*w*Math.cos(a),r*w*Math.sin(a)*width);
 size.setX(i,env*(.2+.65*(i%9)/9)*Math.min(1,8*x))});
 tip.visible=true;tip.position.copy(end);if(real!==len)tip.position.addScaledVector(dir,-Math.min(width,len*.5));/* blask przed poszyciem, nie w nim */tip.scale.setScalar(width*(hit?2.6:1.3));dye(tip,col);
 z.hit=hit?.type;z.len=real;
 if(hit&&t-last>.065){
 last=t;const m=decals[stamp++%decals.length];m.visible=true;m.position.copy(end).addScaledVector(dir,-.3);
 m.userData.until=t+1.15;m.scale.setScalar(15+8*tier);dye(m,col);m.material.opacity=.275;
 if(F.combat){// miejscowy ślad cieplny na powierzchni, w normalnej trafionego obiektu; na statku i stacji przypięty do bryły
  const o=hit.o,H2=F.combat.heat,sz=4+2.2*tier;
  if(hit.type==='planet'){if(groundKind(o,F.heightAt(o,side.copy(end).sub(o.ctr).normalize()))!=='water')H2.onPlanet(o,end,sz*1.6,{power:1})} // na wodzie para zamiast żaru
  else if(hit.type==='ship')F.combat.scorch(o.m,impact,dir,Math.min(sz*1.4,(o.hr||20)*.16));
  else if(hit.type==='solid')H2.mark(end,side.copy(dir).negate(),sz,{parent:o.m,life:6})}
 burst(end,8,66,.34,1.8,col)}
 z.acc+=dt;
 while(z.acc+1e-8>=.2){z.acc-=.2;if(!hit)continue;if(hit.type==='planet')F.react?.shock(end,30+8*tier,.4+.1*tier,dir,.5,true); // grunt, woda i osada przy końcu promienia
 const mult=[1,1.35,1.8][tier],o=hit.o;
 if(hit.type==='manta')F.life.zone?.sky.harm(o,2*mult);
 if(hit.type==='local')F.life.hit(o.world,1,2*mult);
 if(hit.type==='rock')G.astBreak(o,0);
 if(hit.type==='solid')F.solids.hit(o,2*mult,end);
 if(hit.type==='ship')targets.ship(o,2*mult,impact,'beam');
 if(hit.type==='beast')targets.beast(o,1.4*mult,impact)}
 }
 return {update,cloud,beam,reset(){for(const [b,q] of restore)b.quaternion.copy(q);restore.length=0}};
}
