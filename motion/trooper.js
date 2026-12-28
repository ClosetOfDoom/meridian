/* STUDIO STWORZEŃ – rodzina dwunożna: zachowanie ciała najeźdźców Dominium na silniku motion/creature.js (modele: tools/blender/trooper_build.py, klipy: trooper_moves.py).
   Zbir: tkanina i ostrze składane na przedramieniu; cios gnie go w pasie, wytrąca z równowagi, powala. Brutal: płyty na sprężynach; ciało ledwo drga, pancerz dzwoni i odkształca się
   po stronie ciosu, a po utracie części życia naramiennik i hełm odpadają (sam obraz: HP, obrażenia, zasięgi i czasy liczą foe-mind.js, damage.js i deaths.js jak dotąd).
   Kierunki: litera na końcu klipu (hit, stag, fall) mówi, dokąd ciało leci: B w tył (cios z przodu), F w przód, L w lewo, R w prawo. */
import * as T from 'three';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const HITAT=.4; // chwila trafienia w klipie strike
export const side=(fx,sx)=>Math.abs(sx)>Math.abs(fx)?(sx>0?'L':'R'):fx>0?'F':'B';
export function trooper(G,{SP,names,id,par,clips,N,src,skin,REST}){
 const SW=SP.strike,ARM=!!SP.armour,UP=names.map((_,b)=>{for(let p=b;p>=0;p=par[p])if(p===id.Spine02)return 1;return 0}),out=['idle',-2],set=(a,b)=>{out[0]=a;out[1]=b;return out};
 // sprężyny: płyty pancerza (twarde, dzwonią) i tkanina (miękka, wlecze się)
 const PLATE=names.map((n,b)=>/^(Naram|Karwasz|Nagolennik|Napiersnik|Helm)/.test(n)&&ARM?b:-1).filter(b=>b>=0),CLOTH=names.map((n,b)=>/^(Plaszcz|Fartuch)/.test(n)?b:-1).filter(b=>b>=0);
 const pos=b=>[REST[b*3],REST[b*3+1],REST[b*3+2]];
 function reset(i,o){i.spr={};for(const b of [...PLATE,...CLOTH])i.spr[b]=new Float32Array(6);i.hits=[];i.hp0=o.hp0??=o.hp||0;i.lost=o.lost??=[];for(const n of i.lost)if(id[n]!==undefined)i.bones[id[n]].scale.setScalar(.0001);i.blk=0;i.ale=9;i.fnt=0;i.g0=i.g1=0;i.rec=9;i.lastFx=-1;i.lastSx=0}
 function react(i,q){
  const D=side(q.fx,q.sx),b=i.who?.block>0;i.lastFx=q.fx;i.lastSx=q.sx;
  // pancerz: impuls w płytach, najmocniej po stronie ciosu
  for(const p of PLATE){const [x,,z]=pos(p),l=Math.hypot(x,z)||1,near=.35+.65*Math.max(0,-(x*q.sx+z*q.fx)/l),s=i.spr[p],k=q.amp*near*(q.kind>=3?15:11);s[1]+=q.fx*k;s[5]-=q.sx*k;s[3]+=(q.tw||q.side*.6)*k*.5}
  if(ARM)drops(i,q);
  if(q.kind===4&&clips.riseB){i.knock={t:0,dur:Math.max(.9,q.dur),side:q.fx>0?'F':'B'};i.stag=null;i.hits.length=0;return true}
  if(q.kind>=3){i.stag={t:0,dur:Math.max(ARM?.6:.5,q.dur),side:D};i.hits.length=0;i.re=true;return true}
  if(i.hits.length>2)i.hits.shift();i.hits.push({t:0,dur:clamp(q.dur*1.25,.34,.62),c:'hit'+D,k:clamp(q.amp*(b?.6:1.15),0,1)});
  i.rx.push({...q,amp:q.amp*(ARM?.35:.8)});if(i.rx.length>3)i.rx.shift();return true}
 /* ——— stan ——— */
 function choose(i,o,act,v,dt,chod){
  const m=o.mind,ma=m?.act||'';
  if(act==='down'){if(!i.dead){i.dead=1;i.dt=0;const d=o.dth;let fx=i.lastFx,sx=i.lastSx;if(d){fx=Math.sin(i.yaw)*d.x+Math.cos(i.yaw)*d.z;sx=Math.cos(i.yaw)*d.x-Math.sin(i.yaw)*d.z}i.side='fall'+(i.knock?i.knock.side:side(fx,sx));if(ARM)drops(i,{fx,sx,side:0});if(i.knock)i.dt0=i.knock.t;else i.dt0=0;i.knock=i.stag=null;i.rx.length=i.hits.length=0}
   i.dt=o.dth?o.dth.t:i.dt+dt;return set(i.side,Math.min(1,(i.dt+i.dt0)/clips[i.side].T))}
  i.dead=0;
  if(i.knock){const k=i.knock;k.t+=dt;if(k.t<.52*k.dur)return set('fall'+k.side,Math.min(1,k.t/(.46*k.dur)));if(k.t<k.dur)return set('rise'+k.side,clamp((k.t-.52*k.dur)/(.48*k.dur),0,1));i.knock=null}
  if(o.warn>0){const w=o.wind||.74;i.wound=true;i.stag=null;i.rec=9;return o.warn>SW?set('wind',clamp((w-o.warn)/(w-SW),0,1)):set('strike',HITAT*clamp(1-o.warn/SW,0,1))}
  if(i.wound){i.wound=false;i.rec=o.cool>1.6?0:9}
  if(i.stag){i.stag.t+=dt;if(i.stag.t<i.stag.dur)return set('stag'+i.stag.side,i.stag.t/i.stag.dur);i.stag=null}
  if(!(o.rx)&&(o.stun||0)>i.stun+.25&&!i.knock){i.stag={t:0,dur:.55,side:side(i.lastFx,i.lastSx)};i.stun=o.stun;return set('stag'+i.stag.side,0)}i.stun=o.stun||0;
  if((i.rec+=dt)<SP.recover&&(i.rec<.3||v<3||ma==='recover'))return set('strike',HITAT+(1-HITAT)*Math.min(1,i.rec/SP.recover));i.rec=9;
  if(ma==='evade'){const c=Math.cos(i.yaw)*m.ax-Math.sin(i.yaw)*m.az>0?'evade':'evadeR';return set(c,clamp(1-m.at/.3,0,1))}
  const g=chod(i.st,v,i);if(g)return set(g,-1);
  if(Math.abs(i.w)>(i.st==='turn'?.35:.7))return set('turn',-1);
  return set('idle',-2)}
 /* ——— warstwy na tułowiu: zasłona, markowany zamach, alarm, trafienia ——— */
 function blend(Q,smp,k,all){if(k<.004)return;for(let b=1;b<N;b++){if(!UP[b])continue;const g=b*4,d=Q[g]*smp[g]+Q[g+1]*smp[g+1]+Q[g+2]*smp[g+2]+Q[g+3]*smp[g+3]<0?-k:k,r=1-k;let l=0;for(let j=0;j<4;j++){Q[g+j]=Q[g+j]*r+smp[g+j]*d;l+=Q[g+j]*Q[g+j]}l=1/Math.sqrt(l);for(let j=0;j<4;j++)Q[g+j]*=l}}
 function layers(i,o,dt,Q,sample,smp,smh){
  if(i.dead||i.knock)return;const m=o.mind,busy=o.warn>0||i.rec<9||i.stag,e=1-Math.exp(-15*dt);
  if(i.fight&&!i.wasF){i.wasF=true;if(!m?.told)i.ale=0}else if(!i.fight)i.wasF=false;
  if(i.ale<clips.alert.T){i.ale+=dt;const u=i.ale/clips.alert.T;if(busy)i.ale=9;else{sample(clips.alert,u,false,smp,smh);blend(Q,smp,ss(0,.16,u)*(1-ss(.8,1,u)))}}
  i.blk+=((o.block>0&&!busy?1:0)-i.blk)*e;if(i.blk>.01){sample(clips.block,i.u,true,smp,smh);blend(Q,smp,i.blk)}
  i.fnt+=((m?.act==='feint'&&!busy?1:0)-i.fnt)*e;if(i.fnt>.01){if(m?.act==='feint')i.fu=clamp(1-m.at/.5,0,1);sample(clips.feint,i.fu||0,false,smp,smh);blend(Q,smp,i.fnt)}
  for(let n=i.hits.length-1;n>=0;n--){const h=i.hits[n];h.t+=dt;if(h.t>=h.dur){i.hits.splice(n,1);continue}const u=h.t/h.dur;sample(clips[h.c],u,false,smp,smh);blend(Q,smp,h.k*ss(0,.12,u)*(1-ss(.55,1,u))*(o.warn>0?.45:1))}}
 // grunt: stojąc obie stopy, leżąc cztery punkty pod ciałem (pochylenie do zbocza)
 function ground(i,o,gr,H,x,z,gy,sy,cy,s){
  if(!H){i.g0=i.g1=0;return}if(!i.dead){i.g0=gr[0];i.g1=gr[1];gr[2]=gr[3]=gr[0]=gr[1]=(i.g0+i.g1)/2;return}
  const r=1.5*s,h=(a,b)=>H(x+a*cy+b*sy,z+b*cy-a*sy)-gy;gr[0]=h(r,r);gr[1]=h(-r,r);gr[2]=h(r,-r);gr[3]=h(-r,-r)}
 function springs(i,dt,w,mv,R){let left=Math.min(dt,.1);const run=(s,k,z,tx,ty,tz,h)=>{const c=2*z*Math.sqrt(k);s[1]+=(k*(tx-s[0])-c*s[1])*h;s[0]=clamp(s[0]+s[1]*h,-.42,.42);s[3]+=(k*(ty-s[2])-c*s[3])*h;s[2]=clamp(s[2]+s[3]*h,-.3,.3);s[5]+=(k*(tz-s[4])-c*s[5])*h;s[4]=clamp(s[4]+s[5]*h,-.42,.42)};
  while(left>1e-5){const h=Math.min(left,1/120);left-=h;for(const b of PLATE)run(i.spr[b],620,.11,0,0,0,h);for(const b of CLOTH)run(i.spr[b],70,.32,clamp(i.lean*1.6-i.vy*.02,-.3,.3)+R[0]*.6,0,clamp(-w*mv*.09,-.28,.28)-R[2]*.8,h)}}
 /* ——— odpadające płyty: ta sama siatka i ten sam program co ciało (jedna kość), pula bez nowych zasobów w walce ——— */
 const shed=[],pool={};let seen=-1;
 function piece(b){
  let g=pool[b]?.geo;if(!g){let body;src.traverse(o=>{if(o.isMesh&&o.name==='body0')body=o});const G0=body.geometry,I=G0.index,si=G0.attributes.skinIndex,sw=G0.attributes.skinWeight,bone=body.skeleton.bones.findIndex(q=>q.name===names[b]),own=v=>{for(let j=0;j<4;j++)if(sw.getComponent(v,j)>.5)return si.getComponent(v,j)===bone;return false};
   const tri=[];for(let k=0;k<I.count;k+=3)if(own(I.getX(k)))tri.push(I.getX(k),I.getX(k+1),I.getX(k+2));const n=tri.length,A={position:new Float32Array(n*3),normal:new Float32Array(n*3),uv:new Float32Array(n*2)},M=body.skeleton.boneInverses[bone].clone().multiply(body.bindMatrix),NM=new T.Matrix3().getNormalMatrix(M),v=new T.Vector3();
   tri.forEach((q,k)=>{v.fromBufferAttribute(G0.attributes.position,q).applyMatrix4(M).toArray(A.position,k*3);v.fromBufferAttribute(G0.attributes.normal,q).applyMatrix3(NM).normalize().toArray(A.normal,k*3);A.uv[k*2]=G0.attributes.uv.getX(q);A.uv[k*2+1]=G0.attributes.uv.getY(q)});
   g=new T.BufferGeometry();for(const [k,s] of [['position',3],['normal',3],['uv',2]])g.setAttribute(k,new T.BufferAttribute(A[k],s));const c=new T.Vector3();g.computeBoundingBox();g.boundingBox.getCenter(c);
   g.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(n*4),4));const wg=new Float32Array(n*4);for(let k=0;k<n;k++)wg[k*4]=1;g.setAttribute('skinWeight',new T.BufferAttribute(wg,4));pool[b]={geo:g,c,free:[],made:0}}
  const f=pool[b].free.pop();if(f)return f;pool[b].made++;const m=new T.SkinnedMesh(g,skin()),bone=new T.Bone(),gr=new T.Group();m.add(bone);m.bind(new T.Skeleton([bone],[new T.Matrix4()]),new T.Matrix4());m.bindMode='attached';g.boundingSphere||g.computeBoundingSphere();m.boundingSphere=g.boundingSphere.clone();m.frustumCulled=false;gr.add(m);gr.name='plyta';gr.visible=false;return {g:gr,m,b}}
 const v0=new T.Vector3(),q0=new T.Quaternion(),q1=new T.Quaternion(),s0=new T.Vector3(),m0=new T.Matrix4();
 function drops(i,q){ // pierwsza płyta przy 60% życia, druga przy 35%: naramiennik od strony ciosu, potem hełm
  const o=i.who,hp=o?.hp;if(!(i.hp0>0)||hp===undefined)return;const want=hp<=.35*i.hp0?2:hp<=.6*i.hp0?1:0;
  while(i.lost.length<want){const s=(Math.abs(q.sx)>.2?q.sx<0:q.side>0)?'NaramL':'NaramR',n=i.lost.length?'Helm':s,b=id[n];i.lost.push(n);if(b===undefined)continue;
   const p=piece(b),bone=i.bones[b],root=i.obj.parent;if(!root)continue;bone.updateWorldMatrix(true,false);m0.copy(root.matrixWorld).invert().multiply(bone.matrixWorld).decompose(v0,q0,s0);root.add(p.g);p.g.position.copy(v0);p.g.quaternion.copy(q0);p.g.scale.copy(s0);p.g.visible=true;
   const u=i.mat.userData.u,w=p.m.material.userData.u;for(const k of ['uLo','uHi','uSpot','uTkan'])w[k].value.copy(u[k].value);w.uBio.value.copy(u.uBio.value);const Y=i.yaw,wx=q.fx*Math.sin(Y)+q.sx*Math.cos(Y),wz=q.fx*Math.cos(Y)-q.sx*Math.sin(Y);
   Object.assign(p,{t:0,vx:wx*13+(n==='NaramL'?1:n==='NaramR'?-1:0)*5*Math.cos(Y),vy:15,vz:wz*13-(n==='NaramL'?1:n==='NaramR'?-1:0)*5*Math.sin(Y),ax:new T.Vector3(wz+.2,.35,-wx).normalize(),sp:9,k:s0.x,H:i.gnd,hop:0});shed.push(p);bone.scale.setScalar(.0001);
   if(o.world)G.burst?.(o.world,16,46,.34,1,0xffd9a0)}}
 // jak głęboko pod środkiem płyty jest jej najniższy wierzchołek w bieżącym ułożeniu (co trzeci wierzchołek), żeby leżała na gruncie; czubki kolców trochę się wbijają
 const spod=p=>{s0.set(0,1,0).applyQuaternion(q0.copy(p.g.quaternion).invert());const a=pool[p.b].geo.attributes.position.array,c=pool[p.b].c,e=c.dot(s0);let lo=0;for(let k=0;k<a.length;k+=9)lo=Math.min(lo,a[k]*s0.x+a[k+1]*s0.y+a[k+2]*s0.z-e);return -lo-.12};
 function debris(off){const t=G.S?.t??0;if(off)for(const p of shed)p.t=99;else if(t===seen)return;const dt=seen<0?0:clamp(t-seen,0,.1);seen=t; // raz na klatkę ze strefy (cast.debris), także gdy nikt już nie walczy
  for(let n=shed.length-1;n>=0;n--){const p=shed[n],P=p.g.position;p.t+=dt;p.vy-=52*dt;P.x+=p.vx*dt;P.y+=p.vy*dt;P.z+=p.vz*dt;const c=v0.copy(pool[p.b].c).multiplyScalar(p.k).applyQuaternion(p.g.quaternion),gy=(p.H?p.H(P.x+c.x,P.z+c.z):0)+spod(p)*p.k-c.y;
   if(P.y<gy){P.y=gy;if(p.vy<-6&&p.hop<3){p.vy*=-.38;p.sp*=.55;p.hop++}else{p.vy=0;p.sp*=Math.exp(-14*dt)}const f=Math.exp(-6*dt);p.vx*=f;p.vz*=f}
   if(p.sp>.05)p.g.quaternion.premultiply(q1.setFromAxisAngle(p.ax,p.sp*dt));p.m.material.userData.u.uBio.value.multiplyScalar(Math.exp(-1.6*dt));
   if(p.t>9)p.g.scale.setScalar(p.k*Math.max(.001,1-(p.t-9)/.8));if(p.t>9.8||!p.g.parent){p.g.visible=false;p.g.removeFromParent();shed.splice(n,1);pool[p.b].free.push(p)}}}
 return {reset,react,choose,layers,ground,springs,debris,shed,pool,PLATE,CLOTH,warm(){if(ARM)for(const n of ['NaramL','NaramR','Helm']){const p=piece(id[n]);pool[p.b].free.push(p)}}}
}
