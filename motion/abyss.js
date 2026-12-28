import {serpentRig} from './pantheon-serpent.js';
import {skinAttributes,skinUniforms,skinChunk} from './pantheon-skin.js';
import {debrisField,scuteRing,shockWall} from './abyss-fx.js';
import {bodyHits,HERO,TAIL} from './abyss-hit.js';
// Spotkanie z Lewiatanem (PANTHEON). Osobliwość gracza trafia naturalną czarną dziurę:
// ZAPAŚĆ (destabilizacja i zanik) → PRZEBUDZENIE (rozdarcie przestrzeni, cień stwora za rozdarciem,
// wynurzenie głowy, ciało podąża, opłata arenę) → trzy fazy walki.
// Fazy różnią się zachowaniem i odpowiedzią gracza:
//  I  OBSERWACJA – szerokie orbity i pojedyncza szarża: unik w bok, kontra w ODSŁONIĘTY;
//  II KRĄŻENIE  – ciało w pancerzu: strzelać w płyty na trzech segmentach, uciekać od paszczy pożerającej odłamki;
//  III POŚCIG   – pancerz odpada, stwór znika w wyrwie i uderza z zasadzki pod graczem, łańcuch szarż, fala do przeskoczenia.
// Każdy atak: antycypacja → telegraf (pierścień, napis) → okno uniku (Y) → okno obrażeń → odpoczynek
// (ODSŁONIĘTY ×2 = okno kontry). Śmierć: kamień od ogona do głowy, skamielina zostaje w świecie (abyss-legacy.js). Źródło opuszcza rejestr grawitacji przy uderzeniu; wraca po przegranej.
// REACH: odległość paszczy (wir, ładowanie) od stawu czaszki; SNOUT: zasięg kłów przy uniesionej głowie (szarża, zasadzka)
export const EMERGE=7,SINK=1.6,REACH=.3,SNOUT=.42,LIFT=.13;
// czasy zapowiedzi (s) – jedno miejsce dla gry i testów (test/pantheon/attacks.cjs)
export const TELL={tele:[1.24,1.24,.95],volley:[1.24,1.24,.95],well:1,nova:1.1,dive:1.5,stalk:.75,lock:1,tail:1.6};
export const DEATH=3.1;
export function breach(G,F,b,source,animate,finish){
 const {THREE:T,H,S,scene,burst,SFX,hurt}=G;
 const V=(...a)=>new T.Vector3(...a),worldUp=V(0,1,0),origin=source.ctr.clone();
 const initial=source.g.quaternion.clone();
 const out=H.pos.clone().sub(origin).normalize(),side=V().crossVectors(worldUp,out).normalize();
 if(side.lengthSq()<.5)side.set(1,0,0);
 const up=V().crossVectors(out,side).normalize();
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const at=(a,h,d)=>origin.clone().addScaledVector(side,a).addScaledVector(up,h).addScaledVector(out,d);
 // trasa wynurzenia: z wnętrza przez płaszczyznę rozdarcia, potem ciało opłata arenę (ok. 230° wokół gracza)
 const route=new T.CatmullRomCurve3([
  at(0,0,-3100),at(0,0,-650),at(0,0,0),at(40,70,420),at(150,230,800),
  // dalej okrąg R=1000 wokół gracza (d=2250): od prawego przodu, za plecami, do lewej flanki
  at(643,330,1484),at(985,260,2076),at(866,180,2750),at(342,100,3190),at(-342,60,3190),at(-866,100,2750),at(-1000,160,2250),at(-940,200,1908)
 ],false,'centripetal');
 route.arcLengthDivisions=2048;
 const length=route.getLength();
 // długość łuku w punkcie przecięcia płaszczyzny rozdarcia
 let sP=0;{const pts=route.getSpacedPoints(2048);for(let i=1;i<pts.length;i++)if(pts[i].clone().sub(origin).dot(out)>=0){sP=length*i/2048;break}}
 // klucze (czas → łuk); interpolacja Hermite'a monotoniczna, bez zatrzymań na kluczach
 const keys=[[0,sP-300],[.8,sP-40],[1.5,sP+330],[2.3,sP+450],[EMERGE-1.2,length-700],[EMERGE,length-200]];
 const slopes=keys.map((k,i)=>{
  if(i===0||i===keys.length-1)return 0;
  const a=(k[1]-keys[i-1][1])/(k[0]-keys[i-1][0]),c=(keys[i+1][1]-k[1])/(keys[i+1][0]-k[0]);
  return a*c<=0?0:2/(1/a+1/c);
 });
 function headArc(t){
  t=Math.max(0,Math.min(EMERGE,t));let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;
  const [t0,s0]=keys[i],[t1,s1]=keys[i+1],h=t1-t0,x=(t-t0)/h,x2=x*x,x3=x2*x;
  return (2*x3-3*x2+1)*s0+(x3-2*x2+x)*h*slopes[i]+(-2*x3+3*x2)*s1+(x3-x2)*h*slopes[i+1];
 }
 const rig=serpentRig(T,b,{out,side,up});
 const plane=new T.Vector4(out.x,out.y,out.z,-origin.dot(out));
 const cut={value:plane},edge={value:1},ghost={value:0};
 const sk=skinUniforms(T);
 b.g.traverse(o=>{
  if(!o.isMesh)return;
  if(o.isSkinnedMesh)skinAttributes(T,o);
  o.material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{abyPlane:cut,abyEdge:edge,abyGhost:ghost});
   if(o.isSkinnedMesh)skinChunk(s,sk);
   s.vertexShader='varying float abyssD; uniform vec4 abyPlane;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n abyssD=dot(abyPlane,modelMatrix*vec4(transformed,1.));');
   s.fragmentShader='varying float abyssD; uniform float abyEdge,abyGhost;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
    // za rozdarciem: ciemny cień z fioletową poświatą (stwór częściowo widoczny), głębiej nic
    'if(abyEdge>0.){if(abyssD<0.){if(abyssD<-abyGhost)discard;float gk=1.+abyssD/max(abyGhost,1.);outgoingLight=outgoingLight*.06+vec3(.25,.05,.55)*gk*gk;}else outgoingLight+=vec3(2.,.57,3.)*exp(-abyssD*.043)*abyEdge;}\n#include <opaque_fragment>');
  };
  o.material.customProgramCacheKey=()=> 'pantheon-abyss2';
  o.material.needsUpdate=true;
 });
 // --- rozdarcie przestrzeni ---
 const u={t:{value:0},fade:{value:0}};
 const tear=new T.Mesh(new T.PlaneGeometry(2240,2240),new T.ShaderMaterial({
  uniforms:u,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float t,fade;
  void main(){
   float a=atan(p.y,p.x),r=length(p),w=a+1.9*r-t*.93;
   float f=sin(9.*w+t)+.5*sin(23.*w-3.*t)+.24*sin(51.*w+t);
   float d=abs(r-.57-.029*f);
   float k=.5+.5*sin(41.*w+f*7.);
   vec3 col=vec3(.39,.09,.96)*exp(-d*7.)*(.44+k)+vec3(1.,.55,.28)*exp(-d*86.)*(1.+k);
   col+=vec3(.22,.14,.57)*pow(k,9.)*smoothstep(.2,.52,r)*(1.-smoothstep(.6,.99,r));
   gl_FragColor=vec4(col,fade*(1.-smoothstep(.84,1.,r)));
  }`
 }));
 tear.position.copy(origin);tear.lookAt(H.pos);scene.add(tear);tear.visible=false;
 const light=new T.PointLight(0xb27aff,1,2500,1.3);scene.add(light);
 // PERF: światło spotkania zajmuje miejsce stałego, wygaszonego światła-zaślepki z free.js (G.abyssSlot): liczba świateł w scenie
 // się nie zmienia, więc oświetlane materiały nie kompilują się od nowa przy wejściu i wyjściu Lewiatana (wcześniej przycięcia 200-330 ms)
 const slot=G.abyssSlot?.parent===scene?G.abyssSlot:null;slot?.removeFromParent();
 const mark=new T.Mesh(new T.RingGeometry(.92,1,64),new T.MeshBasicMaterial({color:0xff6934,side:T.DoubleSide,transparent:true,depthWrite:false}));
 scene.add(mark);mark.visible=false;
 // wir grawitacyjny przed paszczą (faza II)
 const vortex=new T.Mesh(new T.RingGeometry(.35,1,64,1),new T.ShaderMaterial({uniforms:{t:{value:0},k:{value:0}},transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float t,k;void main(){float r=length(p),a=atan(p.y,p.x);float s=.5+.5*sin(a*7.+8./(r+.15)+t*9.);
   float m=smoothstep(.35,.5,r)*(1.-smoothstep(.75,1.,r));gl_FragColor=vec4(vec3(.62,.25,1.)*s*m*k*1.4+vec3(1.,.6,.3)*pow(s,8.)*m*k,1.);}`}));
 scene.add(vortex);vortex.visible=false;
 // ściana fali, pole odłamków, paszcza (poświata ładowania)
 const wall=shockWall(T);scene.add(wall);
 const field=debrisField(T,scene,{origin,out,side,up,at});
 const env={pull:null,k:0,swallow:false,head:b.pos,vel:new T.Vector3(),shock0:0,shock1:0,center:b.pos,hero:H.pos,onEat:(x,y,z,r)=>{burst(tmp2.set(x,y,z),4+Math.min(8,r*.2|0),150,.4,4,0xc79bff);maw=Math.min(1,maw+.25)}};
 const balls=[],shards=[],old=H.pos.clone(),from=V(),target=V(),end=V(),axis=V(),dest=V(),mouth=V();
 const geo=new T.IcosahedronGeometry(20,1),mat=new T.MeshBasicMaterial({color:0xffd998});
 const halo=new T.MeshBasicMaterial({color:0xff287f,transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false});
 const shardGeo=new T.OctahedronGeometry(26,0),shardMat=new T.MeshBasicMaterial({color:0xc58cff});
 // pancerz fazy II: płyty na kościach, które promień i strzały trafiają osobno (Spine05/10/15)
 const plateMat=new T.MeshStandardMaterial({color:0x3a2a4c,emissive:0x7a34ff,emissiveIntensity:.16,metalness:.55,roughness:.38,flatShading:true,side:T.DoubleSide});
 const scuteMat=new T.MeshStandardMaterial({color:0x241a2e,emissive:0x1a0c2e,emissiveIntensity:.3,metalness:.45,roughness:.5,flatShading:true,side:T.DoubleSide}),scutes=[],ringGeos=[];
 const coreMat=new T.MeshBasicMaterial({color:0xffb25a,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 const coreGeo=new T.SphereGeometry(.03,16,12);
 const plates=[];
 let age=0,phase=1,count=0,done=false,hit=false,away=0,pulse=0,chain=0,theta=0,jaw=0,shock=-1,shed=0,seeded=false,maw=0,charge=0,glow=0,snap=0,grow=0,lastHp=b.hp,ambN=0,bake=null,force=null,warned=false;
 const portal=V(),aDir=V(),lane=V();
 // Obrażenia po zmianie kontaktu: dawne punktowe sprawdzanie pomijało część ciosów, więc pojedynczy cios jest słabszy (było 32 / – / 18), a suma na walkę podobna.
 const DMG={bite:23,graze:9,burst:12,tail:12};
 const DASH=340; // j.; połowa szerokości głowy to ok. 160 j., reszta to margines na skręt i falowanie; w zasadzce o 100 więcej, bo otwarta żuchwa sięga 400 j. w bok od toru
 let planeH=0,dodged=false,xHeld=false,dashTime=.32,firstCircle=true;
 const dash=V(),vel=V(),acc=V(),tmp=V(),tmp2=V(),lookV=V().copy(out).negate();
 // środek fali: głowa bossa rzutowana na namierzoną płaszczyznę (obraz = obszar trafienia)
 const novaPlane=v=>v.copy(b.pos).addScaledVector(up,planeH-tmp.subVectors(b.pos,from).dot(up));
 function evade(dt){
  const down=!!G.keys.KeyY;
  if(down&&!xHeld&&!dodged&&mark.visible){
   dodged=true;dashTime=0;
   const lateral=V().crossVectors(axis,worldUp).normalize();
   if(lateral.lengthSq()<.5)lateral.copy(side);
   // zasadzka: tor biegnie 85 j. przed graczem, więc unik idzie w poprzek toru i tej osi (inaczej z boku wpadał prosto w cielsko)
   if(b.state==='ambush')lateral.crossVectors(axis,lane).normalize();
   if(b.state==='volley')dash.crossVectors(lateral,axis).normalize();
   else if(b.state==='tail'){dash.crossVectors(axis,tmp.crossVectors(up,axis)).normalize();if(dash.dot(up)<0)dash.negate()} // w poprzek płaszczyzny zamachu
   else if(b.state==='nova')dash.copy(up);
   else {
    dash.copy(lateral);
    if((dash.dot(G.right)>0)!==!!G.keys.KeyA)dash.negate();
   }
   burst(H.pos,34,100,.32,3,0xffd978);SFX.dive?.()
  }
  xHeld=down;
  if(dashTime<.32){
   const f=ease(dashTime/.32);dashTime+=dt;
   H.pos.addScaledVector(dash,(b.state==='ambush'||b.state==='burst'?DASH+100:DASH)*(ease(dashTime/.32)-f));
   burst(H.pos,2,34,.21,2,0xffc948)
  }
 }
 const api={get hits(){return hits},get attack(){return attack},get last(){return last},get dodged(){return dodged},get aim(){return target},get tailAt(){return TELL.tail+LASH*.45},update,hit:damage,cancel:()=>close(b.hp<=0),open:false,source,rig,route,
  force:n=>{force=n},field,wall,skin:sk,strike:()=>hit,get maw(){return maw},
  get phase(){return phase},get plates(){return plates},get shards(){return shards},get shock(){return shock},get balls(){return balls},
  timeline:{sink:SINK,emerge:EMERGE,sP,length},fx:{ghost,edge,tear:u,tearMesh:tear,vortex,mark,light}};
 /* Kamera nigdy we wnętrzu ciała: odległość od najgłębiej naruszonego odcinka (kręgosłup 0 = ogon … 19 = czaszka, potem pysk) jest
    odwzorowana ciągle z [0, 2 r] na [r, 2 r], więc przy zasadzce i szarży kadr ślizga się po boku stwora zamiast przelatywać przez siatkę.
    Strona, na którą ucieka kadr, ma pamięć (szarża na wprost: oś przechodzi przez kamerę i bez niej kierunek by przeskakiwał), powrót jest tłumiony.
    Promienie w długościach ciała, z pomiaru siatki w grze (ok. 80. percentyl bez kolców). */
 const GIRTH=[.05,.06,.1,.14,.14,.14,.14,.12,.13,.16,.17,.18,.16,.14,.15,.18,.2,.22,.28,.38];
 const cA=V(),cB=V(),cN=V(),cP=V(),clr={r:0,R:1,d:0,n:V(),t:V()},camSide=V(),cOff=V(),cTo=V();
 api.clearCam=(p,dt)=>{
  let deep=0;const live=rig&&b.g.visible&&api.open;if(live)rig.joint(0,cA);
  for(let i=1;live&&i<=20;i++){if(i<20)rig.joint(i,cB);else cB.copy(b.pos).addScaledVector(rig.headDir(),.8*b.L);
   const r=GIRTH[i-1]*b.L,R=r*2;
   cP.subVectors(cB,cA);const u=Math.max(0,Math.min(1,cN.subVectors(p,cA).dot(cP)/(cP.lengthSq()||1)));cN.addScaledVector(cP,-u);
   const d=cN.length(),k=1-d/R;if(k>deep){deep=k;clr.r=r;clr.R=R;clr.d=d;clr.n.copy(cN);clr.t.copy(cP)}cA.copy(cB)}
  cTo.set(0,0,0);
  if(deep){
   // tylko w bok od osi ciała: oś w kierunku ruchu głowy, składowa podłużna odrzucona także przed samym pyskiem
   clr.t.normalize();clr.n.addScaledVector(clr.t,-clr.n.dot(clr.t));const lat=clr.n.length();
   if(camSide.lengthSq()<.5)camSide.copy(clr.n);
   // im bliżej osi, tym mocniej decyduje dotychczasowa strona
   cN.copy(clr.n).multiplyScalar(1/clr.R).addScaledVector(camSide,.9*deep);cN.addScaledVector(clr.t,-cN.dot(clr.t));
   if(cN.lengthSq()<1e-6)cN.copy(up).cross(clr.t);
   if(camSide.lengthSq()<1e-6)camSide.copy(cN);camSide.normalize().lerp(cN.normalize(),1-Math.exp(-14*dt));camSide.addScaledVector(clr.t,-camSide.dot(clr.t)).normalize();
   const k=Math.min(1,deep*2.4),goal=lat+(Math.max(lat,clr.r+(clr.R-clr.r)*lat/clr.R)-lat)*k*k*(3-2*k);
   cTo.copy(camSide).multiplyScalar(goal).sub(clr.n).multiplyScalar(k)
  }
  const grow=cTo.lengthSq()>cOff.lengthSq();cN.subVectors(cTo,cOff).multiplyScalar(1-Math.exp(-(grow?60:7)*dt));cOff.add(cN.clampLength(0,4600*dt)); // najwyżej 4600 j./s: przeskok między odcinkami ciała nie szarpie kadrem
  if(!deep&&cOff.lengthSq()<1){cOff.set(0,0,0);camSide.set(0,0,0);return 0}
  p.add(cOff);return cOff.length()}; // zwraca długość odsunięcia: kamera walki dokłada obrót, żeby bohater został w kadrze
 const names={sink:'ZAPAŚĆ',tele:'SZARŻA  ·  Y UNIK W BOK',lunge:'KŁY',recover:'ODSŁONIĘTY  ·  ×2',
  volley:'SALWA  ·  Y W GÓRĘ',tail:'OGON  ·  Y UNIK W GÓRĘ',lash:'OGON',well:'GRAWITACJA  ·  UCIEKAJ',nova:'ROZBŁYSK  ·  Y W GÓRĘ',dive:'ZANURZA SIĘ',ambush:'ZASADZKA  ·  Y UNIK W BOK',burst:'WYNURZENIE',fall:'KAMIENIEJE'};
 const circleNames=['','OBSERWACJA','KRĄŻENIE','POŚCIG'];
 function pick(){
  // rotacja ataków zależna od fazy; licznik zerowany przy zmianie fazy
  const seq=phase===1?['tele']:phase===2?['volley','well','tele','tail']:['tele','dive','tele','volley','tele','nova','tele','volley'];
  if(force){const f=force;force=null;return f}
  const n=seq[count++%seq.length];return n==='dive'&&!rig?'nova':n==='tail'&&!rig?'tele':n;
 }
 function enter(state){
  b.state=state;b.t=0;
  if(state==='circle')attack=null;
  if(state==='tele'||state==='volley'||state==='nova'||state==='well'||state==='tail'){
   dodged=false;target.copy(H.pos);from.copy(b.pos);axis.copy(target).sub(from).normalize();
   end.copy(target).addScaledVector(axis,40);SFX.roar?.();
  }
  // po wykonanym uniku ranią tylko szczęki i pysk; policzki, żuchwa i cielsko jedynie odpychają (inaczej draśnięcie bokiem głowy karałoby udany unik)
  if(state==='tele')arm('bite',DMG.bite,c=>c.part==='mouth'||(dodged?c.name==='up':c.part==='head'),c=>!dodged&&c.part==='body'),attack.altN=DMG.graze;
  if(state==='tail'){
   arm('tail',DMG.tail,c=>c.part==='tail'||c.i<=TAIL);
   // tor przelotu 470 j. obok celu, po stronie, w którą bestia już leci; za celem jeszcze tyle, by nasada ogona znalazła się na wysokości gracza
   tmp.crossVectors(up,axis).normalize();if(tmp.dot(vel)<0)tmp.negate();tmp2.copy(target).addScaledVector(tmp,470);lane2.copy(axis);
   curve[0].copy(from);curve[3].copy(tmp2).addScaledVector(axis,rig.behind[ROOT]*.96).addScaledVector(tmp,60);curve[1].copy(from).lerp(tmp2,.45).addScaledVector(tmp,160);curve[2].copy(tmp2).addScaledVector(axis,120);whip.k=0;
  }
  if(state==='lash'){hit=false;SFX.dive?.();SFX.boom?.(.4)}
  if(state==='dive'){
   // wyrwa otwiera się przed głową, z dala od gracza
   from.copy(b.pos);dodged=true;hit=false;
   tmp.subVectors(b.pos,H.pos);tmp.addScaledVector(up,-tmp.dot(up)).normalize();
   aDir.copy(vel.lengthSq()>100?vel:b.fwdv).normalize().multiplyScalar(.7).addScaledVector(tmp,.8).addScaledVector(up,.45).normalize();
   portal.copy(b.pos).addScaledVector(aDir,820);SFX.roar?.();
  }
  if(state==='ambush'){
   dodged=true;hit=false;b.g.visible=false;api.open=false;vel.setScalar(0);
   // kierunek ataku: na zmianę spod gracza, z prawej i z lewej (zawsze częściowo od dołu); nigdy od strony planety
   const n=ambN++%3;aDir.copy(up).multiplyScalar(n===0?1:.55).addScaledVector(side,n===1?.8:n===2?-.8:0).normalize();
   tmp.copy(G.fwd).addScaledVector(aDir,-G.fwd.dot(aDir));if(tmp.lengthSq()<.02)tmp.copy(out).negate();lane.copy(tmp.normalize());
   target.copy(H.pos);portal.copy(target).addScaledVector(aDir,-820);
  }
  if(state==='burst'){
   // tor przechodzi 85 j. przed graczem (w promieniu trafienia 118): cielsko pędzi pionowo tuż przed kamerą, nie przez nią
   from.copy(portal).addScaledVector(axis,-REACH*b.L);b.pos.copy(from);b.g.visible=true;api.open=true;hits?.reset();arm('body',DMG.burst,dodged?c=>c.name==='up'||c.name==='skull':c=>c.part!=='mouth');SFX.boom?.(1);SFX.dive?.();S.shake=Math.max(S.shake,.6);
   if(rig){rig.reset();const pts=[],n=40;for(let i=0;i<=n;i++)pts.push(from.clone().addScaledVector(axis,-(rig.total+700)*(1-i/n)));rig.seed(pts)}
   burst(portal,90,700,.9,9,0xc98bff);vel.copy(axis).multiplyScalar(1500);
  }
  // kości czaszki (Spine19) leżą z tyłu głowy; pysk sięga REACH dalej. Szczęki zamykają się tuż za celem,
  // głowa nie przelatuje przez gracza ani kamerę.
  if(state==='lunge'){hit=false;from.copy(b.pos);axis.copy(target).sub(from).normalize();end.copy(target).addScaledVector(axis,-40-SNOUT*b.L).addScaledVector(up,LIFT*b.L);SFX.boom?.(.6);rig?.kick(up,-60)}
  if(state==='nova'){shock=-1;hit=false}
  if(state==='fall'){
   api.open=false;shedScutes(1);for(const q of plates)if(q.hp>0)chips(q.i,8,26);clear();b.g.visible=true;sk.uHide.value.set(-1,2);SFX.roar?.();from.copy(b.pos);shock=-1;wall.visible=false;F.rift=null;
   // martwe cielsko odpływa od gracza, żeby skamielina nie zastygła na kamerze
   tmp.subVectors(b.pos,H.pos);dest.copy(b.pos).addScaledVector(tmp.normalize(),650).addScaledVector(up,120);
   rig?.kick(up,190);S.shake=Math.max(S.shake,.7);
  }
 }
 function close(win){
  if(done)return;done=true;clear();F.rift=null;
  api.legacy=win&&bake?F.remains.adopt(bake,source):null;field.dispose();
  for(const x of [tear,mark,vortex,wall]){scene.remove(x);x.material.dispose();x.geometry.dispose()}
  scene.remove(light);if(slot&&!slot.parent)scene.add(slot);for(const x of [geo,mat,halo,shardGeo,shardMat,plateMat,scuteMat,...ringGeos,coreMat,coreGeo])x.dispose();
  b.g.traverse(o=>{if(o.isMesh)o.material.dispose();if(o.isSkinnedMesh)o.skeleton.dispose()});
  b.mx?.stopAllAction();
  source.g.visible=source.halo.visible=!win;if(source.swarm)source.swarm.mesh.visible=!win;
  if(source.disk?.userData.uB!==undefined)source.disk.material.uniforms.uB.value=source.disk.userData.uB;
  if(!win){source.g.quaternion.copy(initial);source.g.scale.setScalar(1);source.halo.scale.setScalar(1);source.consumed=false;F.bhs.push(source)}
  finish(win);
 }
 function plateAt(p){
  if(!rig||phase<2||!p)return null;
  if(p.distanceTo(b.pos)<b.L*.3)return null;
  let best=null,bd=b.L*.2;
  for(const q of plates){const d=rig.joint(q.i,tmp2).distanceTo(p);if(d<bd){bd=d;best=q}}
  return best;
 }
 function damage(n,p){
  if(!api.open||done||n<=0)return;
  const q=plateAt(p);
  if(q&&q.hp>0){
   // płyta pancerza przyjmuje trafienie; po rozbiciu odsłania rdzeń (słaby punkt ×2)
   q.hp=Math.max(0,q.hp-Math.min(8,n));q.flash=.2;burst(p,10,120,.35,4,0xb98cff);SFX.hit?.();
   if(!q.hp){
    q.bone.remove(q.shell);chips(q.i,9,26);rig.kick(tmp.subVectors(p,b.pos).normalize(),70);burst(rig.joint(q.i,tmp2),60,420,.9,9,0xd7a0ff);SFX.boom?.(.5);
    q.core=new T.Mesh(coreGeo,coreMat);q.bone.add(q.core);
   }
   return;
  }
  const k=b.state==='recover'||(q&&!q.hp)?2:1;
  b.hp=Math.max(0,b.hp-Math.min(8,n)*k);
  pulse=.15;
  // reakcja ciała: zaburzenie rozchodzi się w obie strony od trafionego miejsca, w kierunku ciosu; przy trafieniach kończących okno większe
  if(rig&&kickT<=0){kickT=.35;p?rig.kick(tmp.subVectors(p,H.pos).normalize(),k>1?75:38,rig.gdzie(p)):rig.kick(tmp.subVectors(b.pos,H.pos).normalize(),k>1?75:38)}
  if(phase===2&&lastHp-b.hp>=5){lastHp=b.hp;shedScutes(0)}
  burst(p||b.pos,14,140,.43,5,k>1?0xffe08a:0xffbb60);SFX.hit?.();
  if(!b.hp)enter('fall');
 }
 // odłamki łusek z kości i, n sztuk o promieniu r
 function chips(i,n,r){
  const c=rig.joint(i,V()),v=V();
  for(let k=0;k<n;k++){v.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();field.chip(tmp2.copy(c).addScaledVector(v,45),v.multiplyScalar(220+Math.random()*330).addScaledVector(vel,.5),r*(.6+Math.random()*.8),4+Math.random()*3)}
 }
 function shedScutes(all){
  for(let k=scutes.length-1;k>=0;k--){const q=scutes[k];if(q.gone)continue;q.gone=true;q.bone.remove(q.shell);chips(q.i,all?6:8,22);burst(rig.joint(q.i,tmp2),all?16:26,360,.7,6,0xb48cff);SFX.hit?.();if(!all)break}
 }
 let kickT=0;
 // --- kontakt: jeden zapis na zapowiedziany atak; kapsuły z kości po pozie, zamiatane między klatkami (abyss-hit.js) ---
 const hits=rig&&bodyHits(T,rig,b),LASH=.5,ROOT=9; // ROOT: staw, od którego ogon uderza
 let aid=0,attack=null,biteT=9,last='';
 const vis=c=>{const h=sk.uHide.value,f=c.i===undefined?0:(rig.behind[c.i]+rig.behind[c.i+1])*.5/rig.total;return f>=h.x&&f<=h.y};
 // on: okno aktywne; parts: które części ciała ranią; alt: kontakt innej części w tym samym oknie (słabszy, to samo trafienie)
 function arm(kind,n,parts,alt){attack={id:'lewiatan-'+(++aid),kind,n,parts,alt,on:false,hit:false}}
 // odbity pocisk wraca do bestii i rani ją raz
 const reflect=(o,speed=1150)=>()=>{if(!o.visible||o.back)return false;o.back=true;const q=balls.find(q=>q.o===o)||(balls.push({o,v:V(),age:0}),balls[balls.length-1]);q.back=true;q.age=0;q.v.subVectors(b.pos,o.position).setLength(speed);return true};
 const cp=V(),cd=V(),hv=V();
 // odrzut: prędkość gasnąca w ok. 0,6 s (droga ≈ v/4,5), poza H.gv: dryf w próżni prawie nie ma oporu i niósłby gracza bez końca
 const push=V(),knock=(d,v)=>{push.addScaledVector(d,v).clampLength(0,620)};
 // przepchnięcie gracza przez cielsko w czasie zapowiedzi przesuwa też namiar: odsunięcie przez bestię nie jest unikiem
 const h0=V(),shoved=()=>{if(!dodged&&mark.visible)target.add(h0.subVectors(H.pos,h0))};
 // wypchnięcie ze stałego ciała; martwe pole paszczy po ugryzieniu i w wirze (gracz jest między szczękami)
 const solid=c=>c.part!=='mouth'&&vis(c)&&!(c.part==='head'&&(biteT<.55||b.state==='well'||b.state==='lunge'&&!dodged))&&!(attack?.on&&!attack.hit&&(attack.parts(c)||attack.alt?.(c)));
 function contacts(dt,st){
  hits.step(jaw);biteT+=dt;
  if(attack){attack.on=st==='lunge'||st==='burst'||st==='lash';
   if(attack.on&&!attack.hit&&!S.over){
    let n=attack.n,kind=attack.kind,q=hits.test(old,H.pos,HERO,dt,c=>vis(c)&&attack.parts(c));
    if(!q&&attack.alt&&(q=hits.test(old,H.pos,HERO,dt,c=>vis(c)&&attack.alt(c)))){n=attack.altN;kind='body'}
    if(q){
     attack.hit=hit=true;last=kind+' '+(q.cap.name||q.cap.part+(q.cap.i??''))+' '+n;if(st==='lunge')biteT=0;
     cp.copy(q.p);cd.copy(q.vel);const v=cd.length();if(v>1)cd.divideScalar(v);else cd.copy(q.n);hv.copy(q.n);
     // reakcja: odrzut z ruchem ciała; sparowany cios odrzuca słabiej
     const took=strike(n,{kind,dir:cd.clone(),point:cp.clone(),id:attack.id,blockable:true,reflectable:false});
     knock(cd,(took?1:.35)*Math.min(520,220+v*.12));knock(hv,(took?1:.5)*160);S.shake=Math.max(S.shake,took?.7:.35);
    }}}
  bumpT=Math.max(0,bumpT-dt);if(S.over||F.landed)return;
  let q=hits.test(old,H.pos,HERO,dt,solid);
  if(q){
   // punkt kontaktu niesiony ruchem powierzchni do końca klatki
   const vn=q.vel.dot(q.n);
   if(vn>1300){ // bardzo szybkie ciało (ogon w zamachu, wypad): bohater zsuwa się w bok, nie jest niesiony przez pół areny
    cd.copy(q.vel).normalize();hv.copy(q.n).addScaledVector(cd,-cd.dot(q.n));if(hv.lengthSq()<.04)hv.copy(up).addScaledVector(cd,-cd.dot(up));hv.normalize();
    for(let k=0;k<12&&hits.test(H.pos,H.pos,HERO,dt,solid,true);k++)H.pos.addScaledVector(hv,HERO*1.6);
    knock(hv,240);return}
   cp.copy(q.p).addScaledVector(q.n,HERO*1.05).addScaledVector(q.vel,dt*(1-q.u));H.pos.copy(cp);
   const into=H.gv.dot(q.n);if(into<0)H.gv.addScaledVector(q.n,-into);if(vn>push.dot(q.n))knock(q.n,Math.min(420,vn)-push.dot(q.n));
   if(G.fwd.dot(q.n)<0)H.spd*=Math.exp(-dt*9);
   if(bumpT<=0){bumpT=.4;S.shake=Math.max(S.shake,.22);burst(cp,10,120,.35,3,0xb98cff);SFX.hit?.()}
   for(let k=0;k<4&&(q=hits.test(H.pos,H.pos,HERO,dt,solid,true));k++)H.pos.copy(q.p).addScaledVector(q.n,HERO*1.05)
  }
  }
 let bumpT=0;
 // uderzenie ogonem: głowa przelatuje obok, odcinki 0..ROOT-1 zataczają łuk przez namierzony punkt
 const curve=[V(),V(),V(),V()],lane2=V(),toT=V(),perp=V(),whip={n:ROOT,k:0,phi:0,lag:0,dir(i,o){const p=whip.phi+whip.lag*(ROOT-1-i)/ROOT;return o.copy(toT).multiplyScalar(Math.cos(p)).addScaledVector(perp,Math.sin(p))}};
 const bez=(o,x)=>{const y=1-x;return o.copy(curve[0]).multiplyScalar(y*y*y).addScaledVector(curve[1],3*y*y*x).addScaledVector(curve[2],3*y*x*x).addScaledVector(curve[3],x*x*x)};
 function aimWhip(){toT.subVectors(target,rig.at[ROOT]).normalize();perp.copy(lane2).negate().addScaledVector(toT,lane2.dot(toT)).normalize()}
 function armor(){
  if(!rig)return;grow=.001;lastHp=b.hp;
  let info=null;b.g.traverse(o=>{if(o.isSkinnedMesh)info=o.geometry.userData.pantheon});
  const ring=(i,k,len,mat)=>{const rr=info?.radius,g=scuteRing(T,(rr?Math.max(.042,(rr[i-1]+2*rr[i]+rr[i+1])/4):.05)*k,len);ringGeos.push(g);const m=new T.Mesh(g,mat);m.frustumCulled=false;m.scale.setScalar(.001);rig.bone[i].add(m);return m};
  // trzy segmenty celu: większe, świecące płyty z własnym HP
  for(const i of [5,10,15])plates.push({i,bone:rig.bone[i],shell:ring(i,1.30,.105,plateMat),hp:4,flash:0,core:null});
  // pozostałe łuski są ozdobą: nie zatrzymują trafień, odpadają w miarę utraty HP
  for(const i of [3,7,8,12,13,17])scutes.push({i,bone:rig.bone[i],shell:ring(i,1.12,.085,scuteMat),gone:false});
 }
 function clear(){
  for(const q of balls)scene.remove(q.o);balls.length=0;
  for(const q of shards)scene.remove(q.o);shards.length=0;
  for(const q of plates){q.bone.remove(q.shell);if(q.core)q.bone.remove(q.core)}
  for(const q of scutes)q.bone.remove(q.shell);
 }
 function fire(){
  // z uniesionej paszczy prosto w namierzony punkt (dawniej równolegle do osi: salwa mijała cel górą o ok. 300 j.)
  mouth.copy(b.pos).addScaledVector(axis,b.L*REACH);axis.copy(target).sub(mouth).normalize();
  const right=V().crossVectors(axis,worldUp).normalize();if(right.lengthSq()<.5)right.copy(side);
  const salvo={id:'lewiatan-'+(++aid),hit:false}; // cała salwa to jeden atak: drugi pocisk już nie rani
  for(let i=-phase;i<=phase;i++){
   const o=new T.Mesh(geo,mat),h=new T.Mesh(geo,halo);h.scale.setScalar(2);o.add(h);
   o.position.copy(mouth);scene.add(o);
   balls.push({o,v:axis.clone().addScaledVector(right,i*.145).normalize().multiplyScalar(820),age:0,salvo})
  }
  SFX.boom?.(.55);
 }
 function touches(a,z,r){
  const x=a.clone().sub(old),d=z.clone().sub(H.pos).sub(x);
  return x.addScaledVector(d,Math.min(1,Math.max(0,-x.dot(d)/(d.lengthSq()||1)))).lengthSq()<r*r;
 }
 // info: kontrakt G.hurt (rodzaj, kierunek, punkt, czy tarcza zasłania/odbija); zwraca true, gdy gracz stracił życie
 function strike(n,info){const hp=S.hp;if(!F.slOn&&!S.over)hurt(n,(info?.from||b.pos).clone(),info);burst(H.pos,24,110,.4,4,F.slOn?0xffcc44:0xff4780);return S.hp<hp||S.over}
 // ruch głowy: tłumiona sprężyna z ograniczeniem przyspieszenia i prędkości (organiczne przyspieszanie)
 function steer(dt,w,vmax,amax=2600){
  const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;
  // głowa omija własne ciało (bez przenikania przez tułów przy zawracaniu)
  if(rig&&b.g.visible)for(let k=0;k<=13;k++){
   tmp.subVectors(b.pos,rig.joint(k,tmp2));const d=tmp.length();
   if(d<420&&d>1)dest.addScaledVector(tmp,(420-d)*2.2/d);
  }
  acc.setScalar(0);
  for(let k=0;k<n;k++){
   tmp.subVectors(dest,b.pos).multiplyScalar(w*w).addScaledVector(vel,-2*w);
   const a=tmp.length();if(a>amax)tmp.multiplyScalar(amax/a);
   acc.addScaledVector(tmp,1/n);
   vel.addScaledVector(tmp,h);const v=vel.length();if(v>vmax)vel.multiplyScalar(vmax/v);
   b.pos.addScaledVector(vel,h);
  }
 }
 // statki w zasięgu paszczy tracą kurs (konwoje fabularne pominięte); wracają same, trafienie głową uszkadza kadłub bez nagrody dla gracza
 function tugShips(dt,k){
  let n=0;
  for(const e of F.ships||[]){
   if(!e.tp||e.free||e.convoy||e.eph||e.type==='mother'||e===F.dock||!e.m.visible||e.dead>0||e.dying>0||!e.ov)continue;
   const d=e.m.position.distanceTo(mouth);if(d>6500)continue;n++;
   e.ov.addScaledVector(tmp2.subVectors(mouth,e.m.position).multiplyScalar(1/Math.max(d,1)),dt*k*(420+900*(1-d/6500)));
   if(d<330&&!(e.leviT>S.t)){e.leviT=S.t+2;F.fleet?.hit(e,4,e.m.position,'collision','leviathan')}
  }
  if(n&&!warned){warned=true;G.msg?.('LEWIATAN ŚCIĄGA STATKI',n+(n===1?' jednostka traci kurs':' jednostek traci kurs'))}
 }
 function orbit(dt,R,h,rate){
  // okrąg wokół gracza w płaszczyźnie areny; przód (theta=0) = w stronę dawnej czarnej dziury
  theta+=rate*dt;
  dest.copy(H.pos).addScaledVector(out,-R*Math.cos(theta)).addScaledVector(side,R*Math.sin(theta)).addScaledVector(up,h);
 }
 function update(dt){
  if(done||dt<=0)return;
  away=origin.distanceTo(H.pos)>9500?away+dt:0;
  if(S.over||away>3||F.landed||F.dock){api.cancel();return}
  age+=dt;b.t+=dt;pulse=Math.max(0,pulse-dt);
  const t=b.t,st=b.state,prev=b.pos.clone();
  const next=b.hp<=b.max*.3?3:b.hp<=b.max*.6?2:1;
  if(api.open&&next>phase){
   phase=next;count=0;burst(b.pos,88,540,1,12,0xff8844);SFX.roar?.();S.shake=Math.max(S.shake,.5);
   if(phase===2)armor();else if(phase===3){shedScutes(1);S.shake=Math.max(S.shake,.8)}
   rig?.kick(up,phase===3?170:120);
  }
  if(whip.k>0&&st!=='tail'&&st!=='lash')whip.k=Math.max(0,whip.k-dt*1.6);
  const wind=TELL.tele[phase-1];kickT=Math.max(0,kickT-dt);env.pull=null;env.shock1=0;env.vel.copy(vel);let glowTo=0;
  mark.visible=st==='tele'||st==='tail'||st==='volley'||(st==='nova'&&t<1.1)||(st==='well'&&t<1)||(st==='ambush'&&t-dt>=TELL.stalk);
  evade(dt);
  h0.copy(H.pos);if(push.lengthSq()>1&&!S.over){H.pos.addScaledVector(push,dt*(1-Math.exp(-4.5*dt))/(4.5*dt));push.multiplyScalar(Math.exp(-4.5*dt));shoved()}else push.setScalar(0);
  let wave=80,heave=30,speed=2.4,coil=0,bank=0,headRate=7,stiff=.5,jt=-.12;
  lookV.lerp(tmp.subVectors(H.pos,b.pos).normalize(),1-Math.exp(-dt*3)).normalize();
  if(st==='sink'){
   // destabilizacja: drżenie, przyspieszający wir, rozjarzony dysk, potem zanik
   const k=t<1.15?1+.11*Math.sin(t*38)*ease(t/1.15):1-ease((t-1.15)/.45);
   source.g.scale.setScalar(Math.max(0,k));source.halo.scale.setScalar(Math.max(0,k*(1+.25*ease(t/1.15))));source.g.rotateY(dt*(4+t*16));
   if(source.disk){source.disk.userData.uB??=source.disk.material.uniforms.uB.value;source.disk.material.uniforms.uB.value=source.disk.userData.uB*(1+1.6*ease(t/1.15)*(.6+.4*Math.sin(t*61)))}
   F.rift={pos:origin,r:source.Rs*(2.2+2.6*ease(t/SINK)),k:.4+.6*ease(t/SINK),swirl:2.5*ease(t/SINK)};
   S.shake=Math.max(S.shake,.12*ease(t/1.15));
   if(t>=SINK){
    source.g.visible=source.halo.visible=false;if(source.swarm)source.swarm.mesh.visible=false;enter('emerge');
    field.release();burst(origin,155,720,1.5,11,0xdf92ff);SFX.roar?.();S.shake=Math.max(S.shake,.42);
   }
  }else if(st==='emerge'){
   b.g.visible=true;
   if(rig){
    if(!seeded){seeded=true;const n=Math.ceil(length/12);rig.seed(route.getSpacedPoints(n).filter((p,i)=>i*length/n<=headArc(0)))}
    const s=Math.min(1,headArc(t)/length);
    route.getPointAt(s,b.pos);rig.push(b.pos);
    const tan=route.getTangentAt(s);
    // przy wynurzeniu głowa patrzy wzdłuż trasy, w zawahaniu (1.5–2.6 s) na gracza
    const stare=ease((t-1.3)/.5)*(1-ease((t-2.5)/.5));
    lookV.copy(tan).lerp(tmp.subVectors(H.pos,b.pos).normalize(),stare).normalize();
    wave=70*ease((t-2.4)/1.6);heave=24*ease((t-2.4)/1.6);stiff=.8;headRate=5;
    jt=t<1.2?-.05:t<2.5?.24:-.1;vel.setScalar(0);
   }else b.pos.copy(origin).addScaledVector(out,-910+ease(t/EMERGE)*1630);
   ghost.value=520*ease((t-.1)/.6)*(1-ease((t-1.6)/.8));
   F.rift={pos:origin,r:source.Rs*(4.8-3.2*ease(t/2.5)),k:1-ease((t-1.5)/1.6),swirl:2.5*(1-ease(t/2.5))};
   if(t>=EMERGE){
    edge.value=0;ghost.value=0;F.rift=null;api.open=true;
    tmp.subVectors(b.pos,H.pos);theta=Math.atan2(tmp.dot(side),-tmp.dot(out));
    enter('circle');
   }
  }else if(st==='circle'){
   // I: szerokie, leniwe ósemki z nurkowaniem; II: równa orbita wokół gracza; III: ciasny, szarpany pościg
   const sw=age*(phase===1?.62:phase===2?.8:1.15);
   const R=phase===1?1480-200*ease(t/2)+170*Math.sin(sw*.7):phase===2?1300+90*Math.sin(sw):930+110*Math.sin(sw*1.7);
   const rate=phase===1?.34+.16*Math.cos(age*.4):phase===2?.6:.95+.35*Math.sin(age*2.1);
   orbit(dt,R,(phase===1?380:phase===2?210:300)*Math.sin(sw),rate);
   if(phase===3)dest.addScaledVector(H.gv,.6);
   steer(dt,phase===1?1.15:phase===2?1.45:2,phase===1?820:phase===2?1050:balls.length?520:1500,phase===3?3600:2600); // III: dopóki leci salwa, bestia nie taranuje gracza (cielsko spychało go z toru pocisków albo z powrotem na nie)
   if(vel.lengthSq()>100)lookV.lerp(tmp.copy(vel).normalize(),.35);
   // głowa żyje osobno: spogląda na gracza falami, przechyla się, co kilka sekund kłapie
   lookV.lerp(tmp.subVectors(H.pos,b.pos).normalize(),.36+.2*Math.sin(age*.9)).normalize();bank=.16*Math.sin(age*1.1+.6);
   wave=phase===1?125:phase===2?105:150;heave=phase===1?70:phase===2?45:80;speed=phase===1?2.4:phase===2?3:4.4;
   snap+=dt;const sp=snap%(phase===3?1.7:2.9);jt=sp<.24?.24:sp<.42?-.34:-.10+.06*Math.sin(age*1.3);
   const hold=firstCircle?1.3:phase===3?1.05:phase===2?1.8:2.2;
   if(t>hold){firstCircle=false;chain=phase===3?1:0;enter(pick())}
  }else if(st==='tele'){
   // antycypacja: głowa cofa się i skręca ciało w S, paszcza otwiera się do ataku
   const k=ease(t/wind),k0=ease((t-dt)/wind);
   // głowa cofa się po własnej ścieżce (ciało zbiera się jak sprężyna), potem lekko unosi
   glowTo=1;charge=t/wind;if(rig){rig.retract(300*(k-k0));vel.setScalar(0);dest.copy(b.pos)}
   else{dest.copy(from).addScaledVector(axis,-220*k);steer(dt,3.2,700,5000)}
   lookV.copy(axis);coil=.95*k;wave=55;speed=1.7;jt=k<.75?-.12:.05+.24*(k-.75)*4;bank=.22*Math.sin(t*5)*k;headRate=12;
   if(t>=wind)enter('lunge');
  }else if(st==='lunge'){
   const x=Math.pow(Math.min(1,t/.84),1.35),f=1-Math.pow(1-x,3);
   const x0=Math.pow(Math.min(1,Math.max(0,t-dt)/.84),1.35),f0=1-Math.pow(1-x0,3); // LIFT: czaszka idzie nad graczem, zamyka się na nim gardziel, nie podniebienie
   b.pos.lerpVectors(from,end,f);vel.copy(axis).multiplyScalar(300);
   if(!hits&&!hit&&touches(tmp2.copy(prev).addScaledVector(axis,SNOUT*b.L).addScaledVector(up,-LIFT*b.L*f0),tmp.copy(b.pos).addScaledVector(axis,SNOUT*b.L).addScaledVector(up,-LIFT*b.L*f),118)){hit=true;strike(DMG.bite,{kind:'bite',dir:axis.clone(),point:H.pos.clone(),id:attack.id,blockable:true,reflectable:false})}
   lookV.copy(axis);wave=15;speed=4.7;headRate=14;stiff=.9;
   jt=x<.62?.3:-.36;glowTo=.4;charge=1;if(x>=.62&&snap>-1){snap=-2;rig?.kick(axis,130);S.shake=Math.max(S.shake,.35)}
   if(t>=.85){if(chain>0&&!hit){chain--;enter('tele')}else enter('recover')}
  }else if(st==='tail'){
   // głowa przelatuje obok gracza (gracz pod namiarem widzi przelot i odwiedziony ogon), ciało idzie za nią po tym samym torze
   const x=Math.min(1,t/TELL.tail),e=x*x*(3-2*x)*.55+x*.45;bez(b.pos,e);vel.subVectors(b.pos,prev).multiplyScalar(1/dt);if(vel.lengthSq()>1)lookV.copy(vel).normalize();
   wave=30;heave=12;stiff=.9;speed=3;headRate=10;glowTo=.6;charge=x;jt=-.1;aimWhip();
   whip.k=ease((x-.62)/.3);whip.phi=1.5+.75*ease((x-.62)/.38);whip.lag=.25;
   if(t>=TELL.tail){enter('lash');dest.copy(b.pos).addScaledVector(vel,.3)}
  }else if(st==='lash'){
   const x=Math.min(1,t/LASH);steer(dt,2.2,900,3200);lookV.lerp(tmp.subVectors(H.pos,b.pos).normalize(),1-Math.exp(-dt*4)).normalize();
   if(x<.5)aimWhip();whip.k=1;whip.phi=2.25-3.6*Math.pow(x,1.45);whip.lag=.25+.75*Math.sin(Math.PI*x);wave=20;heave=8;stiff=.9;speed=3;S.shake=Math.max(S.shake,.18);
   if(t>=LASH){axis.subVectors(target,b.pos).normalize();from.copy(b.pos);enter('recover');b.t=.7}
  }else if(st==='recover'){
   // okno kontry: głowa cofa się powoli, opada, paszcza bezwładna
   if(rig&&t<.7){rig.retract(1900*(1-t/.7)*dt);vel.setScalar(0);dest.copy(b.pos).addScaledVector(up,-230).addScaledVector(axis,-160);snap=0}
   else steer(dt,1.25,260,900);
   lookV.lerp(tmp.copy(axis).addScaledVector(up,-.55+.3*Math.sin(t*2.6)).addScaledVector(side,.4*Math.sin(t*1.9)).normalize(),1-Math.exp(-dt*5)).normalize();
   // wyczerpanie: ciało faluje szeroko i wolno, ogon dogania, żuchwa bezwładna
   wave=150;heave=95;speed=2.1;stiff=.25;jt=.16+.09*Math.sin(t*5)*Math.exp(-t*.6);bank=.42*Math.sin(t*2.3);
   if(t>2.05)enter('circle')
  }else if(st==='volley'){
   const k=ease(t/wind);
   glowTo=1;charge=t/wind;dest.copy(from).addScaledVector(up,330*k).addScaledVector(axis,-140*k);
   steer(dt,2.6,600,4000);
   lookV.copy(axis);heave=190*k;wave=70;speed=3.4;jt=.02+.26*k*k;maw=Math.max(maw,k);
   if(t>=wind){fire();rig?.kick(axis,-120);burst(mouth.copy(b.pos).addScaledVector(axis,b.L*REACH),40,420,.4,8,0xff8ac0);S.shake=Math.max(S.shake,.3);enter('circle')}
  }else if(st==='well'){
   // manipulacja grawitacją: wir w paszczy wciąga gracza; odłamki krążą wokół wiru
   dest.copy(from);steer(dt,2,300,1500);lookV.subVectors(H.pos,b.pos).normalize();
   mouth.copy(b.pos).addScaledVector(lookV,b.L*REACH*1.15).addScaledVector(worldUp,-b.L*.13);
   jt=.3+.03*Math.sin(t*21);wave=115;heave=60;speed=3.8;stiff=.75;glowTo=.8;charge=t<1?t:1-((t-1)*1.6%1);
   const pull=t<1||t>=3.4?0:ease((t-1)/.4);
   if(t>=1&&t<3.4&&!shards.length){
    for(let i=0;i<5;i++){const o=new T.Mesh(shardGeo,shardMat);scene.add(o);shards.push({o,a:i/5*6.283,r:420})}
   }
   // pożeranie odłamków: pole wiruje ku paszczy, statki w zasięgu tracą kurs
   env.pull=mouth;env.k=t<1?.25*ease(t):t<3.4?1:0;env.swallow=t>1.1;maw=Math.max(maw,.4*ease(t));
   if(pull>0)tugShips(dt,pull);
   if(pull>0){
    tmp.subVectors(mouth,H.pos);const d=tmp.length();
    if(d>1)H.pos.addScaledVector(tmp.normalize(),Math.min(d-1,210*pull*dt));
   }
   const e1=V().crossVectors(lookV,worldUp).normalize();if(e1.lengthSq()<.5)e1.copy(side);const e2=V().crossVectors(lookV,e1);
   for(let i=shards.length-1;i>=0;i--){
    const q=shards[i];q.a+=dt*1.5;q.r=Math.max(140,q.r-dt*70);
    q.p0=(q.p0||V()).copy(q.o.position);const fresh=!q.live;q.live=true;q.o.position.copy(mouth).addScaledVector(e1,Math.cos(q.a)*q.r).addScaledVector(e2,Math.sin(q.a)*q.r);q.o.rotation.x+=dt*4;
    if(touches(fresh?q.o.position:q.p0,q.o.position,62)){strike(8,{kind:'projectile',from:q.o.position,dir:tmp2.subVectors(H.pos,q.o.position).normalize().clone(),point:q.o.position.clone(),id:'lewiatan-odlamek-'+(++aid),blockable:true,reflectable:true,reflect:reflect(q.o)});if(!q.o.back)scene.remove(q.o);shards.splice(i,1);last='projectile 8'}
   }
   if(t>=3.4){
    if(mouth.distanceTo(H.pos)<260){tmp2.subVectors(H.pos,mouth).normalize();const took=strike(20,{kind:'gravity',from:mouth,dir:tmp2.clone(),point:mouth.clone(),id:'lewiatan-'+(++aid),blockable:false,reflectable:false});last='gravity 20';knock(tmp2,took?460:180);burst(mouth,60,620,.6,8,0xb46bff);S.shake=Math.max(S.shake,.5)}
    for(const q of shards)scene.remove(q.o);shards.length=0;
    F.rift=null;target.copy(H.pos);axis.subVectors(target,b.pos).normalize();enter('recover');
   }
  }else if(st==='nova'){
   // desperacki atak fazy III: skręt na wysokości gracza, potem fala w płaszczyźnie areny (unik w górę)
   // płaszczyzna fali namierza wysokość gracza tylko do chwili uniku (Y), więc unik działa od pierwszej klatki zapowiedzi
   if(t<1.1){if(!dodged)planeH=tmp.subVectors(H.pos,from).dot(up);dest.copy(from).addScaledVector(up,planeH)}
   steer(dt,2.4,400,2500);
   coil=t<1.1?ease(t/1.1):1-ease((t-1.1)/.4);wave=t<1.1?45:120;speed=t<1.1?1.8:4;jt=t<1.1?-.2:.34;glowTo=t<1.1?1.3:0;charge=t/1.1;
   if(t>=1.1){
    const r0=shock<0?0:shock;shock=(t-1.1)*1500;
    env.shock0=r0;env.shock1=shock;
    if(r0===0){rig?.kick(up,-150);rig?.kick(side,120);burst(b.pos,120,900,1,14,0xff9050);S.shake=Math.max(S.shake,.6);SFX.boom?.(1)}
    tmp.subVectors(H.pos,from);const h=tmp.dot(up)-planeH;tmp.subVectors(H.pos,b.pos);const d=tmp.addScaledVector(up,-tmp.dot(up)).length();
    if(!hit&&Math.abs(h)<140&&d>=r0-60&&d<=shock+60){hit=true;last='aoe 18';const took=strike(18,{kind:'aoe',from:b.pos,dir:tmp2.copy(tmp).normalize().clone(),point:H.pos.clone(),id:'lewiatan-'+(++aid),blockable:true,reflectable:false});knock(tmp2,took?480:180)}
   }
   if(t>=2.6){target.copy(H.pos);axis.subVectors(target,b.pos).normalize();shock=-1;enter('recover')}
  }else if(st==='dive'){
   // skok w wyrwę: głowa przyspiesza, reszta ciała wsuwa się za nią po tym samym torze
   const D=820,s0=t<.45?0:t-.45,run=D*Math.pow(Math.min(1,s0/.42),1.7)+Math.max(0,s0-.42)*3400;
   if(t<.45){lookV.copy(aDir);coil=.6*ease(t/.45);dest.copy(from).addScaledVector(aDir,-90);steer(dt,3,400,4000);if(t+dt>=.45){from.copy(b.pos);portal.copy(from).addScaledVector(aDir,D)}}
   else{b.pos.copy(from).addScaledVector(aDir,run);vel.copy(aDir).multiplyScalar(1900);lookV.copy(aDir);sk.uHide.value.set(run>D-REACH*b.L*.2?Math.max(-1,(run-D)/(rig?rig.total:2000)):-1,2);if(run>D)api.open=false}
   wave=30;heave=10;stiff=.9;speed=5;headRate=14;jt=.1;
   F.rift={pos:portal,r:330,k:.8*ease(t/.4)*(1-ease((t-1.3)/.2)),swirl:2};
   if(t>=TELL.dive)enter('ambush');
  }else if(st==='ambush'){
   // wyrwa najpierw podąża za graczem, potem staje: od tej chwili pierścień i czas na unik
   if(t<TELL.stalk){target.lerp(H.pos,1-Math.exp(-dt*9));dodged=true}
   else if(t-dt<TELL.stalk){target.copy(H.pos);dodged=false;axis.copy(aDir);tmp.copy(G.fwd).addScaledVector(aDir,-G.fwd.dot(aDir));if(tmp.lengthSq()>.02)lane.copy(tmp.normalize());SFX.roar?.()}
   axis.copy(aDir);portal.copy(target).addScaledVector(lane,85).addScaledVector(aDir,-820);b.pos.copy(portal).addScaledVector(aDir,-400);
   const k=ease(t/(TELL.stalk+TELL.lock));F.rift={pos:portal,r:240+260*k,k:.5+.5*k,swirl:1+2*k};env.pull=portal;env.k=.35*k;
   S.shake=Math.max(S.shake,.10+.18*k);
   if(t>=TELL.stalk+TELL.lock)enter('burst');
  }else if(st==='burst'){
   const run=2150*t+500*t*t;b.pos.copy(from).addScaledVector(axis,run);
   // po minięciu gracza tor zakręca ku orbicie, więc grzbiet kreśli łuk nad głową
   const past=Math.max(0,run-820-420);if(past>0)b.pos.addScaledVector(lane,past*past*.00028).addScaledVector(axis,-past*past*.00012);
   vel.subVectors(b.pos,prev).multiplyScalar(1/dt);if(vel.lengthSq()>1)lookV.copy(vel).normalize();
   sk.uHide.value.set(-1,rig?Math.max(0,(run-REACH*b.L)/rig.total):2);
   wave=8+70*ease((t-.5)/.6);heave=6;stiff=.95;speed=5;headRate=16;jt=run<900?.24:-.2;
   F.rift={pos:portal,r:420,k:1-ease((t-.7)/.5),swirl:2.4*(1-ease(t/1.1))};
   if(t>=1.2){sk.uHide.value.set(-1,2);F.rift=null;vel.setLength(1100);target.copy(H.pos);axis.subVectors(target,b.pos).normalize();from.copy(b.pos);enter('recover');b.t=.7;dest.copy(b.pos).addScaledVector(lookV,420)}
  }else if(st==='fall'){
   // konwulsja → kamień wędruje od ogona ku głowie → głowa opada, odłamki ściąga gasnąca osobliwość
   steer(dt,.9,420,900);sk.uStone.value=ease((t-.45)/1.95);
   const lv=1-ease((t-.6)/1.6);wave=170*lv;heave=120*lv;speed=1+5*lv;stiff=.2;jt=.34*lv;bank=.5*Math.sin(t*4)*lv;
   lookV.lerp(tmp.copy(axis).addScaledVector(up,-.8).normalize(),1-Math.exp(-dt*2)).normalize();
   if(rig){shed+=dt*70*lv;const at=Math.max(0,Math.min(19,Math.round(sk.uStone.value*19)));while(shed>=1){shed--;burst(rig.joint(at,tmp),2,210,.8,6,0xffb060)}}
   env.pull=b.pos;env.k=.5*ease((t-1.2)/1);
   // skamielina: od tej chwili poza jest zamrożona, a siatka pieczona porcjami
   if(t>DEATH-.75&&rig&&F.remains){if(!bake)b.g.traverse(o=>{if(o.isSkinnedMesh)bake=F.remains.baker(o)});bake.step(Math.ceil(dt*110000))}
   if(t>DEATH-.9)F.rift={pos:b.pos,r:520*(1-ease((t-DEATH+.9)/.9))+20,k:.8,swirl:3};
   if(t>=DEATH){F.rift=null;close(true);return}
  }
  const pt=st==='dive'?ease(t/.4)*(1-ease((t-1.3)/.2)):st==='ambush'?.35+.65*ease(t/(TELL.stalk+TELL.lock)):st==='burst'?1-ease((t-.75)/.45):0;
  if(pt>0){u.t.value=age*2;u.fade.value=.85*pt;tear.position.copy(portal);tear.lookAt(tmp.copy(portal).add(aDir));tear.scale.setScalar(.12+.38*pt);tear.visible=true}
  else if(age<SINK+EMERGE+1){
   const e=age-SINK;
   u.t.value=age;u.fade.value=.62*ease((e+.6)/.5)*(1-ease((e-4.4)/1.2));
   tear.scale.setScalar(.05+.58*ease((e+.5)/.8));tear.visible=u.fade.value>.001
  }else tear.visible=false;
  for(let i=balls.length-1;i>=0;i--){
   const q=balls[i],p=q.o.position,a=p.clone();p.addScaledVector(q.v,dt);q.age+=dt;
   (q.p0??=V()).copy(a);
   if(q.back){if(b.g.visible&&p.distanceTo(b.pos)<b.L*.3||q.age>4){if(q.age<=4){damage(3,p.clone());burst(p,30,260,.5,5,0xffe9a0);SFX.boom?.(.3)}scene.remove(q.o);balls.splice(i,1)}else if(b.g.visible)q.v.lerp(tmp.subVectors(b.pos,p).setLength(q.v.length()),1-Math.exp(-dt*5));continue}
   const contact=touches(a,p,42);
   if(contact&&!q.salvo.hit){q.salvo.hit=true;last='projectile 15';const d=q.v.clone().normalize();if(strike(15,{kind:'projectile',from:a,dir:d,point:p.clone(),id:q.salvo.id,blockable:true,reflectable:true,reflect:reflect(q.o)}))knock(d,240)}
   if(q.back)continue;
   if(contact||q.age>5){scene.remove(q.o);balls.splice(i,1)}
  }
  if(st==='lunge'||mark.visible&&st!=='tail')b.fwdv.copy(axis);else b.fwdv.lerp(lookV,1-Math.exp(-dt*4)).normalize();
  b.sc=api.open?1:0;
  // przechył głowy proporcjonalny do przyspieszenia poprzecznego
  if(st!=='lunge'&&st!=='emerge'&&st!=='burst'&&st!=='dive'&&st!=='tail'&&vel.lengthSq()>1){tmp.crossVectors(vel,up).normalize();bank+=Math.max(-.5,Math.min(.5,-acc.dot(tmp)/1800))}
  jaw=T.MathUtils.damp(jaw,jt,st==='lunge'||st==='burst'||(st==='circle'&&snap%1<.5)?18:7,dt);sk.uJaw.value=jaw;
  sk.uFinT.value+=dt*(3.2+vel.length()/260+(phase===3?2:0));sk.uFinA.value=st==='sink'?0:(phase===3?1.4:.9)*(1-sk.uStone.value);
  if(st!=='sink'&&b.g.visible&&!bake){
   if(rig){if(st!=='emerge')rig.push(b.pos);rig.pose(dt,{look:lookV,wave,heave,speed,coil,bank,headRate,stiff,whip:whip.k>0?whip:null})}
   else{b.g.position.copy(b.pos);b.g.lookAt(b.pos.clone().add(b.fwdv));if(b.mx)animate(b,dt)}
  }
  // kontakt dopiero po pozie: kapsuły leżą na tych samych kościach, które widać w tej klatce
  if(hits){if(b.g.visible&&!bake&&st!=='sink'&&st!=='ambush'){h0.copy(H.pos);contacts(dt,st);shoved()}else hits.reset()}
  old.copy(H.pos);
  // skóra: fala ładowania, pęknięcia fazy III
  glow+=(glowTo-glow)*(1-Math.exp(-dt*(glowTo>glow?6:11)));maw=Math.max(0,maw-dt*1.6);
  sk.uCharge.value=Math.max(0,Math.min(1,charge));sk.uGlow.value=glow;sk.uGlowC.value.setHex(phase===1?0x7440ff:phase===2?0xff2468:0xff6418);
  sk.uVein.value=age;sk.uVeinA.value+=((phase===3&&api.open?1:0)-sk.uVeinA.value)*(1-Math.exp(-dt*3));
  if(grow>0&&grow<1){grow=Math.min(1,grow+dt*1.4);const k=1+.25*Math.sin(grow*3.14);for(const q of plates)q.shell.scale.setScalar(ease(grow)*k);for(const q of scutes)q.shell.scale.setScalar(ease(grow)*k)}
  field.update(dt,env);
  wall.visible=st==='nova'&&shock>0;
  if(wall.visible){novaPlane(wall.position);wall.quaternion.setFromUnitVectors(worldUp,up);wall.scale.set(shock,280,shock);wall.material.uniforms.t.value=age;wall.material.uniforms.k.value=1.25*(1-ease((shock-1500)/750))}
  if(phase===3&&rig&&api.open){shed+=dt*14;while(shed>=1){shed--;burst(rig.joint(Math.floor(Math.random()*19),tmp),2,160,.5,5,0xff8a3a)}}
  let fl=0;for(const q of plates){q.flash=Math.max(0,q.flash-dt);fl+=q.flash;if(q.core)q.core.scale.setScalar(1+.35*Math.sin(age*9))}
  plateMat.emissiveIntensity=.16+.07*Math.sin(age*3)+fl*4;
  vortex.visible=st==='well';
  if(vortex.visible){vortex.position.copy(mouth).addScaledVector(lookV,b.L*.16);vortex.lookAt(H.pos);const k=ease(t);vortex.scale.setScalar(70+170*k);vortex.material.uniforms.t.value=age;vortex.material.uniforms.k.value=.55*k}
  if(mark.visible){
   if(st==='nova'){novaPlane(mark.position);mark.lookAt(tmp.copy(mark.position).add(up));mark.scale.setScalar(80+900*ease(t/1.1));mark.material.color.set(0xff5a2a)}
   else if(st==='ambush'){const k=ease((t-TELL.stalk)/TELL.lock);mark.position.copy(portal).addScaledVector(aDir,260);mark.lookAt(tmp.copy(mark.position).add(aDir));mark.scale.setScalar(70+300*(1-k));mark.material.color.set(0xff4a6a)}
   else if(st==='tail'){const k=ease(t/TELL.tail);mark.position.copy(target);mark.lookAt(tmp.copy(target).add(up));mark.scale.setScalar(110+330*(1-k));mark.material.color.set(0x59d8ff)}
   else if(st==='well'){mark.position.copy(mouth);mark.lookAt(H.pos);mark.scale.setScalar(260);mark.material.color.set(0xb46bff)}
   else{
    mark.position.copy(from).lerp(target,.6);mark.lookAt(target);
    mark.scale.setScalar(70+200*(1-ease(t/wind)));mark.material.color.set(st==='tele'?0xff8238:0xff3899)
   }
  }
  light.position.copy(b.pos).addScaledVector(out,690).addScaledVector(side,440);
  light.intensity=17000*(1+pulse*3);light.color.set(phase===1?0xbbaaff:phase===2?0xff4188:0xff912d);
  for(const m of b.mats){m.emissive.copy(light.color);m.emissiveIntensity=.024+pulse*.4+maw*.03+(phase===3?.03:0)}
  const label=st==='circle'?circleNames[phase]:st==='emerge'?(b.t<1.2?'ROZDARCIE':b.t<2.6?'PRZEBUDZENIE':'OPLATA ARENĘ'):names[st];
  b.nm='LEWIATAN   /   '+['','I','II','III'][phase]+'   ·   '+label+(b.pos.clone().sub(H.pos).dot(G.fwd)<0?'  ↶ ZA TOBĄ':'');
 }
 b.fwdv.copy(out);b.g.visible=false;enter('sink');SFX.boom?.(.9);
// skóra, pancerz i odłamki kompilują się w tle podczas zapaści; przy pierwszym rysowaniu w kadrze stała cała gra (0,75 s)
{const wg=new T.Group(),geo0=new T.BoxGeometry(1,1,1);wg.name="LeviathanWarm";for(const m of [plateMat,scuteMat,coreMat])wg.add(new T.Mesh(geo0,m));for(const o of [b.g,wg,field.mesh])F.warm?.add?.(o);geo0.dispose()}
 return api;
}
