// One transient bus per habitat. A missed update fades the bus on pause.
export function soundscape(G,b){
 let c,bus,wind,water,pan,last=-Infinity,next=0,alarm=false,seq=0;
 const loops=[];
 function init(a){
  c=a.ctx;bus=c.createGain();bus.gain.value=0;bus.connect(a.amb||a.fx||a.m);
  pan=c.createStereoPanner();pan.connect(bus);
  function layer(out,f,q){
   const src=c.createBufferSource(),bp=c.createBiquadFilter(),amp=c.createGain();
   bp.type='bandpass';bp.frequency.value=f;bp.Q.value=q;
   src.buffer=a.nb;src.loop=true;amp.gain.value=0;
   src.connect(bp).connect(amp).connect(out);src.start(0,loops.length*.73);loops.push(src);
   return amp.gain
  }
  wind=layer(bus,[0,460,295,730][b.eco],.78);water=layer(pan,2200,.44)
 }
 function note(hz,end,vol,duration,delay){
  const osc=c.createOscillator(),gain=c.createGain(),t=c.currentTime+delay;
  osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration);
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(vol,t+.023);
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  osc.connect(gain).connect(bus);osc.onended=()=>{osc.disconnect();gain.disconnect()};osc.start(t);osc.stop(t+duration+.01)
 }
 return {
 update(t,day,p,fall,raid,alt,frame){
  const a=G.AU;
  if(!b.eco||!a?.ctx||!a.m||!a.nb||!a.ctx.createStereoPanner)return;
  if(!bus)init(a);
  const now=c.currentTime;
  if(now-last<.065&&alarm===!!raid)return;
  last=now;
  const active=a.on&&!globalThis.__PAUSE&&!G.S.over&&alt<250;
  bus.gain.cancelScheduledValues(now);bus.gain.setTargetAtTime(active?Math.max(0,1-Math.max(0,alt)/250)*1.25:0,now,.08);
  bus.gain.setTargetAtTime(0,now+.24,.08);
  if(!active)return;
  wind.setTargetAtTime(.059+.016*Math.sin(.53*t)+.014*Math.cos(.92*t),now,.27);
  let river=0;
  if(fall){
   const u=Math.min(1,Math.max(0,(p.z+107)/240)),[x,w]=fall.cross(u);
   const v=p.clone().set(x-p.x,0,240*u-107-p.z),dist=Math.max(0,v.length()-w);
   river=.105/(1+(dist/16)**2)+.066/(1+(Math.hypot(p.x+49,p.z+107)/28)**2);
   pan.pan.setTargetAtTime(.79*v.transformDirection(frame).dot(G.right),now,.12)
  }
  water.setTargetAtTime(river,now,.13);
  if(raid&&!alarm)for(let i=0;i<3;i++){note(196,193,.115,1.28,i*.33);note(521,516,.039,.71,i*.33)}
  alarm=!!raid;
  if(!alarm&&now>next){
   const night=day<.27,k=seq++%5;
   next=now+2.7+.61*k;
   if(night&&b.eco===1)for(let j=0;j<4;j++)note(3570,3790,.009,.088,j*.14);
   else if(b.eco===1){note(1570+65*k,2310,.023,.24,0);note(2230,1430+40*k,.017,.32,.23)}
   else if(b.eco===2)note([440,660,550,825,660][k],440,.016,1.65,0);
   else note(690+k*55,430,.014,1.43,0)
  }
 },
 dispose(){for(const src of loops){src.stop();src.disconnect()}bus?.disconnect()}
 }
}
