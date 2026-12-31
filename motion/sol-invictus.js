import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
// SOL INVICTUS (odmiana ECLIPSE): model miecza z Blendera (tools/blender/sol_invictus.py + sword_export.py), osadzenie w dłoni i stany energii.
// - Osadzenie jest stałe: ten sam układ gniazda co w kuźni klipów (tools/blender/grip_pose.py), klinga nigdy nie obraca się niezależnie od dłoni.
// - Energia świeci z maski wypalonej w modelu (R kanał, G krawędź, B grawer), w jednym materiale; bez cząstek i bez bloom też jest czytelna.
// - Stary miecz zostaje jako zapas: ?miecz=stary albo brak pliku.
export const LEGACY=new URLSearchParams(location.search).get('miecz')==='stary';
// gniazdo w układzie kości RightHand (metry; x, y klinga, z jak w glTF)
const POS=[.0115,.0985,.026],ROT=[-.435338,-.557208,.435338,.557208];
const UNIT=9.2,Z0=.092,LEN=.993; // jednostka grupy ostrza = .5/4.6 m; podstawa i długość klingi w metrach
export const STATES=['DORMANT','SUMMONING','ACTIVE','CHARGING','FULLY CHARGED','SOLAR RESONANCE','DISMISSING'];
const sat=x=>Math.max(0,Math.min(1,x));
export function solInvictus(G,F){
 const U={uFront:{value:-.3},uBase:{value:.5},uEdge:{value:.1},uEng:{value:.2},uFill:{value:0},uHeat:{value:0},uWave:{value:-1},uT:{value:0},uCol:{value:new T.Color(0xff9a1a)},uUp:{value:1}};
 const st={state:'DORMANT',ready:false,wave:-1,was:0,k:0,full:0};let mesh=null,group=null,parts=null;
 // cięcie energii: kolor żaru z temperatury; front odsłania model od dłoni do czubka i zjada go od czubka
 function material(m){
  if(m.emissiveMap)m.emissiveMap.colorSpace=T.NoColorSpace;
  m.emissive.setRGB(1,1,1);m.emissiveIntensity=1;m.envMapIntensity=1.5;m.name='SolInvictus';m.side=T.FrontSide;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
   s.vertexShader='varying float vS;varying vec3 vL;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvL=position;vS=(position.y-${Z0})/${LEN};`);
   s.fragmentShader='varying float vS;varying vec3 vL;uniform float uFront,uBase,uEdge,uEng,uFill,uHeat,uWave,uT,uUp;uniform vec3 uCol;\n'+s.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
   {/* czytelność bez poświaty: szlif krawędzi (maska G) jest jaśniejszy i gładszy, płaz ciemniejszy; grubość klingi bez zmian */
    float kl=smoothstep(-.01,.03,vS),sz=smoothstep(.12,.55,texture2D(emissiveMap,vEmissiveMapUv).g)*kl;
    roughnessFactor=mix(mix(roughnessFactor,max(roughnessFactor,.27),kl),.2,sz);metalnessFactor=mix(metalnessFactor,.42,sz);
    diffuseColor.rgb=mix(diffuseColor.rgb+vec3(.07,.078,.1)*kl,vec3(.86,.88,.92),sz);}`).replace('#include <emissivemap_fragment>',`
   {
    float d=uFront-vS+.016*sin(vL.x*210.+uT*9.)+.01*sin(vL.x*430.-uT*13.);
    if(d<0.)discard;
    vec3 mk=texture2D(emissiveMap,vEmissiveMapUv).rgb;
    float on=clamp(vS*6.+1.,0.,1.);
    float fill=smoothstep(uFill+.02,uFill-.1,vS)*step(.001,uFill);
    float head=exp(-abs(vS-uFill)*26.)*step(.001,uFill)*step(uFill,1.);
    float run=.5+.5*sin(vS*21.-uT*4.2),wave=exp(-abs(vS-uWave)*9.);
    vec3 deep=uCol*vec3(1.,.62,.42),hot=mix(uCol,vec3(1.,.86,.62),.55);
    vec3 e=deep*mk.r*(uBase*(.72+.28*run)+1.5*fill+1.7*wave)+hot*mk.r*(head*1.6+uHeat*.55);
    e+=mix(uCol,hot,uHeat)*mk.g*(uEdge*on+.9*fill*uHeat+.55*fill+.8*wave+head);
    e+=uCol*mk.b*(uEng+.5*fill+.25*uHeat);
    e+=vec3(2.6,1.25,.32)*(1.-smoothstep(0.,.055,d))*step(uFront,1.03);
    totalEmissiveRadiance=e;
   }`)};
  m.customProgramCacheKey=()=>'sol-invictus3';m.needsUpdate=true;return m}
 function mount(hand,blade,bladeParts){ // blade: ta sama grupa, którą zna reszta gry (F.blade())
  if(!mesh)return false;group=blade;
  const old=[...blade.children];for(const o of old){o.removeFromParent();o.geometry?.dispose?.()}
  blade.add(mesh);blade.position.fromArray(POS);blade.quaternion.fromArray(ROT);
  Object.assign(blade.userData,{L:(Z0+LEN)*UNIT-2.9,root:Z0*UNIT+1.4,base:Z0*UNIT,fixed:true,sol:true});
  // style.js barwi klingę przez te pola; tu są zwykłymi uchwytami koloru, a nie siatkami
  const hold=()=>({material:{color:new T.Color(0xffb21c)}});
  for(const k in bladeParts)delete bladeParts[k];
  parts=Object.assign(bladeParts,{core:{material:{emissive:new T.Color(0xff9a1a),emissiveIntensity:.3}},fuller:hold(),glow:hold(),gs:hold(),show});
  return true}
 // k: odsłonięcie 0..1 (W.blade), t: czas, power: ładunek 0..1
 function show(k,t,power,dt=1/60){
  const W=F.W,lv=F.style?.lvl()||0,falling=k<st.was-1e-6,rising=k>st.was+1e-6;if(!rising&&!falling&&k<1&&st.k>k)st.k=k;st.was=k;
  const swing=W.swing>0,charge=power>0;
  st.state=falling?'DISMISSING':rising&&k<1?'SUMMONING':power>=1?'FULLY CHARGED':charge?'CHARGING':lv>0?'SOLAR RESONANCE':swing?'ACTIVE':'DORMANT';
  U.uT.value=t%1000;U.uFront.value=k>=1?1.4:-.3+1.36*k*k*(3-2*k);
  const ease=(u,v,r)=>u.value+=(v-u.value)*(1-Math.exp(-r*dt));
  // cięcie: krawędź rozżarza się do bieli przed kontaktem, a po trafieniu (F.nova.pace<1: klinga w ciele) żar jeszcze skacze
  const bite=swing&&(window.F?.nova?.pace??1)<.9;ease(U.uBase,st.state==='DORMANT'?1.25:swing?2.9:lv?1.7+.2*lv:1.9,swing?26:9);ease(U.uEdge,bite?4.2:swing?2.6:lv?.4+.12*lv:.05,swing?34:8);ease(U.uEng,.36+.16*lv+.2*(swing?1:0),8);
  U.uFill.value=charge?.04+power*1.1:Math.max(0,U.uFill.value-dt*5);ease(U.uHeat,bite?1:power>=1?.85+.15*Math.sin(t*19):Math.max(swing?.6:0,lv*.14+.3*power),swing?30:10);
  // jedna fala energii od jelca do czubka: po przyzwaniu, w chwili cięcia i przy pełnym ładunku
  const full=power>=1;if(k>=1&&!st.lit||full&&!st.full||swing&&!st.sw&&k>=1)st.wave=0;st.lit=k>=1;st.full=full;st.sw=swing;
  if(st.wave>=0){st.wave+=dt*5.5;if(st.wave>1.6)st.wave=-1}U.uWave.value=st.wave<0?-9:st.wave;
  if(parts?._res)U.uCol.value.copy(parts.core.material.emissive);else U.uCol.value.lerp(BASE,Math.min(1,dt*5))
 }
 const BASE=new T.Color(0xff9a1a);
 const load=LEGACY?Promise.resolve(false):new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL('../assets/forge/sol_invictus/sol_invictus.glb',import.meta.url).href).then(g=>{
  g.scene.traverse(o=>{if(o.isMesh&&!mesh)mesh=o});if(!mesh)throw Error('brak siatki');
  g.scene.updateMatrixWorld(true);mesh.geometry.applyMatrix4(mesh.matrixWorld);mesh.removeFromParent();mesh.position.set(0,0,0);mesh.quaternion.identity();mesh.scale.setScalar(UNIT);
  mesh.name='SolInvictus';mesh.frustumCulled=false;material(mesh.material);st.ready=true;return true
 }).catch(e=>{console.error('SOL INVICTUS: zostaje stary miecz',e);return false});
 return {load,mount,show,st,U,get mesh(){return mesh},get state(){return group?.visible?st.state:'DORMANT'}}
}
