import {setText} from './dom.js';
import * as T from 'three';
import {PX} from './gfx.js';
// Keys: elapsed seconds, source time, additive spine yaw, side bend (degrees).
// Contact times correspond to forward reach of the actual hand socket.
export const moves={
 Dawn:['Slash_2',.31,.48,-.78,1,[[0,.27,0,0],[.17,.48,4,-3],[.24,.55,2,-2],[.31,.622,0,0],[.397,.699,-3,1],[.62,.805,0,0]]],
 Zenith:['Slash_2',.34,.53,.94,1.08,[[0,.785,0,0],[.14,.962,-6,2],[.25,1.067,-4,1],[.34,1.145,0,0],[.45,1.232,3,-2],[.66,1.349,0,0]]],
 East:['Slash_L',.28,.64,-.48,1.42,[[0,1.002,0,0],[.17,1.165,-8,-4],[.28,1.25,-18,-5],[.4,1.355,-14,0],[.72,1.50,0,0]]],
 West:['Slash_2',.29,.64,-.86,1.42,[[0,.305,0,0],[.15,.496,7,3],[.29,.62,18,6],[.42,.73,15,4],[.72,.82,0,0]]],
 Crown:['Slash_C',.292,.65,.16,1.56,[[0,.79,0,0],[.16,1.01,5,-4],[.292,1.146,0,0],[.41,1.225,-5,2],[.75,1.46,0,0]]],
 Fall:['Slash_2',.32,.68,1.46,1.51,[[0,1.36,0,0],[.19,1.54,9,-3],[.32,1.68,13,-4],[.45,1.78,7,1],[.78,1.91,0,0]]],
 Arc:['Slash_C',.243,.57,-.06,1,[[0,.316,0,0],[.133,.49,-6,1],[.243,.624,0,0],[.365,.77,5,-1],[.64,.927,0,0]]],
 Focus:['Slash_C',0,0,0,0,[[0,.79,0,0],[.2,.96,6,-3],[.54,1.017,10,-4],[.9,1.005,8,-3],[1.5,1.01,9,-4]]],
 Nova:['Slash_C',.176,.89,.42,1.6,[[0,1.01,9,-4],[.09,1.066,5,-3],[.176,1.146,0,0],[.31,1.235,-9,4],[.51,1.37,-6,2],[.89,1.62,0,0]]]
};
export function bake(acts){
 const clips=[];
 for(const [id,[src,,,,,keys]] of Object.entries(moves)){
  const source=acts[src]?.getClip();if(!source)continue;
  const duration=keys.at(-1)[0],N=Math.ceil(duration*60),times=Array.from({length:N+1},(_,i)=>duration*i/N);
  const tracks=source.tracks.map(track=>{
   const f=track.createInterpolant(),values=[],q=new T.Quaternion(),offset=new T.Quaternion();
   for(const t of times){
    let j=1;while(j<keys.length-1&&t>keys[j][0])j++;
    const a=keys[j-1],b=keys[j],k=(t-a[0])/(b[0]-a[0]);
    const val=i=>a[i]+(b[i]-a[i])*k;
    const pose=f.evaluate(val(1));
    if(/Spine[12]?\.quaternion$/.test(track.name)){
     offset.setFromEuler(new T.Euler(0,val(2)*Math.PI/540,val(3)*Math.PI/540,'YXZ'));
     values.push(...q.fromArray(pose).multiply(offset).normalize().toArray())
    }else values.push(...pose)
   }
   return new track.constructor(track.name,times,values)
  });
  clips.push(new T.AnimationClip('Sun_'+id,duration,tracks))
 }
 return clips
}
// WEJŚCIE: naciśnięcie w trakcie ciosu nigdy nie ginie – czeka na koniec blokady (QUEUE: najdłuższa kolejka [s], np. po Koronie .65).
// FREE: po trafieniu i tylu sekundach wyprowadzenia ruch albo celowanie skraca powrót do postawy; blokada następnego ciosu (tempo i obrażenia) bez zmian.
export const QUEUE=.72,FREE={Dawn:.17,Zenith:.17,East:.21,West:.21,Crown:.27,Fall:.27};
export function duel(G,F,{strike,nova,salvo}){
 const {S,keys}=G,W=F.W;
 let step=0,remaining=0,buffer=null,focus=null,ready=false,owner=false,elapsed=0,since=-1,soft='',pressed=-9;
 const label=document.createElement('div');
 label.style.cssText='position:absolute;bottom:16%;left:50%;transform:translateX(-50%);white-space:nowrap;color:#ffe9ac;background:#100e1bbb;border-bottom:2px solid #ffbd51;padding:.42em .94em;font:600 clamp(10px,1vw,15px) system-ui;letter-spacing:.08em;pointer-events:none;display:none';
 document.getElementById('hud').append(label);
 const side=()=>keys.KeyA&&!keys.KeyD?1:keys.KeyD&&!keys.KeyA?-1:0;
 const branch=()=>side()>0?'West':side()<0?'East':keys.KeyW?'Fall':'Crown';
 function play(id){
  if(!ready&&!F.stance?.st.ready){for(const clip of bake(G.acts))G.acts[clip.name]=G.mixer.clipAction(clip);ready=true}
  const name='Sun_'+id;let duration=G.acts[name]?.getClip().duration,ts=1;
  // lot: cios w stronę ruchu (motion/aerial.js). Klipy kierunkowe mają trafienie w czasie Świtu, dla Zenitu grają odrobinę wolniej.
  const sky=F.aerial?.swing(id),dirClip=sky&&G.acts['Air_'+sky]?'Air_'+sky:'';if(dirClip){duration=G.acts[dirClip].getClip().duration;ts=moves.Dawn[1]/moves[id][1]}
  if(!duration||!G.playClip(dirClip||F.stance?.variant(id)||name,0,duration,ts,.082))return false;
  S.clip.v=S.clip.n;S.clip.n=name; // odmiana (lot, odskok, kontra...) ma te same czasy; logika zna ruch bazowy
  W.sunMove=id;W.rec=3.5;W.guard=0;W.swing=duration;return true
 }
 function start(id){
  const [,hit,lock,tilt,k]=moves[id];
  if(!play(id))return false;
  const dir=id==='West'?1:id==='East'?-1:0;
  step=id==='Dawn'?1:id==='Zenith'?2:0;remaining=step?lock+.82:0;
  W.cmbI=step===1?0:step===2?1:2;W.cmbT=remaining;W.cd=lock;W.sc=id==='Nova'?1:0;
  since=-1;soft=FREE[id]?id:'';
  W.pq=[{t:hit,duel:1,move:id,k,cut:id!=='Nova'&&id!=='Arc',fn:()=>{
   W.sc=0;
   if(id==='Nova'){nova();W.sunNova=(W.sunNova||0)+1}
   else if(id==='Arc'){salvo();W.sunSalvo=(W.sunSalvo||0)+1}
   else{since=0;strike(false,k,tilt,dir)}
  }}];return true
 }
 function begin(cmd){
  if(cmd.kind==='Arc'){start('Arc');return}
  if(step===2&&remaining>0){
   if(cmd.released){start(cmd.dir);return}
   focus=cmd.dir;elapsed=0;play('Focus');W.cd=0;W.pq=[];W.cK=.01;return
  }
  start(step===1&&remaining>0?'Zenith':'Dawn')
 }
 function cancel(){
  // Anulowany cios nie moze trafic: usuwamy zakolejkowane trafienie tego modulu i niewystrzelona Nova/salwe.
  if(W.pq?.some(q=>q.duel)){W.pq=W.pq.filter(q=>!q.duel);W.sc=0}
  if(focus){W.swing=0;if(S.clip?.n==='Sun_Focus')S.clip=null}
  // przerwany cios (zmiana broni, skok, blink): poza wraca od razu do ruchu (motion/kinetic-moves.js: Recover), a nie po końcu klipu
  else if(/^Sun_/.test(S.clip?.n||'')){W.swing=0;S.clip=null}
  focus=null;buffer=null;owner=false;step=remaining=0;since=-1;W.cK=0;W.cmbT=0;
  label.style.display='none'
 }
 function tick(dt){
  if(S.over||F.talk||F.life?.trip||F.jcOn||F.swim){cancel();return}
  // powrót z ciosu: wciśnięty ruch albo celowanie przejmuje postać, gdy klinga skończyła ciąć (motion/kinetic-moves.js: Recover wygładza pozę)
  if(since>=0){since+=dt;if(soft&&since>=FREE[soft]&&!buffer&&!S.lmb&&!focus&&/^Sun_/.test(S.clip?.n||'')&&(S.aim||keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD)){W.swing=0;S.clip=null;since=-1}}
  // zakolejkowany cios po udanej paradzie albo uniku idzie jako kontra
  if(buffer&&buffer.kind==='Blade'&&F.style?.st.counter>0&&F.style.lmb()){buffer=null;owner=false}
  if(!focus)remaining=Math.max(0,remaining-dt);if(!remaining)step=0;
  if(buffer){buffer.ttl-=dt;if(W.cd<=1e-6){const cmd=buffer;buffer=null;begin(cmd)}else if(buffer.ttl<0)buffer=null}
  if(focus){
   elapsed+=dt;W.swing=Math.max(.15,W.swing);W.cK=Math.min(1,elapsed/.68);
   if(S.clip?.n==='Sun_Focus'&&S.clip.t>1.3)S.clip.t=1.3;
   
   if(W.cK>=1&&!W.sunReady){W.sunReady=true;G.SFX.seal?.()}
  }else W.sunReady=false;
  label.style.display=step||focus?'block':'none';
  // napis serii stoi nad podpowiedzią klawisza (E, Q), nie na niej
  if(step||focus){const ph=window.F?.prompt?._h||0,b=ph?96+ph+8+'px':'16%';if(label._b!==b){label._b=b;label.style.bottom=b}}
  setText(label,focus?(W.cK>=1?'✦  SUPERNOWA   ·   PUŚĆ LPM':'KORONA   '+Math.floor(W.cK*100)+'%'):step===2?'◆ ◆ ◇   KORONA   /   '+(W.wpn===0?'PPM + LPM   SALWA':'PRZYTRZYMAJ LPM'):'◆ ◇ ◇   ŚWIT');
 }
 function down(){
  const range=S.aim&&W.wpn===0&&step===2&&remaining>0;
  if(S.aim&&!range){cancel();return false}
  if(W.wpn===3||F.swim||F.jcOn||F.talk||F.life?.trip)return false;
  if(S.t-pressed<.05&&S.t>=pressed)return true;pressed=S.t; // drganie styku myszy: dwa naciśnięcia w 50 ms to jedno
  const cmd={kind:range?'Arc':'Blade',dir:branch(),ttl:Math.max(.26,W.cd+.1),released:false};
  if(W.cd>QUEUE)return true;
  owner=true;
  if(W.cd>.0001)buffer=cmd;else begin(cmd);
  return true
 }
 function up(){
  if(!owner)return false;
  owner=false;if(buffer)buffer.released=true;
  if(focus){const id=W.cK>=1?'Nova':focus;focus=null;W.cK=0;start(id)}
  return true
 }
 // potwierdzone trafienie przedłuża okno kolejnego ciosu (cel odrzucony nie zrywa combo)
 function extend(t){if(step&&remaining>0){remaining=Math.min(1.6,remaining+t);W.cmbT=Math.max(W.cmbT,remaining)}}
 return {tick,down,up,cancel,start,extend,get held(){return !!focus},get stage(){return step},get owner(){return owner}}
}

