'use strict';
/* Kolizje sanktuarium (Orion; inne miejsca wołają ten sam test ze swoim id).
   (1) zgodność: promienie w dół na siatkę GLB i posadzka z układu (to, co widać, jest tym, po czym się chodzi),
   (2) marsz klawiszem W prosto w filary, wieżę, balustrady, stele, cokół i w Oriona, zwykły bieg i 15 klatek/s: bohater nigdy w bryle ani pod podłogą,
   (3) lot z dopalaczem w ściany, od spodu i z boku: bez przejścia przez taras, (4) skok na balustradzie i zejście z krawędzi przechodzi w zawis.
   node test/godlike/orion/kolizje.cjs http://127.0.0.1:4173/ */
const {run}=require('./lib.cjs');
const test=id=>run(id+'/kolizje',async({p,ok,M})=>{
 const a=await p.evaluate(()=>{const T=G.THREE,s=SC,g=s.view.lods[0];g.visible=true;s.be.g.updateMatrixWorld(true);const rc=new T.Raycaster(),bad=[],o={x:0,z:0};let n=0,mx=0;const ms=[];g.traverse(m=>{if(m.isMesh&&new RegExp(MD.mats).test(m.material.name))ms.push(m)});
  for(let x=MD.grid[0];x<=MD.grid[1];x+=MD.grid[4]||11.3)for(let z=MD.grid[2];z<=MD.grid[3];z+=MD.grid[4]||11.3){const f=s.P.floor(x,z,true);if(f<=-400)continue;let near=false;/* bryła obok, ale nie ta pod posadzką (przęsło mostu) */for(const b of s.P.solids)if(b.y1>f-.5&&s.P.side(b,x,z,o)<2.2){near=true;break}if(near)continue;
   /* krawędź stopnia (nosek wystaje 0,3 j.) nie ma jednej wysokości */
   if([[.45,0],[-.45,0],[0,.45],[0,-.45]].some(([a,b])=>Math.abs(s.P.floor(x+a,z+b,true)-f)>.3))continue;
   rc.set(W(x,f+7,z),s.up.clone().negate());rc.far=40;const h=rc.intersectObjects(ms,false)[0];n++;const y=h?f+7-h.distance:-999,d=Math.abs(y-f);if(d>mx&&d<900)mx=d;if(d>.6)bad.push([+x.toFixed(1),+z.toFixed(1),f,+y.toFixed(2)])}
  return {n,mx:+mx.toFixed(2),bad:bad.length,ex:bad.slice(0,8)}});
 ok(a.n>M.points&&a.bad<=a.n*.002,'siatka i posadzka zgodne (różnica > 0,6 j. najwyżej w 2 na 1000 punktów, poza krawędziami stopni)',a);
 const walls=await p.evaluate(()=>{const s=SC,D=s.D,o={x:0,z:0},pick=MD.pick;const out=[];
  for(const hz of [60,15])for(const [k,i] of pick){const b=D.solids.filter(x=>x.k===k)[i];let c=[b.x,b.z];if(b.t==='arc'){const a=(b.a0+b.a1)/2*Math.PI/180;c=[b.x+b.r*Math.sin(a),b.z+b.r*Math.cos(a)]}
   /* start: 26–70 j. od środka bryły na wolnej posadzce tej samej wysokości */
   const R0=Math.max(26,b.t==='cyl'?b.r+14:0);/* gruba bryła: start dalej od środka */let st=null;for(let r=R0;r<R0+44&&!st;r+=4)for(let a=0;a<6.28&&!st;a+=.26){const x=c[0]+Math.sin(a)*r,z=c[1]+Math.cos(a)*r,f=s.P.floor(x,z);if(f<=-400||Math.abs(f-s.P.floor(c[0]+Math.sin(a)*8,c[1]+Math.cos(a)*8))>25)continue;if(s.P.solids.every(q=>f>q.y1||q.y0>f+8||s.P.side(q,x,z,o)>4)){let free=true,hp=f;for(let t=0;t<(b.t==='cyl'?Math.max(r-14,r-b.r-3):r-14)&&free;t+=2){const X=x-Math.sin(a)*t,Z=z-Math.cos(a)*t,h=s.P.floor(X,Z);/* próg wyższy niż krok zatrzymałby bieg przed bryłą */if(h>hp+2.4)free=false;hp=h;if(s.P.floor(X,Z)<=-400||s.P.solids.some(q=>(q.k!==k||q.t==='arc'&&q.r!==b.r)&&q.y1>f-.5&&q.y0<f+8&&s.P.side(q,X,Z,o)<3))free=false}if(free)st=[x,z]}}
   if(!st){out.push({k,i,hz,brak:1});continue}
   stand(...st);B.hz=hz;const to=()=>W(c[0],L().y,c[1]);for(let j=0;j<50;j++){B.turn(to(),.4);B.step()}
   B.down('KeyW');B.down('ShiftLeft');let w=-1e9,low=1e9,gap=1e9,hold=0;const T0=s.P.solids.find(q=>q.k===k&&q.x===b.x&&q.z===b.z&&q.a0===b.a0);
   for(let j=0;j<4*hz&&hold<.7*hz;j++){B.step();/* otwarty brzeg (bez balustrady): po ześlizgnięciu się z bryły za krawędź łapie pierścień */if(MD.open&&!F.landed){for(let i=0;i<hz;i++){B.step();w=Math.max(w,inside().d)}break}const q=L(),g=s.P.side(T0,q.x,q.z,o);gap=Math.min(gap,g);if(g<3)hold++;w=Math.max(w,inside().d);low=Math.min(low,q.y-s.P.floor(q.x,q.z))}act();
   out.push({k,i,hz,w:+w.toFixed(2),gap:+gap.toFixed(2),low:+low.toFixed(2),landed:!!F.landed,hover:G.S.hover})}
  B.hz=30;return out});
 for(const w of walls)ok(!w.brak&&w.gap<3&&w.gap>=.5&&w.w<=-.5&&w.low>-.3&&(w.landed||M.open&&w.hover),`bieg w bryłę ${w.k} #${w.i} przy ${w.hz} Hz: dochodzi i nie przechodzi`,w);
 const fly=await p.evaluate(()=>{const s=SC,T=G.THREE,o={x:0,z:0},out=[];
  const test=(name,from,to,boost)=>{F.restorePos({layout:F.LAYOUT,abs:W(...from).toArray()});G.S.hover=true;for(let j=0;j<60;j++){B.turn(W(...to),.5);B.step()}B.hover(false);B.down('KeyW');if(boost)B.down('ShiftLeft');let deep=0,under=0,land=null;
   for(let j=0;j<30*7;j++){const y0=L();B.turn(W(...to),.4);B.step();const q=L();if(F.landed){land=LA();break}
    for(const b of s.P.solids)if(q.y<b.y1&&q.y>b.y0)deep=Math.max(deep,-s.P.side(b,q.x,q.z,o));
    const f=s.P.floor(q.x,q.z);if(f>-400&&q.y<f&&q.y>f-24)under++}
   act();out.push({name,deep:+deep.toFixed(2),under,land,end:LA()})};
  for(const f of MD.flights)test(...f);return out});
 for(const f of fly)ok(f.deep<=.3&&f.under<=1,'lot '+f.name+': bez wejścia w bryłę i pod posadzkę',f);
 const e=await p.evaluate(()=>{const s=SC;stand(...MD.edge[0]);const r={};for(let j=0;j<40;j++){B.turn(W(...MD.edge[1]),.4);B.step()}B.down('KeyW');let i=0;for(;i<240&&F.landed;i++)B.step();act();r.t=i;r.landed=!!F.landed;r.hover=G.S.hover;const y=L().y;B.step(60);r.drop=+(y-L().y).toFixed(1);r.end=LA();
  stand(...MD.jump);const f0=L().y;B.down('Space');B.step(2);B.up('Space');let h=0;for(let j=0;j<60;j++){B.step();h=Math.max(h,L().y-f0)}r.jump=+h.toFixed(1);r.back=+(L().y-f0).toFixed(2);r.on=F.landed?.n;return r});
 ok(!e.landed&&e.hover&&Math.abs(e.drop)<60,'zejście z krawędzi tarasu: pierścień łapie, zawis zamiast spadania',e);
 ok(e.jump>6&&Math.abs(e.back)<.2&&e.on===M.name,'skok wraca na posadzkę',e);
 /* konwój prowadzony prosto przez środek sanktuarium: każdy statek opływa budowlę, a tor nie ma skoków */
 const c=await p.evaluate(()=>{const s=SC,T=G.THREE,cv=F.eco.convoys[0];if(!cv)return null;const R=s.D.bounds+s.D.top,p0=cv.p0.clone(),p1=cv.p1.clone(),keep=[cv.L,cv.u,cv.dir,cv.dwell];
  cv.p0.copy(W(-9000,0,0));cv.p1.copy(W(9000,0,0));cv.L=18000;cv.u=.25;cv.dir=1;cv.dwell=0;B.hz=30;const y=cv.L*.035;cv.p0.y-=y;cv.p1.y-=y;
  stand(...MD.pad);/* zniszczony statek odradza się w porcie: to nie jest skok toru, więc pomiar zaczyna się dla niego od nowa */let min=1e9,jump=0,centre=1e9,at=null;const old=new Map();for(let i=0;i<900;i++){cv.u=.25+.5*i/900;B.step();centre=Math.min(centre,cv.pos.distanceTo(s.O));for(const u of cv.units){if(u.dead>0||u.dying>0){old.delete(u);continue}const q=u.m.position;min=Math.min(min,q.distanceTo(s.O)-(u.hr||0));const o=old.get(u);if(o&&i>2){const d=q.distanceTo(o);if(d>jump){jump=d;at=[i,cv.units.indexOf(u),u.type,u.ai?.s,u.free,u.m.visible,cv.dwell]}}old.set(u,q.clone())}}
  cv.p0.copy(p0);cv.p1.copy(p1);[cv.L,cv.u,cv.dir,cv.dwell]=keep;return {R,min:Math.round(min),srodek:Math.round(centre),skok:Math.round(jump),at,n:cv.units.length}});
 ok(c&&c.srodek<150&&c.min>=c.R&&c.skok<400,'konwój przez środek sanktuarium: statki opływają budowlę bez skoku',c);
},{id});
module.exports=test;if(require.main===module)test('orion');
