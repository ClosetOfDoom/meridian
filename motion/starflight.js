import * as T from 'three';
export function starflight(G,F){
 const {H,S,scene,keys,fwd}=G;
 const gate=new T.Group(),last=H.pos.clone(),aim=new T.Vector3(),v=new T.Vector3(),step=new T.Vector3(),tmp=new T.Vector3(),dir=new T.Vector3();
 gate.name='StellarSlipstream';gate.visible=false;scene.add(gate);
 const arcs=[];
 for(let i=0;i<3;i++){
  const m=new T.Mesh(new T.TorusGeometry(278+16*i,i?2.3:5,6,96,i?2.74:6.2831853),new T.MeshBasicMaterial({color:i?0x66efff:0xffe6a2,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  gate.add(m);arcs.push(m)
 }
 const hud=document.createElement('div');hud.style.cssText='position:fixed;bottom:15%;left:50%;transform:translateX(-50%);pointer-events:none;color:#b9f8ff;text-shadow:0 1px 5px #000,0 0 9px #0bd4ff;font:bold 13px system-ui;letter-spacing:2px;z-index:4';
 document.body.appendChild(hud);
 let hold=0,charge=0,cool=0,level=0,age=0,active=false,hits=0;
 function reset(){
  if(active&&H.spd>850)H.spd=850;last.copy(H.pos);
  active=false;gate.visible=false;hold=charge=cool=level=age=0;
  if(hud.textContent)hud.textContent=''
 }
 function advance(dt,boost,normal){
  const wanted=boost&&(keys.KeyW||keys.ArrowUp)&&!keys.KeyS&&!keys.ArrowDown&&!keys.Space&&!S.aim&&!S.over&&!F.landed&&!F.dock&&!F.talk&&!F.life?.trip&&!F.megaFly&&!F.W?.swing&&!F.W?.ch&&!F.W?.lz&&!(F.boss&&F.boss.state!=='dead');
  const moved=step.subVectors(H.pos,last).length();
  const warped=moved>Math.max(800,H.spd*dt*3);
  if(!wanted||dt>.1||warped){
   if(warped&&H.spd>560)H.spd=560;
   reset();last.copy(H.pos);return normal
  }
  active=true;hold+=dt;charge=Math.max(0,charge-dt);if(!charge)level=0;
  cool=Math.max(0,cool-dt);
  let gap=Infinity;
  function avoid(p,r,safety,low=null){
   v.subVectors(p,H.pos);
   const dot=v.dot(fwd),dist=v.length();
   if(dot<=0&&dist>r){
    // lot tuż nad gruntem: prędkość gwiezdna dopiero przy rzeczywistym wznoszeniu; od 760 j. nad gruntem (nie nad średnim promieniem: góry sięgają wyżej) ograniczenie szybko znika (lot w poziomie na 900 j. rozpędza się jak zawsze); dawniej lekko uniesiony nos nad wodą przełączał pułap z 560 na 4300 j./s
    if(low&&dist-r<safety){const climb=-(dot*H.spd+Math.max(0,v.dot(H.gv)))/dist;gap=Math.min(gap,Math.max(0,climb-250)*20+Math.max(0,dist-Math.max(r,F.heightAt?.(low,dir.copy(v).divideScalar(-dist))??r)-760)*400)}
    return
   }
   gap=Math.min(gap,dist-r-safety)
  }
  for(const b of F.planets)if(!b.absT&&!b.cutT)avoid(b.ctr,b.R*(b.size??1),Math.max(950,b.R*.085),F.noSoar?null:b);
  for(const b of F.bhs)avoid(b.ctr,b.Rs*5,1200);
  F.solids?.each((o,p,r)=>avoid(p,r,800));
  if(F.echoes?.active){
   const d=G.echoPoint?.distanceTo(H.pos)??Infinity;
   gap=Math.min(gap,d-2100);
   if(d<3300)gate.visible=false
  }
  const cap=gap<0?560:Math.sqrt(560*560+2*5800*gap);
  if(gate.visible){
   age+=dt;
   const f=T.MathUtils.clamp(tmp.subVectors(gate.position,last).dot(step)/Math.max(.00001,step.lengthSq()),0,1);
   const hit=tmp.copy(last).addScaledVector(step,f).distanceTo(gate.position)<270;
   const ahead=v.subVectors(gate.position,H.pos).dot(aim);
   if(hit&&gap>2500){
    charge=4.8+.4*Math.floor((F.echoes?.count()||0)/3);level=Math.min(2,level+1);hits++;cool=.64;gate.visible=false;
    G.burst(H.pos,24,90,.33,1.8,0x81efff)
   }else if(ahead<0||age>4||fwd.dot(aim)<.77||gap<2500){gate.visible=false;cool=.45}
   arcs[1].rotation.z=age*1.9;arcs[2].rotation.z=3.14+age*1.9;
   for(const a of arcs)a.material.opacity=T.MathUtils.smoothstep(age,0,.24)*T.MathUtils.smoothstep(ahead,180,700)
  }
  const span=Math.max(3700,H.spd*.94);
  if(!gate.visible&&hold>.8&&!cool&&gap>span+4000){
   gate.position.copy(H.pos).addScaledVector(fwd,span);aim.copy(fwd);
   gate.quaternion.copy(H.q);gate.visible=true;age=0;for(const m of arcs)m.material.opacity=0
  }
  last.copy(H.pos);
  const target=Math.min(cap,T.MathUtils.lerp(normal,[4300,8000,12000][level],T.MathUtils.smoothstep(hold,.45,1.95)));
  if(H.spd>cap)H.spd=cap;
  const label=hold<.45?'':gap<1800?'PODEJŚCIE':level?'PRĄD GWIEZDNY  '+level+' / 2':gate.visible?'PRZELEĆ PRZEZ OBRĘCZ':'LOT GWIEZDNY';
  if(hud.textContent!==label)hud.textContent=label;
  return target
 }
 return {advance,reset,gate,get level(){return level},get hits(){return hits}}
}
