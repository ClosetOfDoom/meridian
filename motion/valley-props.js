// DOLINY: co stoi w kanionie i w dolinie lodowca – łuki, iglice, rumosz, kieszenie roślin, sople – razem z bryłami kolizji.
// Rozstawienie zależy tylko od ziarna planety (random), nigdy od klatki ani ustawień grafiki; `inst` to egzemplarze do narysowania,
// `posts` pionowe walce [x,z,y0,h,r], `balls` kule łuków [x,y,z,r]. Położenia w ramce doliny, y nad poziomem odniesienia B(z).
import * as T from 'three';
import {random} from './grove.js';
import {noise} from './verdure.js';
const {lerp,clamp}=T.MathUtils,tau=2*Math.PI;
// łuki: [z, skos, wysokość końców (ułamek krawędzi), strzałka, grubość]
const ARCH={PIASKOWA:[[-455,26,.97,15,13.5],[-20,-34,.60,34,15],[452,20,.74,26,12.5]],LODOWA:[[-300,-24,.66,26,12],[330,30,.90,14,11.5]]};
// powierzchnia łuku: p wzdłuż (0..1), g kąt przekroju. Jeden wzór dla siatki i dla stóp bohatera, który stanie na łuku
function crust(a){const o={},e={},t=new T.Vector3(),sv=new T.Vector3(),uv=new T.Vector3();
 return (p,g,out)=>{const q=clamp(p,.01,.99);a.pt(q-.01,e);t.set(-e.x,-e.y,-e.z);a.pt(q+.01,e);t.set(t.x+e.x,t.y+e.y,t.z+e.z).normalize();a.pt(p,o);
  sv.set(-t.z,0,t.x).normalize();uv.crossVectors(sv,t);if(uv.y<0)uv.negate();const cg=Math.cos(g),sg=Math.sin(g),yy=o.y+sg*o.r;
  // spękanie wzdłuż warstw: przekrój prostokątnieje, wierzch płaski
  const k=o.r*lerp(1,1/Math.max(Math.abs(cg),Math.abs(sg)),.35)*(1+.34*(noise(o.x*.045+cg*1.1+a.sd,yy*.07,o.z*.045+sg)-.5)+.16*(noise(yy*.33,a.sd,o.x*.02)-.5));
  out.k=k*a.wide;return out.set(o.x,o.y,o.z).addScaledVector(sv,cg*k*a.wide).addScaledVector(uv,sg*k*(sg>0?.86:1))}}
