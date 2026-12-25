import * as T from 'three';
import {V,surfaces,named,sprite,NOISE,getter} from '../sanctuary-kit.js';
/* Sanktuarium Deneba, „Cicha Przystań”: wiklina, mech, pióra; wstęga Drogi Mlecznej płynie pod mostem i między wyspami, puch opada bez wiatru.
   Kto stanie bez ruchu, ten usłyszy rzekę: jaśnieje i śpiewa głośniej. Po sekrecie w misie leży ziarno, a nad gniazdem krąży klucz ptaków ze światła. Części wspólne: sanctuary-view.js. */
const {smoothstep:sm}=T.MathUtils,RAD=Math.PI/180;
/* Łabędź: Deneb (0), Sadr (1), Albireo (2), skrzydła; x rośnie na wschód, jak na niebie */
const CYG={y:40,first:[0],s:[[4.6,45.3,.60,'#eaf0ff'],[.8,40.3,.55,'#fff2da'],[-9.2,28,.46,'#ffc98a'],[5.4,34,.50,'#ffdcb0'],[-6.3,45.1,.46,'#dfe9ff'],[10.3,30.2,.40,'#ffe6c0'],[-11.7,53.4,.36,'#ffdfb4'],[-4.2,35.1,.34,'#ffe2ba']],l:[[0,1],[1,7],[7,2],[1,3],[3,5],[1,4],[4,6]]};

function materials(dir,lm){
 const {std,nm,map}=surfaces(dir,lm,[.86,.84,1.16],[1.16,1.03,.90]);
 return named({
  wicker:std('wicker',{map:map('tex_wicker.webp',true),...nm('tex_wicker_n.webp',.9),color:0xffffff,roughness:.86,metalness:0,envMapIntensity:.5}),
  moss:std('moss',{map:map('tex_moss.webp',true),...nm('tex_moss_n.webp',.9),roughness:.96,metalness:0,envMapIntensity:.4}),
  // chorągiewka przepuszcza światło: łagodny blask od spodu, mocniejszy na brzegu sylwetki
  feather:std('feather',{map:map('tex_feather.webp',true),...nm('tex_feather_n.webp',.6),color:0xf4eef0,roughness:.62,metalness:0,envMapIntensity:.6,glsl:'{float nv=abs(dot(normalize(vViewPosition),normal));totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.10,.10,.20),vec3(.30,.22,.17),smoothstep(.2,1.,nv))*.55+vec3(.42,.44,.80)*pow(1.-nv,3.)*.22;}'}),
  stone:std('stone',{map:map('tex_stone.webp',true),...nm('tex_stone_n.webp',.9),roughness:.92,metalness:0,envMapIntensity:.5}),
  sand:std('sand',{...nm('tex_sand_n.webp',.7),color:0xa8957f,roughness:.97,metalness:0,envMapIntensity:.4}),
  leaf:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9,metalness:0,envMapIntensity:.45,emissive:0x101a16,emissiveIntensity:.5}),
  lamp:new T.MeshBasicMaterial({color:new T.Color(1.35,1.05,.62)}),
  glow:new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(1.05,.82,.48)})})}

