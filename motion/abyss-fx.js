// Lewiatan: otoczenie walki. Pole odłamków reagujące na grawitację potwora, płyty pancerza (rosną, pękają, odpadają)
// i widoczna ściana fali ROZBŁYSKU. Wszystko z pul o stałym rozmiarze, bez alokacji w klatce.
export const ROCKS=110,CHIPS=60;
const seeded=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export function debrisField(T,scene,fr){
 const N=ROCKS+CHIPS,rnd=seeded(7321),V=(...a)=>new T.Vector3(...a);
 const geo=new T.IcosahedronGeometry(1,1),p=geo.attributes.position,c=[],q=V();
 for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);const k=1+.22*Math.sin(q.x*5+1)*Math.cos(q.y*4+q.z*3);p.setXYZ(i,q.x*k*1.25,q.y*k*.8,q.z*k);const s=.62+.3*k*Math.abs(q.y);c.push(s,s*.97,s*1.02)}
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.computeVertexNormals();
 // ten sam zestaw cech materiału co asteroidy w orbits.js, więc bez nowego programu shadera
 const mat=new T.MeshStandardMaterial({metalness:.18,roughness:.8,flatShading:true,vertexColors:true});
 const mesh=new T.InstancedMesh(geo,mat,N);mesh.name='LeviathanDebris';mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
 const P=new Float32Array(N*3),W=new Float32Array(N*3),R=new Float32Array(N),A=new Float32Array(N),L=new Float32Array(N),tone=new T.Color();
 const home=new Float32Array(N*3),M=new T.Matrix4(),Q=new T.Quaternion(),S3=V(),pos=V(),ax=V(),mid=fr.at(0,0,1500);
 for(let i=0;i<N;i++){
  A[i]=rnd()*6.28;
  if(i<ROCKS){
   const a=rnd()*6.283,r=520+1700*Math.sqrt(rnd()),h=(rnd()-.5)*900;
   q.copy(mid).addScaledVector(fr.side,Math.cos(a)*r).addScaledVector(fr.out,Math.sin(a)*r).addScaledVector(fr.up,h);q.toArray(home,i*3);
   // start: z wnętrza zapadającej się dziury, wyrzucone ku swojemu miejscu
   q.copy(fr.origin).addScaledVector(fr.side,(rnd()-.5)*300).addScaledVector(fr.up,(rnd()-.5)*300).toArray(P,i*3);
   R[i]=6+Math.pow(rnd(),3)*62;tone.setHex([0x806968,0x737993,0x5a5872,0x8a7a9c][i%4]);
  }else{R[i]=0;tone.setHex(i%3?0x2c2036:0x6b45b8)}
  mesh.setColorAt(i,tone);
 }
 let out=0,chip=0,eaten=0,clock=0;const scale=new Float32Array(N);
 const api={mesh,get eaten(){return eaten},home,P,
  release(){out=1;for(let i=0;i<ROCKS;i++){scale[i]=.001;for(let k=0;k<3;k++)W[i*3+k]=(home[i*3+k]-P[i*3+k])*1.15}},
  // odłamek pancerza: p, v świata, promień
  chip(p,v,r,life=5){const i=ROCKS+chip++%CHIPS;p.toArray(P,i*3);v.toArray(W,i*3);R[i]=r;L[i]=life;scale[i]=1},
  // e: {pull (punkt|null), k (siła 0..1), head, vel, shock0, shock1, center, up, hero}
  update(dt,e){
   if(!out&&!chip){mesh.visible=false;return}mesh.visible=true;clock+=dt;
   const damp=Math.exp(-dt*1.15),hx=e.head.x,hy=e.head.y,hz=e.head.z,hv=e.vel.length();
   for(let i=0;i<N;i++){
    const j=i*3,rock=i<ROCKS;
    if(!rock){if(L[i]<=0){if(scale[i]){scale[i]=0;mesh.setMatrixAt(i,M.makeScale(0,0,0))}continue}L[i]-=dt;scale[i]=Math.min(1,L[i])}
    else if(scale[i]<1&&scale[i]>0)scale[i]=Math.min(1,scale[i]+dt*.7);
    if(rock&&scale[i]<=0){// połknięty: odrasta poza kadrem dopiero po ataku
     if(e.pull)continue;scale[i]=.001;P[j]=home[j]+fr.up.x*1500;P[j+1]=home[j+1]+fr.up.y*1500;P[j+2]=home[j+2]+fr.up.z*1500;W[j]=W[j+1]=W[j+2]=0}
    let x=P[j],y=P[j+1],z=P[j+2];
    if(rock){
     if(!e.pull){const k=dt*.55;W[j]+=(home[j]-x)*k;W[j+1]+=(home[j+1]-y)*k;W[j+2]+=(home[j+2]-z)*k}
     // kilwater: przelatująca głowa rozpycha i pociąga odłamki za sobą
     const dx=x-hx,dy=y-hy,dz=z-hz,d=Math.hypot(dx,dy,dz)||1;
     if(d<520&&hv>60){const f=(1-d/520)*dt;W[j]+=(dx/d*900+e.vel.x*1.6)*f;W[j+1]+=(dy/d*900+e.vel.y*1.6)*f;W[j+2]+=(dz/d*900+e.vel.z*1.6)*f}
     if(e.shock1>0){const cx=x-e.center.x,cy=y-e.center.y,cz=z-e.center.z,r=Math.hypot(cx,cy,cz)||1;
      if(r>e.shock0-60&&r<=e.shock1+60){const f=1100*Math.min(1,dt*30);W[j]+=cx/r*f;W[j+1]+=cy/r*f;W[j+2]+=cz/r*f}}
     // nic nie wlatuje w bohatera ani kamerę
     const bx=x-e.hero.x,by=y-e.hero.y,bz=z-e.hero.z,b=Math.hypot(bx,by,bz)||1,rr=170+R[i]*1.4;if(b<rr){const f=(rr-b)*9*dt;W[j]+=bx/b*f*4;W[j+1]+=by/b*f*4;W[j+2]+=bz/b*f*4}
    }
    if(e.pull){
     const dx=e.pull.x-x,dy=e.pull.y-y,dz=e.pull.z-z,d=Math.hypot(dx,dy,dz)||1;
     const f=e.k*dt*Math.min(4200,2.6e8/(d*d+9e4));
     // składowa boczna nadaje wir zamiast prostego spadku
     W[j]+=(dx+.55*(dy*fr.out.z-dz*fr.out.y))/d*f;W[j+1]+=(dy+.55*(dz*fr.out.x-dx*fr.out.z))/d*f;W[j+2]+=(dz+.55*(dx*fr.out.y-dy*fr.out.x))/d*f;
     if(d<110&&rock&&e.swallow){scale[i]=0;eaten++;mesh.setMatrixAt(i,M.makeScale(0,0,0));e.onEat?.(x,y,z,R[i]);continue}
    }
    W[j]*=damp;W[j+1]*=damp;W[j+2]*=damp;
    P[j]=x+=W[j]*dt;P[j+1]=y+=W[j+1]*dt;P[j+2]=z+=W[j+2]*dt;
    const s=R[i]*scale[i];ax.set(Math.sin(A[i]),Math.cos(A[i]),.4).normalize();
    M.compose(pos.set(x,y,z),Q.setFromAxisAngle(ax,A[i]+clock*(rock?.25+(i%7)*.09:3)),rock?S3.setScalar(s):S3.set(s,s*.35,s*1.5));mesh.setMatrixAt(i,M);
   }
   mesh.instanceMatrix.needsUpdate=true;
  },
  dispose(){scene.remove(mesh);geo.dispose();mat.dispose();mesh.dispose()}};
 for(let i=0;i<N;i++)mesh.setMatrixAt(i,M.makeScale(0,0,0));
 return api;
}
// Pierścień łusek dopasowany do promienia ciała (r w jednostkach modelu, oś Y kości): n wygiętych płyt z grzbietem.
export function scuteRing(T,r,len,n=7){
 const pos=[],idx=[],rows=4,cols=5;
 for(let k=0;k<n;k++){
  const a0=k/n*6.2832,wide=6.2832/n*.94,b=pos.length/3;
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
   const v=i/rows,u=j/cols*2-1,tip=1-Math.pow(v,3)*.75,a=a0+u*wide*.5*tip;
   const lift=r*(1.05+.13*v+.17*(1-Math.abs(u))*(1-Math.pow(v-.45,2)*2));
   pos.push(Math.cos(a)*lift,(.5-v)*len+Math.abs(u)*len*.16,Math.sin(a)*lift);
  }
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const q=b+i*(cols+1)+j;idx.push(q,q+1,q+cols+1,q+1,q+cols+2,q+cols+1)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
// Ściana fali ROZBŁYSKU: walec o wysokości równej strefie trafienia (±140), więc gracz widzi, ponad co ma wzlecieć.
export function shockWall(T){
 const g=new T.CylinderGeometry(1,1,1,128,1,true),u={t:{value:0},k:{value:0}};
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform float t,k;void main(){float y=abs(v.y*2.-1.),a=v.x*6.2832;
   float f=.5+.5*sin(a*46.+sin(a*17.+t*6.)*2.-t*9.);float edge=exp(-abs(y-.93)*26.),mid=exp(-y*y*2.4);
   vec3 c=vec3(1.,.44,.12)*(mid*(.16+.5*pow(f,3.)))+vec3(1.,.82,.5)*edge*1.3;gl_FragColor=vec4(c*k*(1.-smoothstep(.97,1.,y)),1.);}`});
 const w=new T.Mesh(g,m);w.name='LeviathanShock';w.frustumCulled=false;w.visible=false;return w;
}