export function furnish(P,land){
 const {ice,b,D}=P,rnd=random(b.seed*7919+11),inst={},posts=[],balls=[],arches=[],d=new T.Vector3();rnd();rnd();
 const put=(k,...a)=>(inst[k]??=[]).push(a);
 // powierzchnia w punkcie (u,z) nad B: grunt planety z dnem doliny albo masyw
 const at=(u,z)=>{P.seat(P.c(z),z);const [i,f]=P.row,s=u>0?1:0,x=P.c(z)+u/P.cs(z);return Math.max(land(b,P.dir(x,z,d))-P.B(z)+P.floor(u,z,s,i,f),P.top(s,i,f,Math.abs(u)))};
 const foot=(s,z)=>{P.seat(P.c(z),z);return P.pick(P.TM,s,P.row[0],P.row[1])},rim=(s,z)=>{P.seat(P.c(z),z);return P.pick(P.RH,s,P.row[0],P.row[1])},face=(s,z,y)=>{P.seat(P.c(z),z);return P.wall(s,P.row[0],P.row[1],y)};
 const X=(u,z)=>P.c(z)+u/P.cs(z);
 /* ——— łuki: oś od ściany do ściany, końce wpuszczone w skałę ——— */
 for(const [z,skew,part,rise,thick] of ARCH[b.n]){
  const zl=z-skew/2,zr=z+skew/2,yl=rim(0,zl)*part,yr=rim(1,zr)*part-(ice?5:9),ul=-(Math.min(face(0,zl,yl-1),P.D.half+70)+16),ur=Math.min(face(1,zr,yr-1),P.D.half+70)+16,sd=rnd()*50;
  const pt=(p,o)=>{const zz=lerp(zl,zr,p)+6*Math.sin(p*5+sd)*Math.sin(p*Math.PI),u=lerp(ul,ur,p);o.x=X(u,zz);o.z=zz;o.y=lerp(yl,yr,p)+rise*Math.pow(4*p*(1-p),.8);o.r=thick*(.92+.62*Math.pow(Math.abs(2*p-1),2.2)+.14*Math.sin(p*17+sd));return o};
  const a={z,pt,x0:X(ul,zl),x1:X(ur,zr),len:Math.hypot(X(ur,zr)-X(ul,zl),skew),wide:1.12,sd};arches.push(a);a.surf=crust(a);
  const N=Math.ceil(a.len/7),o={};for(let i=0;i<=N;i++){pt(i/N,o);balls.push([o.x,o.y,o.z,o.r*.97])}
  a.low=1e9;for(const g of balls.slice(-N-1))a.low=Math.min(a.low,g[1]-g[3])}
 const archNear=(z,r)=>arches.some(a=>Math.abs(a.z-z)<r);
 // miejsce wolne od wcześniejszych brył
 const free=(x,z,r)=>posts.every(p=>(p[0]-x)**2+(p[1]-z)**2>(p[4]*.8+r)**2);
 const span=D.L/2-60,road=z=>P.half(z)+7;
 /* ——— iglice (hoodoo) / lodowe wieże: gromady pod ścianami, na krawędzi i u wylotów; droga środkiem zostaje wolna ——— */
 const spire=(u,z,h,k)=>{const x=X(u,z),r=h*(ice?.15:.135),y=Math.min(at(u,z),at(u-r,z),at(u+r,z),at(u,z-r),at(u,z+r));if(!free(x,z,r+2))return;const v=k??(rnd()*4|0);put('spire'+v,x,y-h*.05,z,h,rnd()*tau,(rnd()-.5)*.07,(rnd()-.5)*.07,.85+rnd()*.4);posts.push([x,z,y-6,h*.95+5,r])};
 for(let g=0;g<(ice?11:12);g++){
  const s=g&1,z0=-span+(g+.5)/(ice?11:12)*2*span+(rnd()-.5)*50,cnt=3+(rnd()*4|0);
  for(let i=0;i<cnt;i++){const z=z0+(rnd()-.5)*62,m=foot(s,z),big=i===0,h=(big?34+rnd()*26:12+rnd()*24),u=clamp(m-4-rnd()*26,road(z)+h*.16,m-2);if(u<road(z)+h*.13)continue;spire((s?1:-1)*u,z,h)}}
 for(let g=0;g<14;g++){const s=rnd()<.5?1:0,z=(rnd()-.5)*2*(span-90),e=P.pick(P.TR,s,(P.seat(P.c(z),z),P.row[0]),P.row[1]);if(archNear(z,40))continue;spire((s?1:-1)*(e+7+rnd()*26),z,13+rnd()*22)}
 for(const m of [-1,1])for(let i=0;i<7;i++){const s=i&1?1:-1,z=m*(D.L/2+10+rnd()*120),u=s*(66+rnd()*120);spire(u,z,16+rnd()*(i<2?44:24))}
 /* ——— rumosz: wielkie bloki, które odpadły od ściany, i drobnica u jej stóp ——— */
 const rock=(u,z,s)=>{const x=X(u,z),y=at(u,z);if(s>2&&!free(x,z,s))return;put('rock'+(rnd()*4|0),x,y-s*.28,z,s,rnd()*tau,(rnd()-.5)*.5,(rnd()-.5)*.5,.62+rnd()*.5);if(s>1.9)posts.push([x,z,y-4,s*.82+4,s*.88])};
 for(let i=0;i<26;i++){const s=rnd()<.5?1:0,z=(rnd()-.5)*2*span,m=foot(s,z),r=5+rnd()*7.5,u=Math.min(Math.max(road(z)+r+3,m-rnd()*24),m-1.5-r*.4);rock((s?1:-1)*u,z,r)}
 for(let i=0;i<360;i++){const s=rnd()<.5?1:0,z=(rnd()-.5)*2*(span+90),m=foot(s,z),r=.7+3.6*Math.pow(rnd(),2.6),u=m-1-r*.6-Math.pow(rnd(),1.6)*40;if(u<road(z)+r)continue;rock((s?1:-1)*u,z,r)}
 for(let i=0;i<70;i++){const s=rnd()<.5?-1:1,z=(rnd()-.5)*2*span,h=P.half(z);rock(s*(h+(rnd()-.35)*9),z,.5+rnd()*1.1)} // brzeg koryta
 /* ——— kieszenie roślin (kanion) i kryształów (lodowiec) ——— */
 const kinds=ice?['shard0','shard1','shard2']:['agave','agave','bloom','scrub','scrub','cactus'];
 for(let g=0;g<(ice?17:20);g++){
  const s=rnd()<.5?1:0,z0=(rnd()-.5)*2*(span+40),m=foot(s,z0),u0=lerp(road(z0)+6,m-8,.25+rnd()*.75),n=ice?5+(rnd()*6|0):9+(rnd()*9|0);
  for(let i=0;i<n;i++){const a=i*2.4+rnd(),q=2+3.3*Math.sqrt(i)*(1+rnd()*.5),z=z0+Math.sin(a)*q*1.5,u=u0+Math.cos(a)*q,k=kinds[rnd()*kinds.length|0];if(u<road(z)-3||u>foot(s,z)+1)continue;
   const x=X((s?1:-1)*u,z),y=at((s?1:-1)*u,z),e=ice?(i?1.5+rnd()*2.6:4.5+rnd()*4):k==='bloom'?1+rnd()*.5:.8+rnd()*.75;if(!free(x,z,e))continue;
   put(k,x,y-.12*e,z,e,rnd()*tau,(rnd()-.5)*(ice?.5:.14),(rnd()-.5)*(ice?.5:.14),1);if(ice&&e>3.4)posts.push([x,z,y-3,e*2.4+3,e*.62]);else if(k==='cactus')posts.push([x,z,y-3,e*6+3,e*.85])}}
 /* ——— sople na nawisach ścian i pod łukami ——— */
 if(ice){
  for(let i=0;i<460;i++){const s=rnd()<.5?1:0,z=(rnd()-.5)*2*(span-20),bd=D.bands[rnd()*4|0],yb=bd[0];if(yb>rim(s,z)-1)continue;const t=face(s,z,yb-.35),below=face(s,z,yb-6);if(!(below-t>.55))continue;const l=2.2+rnd()*7.5;put('icicle',X((s?1:-1)*(t+.35),z),yb-.3,z,l,rnd()*tau,0,0,.75+rnd()*.7)}
  const o={};for(const a of arches)for(let i=0;i<70;i++){const p=.16+rnd()*.68;a.pt(p,o);const e=(rnd()-.5)*1.1;put('icicle',o.x,o.y-o.r*Math.sqrt(1-e*e)*.95,o.z+e*o.r,2.5+rnd()*8,rnd()*tau,0,0,.8+rnd()*.7)}}
 return {inst,posts,balls,arches,at}
}
