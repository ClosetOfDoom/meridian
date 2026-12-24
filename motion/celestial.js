// Fizyka niebieska lotu gracza: czyste funkcje na liczbach (testowane w node, test/fizyka/celestial.mjs).
//  - kick-drift-kick z podkrokami ≤ 1/120 s: tor i energia nie zależą od liczby klatek na sekundę,
//  - opór liniowy (próżnia) i kwadratowy (atmosfera) całkowane ściśle, więc prędkość graniczna nie zależy od Hz,
//  - ruch bliski orbicie kołowej nie traci momentu pędu poza atmosferą (opór hamuje tylko składową radialną),
//  - kontrola całego odcinka ruchu: przy dużej prędkości nie da się przeskoczyć horyzontu ani planety.
export const MAXH=1/120,DRAG=.14,DRAG_MEGA=.006,QUAD=.0014;
export const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
export const circularSpeed=(a,r)=>Math.sqrt(Math.max(0,a*r));   // a = przyspieszenie w odległości r
// prędkość ucieczki z całki pola (pole gry jest wygaszane na 3,3 R, więc GM/r nie wystarcza)
export function escapeSpeed(accel,r,far,n=2000){let s=0;const h=(far-r)/n;for(let i=0;i<n;i++)s+=accel(r+(i+.5)*h)*h;return Math.sqrt(2*s)}
// prędkość graniczna: g = QUAD·rho·v² + c·v
export const terminalSpeed=(g,rho,c=DRAG)=>{const q=QUAD*rho;return q<1e-9?g/c:(-c+Math.sqrt(c*c+4*q*g))/(2*q)};
// udział „orbity” 0..1: tylko prędkość styczna bliska kołowej i związana (poniżej ucieczki), tylko poza powietrzem
export const orbitShare=(vt,vc,rho)=>vc<1?0:sm(.45,.7,vt/vc)*(1-sm(1.25,1.42,vt/vc))*(1-sm(.004,.04,rho));
// field(x,y,z,o): o[0..2] przyspieszenie, o[3] gęstość powietrza, o[4..6] środek dominującego ciała, o[7] jego przyspieszenie (0 = brak)
const o=new Float64Array(8);
export function integrate(s,field,dt,c=DRAG,coast=false){ // s=[x,y,z,vx,vy,vz]
 const n=Math.max(1,Math.ceil(dt/MAXH-1e-6)),h=dt/n,lin=Math.exp(-c*h);let share=0;
 field(s[0],s[1],s[2],o);
 for(let i=0;i<n;i++){
  s[3]+=o[0]*h/2;s[4]+=o[1]*h/2;s[5]+=o[2]*h/2;
  s[0]+=s[3]*h;s[1]+=s[4]*h;s[2]+=s[5]*h;
  field(s[0],s[1],s[2],o);
  s[3]+=o[0]*h/2;s[4]+=o[1]*h/2;s[5]+=o[2]*h/2;
  share=0;
  if(coast&&o[7]>0){
   const x=s[0]-o[4],y=s[1]-o[5],z=s[2]-o[6],r=Math.sqrt(x*x+y*y+z*z)||1,vr=(s[3]*x+s[4]*y+s[5]*z)/r;
   const tx=s[3]-vr*x/r,ty=s[4]-vr*y/r,tz=s[5]-vr*z/r,vt=Math.sqrt(tx*tx+ty*ty+tz*tz);
   share=orbitShare(vt,circularSpeed(o[7],r),o[3]);
   const k=share>0?Math.exp(-c*(1-share)*h):lin,q=vr*lin/r;
   s[3]=tx*k+q*x;s[4]=ty*k+q*y;s[5]=tz*k+q*z;
  }else{s[3]*=lin;s[4]*=lin;s[5]*=lin}
  if(o[3]>0){const k=1/(1+QUAD*o[3]*Math.sqrt(s[3]*s[3]+s[4]*s[4]+s[5]*s[5])*h);s[3]*=k;s[4]*=k;s[5]*=k}
 }
 return share;
}
// najbliższe zbliżenie odcinka a→b do punktu c: zwraca odległość, w hit.t parametr 0..1
export const hit={t:0};
export function sweep(ax,ay,az,bx,by,bz,cx,cy,cz){
 const dx=bx-ax,dy=by-ay,dz=bz-az,l=dx*dx+dy*dy+dz*dz,px=ax-cx,py=ay-cy,pz=az-cz;
 const t=hit.t=l>0?Math.max(0,Math.min(1,-(px*dx+py*dy+pz*dz)/l)):0;
 return Math.hypot(px+dx*t,py+dy*t,pz+dz*t);
}
// parametr wejścia odcinka w kulę (−1 = nie wchodzi)
export function entry(ax,ay,az,bx,by,bz,cx,cy,cz,r){
 const dx=bx-ax,dy=by-ay,dz=bz-az,px=ax-cx,py=ay-cy,pz=az-cz,a=dx*dx+dy*dy+dz*dz,b=px*dx+py*dy+pz*dz,q=px*px+py*py+pz*pz-r*r;
 if(q<=0)return 0;const D=b*b-a*q;if(a<=0||D<0||b>=0)return -1;const t=(-b-Math.sqrt(D))/a;return t<=1?t:-1;
}
