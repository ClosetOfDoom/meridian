import * as T from 'three';
// KINETIC: peleryna bohatera jako trzy łańcuchy Verleta (lewa krawędź, środek, prawa krawędź) zawieszone na Spine2.
// Symulacja w świecie (metry modelu = jednostki gry / skala bohatera), stały podkrok 1/120 s (te same wyniki przy 30/60/120 Hz).
// Siły: grawitacja wzdłuż -up (planeta: radialnie), opór powietrza względem prędkości węzła i wiatru (bieg, lot, hamowanie,
// skręt i skok wynikają z ruchu punktu zawieszenia), woda: silne tłumienie i wypór. Ograniczenia: długości segmentów,
// sztywność zginania (odległość co drugi węzeł), kolizja w przestrzeni wiązania: peleryna nie wchodzi przed swoją pozycję
// spoczynkową (plecy) ani w nogi (uda i łydki jako odcinki z marginesem). Wierzchołki dostają przesunięcie
// = (pozycja łańcucha - pozycja spoczynkowa łańcucha) w przestrzeni wiązania, interpolowane po wysokości i szerokości.
const N=6,XS=[-.14,0,.14],SUB=1/120;
export function capeChain(mesh,ends,pos,ch,pivot,len){
 const bones=mesh.skeleton.bones,bone=bones[ch],inv=mesh.skeleton.boneInverses[ch];
 let root=bones[0];while(root.parent&&root.parent.isBone)root=root.parent;root=root.parent||root;
 const names=bones.map(b=>b.name.replace(/^mixamorig:?/,''));
 const leg=['Left','Right'].map(s=>['UpLeg','Leg','Foot'].map(k=>bones[names.indexOf(s+k)]));
 // spoczynek: z(h) i x z geometrii peleryny
 const rest=XS.map(x=>{const pts=[];for(let k=0;k<N;k++){const y=pivot-len*k/(N-1);let z=0,c=0;
   for(const i of ends){if(Math.abs(pos.getY(i)-y)<.06&&Math.abs(pos.getX(i)-x)<.07){z+=pos.getZ(i);c++}}
   if(!c)for(const i of ends){if(Math.abs(pos.getY(i)-y)<.1){z+=pos.getZ(i);c++}}
   pts.push(new T.Vector3(x,y,c?z/c:-.15))}return pts});
 const seg=rest.map(r=>r.slice(1).map((p,k)=>p.distanceTo(r[k])));
 // wagi wierzchołków: węzeł/ułamek po wysokości, łańcuch/ułamek po szerokości
 const nv=ends.length,vk=new Uint8Array(nv),vf=new Float32Array(nv),vc=new Uint8Array(nv),vx=new Float32Array(nv);
 ends.forEach((i,j)=>{const u=T.MathUtils.clamp((pivot-pos.getY(i))/len,0,1)*(N-1),k=Math.min(N-2,Math.floor(u));vk[j]=k;vf[j]=u-k;
  const x=T.MathUtils.clamp(pos.getX(i),XS[0],XS[2]),c=x<0?0:1;vc[j]=c;vx[j]=(x-XS[c])/(XS[c+1]-XS[c])});
 const M=new T.Matrix4(),Mi=new T.Matrix4(),V=()=>new T.Vector3();
 let P=null,Q=null,acc=0,low=.25,wave=0,scale=1,started=false;
 const off=XS.map(()=>Array.from({length:N},V)),tmp=V(),tmp2=V(),gdir=V(),air=V(),vel=V(),anc=V(),ranc=V(),rv=V(),dA=V(),hv=V(),ha=V(),wid=V(),nor=V();
 const legPts=[[V(),V(),V()],[V(),V(),V()]],legA=legPts.map(L=>L.map(V)),legB=legPts.map(L=>L.map(V));let legs=false;
 const rot=XS.map(()=>Array.from({length:N-1},()=>new T.Quaternion()));
 function frame(){bone.updateWorldMatrix(true,false);M.multiplyMatrices(bone.matrixWorld,inv);Mi.copy(M).invert();scale=M.getMaxScaleOnAxis()}
 function reset(){P=rest.map(r=>r.map(p=>p.clone().applyMatrix4(M)));Q=P.map(r=>r.map(p=>p.clone()))}
 function collide(c,k,p){
  // do przestrzeni wiązania
  tmp.copy(p).applyMatrix4(Mi);const r=rest[c][k];
  let zmax=r.z+.02;
  for(const L of legPts)for(let s=0;s<2;s++){const a=L[s],b=L[s+1];const lo=Math.min(a.y,b.y),hi=Math.max(a.y,b.y);
   if(tmp.y<lo-.05||tmp.y>hi+.05)continue;const f=T.MathUtils.clamp((tmp.y-a.y)/((b.y-a.y)||1e-6),0,1);
   const lx=a.x+(b.x-a.x)*f,lz=a.z+(b.z-a.z)*f;if(Math.abs(tmp.x-lx)<.16)zmax=Math.min(zmax,lz-.11)}
  // najwyżej do poziomu ~76° od pionu (dół peleryny nie wywija się nad barki)
  const ymax=pivot-low*len*k/(N-1);let hit=false;
  if(tmp.y>ymax){tmp.y=ymax;hit=true}
  if(tmp.z>zmax){tmp.z=zmax;hit=true}
  if(hit)p.copy(tmp.applyMatrix4(M))
 }
 return {
  // up: kierunek "góry" w świecie, wind: 0..1 (dawny parametr wiatru), water: bohater w wodzie
  update(dt,{up,wind=0,water=false}={}){
   frame();
   if(!started||!P){reset();started=true;anc.copy(rest[1][0]).applyMatrix4(M);ranc.setFromMatrixPosition(root.matrixWorld);hv.set(0,0,0);ha.set(0,0,0)}
   // układ odniesienia przesuwa się z punktem zawieszenia (stabilne przy 560+ j/s lotu); ruch bohatera wraca jako
   // względny wiatr (-v) i siła bezwładności (-a), obie przycięte; skok > 60 m na klatkę = teleport -> reset
   // ruch bohatera z obiektu nadrzędnego szkieletu (bez kołysania kręgosłupa w cyklu kroku); przesunięcie układu = ruch punktu zawieszenia
   tmp2.setFromMatrixPosition(root.matrixWorld);rv.subVectors(tmp2,ranc);ranc.copy(tmp2);
   tmp2.copy(rest[1][0]).applyMatrix4(M);dA.subVectors(tmp2,anc);anc.copy(tmp2);
   if(dA.length()>60*scale){reset();hv.set(0,0,0);ha.set(0,0,0)}
   else{for(let c=0;c<3;c++)for(let k=0;k<N;k++){P[c][k].add(dA);Q[c][k].add(dA)}
    const h=Math.max(dt,1e-4);vel.copy(rv).divideScalar(h);
    tmp.subVectors(vel,hv).divideScalar(h);const am=25*scale;if(tmp.length()>am)tmp.setLength(am);
    ha.lerp(tmp,1-Math.exp(-14*h));hv.copy(vel)}
   for(const [j,L] of leg.entries())L.forEach((b,s)=>{if(b){legA[j][s].copy(legB[j][s]);legB[j][s].setFromMatrixPosition(b.matrixWorld).applyMatrix4(Mi)}});
   if(!legs){legs=true;legA.forEach((L,j)=>L.forEach((p,s)=>p.copy(legB[j][s])))}
   gdir.copy(up||tmp.set(0,1,0)).normalize().multiplyScalar(-9.8*scale*(water?.15:1+1.5*(1-T.MathUtils.smoothstep(hv.length()/scale,1,4.5)))).addScaledVector(ha,-1); // ciężki płaszcz: gdy bohater stoi, tkanina poderwana skrętem tułowia opada w ok. 0,2 s, zamiast wisieć jak flaga
   // opór kwadratowy (bieg 7 m/s ~35°, sprint 11 m/s ~60°, lot: poziomo) + słabe tłumienie liniowe
   const lim=water?6*scale:60*scale,cq=(.1+.1*wind)/scale;
   acc+=Math.min(dt,.1);
   // w szybkim locie tułów jest pochylony, więc tkanina prostopadła do pleców zasłaniałaby głowę: przy prędkości lotu kładzie się bliżej pleców i ciągnie za bohaterem
   low+=(.25+.6*T.MathUtils.smoothstep(hv.length()/scale,24,110)-low)*(1-Math.exp(-6*Math.min(dt,.1)));
   // nogi (kolizja) idą płynnie przez podkroki, inaczej przy 30 Hz wymach nogi popychał pelerynę skokowo i rzadziej niż przy 120 Hz
   const sub=Math.max(1,Math.floor(acc/SUB+1e-6));let si=0;
   while(acc>=SUB){acc-=SUB;const h=SUB;si++;const vm=hv.length()/scale,calm=vm>.1?T.MathUtils.clamp(1+ha.dot(hv)/(vm*scale*scale*6),0,1):0;wave+=h*Math.min(15,3+vm*1.05);for(let j=0;j<2;j++)for(let s=0;s<3;s++)legPts[j][s].lerpVectors(legA[j][s],legB[j][s],Math.min(1,si/sub));
    for(let c=0;c<3;c++){
     const p0=P[c][0];p0.copy(rest[c][0]).applyMatrix4(M);Q[c][0].copy(p0);
     for(let k=1;k<N;k++){const p=P[c][k],q=Q[c][k];
      vel.subVectors(p,q).divideScalar(h);
      // opór: prędkość węzła względem powietrza = prędkość w układzie + prędkość bohatera
      air.copy(vel).add(hv).negate();let s=air.length();if(s>lim){air.multiplyScalar(lim/s);s=lim}
      // rąbek cięższy i osłonięty: góra peleryny unosi się bardziej niż dół (łuk zamiast prostej listwy)
      tmp.copy(gdir).addScaledVector(air,water?9:(.5+cq*s)*(1.12-.5*(k-1)/(N-2)));
      // łopot: fala biegnie od karku w dół, rośnie z ciśnieniem powietrza i odległością od zawieszenia; skrzydła peleryny lekko przesunięte w fazie
      if(!water&&vm>1.5&&calm>0){wid.subVectors(P[2][k],P[0][k]);nor.subVectors(p0,p).normalize().cross(wid).normalize();const am=Math.min(6,vm*vm*.08+vm*.16)*scale*(k/(N-1))*calm; // przy hamowaniu łopot gaśnie: rąbek opada do przodu, zamiast podrywać się nad barki
       tmp.addScaledVector(nor,am*(Math.sin(wave-k*1.15+(c-1)*.8)+.35*Math.sin(wave*1.73-k*2+c*1.9)))}
      q.copy(p);p.addScaledVector(vel,h*(water?.9:.97)).addScaledVector(tmp,h*h);
     }
     for(let it=0;it<3;it++){
      for(let k=1;k<N;k++){const a=P[c][k-1],b=P[c][k],L=seg[c][k-1]*scale;tmp.subVectors(b,a);const d=tmp.length()||1e-6;
       const corr=(d-L)/d;if(k===1)b.addScaledVector(tmp,-corr);else{a.addScaledVector(tmp,corr*.5);b.addScaledVector(tmp,-corr*.5)}}
      for(let k=2;k<N;k++){const a=P[c][k-2],b=P[c][k],L=(seg[c][k-2]+seg[c][k-1])*scale*.82;tmp.subVectors(b,a);const d=tmp.length()||1e-6;
       if(d<L){const corr=(d-L)/d*.5;if(k===2)b.addScaledVector(tmp,-corr*2);else{a.addScaledVector(tmp,corr);b.addScaledVector(tmp,-corr)}}}
      for(let k=1;k<N;k++)collide(c,k,P[c][k]);
     }
    }
   }
   for(let c=0;c<3;c++)for(let k=0;k<N;k++)off[c][k].copy(P[c][k]).applyMatrix4(Mi).sub(rest[c][k]);
   // obrót segmentów (przestrzeń wiązania) dla normalnych: bez tego oświetlenie zostaje z pozy spoczynkowej (białe prześwietlenia)
   for(let c=0;c<3;c++)for(let k=0;k<N-1;k++){tmp.subVectors(rest[c][k+1],rest[c][k]).normalize();
    tmp2.copy(rest[c][k+1]).add(off[c][k+1]).sub(air.copy(rest[c][k]).add(off[c][k])).normalize();rot[c][k].setFromUnitVectors(tmp,tmp2)}
  },
  // obrót normalnej j-tego wierzchołka (przestrzeń wiązania)
  rotate(j,n){const k=Math.min(N-2,vk[j]+(vf[j]>.5?1:0)),c=vc[j]+(vx[j]>.5?1:0);return n.applyQuaternion(rot[Math.min(2,c)][k])},
  // przesunięcie j-tego wierzchołka peleryny (przestrzeń wiązania) do out
  offset(j,out){
   const k=vk[j],f=vf[j],c=vc[j],x=vx[j];
   const a=off[c],b=off[c+1];
   out.copy(a[k]).lerp(a[k+1],f);tmp.copy(b[k]).lerp(b[k+1],f);return out.lerp(tmp,x)},
  get nodes(){return P},get rest(){return rest},get offsets(){return off},get matrix(){return M},reset(){started=false}
 };
}
