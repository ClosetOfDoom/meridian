// GRAWITACJA: warstwa wizualna chwytu (motion/gravity-grip.js liczy ruch i stany).
//  sploty      warkocz z 7 świecących włókien z gwiazdami biegnącymi po powierzchni; zaczyna się w dłoni, oplata skałę spiralami
//              albo (Lariat) zaciska pętlę w pasie celu; krzywizna, skręt i drganie z naprężenia liczy vertex shader (bez wysyłania geometrii)
//  powłoka     pole siłowe wokół obiektu: pasma płyną w kierunku działającej siły, rąbek jaśnieje z naprężeniem
//  dłoń        gwiazda skupienia w dłoni          tor   przewidywany lot rzutu z krokami i pierścieniem uderzenia
//  ostrzeżenie pierścień wokół nadlatującej skały, domyka się do chwili idealnego zatrzymania
// Wszystkie siatki powstają raz i zostają w scenie (ukryte): prekompilacja w motion/warmup.js, zero alokacji w klatce, bez nowych świateł.
import * as T from 'three';
export const STRANDS=7,SEG=84,PATH=60;
const NOISE=`float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const STR_V=`attribute float aU,aS,aI;uniform vec3 uA,uB,uC;uniform float uR,uT,uK,uTen,uMode,uW,uRear;varying vec2 vS;varying float vU,vI,vL;
const float SP=.46;
vec3 P(float u){
 vec3 ax=normalize(uB-uA+vec3(1e-4)),rf=abs(ax.y)>.94?vec3(1.,0.,0.):vec3(0.,1.,0.),e1=normalize(cross(ax,rf)),e2=cross(ax,e1);
 float R=uR*(1.1+.05*sin(uT*2.+aI)),i0=aI*.8975979,t0=mix(.62+.10*sin(aI*2.1),1.42,uMode),len=distance(uA,uB);
 float s=clamp(u/SP,0.,1.),w=clamp((u-SP)/(1.-SP),0.,1.);
 float ph=i0+s*mix(5.2,11.,uMode)*(1.-.45*uTen)-uT*mix(1.5,3.4,uMode)+w*mix(3.3+.35*aI,6.9,uMode);
 vec3 rad=e1*cos(ph)+e2*sin(ph);
 if(u<SP){
  vec3 q=uB-ax*R*cos(t0),b=mix(mix(uA,uC,s),mix(uC,q,s),s);
  float env=pow(max(0.,sin(3.14159*min(s*.5+.02,.5))),.8),br=mix(.35+.030*uR,.45+.014*len,uMode)*(1.-.55*uTen)*env*(.65+.35*sin(aI*1.7+s*9.-uT*2.2));
  float open=smoothstep(mix(.42,.80,uMode),1.,s);
  vec3 p=b+rad*mix(br,R*sin(t0),open*open);
  // drganie naciągniętej struny: fala stojąca, amplituda z naprężenia
  float vb=sin(3.14159*s)*uTen*uTen*(1.-open);p+=(e1*sin(s*31.+uT*74.)+e2*cos(s*23.-uT*61.))*vb*min(3.2,.5+len*.008);
  return p;}
 float th=mix(t0+w*(2.72-t0),1.42+(.30*sin(ph+aI*1.3)*(1.-.6*uTen)+.05*(aI-3.))*smoothstep(0.,.15,w),uMode);
 return uB+R*(-ax*cos(th)+rad*sin(th));}
