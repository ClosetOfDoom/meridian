/* Osada reaguje na falę uderzeniową (motion/ground-react.js, shock): dom drży, spod okapu sypie się pył i okruchy, latarnie i lampiony się kołyszą.
   Tylko obraz: zderzacze, HP i stan osady bez zmian, po wygaśnięciu macierze wracają co do bitu. Fala dociera z opóźnieniem zależnym od odległości.
   Obiekt przestawiony w trakcie (przebudowa strefy) nie jest przywracany: zostaje to, co wpisała strefa. */
import * as T from 'three';
export const SHAKE={reach:1.7,speed:210,max:48,house:1.5,lamp:1.9,amp:.34,lean:.085,swing:.5};
const HOUSE=['house','villa1','villa2','tower'],CAP=/^(roof\d|chimney|gate)$/,V=()=>new T.Vector3();
export function shaken({puffs,chips,cnt}){
 const live=[],dust=[],l=V(),c=V(),box=new T.Box3(),M=new T.Matrix4(),R=new T.Matrix4(),q=new T.Quaternion(),ax=V(),st={houses:0,lamps:0,dust:0,dropped:0};
 let groups=null,seed=771;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 const same=(a,o,w)=>{for(let i=0;i<16;i++)if(a[o+i]!==w[i])return false;return true};
 function add(o,i,kind,k,wait,dx,dz){
  let x=live.find(x=>x.o===o&&x.i===i);
  if(x){if(k>x.k*(1-x.t/x.dur)){x.k=k;if(x.t>0)x.t=1e-4;x.dx=dx;x.dz=dz}return}
  if(live.length>=SHAKE.max){st.dropped++;return}
  const a=o.instanceMatrix.array.slice(i*16,i*16+16);live.push({o,i,kind,k,wait,t:0,dur:kind==='house'?SHAKE.house*.6:SHAKE.lamp,dx,dz,base:a,last:a.slice(),ph:rnd()*.6})}
 // p: środek fali w układzie strefy
 function hit(z,p,reach,k){
  if(!z?.groups)return 0;if(groups!==z.groups){live.length=dust.length=0;groups=z.groups}
  const far=reach*SHAKE.reach;let n=0;
  const each=(o,f)=>{if(!o?.visible)return;const m=o.instanceMatrix.array;for(let i=0;i<o.count;i++){const j=i*16,dx=m[j+12]-p.x,dz=m[j+14]-p.z,d=Math.hypot(dx,dz);if(d<far)f(i,m,j,d,dx/(d||1),dz/(d||1))}};
  for(const name of HOUSE)each(groups[name],(i,m,j,d,dx,dz)=>{
   const o=groups[name],s=k*(1-d/far);if(s<.05)return;n++;st.houses++;const wait=d/SHAKE.speed,X=m[j+12],Z=m[j+14];add(o,i,'house',s,wait,dx,dz);
   for(const g in groups){if(!CAP.test(g))continue;const r=groups[g],a=r.instanceMatrix.array;for(let t=0;t<r.count;t++)if(Math.hypot(a[t*16+12]-X,a[t*16+14]-Z)<14)add(r,t,'house',s,wait,dx,dz)}
   if(dust.length<16)dust.push({o,i,s,wait})});
  for(const name of ['lamp','flame','lantern'])each(groups[name],(i,m,j,d,dx,dz)=>{const s=k*(1-d/far);if(s<.05)return;n++;st.lamps++;add(groups[name],i,name==='lantern'?'lantern':'lamp',s,d/SHAKE.speed,dx,dz)});
  return n}
 function fall(root,x){ // pył i okruchy spod okapu, z czterech boków bryły
  const g=x.o.geometry;if(!g.boundingBox)g.computeBoundingBox();box.copy(g.boundingBox);M.fromArray(x.o.instanceMatrix.array,x.i*16);
  const N=Math.max(4,Math.round(30*x.s));for(let e=0;e<N;e++){const side=e&3,t=rnd();
   l.set(side<2?box.min.x+(box.max.x-box.min.x)*t:side===2?box.min.x:box.max.x,box.min.y+(box.max.y-box.min.y)*(.5+.12*rnd()),side<2?(side?box.min.z:box.max.z):box.min.z+(box.max.z-box.min.z)*t);
   c.copy(l).applyMatrix4(M).applyMatrix4(root.matrixWorld);const k=cnt(1,c,1);if(!k)continue;st.dust+=k;
   puffs(c,'sand',k,{spread:7,rise:-5,size:1.5+1.3*x.s,life:1.5,alpha:.6,end:2.8,grav:10});if(e%2)chips(c,'rock',k,{spread:8,rise:5,size:.34,life:1.1,grav:120})}}
 function tick(z,dt){
  if(!live.length&&!dust.length)return;if(!z?.root||z.groups!==groups){live.length=dust.length=0;return}
  for(let i=dust.length;i--;)if((dust[i].wait-=dt)<=0){if(dust[i].i<dust[i].o.count)fall(z.root,dust[i]);dust.splice(i,1)}
  for(let i=live.length;i--;){const x=live[i],a=x.o.instanceMatrix.array,j=x.i*16;if(x.wait>0){x.wait-=dt;continue}
   if(x.i>=x.o.count||!same(a,j,x.last)){live.splice(i,1);continue}
   x.t+=dt;const end=x.t>=x.dur,u=1-x.t/x.dur;
   if(end)a.set(x.base,j);
   else if(x.kind==='house'){const s=SHAKE.amp*x.k*u*u*Math.sin(x.t*46);M.fromArray(x.base);M.elements[12]+=x.dx*s;M.elements[14]+=x.dz*s;M.toArray(a,j)}
   else{const hang=x.kind==='lantern',s=(hang?SHAKE.swing:SHAKE.lean)*x.k*u*u*Math.sin(x.t*(hang?7.5:15)+(hang?x.ph:0)),h=hang?1.5:0,X=x.base[12],Y=x.base[13]+h,Z=x.base[14];
    // obrót wokół punktu zawieszenia (lampion) albo stopy słupa (latarnia z płomieniem)
    ax.set(x.dz,0,-x.dx);R.makeRotationFromQuaternion(q.setFromAxisAngle(ax,s));M.fromArray(x.base);M.elements[12]-=X;M.elements[13]-=Y;M.elements[14]-=Z;M.premultiply(R);M.elements[12]+=X;M.elements[13]+=Y;M.elements[14]+=Z;M.toArray(a,j)}
   for(let e=0;e<16;e++)x.last[e]=a[j+e];x.o.instanceMatrix.needsUpdate=true;if(end)live.splice(i,1)}}
 return {hit,tick,st,get live(){return live.length}}}
