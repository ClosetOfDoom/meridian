import {setText} from './dom.js';
import * as T from 'three';
import {CON} from '../sectors.js';
const titles=['Bieg siedmiu ogni','Milcząca latarnia','Serce Arktura','Złamana korona','Ostatnia transmisja','Światło między falami','Przesmyk cieni','Struny próżni','Pamięć gwiazd'];
const V=()=>new T.Vector3(),colors=[0x65eeff,0xff7963,0xffda73];
export function echoes(G,F){
 const {scene,S,H}=G,rig=new T.Group(),nodes=[],last=V(),diff=V(),line=new T.Line3();
 rig.name='Echoes';scene.add(rig);rig.visible=false;
 const bar=document.createElement('div');bar.id='echoStatus';bar.hidden=true;
 bar.style.cssText='position:fixed;left:50%;top:12%;transform:translateX(-50%);pointer-events:none;z-index:39;font:600 clamp(11px,1vw,15px) system-ui;text-align:center;padding:7px 14px;border-bottom:1px solid #9deafa77;background:#061526dc;color:#e4faff;border-radius:4px;max-width:80vw';
 document.body.append(bar);
 const ring=new T.TorusGeometry(1,.018,6,80),band=new T.TorusGeometry(1,.029,5,50,4.35);
 const gem=new T.OctahedronGeometry(.66),wire=new T.IcosahedronGeometry(.86);
 const dust=new T.BufferGeometry(),pts=[];
 for(let i=0;i<180;i++){
  const a=i*2.39996,r=.94+.24*Math.sin(i*17.4);
  pts.push(r*Math.cos(a),r*Math.sin(a),Math.sin(i*13.8)*.21)
 }
 dust.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 for(let i=0;i<7;i++){
  const group=new T.Group(),mat=new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
  const outer=new T.Mesh(ring,mat),inner=new T.Mesh(band,mat),core=new T.Mesh(gem,mat);
  const cage=new T.Mesh(wire,new T.MeshBasicMaterial({wireframe:true,color:0xfff2d6,transparent:true}));
  const cloud=new T.Points(dust,new T.PointsMaterial({size:2,sizeAttenuation:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  inner.scale.setScalar(1.12);group.add(outer,inner,core,cage,cloud);rig.add(group);nodes.push({group,mat,inner,core,cage,cloud})
 }
 let records=Array(9).fill(0),run=null;
 const count=()=>records.filter(Boolean).length;
 function info(i){
  const k=i%3,rank=Math.floor(i/3);
  return {i,k,title:titles[i],n:[7,3+rank,2+rank][k],limit:[32,45,38][k]+rank*6,reward:120+rank*40,
   action:['Przeleć przez bramy po kolei','Rozbij rdzenie Błyskiem','Włącz Q i utrzymaj się przy sygnale'][k],best:records[i]}
 }
 function stop(){run=null;rig.visible=false;bar.hidden=true;G.echoRoute?.(null)}
 function track(){
  const o=run,n=nodes[o.step];
  G.echoRoute?.({echo:true,p:n.group.position,name:o.title+'  '+(o.step+1)+'/'+o.n});
 }
 function start(i){
  if(!Number.isInteger(i)||i<0||i>=9||S.over||S.mode!=='free')return false;
  const o=info(i),c=CON[i],rank=Math.floor(i/3);
  const axis=c.pts[c.p[0]].clone().normalize(),side=V().crossVectors(axis,new T.Vector3(0,1,0)).normalize();
  const top=V().crossVectors(side,axis).normalize(),base=c.pts[c.p[0]].clone();
  const candidates=[];
  for(let j=0;j<o.n;j++){
   const off=V();
   if(o.k===0)off.addScaledVector(axis,j*1360).addScaledVector(side,(180+rank*85)*Math.sin(j*1.35)).addScaledVector(top,150*Math.sin(j*.8));
   else off.addScaledVector(side,450*Math.cos(j*2.4)).addScaledVector(top,390*Math.sin(j*2.4)).addScaledVector(axis,j*140);
   candidates.push(off)
  }
  let safe=false;
  for(let a=0;a<96;a++){
   base.copy(c.pts[c.p[0]]).addScaledVector(axis,([0,-1,-2,-3,-4,-5,1,2,3,4,5,6,7,8,9,10][Math.floor(a/6)])*4300).addScaledVector(side,1550*Math.cos(a*1.0472)).addScaledVector(top,1550*Math.sin(a*1.0472));
   safe=candidates.every(v=>{
    diff.addVectors(base,v);
    return F.planets.every(b=>b.absT||b.cutT||diff.distanceTo(b.ctr)>b.R*1.12+1700)&&F.bhs.every(b=>diff.distanceTo(b.ctr)>b.Rs*7+1700)
   });
   if(safe)break
  }
  if(!safe)return false;
  for(const [j,n] of nodes.entries()){
   n.group.visible=j<o.n;if(!n.group.visible)continue;
   n.group.position.addVectors(base,candidates[j]);n.group.scale.setScalar([290,65,112][o.k]);
   n.group.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),axis);
   n.core.visible=n.cage.visible=o.k!==0;n.mat.color.setHex(colors[o.k]);n.cloud.material.color.copy(n.mat.color);
  }
  run={...o,step:0,time:0,hold:0,live:false,axis};last.copy(H.pos);rig.visible=true;track();return true
 }
 function next(){
  const o=run,p=nodes[o.step].group.position;
  G.burst(p,22,150,.52,3.8,colors[o.k]);G.SFX.seal?.();nodes[o.step].group.visible=false;
  o.hold=0;
  if(++o.step<o.n){track();return}
  const first=!records[o.i],time=Math.max(.01,Math.round(o.time*100)/100);
  if(first)F.res+=o.reward;
  records[o.i]=first?time:Math.min(records[o.i],time);
  stop();F.save();G.msg('ECHO ODZYSKANE',time+' s · '+(first?'+'+o.reward+' materii':'Rekord '+records[o.i]+' s')+' · '+count()+'/9')
 }
 function update(dt){
  const o=run;
  if(!o)return;
  if(S.over){stop();return}
  const frozen=window.__PAUSE||window.__atlasOpen||F.talk||!dt;
  bar.hidden=!!frozen;if(frozen){last.copy(H.pos);return}
  const n=nodes[o.step],p=n.group.position,dist=p.distanceTo(H.pos),t=S.t;
  for(let j=o.step;j<o.n;j++){
   const m=nodes[j],lit=j===o.step;
   m.inner.rotation.z=t*(lit?1.9:.34)+j;
   m.mat.opacity=lit?.83+.15*Math.sin(t*5):.14;
   m.cloud.material.opacity=m.cage.material.opacity=m.mat.opacity;
   m.core.rotation.set(t,t*1.65,0);m.cage.rotation.y=-t;m.cloud.rotation.z=t*.31
  }
  const jump=last.distanceTo(H.pos)>Math.max(900,H.spd*dt*2+100);
  if(jump&&o.live){stop();G.msg('PRÓBA PRZERWANA','Wybierz ekspedycję ponownie w Atlasie');return}
  if(!o.live&&dist<1700&&!F.landed&&!F.life?.trip)o.live=true;
  const old=last.clone();last.copy(H.pos);
  setText(bar,o.live?o.action+'   ·   '+o.step+'/'+o.n+'   ·   '+Math.ceil(o.limit-o.time)+' s'+(o.k===2?'   ·   '+Math.floor(100*o.hold/2)+'%':''):'ECHO   /   '+o.title+'   ·   Start w odległości 1700 j.');
  if(!o.live)return;
  o.time+=dt;
  if(o.time>=o.limit){stop();G.msg('SYGNAŁ ZGASŁ','Ponów próbę w Atlasie');return}
  if(o.k===0&&!jump){
   const a=diff.subVectors(old,p).dot(o.axis),b=diff.subVectors(H.pos,p).dot(o.axis);
   if(((a<0&&b>=0)||(a>0&&b<=0))&&Math.abs(a-b)>.001&&diff.lerpVectors(old,H.pos,a/(a-b)).distanceTo(p)<290)next()
  }else if(o.k===2){
   o.hold=F.slOn&&dist<205?o.hold+dt:0;
   if(o.hold>=2)next()
  }
 }
 function hit(a,b,r){
  if(run?.k!==1||!run.live||window.__PAUSE||F.talk||S.over)return false;
  const p=nodes[run.step].group.position;line.set(a,b);
  if((a.equals(b)?a:line.closestPointToPoint(p,true,diff)).distanceTo(p)>44+r)return false;
  next();return true
 }
 return {info,start,stop,update,hit,count,get active(){return run},save:()=>records.slice(),
  load(a){records=records.map((_,i)=>Number.isFinite(a?.[i])&&a[i]>0?a[i]:0)}}
}
