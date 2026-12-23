// PANTHEON: czarne dziury – trzy osobne promienie i ruch orbitalny.
//  Rv   promień wizualny cienia (czarna kula, = Rs),
//  Rcap promień przechwytu (horyzont: co go przekroczy, znika),
//  Rg   zasięg wpływu grawitacyjnego (siła wygasza się gładko między 0.75 Rg a Rg, bez progu).
// Przyspieszenie GM/(r²+ε²) (zmiękczone, bez osobliwości w r→0), integracja leapfrog
// (kick-drift-kick) z podkrokami ≤ 1/120 s: ciała z momentem pędu krążą po stabilnych orbitach
// zamiast liniowo spadać do środka.
export function radii(b,K){
 b.Rv=b.Rs;b.Rcap=b.Rs*1.04;b.Rg=b.Rs*9;b.GM=K*b.Rs*b.Rs;b.eps=b.Rs*.3;
 return b;
}
const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
// przyspieszenie w punkcie (x,y,z) względem środka c; zapis do o (tablica 3)
export function accel(b,x,y,z,o,cx=b.ctr.x,cy=b.ctr.y,cz=b.ctr.z){
 const dx=cx-x,dy=cy-y,dz=cz-z,r2=dx*dx+dy*dy+dz*dz,r=Math.sqrt(r2);
 if(r>=b.Rg||r<1e-9){o[0]=o[1]=o[2]=0;return 0}
 const a=b.GM/(r2+b.eps*b.eps)*(1-sm(b.Rg*.75,b.Rg,r));
 o[0]=dx/r*a;o[1]=dy/r*a;o[2]=dz/r*a;return a;
}
// czysty krok leapfrog dla tablicy ciał [x,y,z,vx,vy,vz]*n (testowalny bez przeglądarki)
const A=[0,0,0];
export function leap(b,s,n,dt,c=[b.ctr.x,b.ctr.y,b.ctr.z]){
 const k=Math.max(1,Math.ceil(dt*120)),h=dt/k;
 for(let j=0;j<k;j++)for(let i=0;i<n;i++){
  const p=i*6;
  accel(b,s[p],s[p+1],s[p+2],A,c[0],c[1],c[2]);
  s[p+3]+=A[0]*h/2;s[p+4]+=A[1]*h/2;s[p+5]+=A[2]*h/2;
  s[p]+=s[p+3]*h;s[p+1]+=s[p+4]*h;s[p+2]+=s[p+5]*h;
  accel(b,s[p],s[p+1],s[p+2],A,c[0],c[1],c[2]);
  s[p+3]+=A[0]*h/2;s[p+4]+=A[1]*h/2;s[p+5]+=A[2]*h/2;
 }
}
// rój odłamków na orbitach wokół każdej naturalnej czarnej dziury (InstancedMesh, 1 draw call na dziurę)
export function debris(T,scene,b,n=72,rnd=Math.random){
 const s=new Float32Array(n*6),heat=new Float32Array(n);
 const geo=new T.IcosahedronGeometry(1,0),mat=new T.MeshBasicMaterial({color:0xffffff});
 const mesh=new T.InstancedMesh(geo,mat,n);mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const size=new Float32Array(n),col=new T.Color(),M=new T.Matrix4(),Q=new T.Quaternion(),S=new T.Vector3(),P=new T.Vector3(),spin=new Float32Array(n*2);
 mesh.setColorAt(0,col.setRGB(0,0,0));
 const c=[b.ctr.x,b.ctr.y,b.ctr.z];
 function spawn(i,outer){
  const r=b.Rs*(outer?6.2+rnd()*1.2:2.4+rnd()*4.6),a=rnd()*6.283,inc=(rnd()-.5)*.35;
  const u=b.u,v=b.v,w=b.ax,ca=Math.cos(a),sa=Math.sin(a);
  const px=(u.x*ca+v.x*sa)+w.x*inc,py=(u.y*ca+v.y*sa)+w.y*inc,pz=(u.z*ca+v.z*sa)+w.z*inc,pl=Math.hypot(px,py,pz);
  // prędkość styczna bliska kołowej sqrt(GM/r) z rozrzutem → orbity eliptyczne
  const vc=Math.sqrt(b.GM*r*r/(r*r+b.eps*b.eps)/r)*(.86+rnd()*.2);
  const tx=-u.x*sa+v.x*ca,ty=-u.y*sa+v.y*ca,tz=-u.z*sa+v.z*ca;
  const p=i*6;s[p]=c[0]+px/pl*r;s[p+1]=c[1]+py/pl*r;s[p+2]=c[2]+pz/pl*r;
  s[p+3]=tx*vc;s[p+4]=ty*vc;s[p+5]=tz*vc;
  size[i]=b.Rs*(.025+rnd()*.06);spin[i*2]=rnd()*6;spin[i*2+1]=.5+rnd()*2;
 }
 for(let i=0;i<n;i++)spawn(i,false);
 scene.add(mesh);
 let captured=0,clock=0;
 function update(dt){
  if(!mesh.visible||dt<=0)return;
  clock+=dt;leap(b,s,n,dt,c);
  for(let i=0;i<n;i++){
   const p=i*6,dx=s[p]-c[0],dy=s[p+1]-c[1],dz=s[p+2]-c[2],r=Math.hypot(dx,dy,dz);
   if(r<b.Rcap||r>b.Rg*1.1||!Number.isFinite(r)){if(r<b.Rcap)captured++;spawn(i,true);continue}
   // nagrzewanie pływowe: im bliżej, tym jaśniej (pomarańcz → biel)
   const k=Math.max(0,Math.min(1,(b.Rs*3.4-r)/(b.Rs*2.2)));heat[i]=k;
   P.set(s[p],s[p+1],s[p+2]);Q.setFromAxisAngle(S.set(.6,.8,0),spin[i*2]+clock*spin[i*2+1]);
   M.compose(P,Q,S.setScalar(size[i]*(1-.35*k)));mesh.setMatrixAt(i,M);
   mesh.setColorAt(i,col.setRGB(.04+1.6*k,.02+.7*k*k,.03+.3*k*k*k));
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
 }
 return {mesh,state:s,update,get captured(){return captured},dispose(){scene.remove(mesh);geo.dispose();mat.dispose()}};
}
// soczewkowanie ekranowe (masa punktowa): piksel pod kątem θ od środka pokazuje źródło z β = θ − θE²/θ.
// Do 3 źródeł: dwie naturalne dziury + rozdarcie Lewiatana (z wirem).
export const LENS_FRAG=`uniform sampler2D tDiffuse;uniform vec2 uC[3];uniform float uR[3],uS[3];uniform float uAsp;varying vec2 vUv;
 void main(){vec2 off=vec2(0.);
  for(int i=0;i<3;i++){float E=uR[i];if(E>0.){
   vec2 d=(vUv-uC[i])*vec2(uAsp,1.);float r=max(length(d),1e-4);
   float fade=1.-smoothstep(E*3.,E*7.,r);
   float defl=min(E*E/r,r*1.9)*fade;
   float sw=uS[i]*exp(-r/(E*2.5));float c=cos(sw),s=sin(sw);
   vec2 q=d/r*(r-defl);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);
   off+=(q-d)/vec2(uAsp,1.);}}
  // próbka poza ekranem: odbicie lustrzane zamiast rozciągania skrajnego wiersza (pionowe smugi przy dolnej krawędzi)
  vec2 s=vUv+off;s=1.-abs(1.-abs(s));
  gl_FragColor=texture2D(tDiffuse,s);}`;
