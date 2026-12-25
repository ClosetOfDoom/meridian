'use strict';
/* Zbiorczy film z dziewięciu sanktuariów: prawdziwe sterowanie (W, mysz, spacja, T, cyfry), stały zegar 30 kl./s; klatki tylko w katalogu tymczasowym.
   U=http://127.0.0.1:4173/ node tools/qa/film-sanktuaria.cjs [id,id] [co która klatka]
   ffmpeg -framerate 30 -i <temp>/meridian-film/%05d.jpg -c:v libx264 -crf 25 -maxrate 1400k -bufsize 2800k -pix_fmt yuv420p film.mp4 */
const {open}=require('../../test/chronicle/gracz.cjs');const M=require('../../test/godlike/orion/miejsca.cjs');
const fs=require('fs'),os=require('os'),path=require('path');const D=path.join(os.tmpdir(),'meridian-film');
const only=(process.argv[2]||'').split(',').filter(Boolean),step=+process.argv[3]||1;fs.rmSync(D,{recursive:true,force:true});fs.mkdirSync(D,{recursive:true});let n=0,T0=0;const cuts=[];
(async()=>{const s=await open(process.env.U,{render:true,w:1280,h:720}),p=s.p;
 await p.evaluate(()=>{const T=G.THREE;window.W=(x,y,z)=>SC.world(new T.Vector3(x,y,z));window.L=()=>SC.local(G.H.pos,new T.Vector3());B.hz=30;document.querySelector('#help')?.style.setProperty('display','none');let ft=performance.now();__M.frame(ft);/* klatka sama liczy krok gry: stały zegar 30 kl./s, żadnego przyspieszania */window.tick=()=>{G.H.inv=1e9;ft+=1000/30;__M.frame(ft);B.t+=1/30}});
 const go=async id=>{await p.evaluate(id=>{window.SC=F.sanct.list.find(x=>x.id===id);F.restorePos({layout:F.LAYOUT,abs:W(0,200,900).toArray()});G.S.hover=true;for(let i=0;i<5;i++)B.step()},id);await p.waitForFunction(()=>{B.step();return SC.view.ready},null,{timeout:60000});await p.evaluate(()=>{for(let i=0;i<8;i++)tick()});cuts.push([id,+(n*step/30).toFixed(1)])};
 const rec=async(k,fn,arg)=>{for(let i=0;i<k;i++){const stop=await p.evaluate(([f,i,a])=>{const r=(0,eval)('('+f+')')(i,a);tick();return !!r},[fn.toString(),i,arg]);if(T0++%step===0)await p.screenshot({path:path.join(D,String(n++).padStart(5,'0')+'.jpg'),type:'jpeg',quality:91});if(stop)return i}return k};
 const up=()=>p.evaluate(()=>{for(const k in G.keys)if(G.keys[k])B.up(k)});
 // lot: W i mysz na punkt; rozpęd poza kadrem
 const fly=async(from,to,k)=>{from=from.map((v,i)=>to[i]+(v-to[i])*.8);await p.evaluate(([a,b])=>{F.restorePos({layout:F.LAYOUT,abs:W(...a).toArray()});G.S.hover=true;for(let i=0;i<70;i++){B.turn(W(...b),.3);B.step()}B.hover(false);B.down('KeyW');for(let i=0;i<24;i++){B.turn(W(...b),.3);B.step()}for(let i=0;i<4;i++)tick()},[from,to]);await rec(k,(i,b)=>{B.turn(W(...b),.12)},to);await up()};
 const stand=(q,look)=>p.evaluate(([q,l])=>{F.restorePos({layout:F.LAYOUT,abs:[0,0,0],s:{id:SC.id,p:[q[0],SC.P.floor(q[0],q[1])+1.1,q[1]]}});for(let i=0;i<150;i++){B.turn(W(...l),.3);B.step()}for(let i=0;i<4;i++)tick()},[q,look]);
 const walk=async(pts,k,lift=16)=>{await stand(pts[0],[pts[1][0],lift+10,pts[1][1]]);await p.evaluate(()=>{window.wi=1;B.down('KeyW');B.down('ShiftLeft')});await rec(k,(i,a)=>{const [pts,h]=a,q=L();if(Math.hypot(pts[wi][0]-q.x,pts[wi][1]-q.z)<6){if(wi<pts.length-1)wi++;else B.up('KeyW')}B.turn(W(pts[wi][0],q.y+h,pts[wi][1]),.12)},[pts,lift]);await up()};
 const secret=async(look1,look2,k)=>{const id=await p.evaluate(()=>SC.id),D0=await p.evaluate(()=>({x:SC.D.secret.x,z:SC.D.secret.z})),a=M[id].secret.at;await stand([D0.x+a[0],D0.z+a[1]],look1);await rec(k,(i,a)=>{if(i===16)B.key('KeyT');B.turn(W(...(i<40?a[0]:a[1])),.05)},[look1,look2])};
 const land=async id=>{const m=M[id];await rec(260,(i,o)=>{if(i===0){B.hover(false);B.down('KeyW')}const t=W(...o);B.turn(t,.14);if(G.H.pos.distanceTo(t)<72){B.up('KeyW');B.hover(true);return true}},m.over);await up();await rec(28,(i,o)=>{B.turn(W(...o),.1)},m.land);await rec(150,(i,o)=>{if(i===0)B.hover(false);B.turn(W(...o),.15);return !!F.landed},m.land);await rec(26,()=>{B.turn(W(0,50,0),.12)})};
 const S={
  orion:async()=>{await p.evaluate(()=>{F.restorePos({layout:F.LAYOUT,abs:W(170,140,900).toArray()});G.S.hover=true;for(let i=0;i<80;i++){B.turn(W(0,40,60),.3);B.step()}for(let i=0;i<4;i++)tick()});await land('orion');await walk([[0,262],[0,112]],80,22)},
  polaris:async()=>{await fly([190,150,720],[0,30,40],79);await walk([[7.8,209],[2.4,106],[0,56]],110)},
  leo:async()=>{await fly([-330,150,700],[0,30,60],79);await secret([200,-12,30],[0,60,0],125)},
  cassio:async()=>{await fly([260,140,640],[0,50,20],79);await walk([[0,146],[0,66]],105)},
  cygnus:async()=>{await fly([-260,130,620],[0,40,40],79);await walk([[50,142],[28.3,79],[12,58]],115)},
  ursa:async()=>{await fly([-300,160,800],[0,30,120],79);await secret([90,4,120],[40,14,60],75);await walk([[-60,205],[-60,166],[-20,112]],75,24)},
  rider:async()=>{await fly([280,140,720],[0,30,60],79);await secret([-226,2,-156],[-200,10,-110],62);await walk([[0,170],[0,82]],85,14)},
  lyra:async()=>{await fly([-180,140,660],[0,30,80],72);await walk([[0,110],[12,72],[16,50]],75);await rec(12,()=>{B.turn(W(0,52,0),.12)});await rec(175,i=>{if(i===2)B.key('KeyT');if(i===120)B.key('Space')});await rec(110,i=>{if(i===0)B.key('Digit1');if(i===70)B.key('Space')});await p.evaluate(()=>{if(F.talk)B.key('Escape')})},
  crux:async()=>{await fly([420,130,620],[0,30,60],80);await secret([-96,-6,-100],[-60,20,-60],60);await walk([[0,190],[0,95]],105,34);await stand([14,284],[900,60,420]);await rec(80,i=>{if(i===4)B.key('KeyE');if(i===10){B.down('KeyW');B.down('ShiftLeft')}B.turn(W(1100,420,420),.06)});await up()}};
 for(const id of Object.keys(S)){if(only.length&&!only.includes(id))continue;await go(id);await S[id]();console.log(id,n,(n*step/30).toFixed(1)+' s')}
 console.log(JSON.stringify(cuts),'klatek',n,'błędy',s.errors.length,s.errors.slice(0,3));await s.close()})().catch(e=>{console.error(e);process.exit(1)})
