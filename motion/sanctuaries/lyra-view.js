import * as T from 'three';
import {V,surfaces,named,sprite,getter,nodeGeo} from '../sanctuary-kit.js';
/* Sanktuarium Wegi, „Lutnia”: cała wyspa jest instrumentem. Progi gryfu grają pod stopami, struny drżą, gdy bohater je mija, a przelot przez lirę szarpie jej struny.
   Pięciolinia nad wyspą ma tylko pierwszą zwrotkę; po sekrecie (kartka na pulpicie) dopisuje się reszta, a lira gra ją sama. Części wspólne: sanctuary-view.js. */
const {smoothstep:sm}=T.MathUtils;
/* Lutnia: Wega (0), Zeta, Sheliak, Sulafat, Delta, Epsilon; x rośnie na wschód, jak na niebie */
const LYR={y:36,first:[0],s:[[-2.2,38.8,.60,'#dfe9ff'],[-.65,37.6,.36,'#eef3ff'],[.42,33.4,.42,'#d6e4ff'],[2.2,32.7,.42,'#cfe0ff'],[1.3,36.9,.36,'#ffc9a0'],[-.7,39.7,.32,'#eef3ff']],l:[[0,1],[1,2],[2,3],[3,4],[4,1],[0,5],[5,1]]};
// pentatonika D: struny lutni, struny liry, melodia drugiej zwrotki [struna liry, długość w ósemkach]
const LUTE=[146.8,196,220,293.7,370,440],HARP=[293.7,329.6,370,440,493.9,587.3,659.3],SONG=[[3,2],[5,1],[4,1],[3,2],[2,2],[0,1],[1,1],[2,1],[3,1],[4,4],[5,2],[6,1],[5,1],[4,2],[3,2],[2,1],[3,1],[1,2],[0,4]];

function materials(dir,lm){
 const {std,nm,map}=surfaces(dir,lm,[.80,.80,1.30],[1.18,1.05,.92]);
 return named({
  wood:std('wood',{map:map('tex_wood.webp',true),...nm('tex_wood_n.webp',.6),roughness:.58,metalness:0,envMapIntensity:.7}),
  // lakier: połysk jak na pudle instrumentu
  lacquer:std('lacquer',{map:map('tex_lacquer.webp',true),...nm('tex_lacquer_n.webp',.4),roughness:.24,metalness:.05,envMapIntensity:1.1}),
  rose:std('rose',{map:map('tex_rose.webp',true),...nm('tex_rose_n.webp',1),roughness:.5,metalness:0,envMapIntensity:.7}),
  ivory:std('ivory',{map:map('tex_ivory.webp',true),roughness:.38,metalness:0,envMapIntensity:.7}),
  metal:std('metal',{map:map('tex_metal.webp',true),...nm('tex_metal_n.webp',.5),roughness:.30,metalness:.8,envMapIntensity:1.35,emissive:0x3a2008,emissiveIntensity:.5}),
  cloth:std('cloth',{...nm('tex_lacquer_n.webp',.3),roughness:.9,metalness:0,envMapIntensity:.5,glsl:'totalEmissiveRadiance+=diffuseColor.rgb*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.)*.5;'}),
  lamp:new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(1.4,1.1,.8)}),
  glow:new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(1.2,.85,.4)})})}

