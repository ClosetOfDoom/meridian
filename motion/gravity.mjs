// Isolated disk in dimensionless units. Fixed-step kick-drift-kick, soft gravity,
// inelastic mergers and exponential gas drag relative to the centre of mass.
export const stepSize=1/120;
export function swarm(seed=53,N=192){
 let state=seed>>>0;
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const a=[];let total=0,time=0;
 for(let i=0;i<N;i++){
  const m=.15+rand()**3*3,angle=(i*2.39996323+.1*rand()),r=.65+2.58*Math.sqrt((i+.5)/N);
  const c=Math.cos(angle),s=Math.sin(angle),v=.79*r*(1+rand()*.16)/Math.sqrt(1+r**3);
  a.push({x:r*c,y:(rand()-.5)*.73,z:r*s,vx:-v*s,vy:(rand()-.5)*.13,vz:v*c,m,id:i,spin:rand()*6.28,heat:0});
  total+=m;
 }
 for(const v of a){v.m/=total;v.r=Math.cbrt(v.m)}
 for(const k of ['x','y','z','vx','vy','vz']){
  const center=a.reduce((s,p)=>s+p[k]*p.m,0);
  for(const p of a)p[k]-=center
 }
 const events=[];
 function field(){
  for(const p of a)p.ax=p.ay=p.az=0;
  for(let i=0;i<a.length;i++){
   const p=a[i];
   for(let j=i+1;j<a.length;j++){
    const q=a[j],x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,r2=x*x+y*y+z*z+.0016;
    const k=1.34/(r2*Math.sqrt(r2)),h=q.m*k,l=p.m*k;
    p.ax+=h*x;p.ay+=h*y;p.az+=h*z;q.ax-=l*x;q.ay-=l*y;q.az-=l*z;
   }
  }
 }
 function advance(){
  const h=stepSize,damp=Math.exp(-.145*h);
  time+=h;events.length=0;
  for(const p of a){
   p.vx=p.vx*damp+p.ax*h*.5;p.vy=p.vy*damp+p.ay*h*.5;p.vz=p.vz*damp+p.az*h*.5;
   p.x+=h*p.vx;p.y+=h*p.vy;p.z+=h*p.vz;p.heat*=.985;
  }
  for(let i=0;i<a.length;i++){
   let p=a[i];
   for(let j=i+1;j<a.length;){
    let q=a[j];const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z;
    if(x*x+y*y+z*z>(q.r+p.r)**2){j++;continue}
    if(q.m>p.m){a[i]=q;a[j]=p;p=a[i];q=a[j]}
    const m=p.m+q.m,f=q.m/m,du=(p.vx-q.vx)**2+(p.vy-q.vy)**2+(p.vz-q.vz)**2;
    const hit=.5*du*q.m*p.m/m;
    events.push({x:q.x,y:q.y,z:q.z,hit,from:q.id,to:p.id});
    for(const k of ['x','y','z','vx','vy','vz'])p[k]+=f*(q[k]-p[k]);
    p.heat=Math.min(1,p.heat*(1-f)+q.heat*f+hit*85+.08);
    p.m=m;p.r=Math.cbrt(m);
    a.splice(j,1)
   }
  }
  field();
  for(const p of a){p.vx+=p.ax*h*.5;p.vy+=p.ay*h*.5;p.vz+=p.az*h*.5}
 }
 field();return {a,events,advance,get time(){return time}}
}
