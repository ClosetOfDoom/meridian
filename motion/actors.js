import * as T from 'three';
const smooth=T.MathUtils.smoothstep;
export function perform(gltf){
 const mx=new T.AnimationMixer(gltf.scene), actions={};
 for(const c of gltf.animations){
  const a=actions[c.name]=mx.clipAction(c);
  a.paused=true;a.play();a.setEffectiveWeight(0);
 }
 const rest=actions.Rest,head=['Helm','Head','Beak','Mane','Hat'].map(n=>gltf.scene.getObjectByName(n)).find(Boolean);
 // Undo only the secondary layer. Includes nodes without authored rotation tracks.
 const extra=new Map();
 function reset(){for(const [b,q] of extra)b.quaternion.copy(q);extra.clear()}
 function add(name,x,y,z){
  const b=typeof name==='string'?gltf.scene.getObjectByName(name):name;
  if(!b)return;
  if(!extra.has(b))extra.set(b,b.quaternion.clone());
  b.rotateX(x);b.rotateY(y);b.rotateZ(z)
 }
 let gaze=0,nod=0;
 let clock=0,greet=10,speech=0,blend=0,near=false,last='',age=1,skip=0;
 // PANTHEON: życie w spoczynku. Ziarno z nazw kości (każda postać inaczej), deterministyczne – bez Math.random.
 let seed=7;gltf.scene.traverse(o=>{for(const c of o.name||'')seed=(seed*31+c.charCodeAt(0))%2147483647});
 const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const phase=rnd()*6.283;
 // rozglądanie: co 4–9 s spojrzenie w bok (trzymane 1.2–2.6 s), gdy gracz nie skupia uwagi
 let glanceT=2+rnd()*4,glanceY=0,glanceP=0,glanceHold=0,glance=0,lean=0;
 // gesty w rozmowie: akcent co 1.6–2.8 s na kości „ręki" (miecz, lutnia, łapa, skrzydło…)
 const hand=['Guard','Strum','Staff','Paw','Sleeve1','Wing1','Hat','Tail'].map(n=>gltf.scene.getObjectByName(n)).find(Boolean);
 const hand2=['Sword','SleeveL1','PawL1','WingL1','Mane','Beak'].map(n=>gltf.scene.getObjectByName(n)).find(Boolean);
 let beatT=0,beatLen=2,beat=0,beatK=1;
 function mix(a,t,w){if(!a)return;a.time=Math.min(a.getClip().duration,Math.max(0,t));a.setEffectiveWeight(w)}
 function base(w){mix(rest,clock%rest.getClip().duration,w);mx.update(0)}
 const env=(t,a,b,c)=>smooth(t,0,a)*(1-smooth(t,b,c));
 return {actions,
  npc(dt,d,talking,yaw,pitch){
   if(dt<=0)return;
   // za daleko, by ruch był widoczny (d w wysokościach postaci): bez kosztu
   if(d>30&&!talking){near=false;skip=0;return}
   // dalej niż 4 h: 30 Hz wystarcza (wcześniej 8 Hz i całkowity bezruch powyżej 8 h – „posąg")
   if(d>4&&!talking){skip+=dt;if(skip<1/30)return;dt=skip;skip=0}
   if(!near&&d<3){near=true;greet=0}
   if(d>3.7)near=false;
   reset();
   clock+=dt;greet+=dt;
   if(talking&&blend<.01){speech=0;beatT=0}
   speech+=dt;blend=T.MathUtils.damp(blend,+talking,7,dt);
   const h=smooth(greet,0,.24)*(1-smooth(greet,1.98,2.44))*(1-blend);
   mix(actions.Greet,greet,h);mix(actions.Speak,speech%3.25,blend);
   base(Math.max(0,1-h-blend));
   const focus=1-smooth(d,2.4,6);
   // spojrzenie w bok tylko bez gracza w pobliżu i poza rozmową
   glanceT-=dt;
   if(glanceT<=0){glanceT=4+rnd()*5;glanceHold=1.2+rnd()*1.4;glanceY=(rnd()<.5?-1:1)*(.18+rnd()*.24);glanceP=-.06+rnd()*.16}
   glanceHold-=dt;glance=T.MathUtils.damp(glance,glanceHold>0?1-Math.max(focus,blend):0,3.2,dt);
   gaze=T.MathUtils.damp(gaze,T.MathUtils.clamp(yaw,-.37,.37)*focus+glanceY*glance,glanceHold>0?6:9,dt);
   nod=T.MathUtils.damp(nod,T.MathUtils.clamp(-pitch,-.24,.38)*focus+glanceP*glance,8,dt);
   // obrót ku graczowi: ciało pochyla się w skręt i dogania głowę z opóźnieniem
   lean=T.MathUtils.damp(lean,T.MathUtils.clamp(yaw,-.6,.6),4,dt);
   // akcenty mowy: obwiednia gestu na każdą frazę, co druga mocniejsza
   beatT+=dt*blend;if(beatT>beatLen){beatT=0;beatLen=1.6+rnd()*1.2;beatK=.6+rnd()*.6}
   beat=blend*env(beatT,.35,beatLen*.55,beatLen*.95)*beatK;
   const phrase=blend*Math.sin(5.8*speech)*(.5+.5*Math.cos(2.4*speech));
   const breath=Math.sin(clock*1.47+phase),sway=Math.sin(clock*.53+phase*.7),shift=Math.sin(clock*.29+phase*1.3);
   add('Anchor',.012*breath*(1-blend),.035*shift-.05*lean,.022*sway+.07*lean);
   add(head,nod+.074*phrase+.05*beat-.012*breath,gaze-.035*shift,.033*h-.02*sway);
   add('Chest',.03*breath+.042*phrase+.03*beat,.23*gaze+.06*lean,-.012*sway);
   add('Cloak',.058*Math.sin(2.2*clock-.8)+.035*breath-.06*lean*lean,.05*lean,.04*Math.sin(1.38*clock)-.05*lean);
   add('Strum',.16*phrase,0,0);
   add('Lantern',0,0,.068*Math.sin(clock*2.7));
   add('Tail',0,.12*Math.sin(clock*1.7),0);
   if(hand)add(hand,-.22*beat+.02*breath,.08*beat,-.1*beat);
   if(hand2)add(hand2,-.05*beat+.015*breath,0,.04*sway);
   for(const [bone,side] of [['TipsL1',-1],['Tips1',1]])add(bone,0,0,side*(.06+.036*h)*Math.sin(clock*2-.5));
  },
  boss(dt,state,remaining,dur,spit=false){
   if(!dt)return;
   reset();clock+=dt;age+=dt;
   if((last==='tele'&&state!=='tele')||spit)age=0;
   last=state;
   const charge=state==='tele'?1-Math.max(0,remaining)/dur:0;
   const recoil=Math.exp(-9*age)*Math.sin(16*age);
   const a=smooth(charge,0,.25),b=(1-a)*(1-smooth(age,.35,.58));
   mix(actions.Threat,charge,a);mix(actions.Bite,age,b);base(1-a-b);
   add('Skull',.135*recoil-.079*charge,.032*Math.sin(1.8*clock)*(1-a),0);
   for(const side of [-1,1]){
    const suffix=side<0?'L1':'1';
    add('Hood'+suffix,0,0,side*(.19*charge+.09*recoil));
    add('Ear'+suffix,-.28*charge+.2*recoil,0,side*.055*Math.sin(clock*3+side))
   }
  }
 }
}
export function leviathan(be,dt){
 const st=be.state;
 if(st==='dead'||st==='hidden'||!dt)return;
 const name=st==='lunge'?'Lunge':st==='tele'?'Rage':st==='tamed'?'Idle':'Swim';
 if(!be.acts[name])return;
 if(be.cur!==name){
  const next=be.acts[name],prev=be.acts[be.cur];
  next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1);
  if(name==='Lunge'||name==='Rage'){
   next.setLoop(T.LoopOnce,1);next.clampWhenFinished=true;
   next.setDuration(name==='Lunge'?1.5:1.25)
  }else next.setLoop(T.LoopRepeat,Infinity);
  next.play();if(prev)next.crossFadeFrom(prev,name==='Lunge'?.095:.27,false);
  be.cur=name;
 }
 be.mx.timeScale=be.stun>0?.14:st==='tamed'?.7:st==='recover'?.66:1;
 be.mx.update(dt)
}