void main(){
 float k=uRear>0.?mix(uRear,1.,aU):aU;float u=min(k,uK);vec3 a=P(u),b=P(min(u+.006,1.02));vec3 tg=b-a;float tl=length(tg);tg=tl>1e-5?tg/tl:vec3(0.,1.,0.);
 vec3 v=normalize(cameraPosition-a),sd=cross(tg,v);float sl=length(sd);sd=sl>1e-3?sd/sl:vec3(1.,0.,0.);
 float d=distance(cameraPosition,a),w=uW*(1.+uR*.012)*max(1.,d*.0042);
 vS=vec2(aS,w);vU=k>uK?2.:k;vI=aI;vL=u<SP?u/SP*distance(uA,uB):distance(uA,uB)+(u-SP)/(1.-SP)*uR*4.;
 gl_Position=projectionMatrix*viewMatrix*vec4(a+sd*aS*w,1.);}`;
const STR_F=`uniform float uT,uTen,uAlpha,uK,uDir,uCharge;varying vec2 vS;varying float vU,vI,vL;
void main(){if(vU>1.5)discard;float s2=vS.x*vS.x,odd=mod(floor(vI+.5),2.);
 vec3 gold=vec3(1.,.66,.20),ice=vec3(.34,.66,1.),hot=vec3(1.,.34,.16);vec3 c=mix(gold,ice,odd);c=mix(c,hot,smoothstep(.62,1.,uTen)*.8);
 float fl=vL*.045-uDir*uT*3.1+vI*1.9,pulse=pow(.5+.5*sin(fl),6.);
 float core=exp(-s2*70.),glow=exp(-s2*7.)*(1.-s2);
 // gwiazdy na powierzchni włókna: okrągły rdzeń i cztery ostre ramiona
 float per=34.+9.*odd,x=(fract(vL/per-uDir*uT*(.42+.09*vI)+vI*.37)-.5)*per/max(vS.y,.05);float r2=x*x+s2;
 float star=exp(-r2*9.)*1.6+exp(-abs(vS.x)*13.)*exp(-abs(x)*1.7)*.9+exp(-abs(x)*13.)*exp(-abs(vS.x)*3.2)*(1.-s2)*.9;
 float head=exp(-pow((vU-uK)*16.,2.))*step(uK,.985);
 vec3 o=c*(glow*(.20+.55*pulse+.35*uCharge)+core*.55)+vec3(1.,.95,.82)*core*(.30+.75*pulse+.5*head)+mix(vec3(1.,.93,.74),vec3(.8,.92,1.),odd)*star;
 float fade=smoothstep(0.,.015,vU)*(1.-smoothstep(.90,1.,vU));
 gl_FragColor=vec4(o*uAlpha*fade*(1.+head*1.4),1.);}`;
const SH_V=`varying vec3 vP,vN,vV;void main(){vP=position;vec4 m=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-m.xyz);gl_Position=projectionMatrix*viewMatrix*m;}`;
const SH_F=`uniform float uT,uAlpha,uTen,uCharge;uniform vec3 uDirW;varying vec3 vP,vN,vV;${NOISE}
void main(){float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.4),ax=dot(vN,uDirW);
 float n=vn(vP*3.1+vec3(0.,0.,uT*.35)),n2=vn(vP*7.3-uT*.5);
 // linie pola: pasma w poprzek kierunku siły, płyną zgodnie z nią i zagęszczają się na czole
 float b=sin((ax*(9.+4.*uTen)+n*2.6)-uT*(4.+3.*uTen)),ln=smoothstep(.80,.985,b),front=smoothstep(.1,1.,ax);
 vec3 gold=vec3(1.,.62,.18),ice=vec3(.26,.56,1.),hot=vec3(1.,.3,.12);vec3 g=mix(gold,hot,smoothstep(.6,1.,uTen)*.8);
 vec3 c=ice*fr*(.42+.4*n2)+g*ln*(.16+.75*fr+.25*front)+g*front*fr*.8+vec3(1.,.86,.55)*uCharge*(.10+fr*1.1)*(.5+.5*n2);
 float cr=smoothstep(.60,.74,n2)*smoothstep(.35,.0,abs(n-.5));c+=g*cr*.12*(1.+uTen);
 gl_FragColor=vec4(c*uAlpha,1.);}`;
const BB_V=`uniform float uS;varying vec2 v;void main(){v=position.xy;vec4 m=viewMatrix*vec4(modelMatrix[3].xyz,1.);m.xy+=position.xy*uS;gl_Position=projectionMatrix*m;}`;
const PALM_F=`uniform float uT,uAlpha;varying vec2 v;void main(){float r=length(v);if(r>1.)discard;float a=atan(v.y,v.x);
 float ray=pow(.5+.5*cos(a*6.+uT*1.3),18.)*exp(-r*3.4)+pow(.5+.5*cos(a*4.-uT*.8),40.)*exp(-r*2.1);float ring=exp(-pow((r-.52-.03*sin(uT*5.))*24.,2.))*(.45+.55*step(.35,fract(a*1.9099+uT*.6)));
 float core=exp(-r*r*46.);vec3 c=vec3(1.,.95,.85)*core*1.5+vec3(1.,.66,.22)*(ray*.8+exp(-r*5.)*.35)+vec3(.4,.72,1.)*ring*.55;gl_FragColor=vec4(c*uAlpha*(1.-smoothstep(.8,1.,r)),1.);}`;
// uM 0 = cel rzutu, 1 = nadlatująca skała (uP: 0 daleko … 1 kontakt; złoty łuk = okno idealne)
const MARK_F=`uniform float uT,uAlpha,uM,uP;varying vec2 v;void main(){float r=length(v);if(r>1.)discard;float a=atan(v.y,v.x);vec3 c=vec3(0.);
 if(uM<.5){float w=fwidth(r)*1.4;float r1=1.-smoothstep(w,w*2.4,abs(r-.70)),tick=step(.86,cos(a*4.+uT*1.1))*(1.-smoothstep(.0,w*2.,abs(r-.84)-.06)),dot0=exp(-r*r*70.);
  c=vec3(1.,.72,.25)*(r1*.9*step(-.55,cos(a*4.-uT*.9))+tick)+vec3(1.,.95,.8)*dot0+vec3(1.,.5,.15)*exp(-abs(r-.70)*13.)*.25;}
 else{float w=fwidth(r)*1.5,k=mix(.95,.42,clamp(uP,0.,1.));float good=smoothstep(.62,.72,uP);vec3 g=mix(vec3(1.,.34,.12),vec3(1.,.88,.45),good);
  float out1=(1.-smoothstep(w,w*2.6,abs(r-k)))*(1.+good),in1=(1.-smoothstep(w,w*2.,abs(r-.42)))*.55,tri=step(.93,cos(a*3.-1.57))*(1.-smoothstep(0.,w*2.,abs(r-k-.07)-.04));
  c=g*(out1+in1+tri+exp(-abs(r-k)*11.)*.35)*(.8+.2*sin(uT*22.));}
 gl_FragColor=vec4(c*uAlpha,1.);}`;
const PATH_V=`attribute float aU,aS;varying float vU,vS;void main(){vU=aU;vS=aS;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const PATH_F=`uniform float uT,uAlpha,uN,uHit;varying float vU,vS;void main(){float s=abs(vS),x=vU*uN-uT*2.6;
 float f=fract(x-s*.55);float ch=smoothstep(.0,.08,f)*(1.-smoothstep(.34,.42,f))*(1.-smoothstep(.55,1.,s));float rail=exp(-pow((s-.92)*13.,2.))*.35,mid=exp(-s*s*60.)*.22;
 vec3 c=mix(vec3(.45,.74,1.),vec3(1.,.70,.24),smoothstep(.1,.9,vU));if(uHit<.5)c*=.75;
 gl_FragColor=vec4(c*(ch*.85+rail+mid)*uAlpha*smoothstep(0.,.05,vU)*(1.-smoothstep(.86,1.,vU)*(1.-uHit)),1.);}`;
const ORB_F=`uniform float uT,uAlpha;varying vec2 v;void main(){float r=length(v),a=atan(v.y,v.x);float l=exp(-pow((r-.93)*70.,2.));float d=smoothstep(.2,.9,sin(a*24.-uT*2.4));
 gl_FragColor=vec4((vec3(1.,.70,.26)*l*(.25+.75*d)+vec3(.35,.62,1.)*exp(-abs(r-.93)*26.)*.16)*uAlpha*(1.-smoothstep(.97,1.,r)),1.);}`;
const add={transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,side:T.DoubleSide};
export function gravityFx(G){
 const {scene}=G,time={value:0},V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),root=new T.Group();root.name='GravityFx';scene.add(root);
 // wspólna geometria splotów: STRANDS wstęg po SEG odcinków
 const strandGeo=(()=>{const g=new T.BufferGeometry(),n=STRANDS*(SEG+1)*2,u=new Float32Array(n),s=new Float32Array(n),k=new Float32Array(n),ix=[];let j=0;
  for(let i=0;i<STRANDS;i++)for(let a=0;a<=SEG;a++)for(const d of [-1,1]){u[j]=a/SEG;s[j]=d;k[j]=i;if(a<SEG&&d<0)ix.push(j,j+1,j+2,j+1,j+3,j+2);j++}
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aU',new T.BufferAttribute(u,1));g.setAttribute('aS',new T.BufferAttribute(s,1));g.setAttribute('aI',new T.BufferAttribute(k,1));g.setIndex(ix);return g})();
 const shellGeo=new T.IcosahedronGeometry(1,4),quad=new T.PlaneGeometry(2,2);
 const mesh=(geo,mat,order)=>{const m=new T.Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=order;m.visible=false;root.add(m);return m};
 const mkGrip=()=>{
  const u={uA:{value:V()},uB:{value:V()},uC:{value:V()},uR:{value:10},uT:time,uK:{value:0},uTen:{value:0},uMode:{value:0},uW:{value:.5},uRear:{value:0},uAlpha:{value:0},uDir:{value:1},uCharge:{value:0}};
  const s={uT:time,uAlpha:{value:0},uTen:u.uTen,uCharge:u.uCharge,uDirW:{value:V(0,0,1)}},p={uT:time,uAlpha:{value:0},uS:{value:3}};
  const strands=mesh(strandGeo,new T.ShaderMaterial({uniforms:u,vertexShader:STR_V,fragmentShader:STR_F,...add}),7),shell=mesh(shellGeo,new T.ShaderMaterial({uniforms:s,vertexShader:SH_V,fragmentShader:SH_F,...add,side:T.FrontSide}),6),
   palm=mesh(quad,new T.ShaderMaterial({uniforms:p,vertexShader:BB_V,fragmentShader:PALM_F,...add,depthTest:false}),8);
  strands.name='GravStrands';shell.name='GravShell';palm.name='GravPalm';return {u,s,p,strands,shell,palm}};
 const grips=[mkGrip(),mkGrip()];
 const mkMark=m=>{const u={uT:time,uAlpha:{value:0},uM:{value:m},uP:{value:0},uS:{value:10}},o=mesh(quad,new T.ShaderMaterial({uniforms:u,vertexShader:BB_V,fragmentShader:MARK_F,...add,depthTest:false}),9);o.name='GravMark';return {o,u}};
 const mark=mkMark(0),warn=[mkMark(1),mkMark(1),mkMark(1)];
 const pathGeo=new T.BufferGeometry(),pp=new Float32Array(PATH*6),pathPts=Array.from({length:PATH},()=>V());{const u=new Float32Array(PATH*2),s=new Float32Array(PATH*2),ix=[];for(let i=0;i<PATH;i++){u[i*2]=u[i*2+1]=i/(PATH-1);s[i*2]=-1;s[i*2+1]=1;if(i<PATH-1)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
  pathGeo.setAttribute('position',new T.BufferAttribute(pp,3).setUsage(T.DynamicDrawUsage));pathGeo.setAttribute('aU',new T.BufferAttribute(u,1));pathGeo.setAttribute('aS',new T.BufferAttribute(s,1));pathGeo.setIndex(ix)}
 const pu={uT:time,uAlpha:{value:0},uN:{value:12},uHit:{value:0}},path=mesh(pathGeo,new T.ShaderMaterial({uniforms:pu,vertexShader:PATH_V,fragmentShader:PATH_F,...add}),7);path.name='GravPath';
 const ou={uT:time,uAlpha:{value:0}},orbit=mesh(quad,new T.ShaderMaterial({uniforms:ou,vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:ORB_F,...add}),6);orbit.name='GravOrbit';
 const t=V(),sd=V();
 /* splot i powłoka jednego chwytu; k = wysunięcie 0..1, alpha = jasność */
 function grip(i,{A,B,C,R,k,ten=0,mode=0,dir=1,force=null,alpha=1,charge=0,shell=1,width=.62,hand=1,rear=0}){
  const g=grips[i],u=g.u;u.uA.value.copy(A);u.uB.value.copy(B);u.uC.value.copy(C);u.uR.value=R;u.uK.value=k;u.uTen.value=ten;u.uMode.value=mode;u.uDir.value=dir;u.uAlpha.value=alpha;u.uCharge.value=charge;u.uW.value=width;u.uRear.value=rear;
  g.strands.visible=alpha>.01&&k>.005;
  g.shell.visible=shell*alpha>.01;if(g.shell.visible){g.shell.position.copy(B);g.shell.scale.setScalar(R*1.16);g.s.uAlpha.value=shell*alpha;if(force)g.s.uDirW.value.copy(force)}
  g.palm.visible=hand*alpha>.01;if(g.palm.visible){g.palm.position.copy(A);g.p.uAlpha.value=alpha*hand;g.p.uS.value=3.1+1.1*ten+1.6*charge}}
 function hide(i){const g=grips[i];g.strands.visible=g.shell.visible=g.palm.visible=false}
 /* przewidywany tor: n punktów w pathPts, koniec = pierścień uderzenia o promieniu r */
 function setPath(n,alpha,hit,end,r,cam){
  const on=n>1&&alpha>.01;path.visible=on;mark.o.visible=on;if(!on)return;let L=0;
  for(let i=0;i<PATH;i++){const j=Math.min(i,n-1),a=pathPts[j];t.subVectors(pathPts[Math.min(j+1,n-1)],pathPts[Math.max(0,j-1)]);if(i<n-1)L+=a.distanceTo(pathPts[i+1]);
   sd.subVectors(cam,a);const d=sd.length();sd.cross(t);const l=sd.length();if(l>1e-4)sd.multiplyScalar(Math.max(1.5,d*.0085)/l);else sd.set(0,0,0);
   pp[i*6]=a.x-sd.x;pp[i*6+1]=a.y-sd.y;pp[i*6+2]=a.z-sd.z;pp[i*6+3]=a.x+sd.x;pp[i*6+4]=a.y+sd.y;pp[i*6+5]=a.z+sd.z}
  pathGeo.attributes.position.needsUpdate=true;pu.uAlpha.value=alpha;pu.uHit.value=hit?1:0;pu.uN.value=Math.max(4,L/26);
  mark.o.position.copy(end);mark.u.uS.value=Math.max(r*1.25,cam.distanceTo(end)*.026);mark.u.uAlpha.value=alpha*(hit?1:.5)}
 function warnAt(i,p,r,k,alpha,cam){const w=warn[i];if(!w)return;w.o.visible=alpha>.01;if(!w.o.visible)return;w.o.position.copy(p);w.u.uP.value=k;w.u.uS.value=Math.max(r*2.1,p.distanceTo(cam)*.05);w.u.uAlpha.value=alpha}
 function setOrbit(p,q,r,alpha){orbit.visible=alpha>.01;if(!orbit.visible)return;orbit.position.copy(p);orbit.quaternion.copy(q);orbit.scale.setScalar(r/.93);ou.uAlpha.value=alpha}
 return {grip,hide,setPath,setOrbit,warnAt,pathPts,grips,root,mark,warn,orbit,path,tick(dt){time.value+=dt},meshes:()=>root.children.length}
}
