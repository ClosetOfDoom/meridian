import * as T from 'three';
import {V,surfaces,named,sprite,getter} from '../sanctuary-kit.js';
/* Sanktuarium Arktura, „Rozstaje”: jarmark o zachodzie na brukowanym rozdrożu; brama z olbrzymiej podkowy, girlandy, stragany, urwany trakt.
   Po sekrecie ślady kopyt wracają na szlak: biegną z nieba przez wyspę owsa i plac aż do lądowiska, a co chwilę galopuje po nich niewidzialny koń. Części wspólne: sanctuary-view.js. */
const {smoothstep:sm}=T.MathUtils,RAD=Math.PI/180;
/* Wolarz: Arktur (0), Izar (1), korona latawca; x rośnie na wschód, jak na niebie */
const BOO={y:29,first:[0],s:[[-3.1,19.2,.60,'#ffb066'],[3.2,27,.44,'#ffe0b0'],[9.9,33.3,.38,'#fff0d0'],[6.9,40.4,.38,'#ffe6b8'],[.4,38.3,.40,'#eef3ff'],[.4,30.4,.34,'#ffd29a'],[-7.8,18.4,.40,'#fff0d6']],l:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[0,6]]};

function materials(dir,lm){
 const {std,nm,map}=surfaces(dir,lm,[.74,.84,1.16],[1.34,1.06,.78]);
 return named({
  cobble:std('cobble',{map:map('tex_cobble.webp',true),...nm('tex_cobble_n.webp',1),roughness:.86,metalness:0,envMapIntensity:.6}),
  stone:std('stone',{map:map('tex_stone.webp',true),...nm('tex_stone_n.webp',.9),roughness:.92,metalness:0,envMapIntensity:.5}),
  wood:std('wood',{map:map('tex_wood.webp',true),...nm('tex_wood_n.webp',.8),roughness:.72,metalness:0,envMapIntensity:.6}),
  cloth:std('cloth',{map:map('tex_cloth.webp',true),...nm('tex_cloth_n.webp',.6),roughness:.94,metalness:0,envMapIntensity:.7,
   // płótno przepuszcza niskie słońce
   glsl:'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.20,.13,.08);'}),
  metal:std('metal',{map:map('tex_metal.webp',true),...nm('tex_metal_n.webp',.9),roughness:.40,metalness:.75,envMapIntensity:1.35,emissive:0x2a1408,emissiveIntensity:.5}),
  gem:std('gem',{color:0x8c8c9c,roughness:.22,metalness:0,envMapIntensity:.55,glsl:'totalEmissiveRadiance+=vColor.rgb*vec3(.20)+vColor.rgb*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.)*.45;'}),
  leaf:new T.MeshStandardMaterial({vertexColors:true,color:0xb89a66,side:T.DoubleSide,roughness:.95,metalness:0,envMapIntensity:.35,emissive:0x1c1004,emissiveIntensity:.6}),
  lamp:new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(1.35,1.15,.9)}),
  glow:new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(1.1,.72,.28)})})}