// Bind in blade space so sprint, bank and the final hand override cannot detach the charge.
// iskry skupienia na ostrzu przy ładowaniu; osobna funkcja także dla prekompilacji (motion/warmup.js)
export function sunFocus(){
   const geo=new T.BufferGeometry(),pts=[],ids=[];
   for(let i=0;i<116;i++){pts.push(0,0,0);ids.push(i)}
   geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
   geo.setAttribute('seed',new T.Float32BufferAttribute(ids,1));
   const mesh=new T.Points(geo,new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{t:{value:0},k:{value:0},uG:PX},vertexShader:`
    uniform float t,k,uG;attribute float seed;varying float hot;
    void main(){
     float q=fract(seed*.618+t*(.92+.33*k)),angle=seed*2.39996+q*7.+t*5.;
     float r=(1.-q)*(3.+3.*fract(seed*.131))+.48;
     vec3 p=vec3(r*cos(angle),2.9+9.5*q,r*sin(angle));
     vec4 mv=modelViewMatrix*vec4(p,1.);
     hot=(.26+.74*k)*sin(q*3.14159);
     gl_Position=projectionMatrix*mv;
     gl_PointSize=uG*clamp(170.*(.5+fract(seed*.21))*hot/max(1.,-mv.z),1.,9.);
    }`,fragmentShader:`varying float hot;void main(){
     vec2 p=gl_PointCoord*2.-1.;float f=max(0.,1.-dot(p,p));gl_FragColor=vec4(1.,.34+.42*f,.07+.29*f,hot*f*f);
    }`}));
   mesh.frustumCulled=false;mesh.name='SunFocus';return mesh
}
export function bladeCharge(){
 let mesh;
 return (blade,k,t)=>{
  if(!blade||k<=0||!blade.visible){if(mesh)mesh.visible=false;return}
  if(!mesh){mesh=sunFocus();blade.add(mesh)}
  const b=blade.userData.base;if(b!==undefined&&!mesh._fit){mesh._fit=true;const y=(blade.userData.L+2.9-b)/9.5;mesh.scale.set(.6,y,.6);mesh.position.y=b-2.9*y;if(mesh.parent!==blade)blade.add(mesh)}
  mesh.visible=true;mesh.material.uniforms.t.value=t;mesh.material.uniforms.k.value=k
 }
}