export function cygnusView({G,F,s,root,time}){
 const {D}=s,{S,H}=G,Q=D.secret,add=(o,p=root)=>{o.frustumCulled=false;o.userData.cull=false;p.add(o);return o},q=V(),last=V(),m4=new T.Matrix4(),mw=new T.Matrix4(),eu=new T.Euler();
 const bowl=V(Q.x,-6.4,Q.z),tips=D.quills.map(p=>{const a=p.lean*RAD,c=Math.cos(p.yaw*RAD),n=Math.sin(p.yaw*RAD);return V(p.x+Math.sin(a)*c*p.L,p.y+Math.cos(a)*p.L,p.z-Math.sin(a)*n*p.L)});

 /* ————— rzeka: wstęga Drogi Mlecznej od horyzontu do horyzontu, gniazdo i łacha stoją w jej nurcie ————— */
 const rivU={t:time,still:{value:0},f:{value:0}},river=(()=>{const K=90,M=10,L=1500,pos=[],uv=[],id=[];
  for(let i=0;i<=K;i++){const u=i/K*2-1,x=L*u,cz=112+90*Math.sin(x*.0034+.4)+.00018*x*x,w=D.river.w*(1+.45*u*u),y=D.river.y+26*Math.sin(x*.0021)*u*u-70*u*u*u*u;for(let j=0;j<=M;j++){const v=j/M*2-1;pos.push(x,y+5*v*v*Math.abs(u),cz+v*w);uv.push(x/200,v)}}
  for(let i=0;i<K;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j;id.push(a,a+1,a+M+1,a+1,a+M+2,a+M+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(id);
  const o=add(new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:rivU,vertexShader:'varying vec2 v;varying vec3 p;void main(){v=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:NOISE+`uniform float t,still,f;varying vec2 v;varying vec3 p;
 float star(vec2 q,float d){vec2 c=floor(q),r=fract(q);float h=h1(c);vec2 o=vec2(h1(c+7.3),h1(c+3.1))*.7+.15;return step(d,h)*smoothstep(.16,.0,distance(r,o))*(.45+.55*sin(t*(1.+3.*h)+h*60.));}
 void main(){vec2 w=vec2(p.x-t*9.,p.z);float a=n2(w*.012+n2(p.xz*.006)*2.),b=n2(vec2(w.x*.030-t*.12,w.y*.055)+a*2.4),c=n2(vec2(w.x*.09,w.y*.15)+b*3.),e=1.-abs(v.y);
  float edge=smoothstep(0.,.42,e+.30*(b-.5)),ends=1.-smoothstep(5.2,7.4,abs(v.x));
  float ds=min(abs(length(p.xz)-84.),abs(distance(p.xz,vec2(${D.pad.x.toFixed(1)},${D.pad.z.toFixed(1)}))-50.)),sh=exp(-ds*.13)*smoothstep(.35,.75,n2(vec2(p.x*.16-t*.7,p.z*.16+t*.3)));
  float lane=smoothstep(.45,.85,b)*smoothstep(.2,.9,e),dust=smoothstep(.50,.85,a)*.5;
  vec3 col=mix(vec3(.07,.09,.26),mix(vec3(.24,.32,.74),vec3(.46,.28,.66),smoothstep(.35,.7,a)),b*edge);col=mix(col,vec3(.92,.80,.78),lane*.38);col*=1.-dust*(1.-lane);col+=vec3(.95,.92,1.)*(smoothstep(.60,.80,c)*.16+sh*.55);
  float wave=exp(-pow(fract(p.x*.0022-t*.16)-.5,2.)*60.);col+=vec3(.55,.62,1.)*wave*(.08+.42*still)*edge;
  float s=star(w*.085,.62)+star(w*.19+4.,.72)*.7+star(w*.042+9.,.80)*1.5;col+=vec3(1.,.95,.86)*s*(.9+.9*still+f);col*=.62+.34*still+.34*f;
  gl_FragColor=vec4(col,edge*ends*(.50+.30*b)*(1.-.45*dust)+s*.5*ends*edge);}`})));o.name='sanct_rzeka';o.renderOrder=-1;
  // głębia środka nurtu: kontur komiksowy planet za rzeką nie rysuje się na wodzie
  const z=new T.Mesh(g,new T.ShaderMaterial({colorWrite:false,side:T.DoubleSide,transparent:true,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){if(abs(v.y)>.80||abs(v.x)>6.2)discard;gl_FragColor=vec4(0.);}'}));z.frustumCulled=false;z.renderOrder=-.5;o.add(z);return o})();

 /* ————— puch: małe pióra opadają kołysząc się; gdy bohater stoi, zawisają ————— */
 const PN=26,plume=(()=>{const g=new T.PlaneGeometry(1.1,4.2,2,6),a=g.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i)/2.1;a.setX(i,x*Math.max(.06,Math.sqrt(Math.max(0,1-y*y*(y>0?1:.8)))));a.setZ(i,.5*y*y-.25*Math.abs(x))}
  g.computeVertexNormals();const o=add(new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0xcfc9d6,side:T.DoubleSide,roughness:.8,emissive:0x5a5880,emissiveIntensity:.35}),PN));o.name='sanct_puch';return o})();
 const pl=Array.from({length:PN},(_,i)=>({x:Math.sin(i*2.4)*(24+(i*31)%150),z:30+Math.cos(i*2.4)*(24+(i*47)%150),y:(i*29)%118,k:i*1.7}));

 /* ————— klucz ptaków ze światła: dwa V krążące nad gniazdem ————— */
 const BN=22,fl={k:0,a:2.4};let body,wl,wr,grain,glB;const birds=Array.from({length:BN},(_,i)=>{const g=i<13?0:1,j=g?i-13:i,r=Math.ceil(j/2);return {g,back:r*9.5,side:(j%2?1:-1)*r*8.5,ph:i*.7}});
 function build(src,mech){
  const get=getter(src);grain=get('grain',mech);grain.position.copy(bowl);grain.position.y-=.6;grain.visible=false;glB=sprite(0xffd9a0,20,.0);glB.position.copy(bowl).y+=2;mech.add(glB);
  // siatka węzła ze skalą kwantyzacji zapieczoną w kopii geometrii
  const inst=(n,sx=1)=>{const o=src[n];o.updateMatrixWorld(true);let g0;o.traverse(x=>{if(x.isMesh)g0??=x});const a=g0.geometry,g=new T.BufferGeometry(),p=a.attributes.position,P=new Float32Array(p.count*3),v=V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(g0.matrixWorld);P.set([v.x*sx,v.y,v.z],i*3)}g.setAttribute('position',new T.BufferAttribute(P,3));g.setIndex(a.index.clone());const m=add(new T.InstancedMesh(g,birdM,BN),mech);m.name='sanct_klucz';m.visible=false;return m};
  const birdM=new T.MeshBasicMaterial({color:new T.Color(1.25,1.22,1.5),side:T.DoubleSide});birdM.name='sanct_ptak';body=inst('bird');wr=inst('pinion');wl=inst('pinion',-1)}

 const halos=tips.map((p,i)=>{const h=sprite(i%2?0xffe2b8:0xc8d4ff,30,.1);h.position.copy(p);root.add(h);return h}),lamps=D.reeds.map(([x,z,y])=>{const h=sprite(0xffc070,17,.35);h.position.set(x,y+13.6,z);root.add(h);return h});
 let still=0;
 return {
  surfaces:materials,build,river:rivU,get still(){return still},
  sky:{figure:CYG,scale:27,pos:[0,470,-860]},beams:[[bowl,V(0,150,-96)]],beamCol:[1,.88,.66],
  sound:{noise:[[340,.6,.030],[1500,.7,.007]],drone:[[146.8,.020],[220,.014],[220.6,.013]],every:[3.2,4.5],notes:[587.3,659.3,880,987.8,1174.7],bell:[[1,.026],[2,.006],[2.99,.003]]},
  hush:()=>.30+.70*still,
  motes:{n:420,box:[480,130,520],at:[0,-34,90],col:[1,.92,.78],wind:1.5},
  guardian(m){m.traverse(o=>{if(o.isMesh&&o.material?.color){o.material.color.setRGB(.80,.78,.78);o.material.emissiveIntensity=.16}})},
  show(d){river.visible=d<14000;plume.visible=d<1500;for(const h of halos)h.visible=d<9000;for(const h of lamps)h.visible=d<2600},
  tick(dt,{on,lit,pulse,ev},d){
   // cisza: bohater stoi na posadzce bez ruchu
   const mv=H.pos.distanceTo(last)/Math.max(dt,1e-3);last.copy(H.pos);const calm=F.landed===s.W&&mv<.6;still+=((calm?1:0)-still)*(1-Math.exp(-dt*(calm?.55:2.2)));rivU.still.value=still;rivU.f.value=.25*lit+.6*pulse;
   if(plume.visible){for(let i=0;i<PN;i++){const p=pl[i];p.y-=dt*(2.6-1.9*still);if(p.y<-26)p.y+=118;const a=S.t*.7+p.k;eu.set(1.2+.5*Math.sin(a),p.k+.4*Math.sin(a*.6),.6*Math.cos(a));m4.makeRotationFromEuler(eu);m4.setPosition(p.x+7*Math.sin(a),p.y+1.2*Math.cos(a*2),p.z+5*Math.cos(a*.8));plume.setMatrixAt(i,m4)}plume.instanceMatrix.needsUpdate=true}
   halos.forEach((h,i)=>{const n=Math.abs(i%7),w=lit&&(ev>20||ev-1.5>n*.25)?1:0;h.material.opacity+=(.10+.05*Math.sin(S.t*.9+i)+.26*w+.3*pulse*w-h.material.opacity)*(1-Math.exp(-dt*3));h.scale.setScalar(30+12*w)});
   for(const [i,h] of lamps.entries())h.material.opacity=.30+.06*Math.sin(S.t*1.3+i*2)+.10*still;
   grain.visible=on>.05;grain.scale.setScalar(Math.max(.05,on));glB.material.opacity=.42*on+.4*pulse;
   const vis=lit>0;body.visible=wl.visible=wr.visible=vis;if(!vis)return;
   fl.a-=dt*.115;const far=ev<20?1-sm(ev,1.4,6.5):0;
   for(let i=0;i<BN;i++){const b=birds[i],R=(b.g?250:176)+far*900,A=fl.a+b.g*2.6+b.back/R,rr=R+b.side,y=(b.g?168:128)+far*240+3*Math.sin(S.t*.8+b.ph),up=Math.sin(S.t*3.4+b.ph),fp=.18+.62*up;
    // lot po okręgu w stronę malejącego kąta; przechył do środka
    eu.set(0,A-Math.PI/2,-.18,'YXZ');m4.makeRotationFromEuler(eu);m4.setPosition(Math.sin(A)*rr,y-.5*up,Math.cos(A)*rr);body.setMatrixAt(i,m4);mw.makeRotationZ(fp);wr.setMatrixAt(i,mw.premultiply(m4));mw.makeRotationZ(-fp);wl.setMatrixAt(i,mw.premultiply(m4))}
   body.instanceMatrix.needsUpdate=wl.instanceMatrix.needsUpdate=wr.instanceMatrix.needsUpdate=true}}}
cygnusView.beacon={col:0xdfe6ff,at:[0,110,-60]};