export function lyraView({G,F,s,root,time}){
 const {D}=s,{S,H}=G,Q=D.secret,L=D.lyre,add=(o,p=root)=>{o.frustumCulled=false;o.userData.cull=false;p.add(o);return o},q=V(),m4=new T.Matrix4(),eu=new T.Euler(),qt=new T.Quaternion(),c=new T.Color(),FL=Object.fromEntries(D.floors.map(f=>[f.id,f]));

 /* ————— dźwięk szarpniętej struny ————— */
 let quiet=0;
 function pluck(f,k){const a=G.AU;if(!a?.ctx||!a.on||globalThis.__PAUSE||k<.02)return;const x=a.ctx,n=x.currentTime,out=x.createGain(),lp=x.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(f*7,n);lp.frequency.exponentialRampToValueAtTime(f*1.6,n+.7);out.gain.setValueAtTime(0,n);out.gain.linearRampToValueAtTime(.11*k,n+.004);out.gain.exponentialRampToValueAtTime(.0001,n+1.9);lp.connect(out).connect(a.amb||a.fx||a.m);
  for(const [m,t,g] of [[1,'triangle',1],[2.003,'sawtooth',.16]]){const o=x.createOscillator(),v=x.createGain();o.type=t;o.frequency.value=f*m;v.gain.value=g;o.connect(v).connect(lp);o.start(n);o.stop(n+2);if(m===1)o.onended=()=>out.disconnect()}}

 /* ————— struny lutni: od kołków przez gryf do rozety; amplituda i miejsce szarpnięcia na strunę ————— */
 const U={t:time,A:{value:LUTE.map(()=>0)},B:{value:HARP.map(()=>0)},on:{value:0}},SX=[-9.5,-5.7,-1.9,1.9,5.7,9.5];
 const lute=(()=>{const f=FL.neck,z0=f.a[1],z1=f.b[1],pos=[],at=[],id=[];SX.forEach((x,i)=>{const e=i<3?-1:1,pg=D.pegs.filter(p=>p[0]*e>0)[i<3?i:5-i],P=[[pg[0]-e*7,f.y0+.5,pg[1]],[x,f.y0+.55,z0+5]];
   for(let k=0;k<=36;k++){const z=z0-(z0-z1)*k/36,t=k/36;P.push([x*(1-.12*t),f.y0+(f.y1-f.y0)*(t+1/f.n)+.32,z])}P.push([x*.86,.42,100],[x*.84,.42,Math.sqrt(D.rose**2-x*x)+2]);
   P.forEach((p,k)=>{const n=P[Math.min(k+1,P.length-1)],o=P[Math.max(0,k-1)],dx=n[0]-o[0],dz=n[2]-o[2],l=Math.hypot(dx,dz)||1,w=.20+.035*(5-i);for(const h of [-1,1]){pos.push(p[0]-dz/l*w*h,p[1],p[2]+dx/l*w*h);at.push(i,k<2?0:(k-1)/(P.length-2),h)}if(k){const b=pos.length/3-4;id.push(b,b+1,b+2,b+1,b+3,b+2)}})});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('a',new T.Float32BufferAttribute(at,3));g.setIndex(id);
  const o=add(new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:U,vertexShader:'attribute vec3 a;uniform float A[6],t;varying float k,h,u;void main(){int i=int(a.x+.5);k=A[i];h=a.z;u=a.y;vec3 p=position;p.x+=k*.55*sin(a.y*3.1416)*sin(t*(46.+a.x*5.))+a.z*k*.10;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
   fragmentShader:'uniform float on,t;varying float k,h,u;void main(){float e=1.-h*h;vec3 c=mix(vec3(.30,.22,.13),vec3(.95,.74,.42),e*.8);c+=vec3(1.1,.80,.42)*(k*1.2+.22*on*(.6+.4*sin(u*30.-t*3.)));gl_FragColor=vec4(c,1.);}'})));o.name='sanct_struny';return o})();
 /* struny liry: wstęgi na krzyż, drżą w połowie długości */
 const harp=(()=>{const pos=[],at=[],id=[],K=14;L.strings.forEach((x,i)=>{const y0=15,y1=L.bar-2;for(const w of [0,1])for(let k=0;k<=K;k++){for(const h of [-1,1]){pos.push(x*(.82+.18*k/K)+(w?0:h*.26),y0+(y1-y0)*k/K,L.z+6*(1-k/K)+(w?h*.26:0));at.push(i,k/K,h)}if(k){const b=pos.length/3-4;id.push(b,b+1,b+2,b+1,b+3,b+2)}}});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('a',new T.Float32BufferAttribute(at,3));g.setIndex(id);
  const o=add(new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader:'attribute vec3 a;uniform float B[7],t;varying float k,h,v;void main(){int i=int(a.x+.5);k=B[i];h=a.z;v=a.y;vec3 p=position;p.x+=k*1.5*sin(a.y*3.1416)*sin(t*(38.+a.x*4.));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
   fragmentShader:'uniform float on,t;varying float k,h,v;void main(){vec3 c=mix(vec3(.55,.46,.36),vec3(1.05,.92,.68),1.-h*h);c+=vec3(.75,.62,1.25)*(k*1.4+on*.35*(.7+.3*sin(v*14.-t*2.5)));gl_FragColor=vec4(c,1.);}'})));o.name='sanct_lira';return o})();

 /* ————— pięciolinia: wstęga pięciu linii od poprzeczki liry wokół wyspy; zapisana tylko do `end` ————— */
 const path=u=>{const a=Math.PI*(1+u*3.1),r=38+122*sm(u,0,.30)+30*u;return V(Math.sin(a)*r,L.bar+18-44*sm(u,0,.45)+70*sm(u,.4,1)+6*Math.sin(u*19),Math.cos(a)*r*1.12+34*u-(1-sm(u,0,.2))*24)},SU={t:time,k:{value:0},f:{value:0}},W=7.5;
 const staff=(()=>{const N=150,pos=[],uv=[],id=[];for(let i=0;i<=N;i++){const p=path(i/N);for(const h of [-1,1]){pos.push(p.x,p.y+h*W,p.z);uv.push(i/N,h)}if(i){const b=i*2;id.push(b-2,b-1,b,b-1,b+1,b)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(id);
  const o=add(new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:SU,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform float t,k,f;varying vec2 v;void main(){float y=(v.y*.5+.5)*5.,l=abs(fract(y)-.5),w=fwidth(y),li=1.-smoothstep(.035,.035+w*1.2,l);li*=min(1.,.09/max(w,.001)+.35);float bar=1.-smoothstep(.0,.0012+fwidth(v.x),abs(fract(v.x*18.)/18.-.0277));bar*=step(abs(v.y),.81);float end=mix(.30,1.,k),in_=smoothstep(0.,.05,v.x)*(1.-smoothstep(end-.05,end,v.x))*(1.-smoothstep(.86,1.,v.x));vec3 c=mix(vec3(.62,.52,1.05),vec3(1.1,.86,.5),.5+.5*sin(v.x*9.-t*.5));float a=max(li,bar*.6)*in_*(.34+.22*k+.5*f)+.9*exp(-abs(v.x-end)*160.)*step(.001,k)*step(k,.999)*(1.-v.y*v.y);gl_FragColor=vec4(c,a);}'})));o.name='sanct_pieciolinia';return o})();
 const NN=34,notes=Array.from({length:NN},(_,i)=>({u:i/NN,l:((i*5)%9)/8*1.5-.75,k:i}));let inst=null,sheet;

 const lamps=D.notes.map(([x,z,y])=>{const h=sprite(0xffc27a,30,.26);h.position.set(x,y+4.6,z);root.add(h);return h}),lv=lamps.map(()=>0),glS=sprite(0xd8c0ff,20,.3),glR=sprite(0xa880ff,150,.08);glS.position.set(Q.x,10.5,Q.z);glR.position.set(0,8,0);root.add(glS,glR);
 function build(src,mech){const nmat=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide});nmat.name='sanct_nuta';inst=add(new T.InstancedMesh(nodeGeo(src,'note'),nmat,NN),mech);inst.name='sanct_nuty';inst.setColorAt(0,c.set(0));const p=new T.Group();p.position.set(Q.x,8.4,Q.z);p.rotation.x=-32*Math.PI/180;mech.add(p);sheet=getter(src)('sheet',p);sheet.position.y=.32}

 let fret=-1,cell=-1,side=0,song=-1,wait=1.5,beat=0;const hit={lute:0,harp:0};
 const strum=(i,f,k)=>{U.A.value[i]=1;hit.lute++;lv[i]=1;pluck(f,k)},ring=(i,k)=>{U.B.value[i]=1;hit.harp++;lv[i%6]=Math.max(lv[i%6],.8);pluck(HARP[i],k)};
 return {
  surfaces:materials,build,hit,strings:U,staff:SU,
  sky:{figure:LYR,scale:62,pos:[0,520,-880]},beams:[[V(Q.x,9,Q.z),V(0,L.bar,L.z)]],beamCol:[.80,.66,1],
  sound:{noise:[[300,.7,.016],[1800,1.1,.003]],drone:[[73.4,.016],[110,.016],[146.8,.012]],every:[3.6,5],notes:[587.3,740,880,1174.7],bell:[[1,.010],[2,.004],[3,.002]]},
  motes:{n:380,box:[460,150,560],at:[0,-10,100],col:[.86,.76,1],wind:0},
  guardian(m){m.traverse(o=>{if(o.isMesh&&o.material?.color){o.material.color.setRGB(.92,.90,.95);o.material.emissiveIntensity=.22}})},
  show(d){staff.visible=d<9000;lute.visible=harp.visible=d<3000;for(const h of lamps)h.visible=d<7000;glR.visible=d<5000},
  tick(dt,{on,lit,pulse,ev,want},d){
   const A=U.A.value,B=U.B.value,e=Math.exp(-dt*2.1);for(let i=0;i<A.length;i++)A[i]*=e;for(let i=0;i<B.length;i++)B[i]*=Math.exp(-dt*1.5);for(let i=0;i<lv.length;i++)lv[i]*=Math.exp(-dt*2.6);quiet-=dt;
   // progi: nowy stopień gryfu = nuta; na płycie struna, którą bohater przekracza; w locie struny liry
   if(d<900){const p=s.local(H.pos,q),f=FL.neck,land=F.landed===s.W,n=land&&Math.abs(p.x)<f.w&&p.z<f.a[1]&&p.z>f.b[1]?Math.floor((f.a[1]-p.z)/(f.a[1]-f.b[1])*f.n):-1,near=SX.reduce((b,x,i)=>Math.abs(x-p.x)<Math.abs(SX[b]-p.x)?i:b,0);
    if(n>=0&&n!==fret&&quiet<=0){strum(near,LUTE[near]*2**([0,2,4,7,9,12,14][n%7]/12),.8);quiet=.09}fret=n;
    const k=land&&n<0&&p.z>D.rose&&p.z<100&&Math.abs(p.x)<9?SX.findIndex(x=>x*.86>p.x):-1;if(k>=0&&cell>=0&&k!==cell&&quiet<=0){const i=Math.min(k,cell);strum(i,LUTE[i],.7);quiet=.12}cell=k;
    const w=Math.sign(p.z-L.z)||1;if(side&&w!==side&&Math.abs(p.x)<24&&p.y>18&&p.y<L.bar)L.strings.forEach((x,i)=>{if(Math.abs(x-p.x)<8)ring(i,.55)});side=w}else{side=0;fret=cell=-1}
   // zwrotka: lira gra sama zaraz po sekrecie, potem co kilkanaście sekund
   if(want){if(song<0){wait-=dt;if(wait<=0){song=0;beat=0}}else{beat-=dt;if(beat<=0){const [i,l]=SONG[song];ring(i,.62*(1-sm(d,200,900)));beat+=l*.24;if(++song>=SONG.length){song=-1;wait=14}}}}else{song=-1;wait=1.6}
   U.on.value=lit;SU.k.value=want?ev>20?1:sm(ev,1.2,7):0;SU.f.value=pulse;
   const end=.30+.70*SU.k.value;if(inst&&staff.visible){for(let i=0;i<NN;i++){const n=notes[i];n.u=(n.u+dt*.008)%1;const lim=want?1:.30,u=want?n.u:n.u*lim,p=path(u),a=path(Math.min(1,u+.004)),o=sm(u,.01,.05)*(1-sm(u,Math.min(.86,end-.06),Math.min(.95,end)))*(want||i%3===0?1:0);eu.set(0,Math.atan2(a.x-p.x,a.z-p.z)-Math.PI/2,0);p.y+=n.l*W+.8*Math.sin(S.t*1.4+n.k);m4.compose(p,qt.setFromEuler(eu),V(1,1,1).multiplyScalar(Math.max(.001,1.9*o)));inst.setMatrixAt(i,m4);inst.setColorAt(i,c.setRGB(1.25,.95+.1*(i%2),.62+.5*(i%3===0)).multiplyScalar(.8+.2*Math.sin(S.t*2+n.k)+.4*pulse))}inst.instanceMatrix.needsUpdate=true;inst.instanceColor.needsUpdate=true}
   lamps.forEach((h,i)=>{h.material.opacity=.22+.04*Math.sin(S.t*1.3+i*2)+.5*lv[i]+.10*lit;h.scale.setScalar(26+16*lv[i]+6*pulse)});
   glS.material.opacity=.22+.08*Math.sin(S.t*2.1)+.35*on+.3*pulse;glR.material.opacity=.05+.10*lit+.10*Math.max(...B)+.12*pulse}}}
lyraView.beacon={col:0xc8b4ff,at:[0,95,-60]};