export function riderView({G,F,s,root,time}){
 const {D}=s,{S,H}=G,Q=D.secret,K=D.shoe,add=(o,p=root)=>{o.frustumCulled=false;o.userData.cull=false;p.add(o);return o},q=V(),m4=new T.Matrix4(),eu=new T.Euler(),one=V(1,1,1),qt=new T.Quaternion(),c=new T.Color();
 // siatka węzła ze skalą kwantyzacji zapieczoną w kopii geometrii
 const inst=(src,n,count,mat,name,p)=>{const o=src[n];o.updateMatrixWorld(true);let g0;o.traverse(x=>{if(x.isMesh)g0??=x});const a=g0.geometry,g=new T.BufferGeometry(),b=a.attributes.position,P=new Float32Array(b.count*3),v=V();for(let i=0;i<b.count;i++){v.fromBufferAttribute(b,i).applyMatrix4(g0.matrixWorld);P.set([v.x,v.y,v.z],i*3)}g.setAttribute('position',new T.BufferAttribute(P,3));g.setIndex(a.index.clone());const m=add(new T.InstancedMesh(g,mat,count),p);m.name=name;m.setColorAt(0,c.set(0));return m};

 /* ————— girlandy między masztami ————— */
 const GN=D.masts.length,BN=9,SG=18,col=['#ffb648','#ff7a4a','#5fe0d0','#ffe2a0','#ff9ac0'].map(x=>new T.Color(x)),rg=new T.BufferGeometry(),rp=new Float32Array(GN*SG*2*3);rg.setAttribute('position',new T.BufferAttribute(rp,3));
 const rope=add(new T.LineSegments(rg,new T.LineBasicMaterial({color:0x3a2620})));rope.name='sanct_sznur';
 const hang=(i,u,o)=>{const a=D.masts[i],b=D.masts[(i+1)%GN],sg=8.5*4*u*(1-u),w=Math.sin(S.t*.9+i*1.7)*1.5*Math.sin(u*Math.PI),dx=b[1]-a[1],dz=a[0]-b[0],L=Math.hypot(dx,dz);return o.set(a[0]+(b[0]-a[0])*u+dx/L*w,a[2]-1-sg,a[1]+(b[1]-a[1])*u+dz/L*w)};
 const bulbV=new T.MeshBasicMaterial({color:0xffffff}),glows=D.masts.map((_,i)=>{const h=sprite(0xffa850,46,.16);h.position.copy(hang(i,.5,q));root.add(h);return h});bulbV.name='sanct_zarowka';
 let bulbs,nails,prints,ears;

 /* ————— szlak śladów: niebo → wyspa owsa → stopnie → urwany trakt → plac → lądowisko ————— */
 const way=(()=>{const C=[[-1500,330,-1010],[-1050,170,-720],[-640,60,-440],[-380,14,-262],[-256,3,-172],[-210,3,-141],...D.hoofs.slice().reverse().map(([x,z,y])=>[x,y,z]),[-112,1,-76],[-90,0,-60],[-68,0,-35],[-46,0,-12],[-36,0,22],[-25,0,58],[-6,0,92],[0,-1,108],[0,-7,175],[0,-14,250],[0,-14,284]].map(a=>V(...a)),cv=new T.CatmullRomCurve3(C,false,'centripetal');cv.arcLengthDivisions=900;
  const L=cv.getLength(),out=[];let l=0,i=0;while(l<L){const u=l/L,p=cv.getPointAt(u),d=cv.getTangentAt(u),far=sm(Math.hypot(p.x,p.z),330,1500),k=1+4.5*far,e=(i%2?1:-1)*2.5*k,h=Math.hypot(d.x,d.z);p.x+=d.z/h*e;p.z-=d.x/h*e;
   if(far<=0){const f=s.P.floor(p.x,p.z);if(f>-400&&Math.abs(f-p.y)<5)p.y=f+.14}
   out.push({p,yaw:Math.atan2(d.x,d.z),k,l:l/L,far});l+=(i%2?9.5:5)*k;i++}return out})();
 const N=way.length;let front=0,run=-1,rest=3,lastI=-1,clopT=0;
 function clop(k,hi){const a=G.AU;if(!a?.ctx||!a.on||!a.nb||globalThis.__PAUSE||k<.02)return;const x=a.ctx,n=x.currentTime,b=x.createBufferSource(),f=x.createBiquadFilter(),v=x.createGain();b.buffer=a.nb;f.type='bandpass';f.frequency.value=hi?1250:860;f.Q.value=5;v.gain.setValueAtTime(.5*k,n);v.gain.exponentialRampToValueAtTime(.0001,n+.09);b.connect(f).connect(v).connect(a.amb||a.fx||a.m);b.start(n,Math.random()*.4,.12);b.onended=()=>v.disconnect()}

 /* ————— poświaty: gwoździe podkowy, stragany, koryto ————— */
 const NA=[58,80,102,124].flatMap(e=>[e,360-e]).map(e=>{const a=e*RAD,n=[Math.sin(a),-Math.cos(a)];return V(K.a*n[0]+n[0]*1.7,K.cy+K.b*n[1]+n[1]*1.7,K.z)}),nv=NA.map(()=>.25);
 const halo=NA.map(p=>{const h=sprite(0xff9038,20,.1);h.position.copy(p);root.add(h);return h}),stall=D.stalls.map(([x,z,yaw,,k])=>{const h=sprite([0xffc070,0x9fd8ff,0xffa860,0xffb880,0xffdc9a][k],k===4?40:30,.2);h.position.set(x+Math.sin(yaw*RAD)*4,11,z+Math.cos(yaw*RAD)*4);root.add(h);return h});
 const glO=sprite(0xffc050,34,.2);glO.position.set(Q.x,8,Q.z);root.add(glO);
 function build(src,mech){
  bulbs=inst(src,'bulb',GN*BN,bulbV,'sanct_girlanda',mech);
  const nm=new T.MeshBasicMaterial({color:0xffffff});nm.name='sanct_gwozdz';nails=inst(src,'nail',NA.length*2,nm,'sanct_gwozdzie',mech);NA.forEach((p,i)=>{const a=Math.atan2(p.y-K.cy,p.x);for(const e of [0,1]){eu.set(0,0,a);m4.compose(q.copy(p).setZ(K.z+(e?1:-1)*(K.t-1.5)),qt.setFromEuler(eu),one);nails.setMatrixAt(i*2+e,m4)}});
  const pm=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});pm.name='sanct_slad';prints=inst(src,'print',N,pm,'sanct_slady',mech);
  way.forEach((w,i)=>{eu.set(0,w.yaw,0);m4.compose(w.p,qt.setFromEuler(eu),q.setScalar(w.k));prints.setMatrixAt(i,m4)});
  const get=getter(src),t=D.solids.find(b=>b.k==='trough');ears=get('ears',mech);ears.position.set(t.x,t.y1-1.4,t.z);ears.rotation.y=t.yaw*RAD}
 // stare ślady widać od początku tylko na kamiennych stopniach nad przerwą
 const old=way.map(w=>D.hoofs.some(([x,z])=>Math.hypot(w.p.x-x,w.p.z-z)<6)?1:0);
 return {
  surfaces:materials,build,way,get front(){return front},nails:nv,
  sky:{figure:BOO,scale:21,pos:[0,500,-880]},beams:[[V(Q.x,6,Q.z),V(0,K.cy+K.b+14,K.z)]],beamCol:[1,.70,.34],
  sound:{noise:[[430,.9,.022],[900,1.6,.008],[2600,1.2,.003]],drone:[[98,.018],[146.8,.016],[147.3,.013]],every:[1.6,3.4],notes:[784,880,987.8,1174.7,1318.5,1568],bell:[[1,.012],[2.4,.007],[3.9,.004]]},
  motes:{n:460,box:[520,130,560],at:[0,-20,90],col:[1,.74,.42],wind:6},
  guardian(m){m.traverse(o=>{if(o.isMesh&&o.material?.color){o.material.color.setRGB(.92,.86,.80);o.material.emissiveIntensity=.14}})},
  show(d){rope.visible=d<2600;for(const l of [glows,halo,stall])for(const h of l)h.visible=d<7000},
  tick(dt,{on,lit,pulse,ev,want},d){
   if(d<2600){let k=0;const a=V();for(let i=0;i<GN;i++){for(let j=0;j<SG;j++){hang(i,j/SG,a).toArray(rp,k);k+=3;hang(i,(j+1)/SG,a).toArray(rp,k);k+=3}
     for(let j=0;j<BN;j++){m4.makeTranslation(...hang(i,(j+.5)/BN,a).toArray());bulbs.setMatrixAt(i*BN+j,m4);const n=i*BN+j,tw=.86+.14*Math.sin(S.t*(1.3+n%4*.4)+n*2.1);bulbs.setColorAt(n,c.copy(col[n%5]).multiplyScalar((.85+.45*lit+.6*pulse)*tw))}
     glows[i].position.copy(hang(i,.5,a));glows[i].material.opacity=.13+.07*lit+.16*pulse}
    rg.attributes.position.needsUpdate=true;bulbs.instanceMatrix.needsUpdate=true;bulbs.instanceColor.needsUpdate=true}
   // front śladów: 6 s galopu od nieba do lądowiska; potem co kilkanaście sekund przebiega niewidzialny koń
   front=want?ev>20?1.05:sm(ev,.4,7)*1.05:0;
   if(want&&(ev>9)){if(run<0){rest-=dt;if(rest<0){run=0;lastI=-1}}else{run+=dt*.115;if(run>1.15){run=-1;rest=9}}}else if(!want)run=-1;
   const head=ev<9&&want?front:run;let hi=-1;
   for(let i=0;i<N;i++){const w=way[i],sh=front>=w.l?1:0,b=head-w.l,near=head>=0&&b>=0?Math.exp(-b*16):0;if(head>=w.l)hi=i;const v=Math.max(old[i]*(.16+.05*Math.sin(S.t*1.6+i)),sh*(.34+.08*Math.sin(S.t*2-i*.5)))+near*1.5*sh;c.setRGB(1.0,.66+.12*near,.24+.5*near).multiplyScalar(v);prints.setColorAt(i,c)}
   prints.instanceColor.needsUpdate=true;clopT-=dt;
   if(hi>=0&&hi!==lastI){if(clopT<=0&&hi>lastI){const p=s.local(H.pos,q),e=way[hi].p.distanceTo(p);clop((ev<9?.55:.4)*Math.exp(-e/110),hi%2);clopT=.075}lastI=hi}
   NA.forEach((_,i)=>{const w=want?ev>20||ev-5.5>i*.18?1:0:0;nv[i]+=((w?1:.25)-nv[i])*(ev>20?1:1-Math.exp(-dt*5));const f=nv[i],fl=.94+.06*Math.sin(S.t*2.1+i*1.9);c.setRGB(1.9*f*fl,.86*f*fl,.26*f*fl);nails.setColorAt(i*2,c);nails.setColorAt(i*2+1,c);halo[i].material.opacity=(.06+.40*(f-.25)+.25*pulse*f)*fl;halo[i].scale.setScalar(18+14*f)});nails.instanceColor.needsUpdate=true;
   stall.forEach((h,i)=>h.material.opacity=.17+.04*Math.sin(S.t*1.7+i*2.3)+.10*pulse);glO.material.opacity=.16+.06*Math.sin(S.t*1.5)+.34*on+.3*pulse}}}
riderView.beacon={col:0xffab58,at:[0,90,60]};
