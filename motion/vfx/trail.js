import * as T from 'three';
// NOVA: ślad cięcia z historii podstawy i czubka ostrza (próbki z aktualnych transformacji kości, po finalnej pozie dłoni).
// Próbki są trzymane względem kotwicy (pozycja bohatera), więc w szybkim locie ślad leci razem z bohaterem zamiast
// ciągnąć się kilometrami za nim. Skok kotwicy (teleport, blink, zmiana origin), znikające ostrze albo długa klatka
// czyszczą historię. Siatka: 3 rzędy (podstawa, czubek, energia poza czubkiem) x kolumny po wygładzeniu Catmull-Rom.
const vert=`
attribute vec3 aux;varying vec3 vA;varying vec3 vW;
#ifdef ECHO
uniform float uE,uS;uniform vec3 uP;
#endif
void main(){vA=aux;vec3 p=position;
#ifdef ECHO
 float e=1.-(1.-uE)*(1.-uE);p=uP+(p-uP)*mix(1.,uS,e);
#endif
 vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const frag=`
uniform float uT,uI,uC,uExt;varying vec3 vA;varying vec3 vW;
#ifdef ECHO
uniform float uE,uS,uM;
#endif
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.13+3.1)*.28+vn(p*4.7+7.)*.17;}
void main(){
 /* Światło cięcia: cienka, biała od żaru krawędź na torze czubka, za nią smugi wzdłuż ruchu, złote i bursztynowe ku środkowi.
    Bez kryjącej płyty: tło prawie nie ciemnieje (alfa najwyżej ok. .3), a kształt daje sam tor klingi. */
 float age=vA.x,v=vA.y,pw=vA.z,wide=1.,ends=1.;
 #ifdef ECHO
 // fala: ten sam tor w powiększeniu. Krawędź grubieje z zasięgiem (wolniej niż sam łuk), a końce schodzą się ku środkowi,
 // więc rozchodzi się sierp, a nie długa złota nitka przez pół ekranu
 float along=clamp(age/max(uM,.05),0.,1.),e=1.-(1.-uE)*(1.-uE);ends=smoothstep(.16*e,.34+.10*e,along)*(1.-smoothstep(.5-.06*e,1.-.2*e,along));
 wide=mix(1.,pow(uS,.42),e);age=uE*uE*.75+.08;pw=min(1.,pw*1.6+.25);
 #endif
 float ext=max(0.,v-1.)/max(uExt,.01),edge=1.+uExt*.3*smoothstep(0.,.2,age);
 float d=(v-edge)*wide;                                       // odległość od krawędzi w długościach klingi
 float inn=max(0.,-d),out_=max(0.,d);
 float fine=vn(vec2(age*3.-uT*2.,v*wide*21.)),big=fbm(vec2(age*5.5-uT*4.,v*wide*4.5+uT*.7)); // włókna biegną wzdłuż ruchu
 float reach=mix(.95,.12,pow(age,.6))*(1.+.5*uC);               // smuga zwęża się ku krawędzi: łuk kończy się ostrzem
 float veil=exp(-inn/max(reach*.42,.02))*exp(-out_*9.)*smoothstep(.12,.6,v);
 float tear=smoothstep(age*1.05-.12,age*1.05+.2,fine*.62+big*.38+.1);
 float body=veil*tear*(.3+.7*fine);
 float core=exp(-inn*mix(19.,14.,uC))*exp(-out_*24.)*smoothstep(age*1.1-.25,age*1.1+.1,big*.7+.3);
 float fade=(1.-age)*(1.-age);
 vec3 amber=vec3(1.,.2,.015),gold=vec3(1.,.52,.1),white=vec3(1.,.93,.74);
 vec3 tone=mix(amber,gold,exp(-inn*5.)*(1.-age*.6));
 vec3 c=tone*body*fade*(1.05+.5*uC)+white*core*(1.-age)*(1.7+.7*uC)+amber*exp(-abs(d)*4.)*fade*.26;
 float k=pw*ends;c*=uI*k;
 #ifdef ECHO
 c*=1.-smoothstep(.36,.8,uE);
 #endif
 float al=clamp((body*.24+core*.3)*fade*k,0.,.32);
 if(max(c.r,c.g)<.006)discard;
 gl_FragColor=vec4(c,al);
}`;
const V=()=>new T.Vector3();
export function slashTrail(scene,{samples=36,sub=3,name='NovaSlashTrail'}={}){
 const C=(samples-1)*sub+1,ROWS=3;
 const geo=new T.BufferGeometry();
 const pos=new T.BufferAttribute(new Float32Array(C*ROWS*3),3).setUsage(T.DynamicDrawUsage);
 const aux=new T.BufferAttribute(new Float32Array(C*ROWS*3),3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',pos);geo.setAttribute('aux',aux);
 const idx=[];for(let c=0;c<C-1;c++)for(let r=0;r<ROWS-1;r++){const a=c*ROWS+r,b=a+ROWS;idx.push(a,b,a+1,a+1,b,b+1)}
 geo.setIndex(idx);
 const uniforms={uT:{value:0},uI:{value:1},uC:{value:0},uExt:{value:.6}};
 const mat=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
  // premultiplied: ciało plazmy częściowo kryje tło (czytelne na jasnym niebie), rdzeń dodaje światło
  blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor});
 mat.forceSinglePass=true;
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.name=name;mesh.visible=false;mesh.renderOrder=7;scene.add(mesh);
 const ring=Array.from({length:samples},()=>({b:V(),t:V(),time:0,pw:0}));
 let n=0,now=0,resets=0;const anchor=V(),last=V(),wb=V(),wt=V(),tmp=V(),A=V(),B=V();
 let life=.16,ext=.6;
 function reset(){n=0;mesh.visible=false;resets++;for(const e of echoes||[]){e.on=false;e.m.visible=false}}
 const cr=(p0,p1,p2,p3,t,o)=>{const t2=t*t,t3=t2*t;
  o.x=.5*((2*p1.x)+(-p0.x+p2.x)*t+(2*p0.x-5*p1.x+4*p2.x-p3.x)*t2+(-p0.x+3*p1.x-3*p2.x+p3.x)*t3);
  o.y=.5*((2*p1.y)+(-p0.y+p2.y)*t+(2*p0.y-5*p1.y+4*p2.y-p3.y)*t2+(-p0.y+3*p1.y-3*p2.y+p3.y)*t3);
  o.z=.5*((2*p1.z)+(-p0.z+p2.z)*t+(2*p0.z-5*p1.z+4*p2.z-p3.z)*t2+(-p0.z+3*p1.z-3*p2.z+p3.z)*t3);return o};
 // sample: dt, ostrze (Object3D z userData.L), kotwica (Vector3), czy dopisywać, intensywność, ładunek 0..1
 function sample(dt,blade,root,on,{intensity=1,charge=0,jump=160,vmin=6,vmax=18}={}){
  if(!(dt>0))return;now+=dt;uniforms.uT.value=now;
  if(dt>.1||!blade){reset();return}
  if(n&&root.distanceToSquared(last)>jump*jump){reset()}
  last.copy(root);anchor.copy(root);
  const visible=blade.visible&&blade.scale.x>1e-3;
  if(on&&visible){
   blade.updateWorldMatrix(true,false);
   const L=blade.userData.L||9.5;
   wb.set(0,blade.userData.root??3.6,0).applyMatrix4(blade.matrixWorld);wt.set(0,2.9+L,0).applyMatrix4(blade.matrixWorld);
   const len=wb.distanceTo(wt);
   wb.sub(anchor);wt.sub(anchor);
   if(n&&wt.distanceTo(ring[0].t)>Math.max(6*len,1))reset();
   // moc próbki z prędkości czubka (względem bohatera, w długościach ostrza na sekundę): zamach i powrót są słabe, cięcie pełne
   const sp=n?wt.distanceTo(ring[0].t)/dt/Math.max(len,1e-3):0,pw=Math.min(1,Math.max(0,(sp-vmin)/(vmax-vmin)));
   const e=ring.pop();e.b.copy(wb);e.t.copy(wt);e.time=now;e.pw=n?pw:0;ring.unshift(e);n=Math.min(n+1,samples);
   uniforms.uI.value=intensity;uniforms.uC.value=charge;life=.15+.09*charge;ext=.55+.9*charge;uniforms.uExt.value=ext;
  }
  echoUpdate(dt);
  while(n>0&&now-ring[n-1].time>life)n--;
  if(n<2){mesh.visible=false;return}
  mesh.visible=true;mesh.position.copy(anchor);mesh.updateMatrixWorld();
  // wygładzenie: sub kolumn na odcinek
  let c=0;
  for(let i=0;i<n-1;i++){
   const p0=ring[Math.max(0,i-1)],p1=ring[i],p2=ring[i+1],p3=ring[Math.min(n-1,i+2)];
   for(let s=0;s<sub;s++){
    const k=s/sub;cr(p0.b,p1.b,p2.b,p3.b,k,A);cr(p0.t,p1.t,p2.t,p3.t,k,B);
    const time=p1.time+(p2.time-p1.time)*k,age=Math.min(1,(now-time)/life);
    put(c++,A,B,age,p1.pw+(p2.pw-p1.pw)*k)
   }
  }
  {const p=ring[n-1];put(c++,p.b,p.t,Math.min(1,(now-p.time)/life),p.pw)}
  geo.setDrawRange(0,(c-1)*(ROWS-1)*6);pos.needsUpdate=aux.needsUpdate=true;
 }
 function put(c,b,t,age,pw){
  const o=c*ROWS;
  pos.setXYZ(o,b.x,b.y,b.z);aux.setXYZ(o,age,0,pw);
  pos.setXYZ(o+1,t.x,t.y,t.z);aux.setXYZ(o+1,age,1,pw);
  tmp.subVectors(t,b).multiplyScalar(ext*(1-age*.5)).add(t);
  pos.setXYZ(o+2,tmp.x,tmp.y,tmp.z);aux.setXYZ(o+2,age,1+ext,pw);
 }
 // echo: kopia bieżącego śladu, która rozchodzi się od barku na zasięg ciosu i rozpada (fala plazmy kształtu
 // faktycznego zamachu zamiast sztywnego półksiężyca). Stałe 4 sloty, bez tworzenia geometrii w trakcie gry.
 const echoes=Array.from({length:4},()=>{
  const g=new T.BufferGeometry();g.setIndex(geo.index);
  const ep=new T.BufferAttribute(new Float32Array(C*ROWS*3),3),ea=new T.BufferAttribute(new Float32Array(C*ROWS*3),3);
  g.setAttribute('position',ep);g.setAttribute('aux',ea);
  const u={...uniforms,uE:{value:0},uM:{value:1},uS:{value:1},uP:{value:V()},uI:{value:1},uC:{value:0}};
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,defines:{ECHO:1},vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
   blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));
  m.material.forceSinglePass=true;m.frustumCulled=false;m.visible=false;m.renderOrder=7;m.name=name+'Echo';scene.add(m);
  m.matrixAutoUpdate=false;
  return {m,g,ep,ea,u,t:0,life:.22,on:false,q:new T.Quaternion()}
 });
 const nA=V(),nB=V(),nN=V(),nP=V(),mT=new T.Matrix4(),mR=new T.Matrix4(),mP=new T.Matrix4();
 // face: kierunek do kamery; echo obraca płaszczyznę zamachu o część kąta ku kamerze (czytelność z kamery gry)
 function echo(scale=4,{life:el=.22,intensity=1,charge=0,pivot=null,rel=null,travel=null,face=null,faceK=.55}={}){
  if(n<3)return false;
  const e=echoes.reduce((a,b)=>!b.on?b:(!a.on?a:(a.t>b.t?a:b)));
  const count=geo.drawRange.count;e.g.setDrawRange(0,count);
  e.ep.array.set(pos.array);e.ea.array.set(aux.array);e.ep.needsUpdate=e.ea.needsUpdate=true;
  e.adv=travel?travel.clone():null;if(rel)e.u.uP.value.copy(rel);else if(pivot)e.u.uP.value.copy(pivot).sub(anchor);else{e.u.uP.value.set(0,0,0);for(let i=0;i<n;i++)e.u.uP.value.add(ring[i].b);e.u.uP.value.multiplyScalar(1/n)}
  e.q.identity();
  if(face){const P=e.u.uP.value;P.copy(ring[0].t).add(ring[n-1].t).multiplyScalar(.5); // środek cięcia, nie bohater: łuk otwiera się tam, gdzie przeszła klinga
   nA.subVectors(ring[0].t,ring[n>>1].b);nB.subVectors(ring[n-1].t,ring[n>>1].b);nN.crossVectors(nA,nB);
   if(nN.lengthSq()>1e-6){nN.normalize();// obrót tylko wokół cięciwy zamachu: początek i koniec cięcia zostają na swoich miejscach w kadrze, otwiera się sam łuk
    const ch=nA.copy(ring[0].t).sub(ring[n-1].t);if(ch.lengthSq()>1e-4){ch.normalize();nB.copy(face).addScaledVector(ch,-face.dot(ch));
     if(nB.lengthSq()>1e-4){nB.normalize();if(nN.dot(nB)<0)nN.negate();const an=Math.atan2(nP.crossVectors(nN,nB).dot(ch),nN.dot(nB));e.q.setFromAxisAngle(ch,Math.max(-.95,Math.min(.95,an*faceK)))}}}}
  e.u.uM.value=Math.min(1,(now-ring[n-1].time)/life);e.u.uS.value=scale;e.u.uE.value=0;e.u.uI.value=intensity;e.u.uC.value=charge;e.t=0;e.life=el;e.on=true;e.m.visible=true;place(e,0);return true
 }
 const _id=new T.Quaternion();
 function echoUpdate(dt){for(const e of echoes){if(!e.on)continue;e.t+=dt;const k=e.t/e.life;if(k>=1){e.on=false;e.m.visible=false;continue}e.u.uE.value=k;place(e,k)}}
 // położenie echa od pierwszej klatki (dawniej w klatce startu macierz była z poprzedniego ciosu)
 function place(e,k){
  const P=e.u.uP.value;const a=e.adv,q=1-(1-k)*(1-k);mT.makeTranslation(anchor.x+P.x+(a?a.x*q:0),anchor.y+P.y+(a?a.y*q:0),anchor.z+P.z+(a?a.z*q:0));mR.makeRotationFromQuaternion(e.q);mP.makeTranslation(-P.x,-P.y,-P.z);
  e.m.matrix.copy(mT).multiply(mR).multiply(mP);e.m.matrixWorld.copy(e.m.matrix)}
 function tip(o,i=0){if(n<=i)return null;return o.copy(ring[i].t).add(anchor)}
 function dispose(){mesh.removeFromParent();geo.dispose();mat.dispose();for(const e of echoes){e.m.removeFromParent();e.g.dispose();e.m.material.dispose()}}
 return {sample,reset,dispose,tip,echo,mesh,echoMeshes:echoes.map(e=>e.m),get echoes(){return echoes.filter(e=>e.on).length},get count(){return n},get resets(){return resets},get life(){return life},anchor}
}
