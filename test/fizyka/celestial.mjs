// Fizyka lotu bez przeglądarki: niezależność od Hz, orbity, ucieczka, moment pędu, prędkość graniczna, zamiatanie odcinka.
// node test/fizyka/celestial.mjs
import {integrate,circularSpeed,escapeSpeed,terminalSpeed,orbitShare,sweep,hit,entry,DRAG} from '../../motion/celestial.js';
import {radii,accel} from '../../motion/pantheon-holes.js';
import {quality,gainFor,RULE} from '../../motion/slingshot.js';
let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const HZ=[30,60,120,144];
// planeta jak w motion/terra.js (gravity, air): g=90, R=16800, zanik pola 2,4–3,3 R
const R=16800,G0=90,g=d=>G0*(R/Math.max(R,d))**2*(1-sm(2.4,3.3,d/R)),rho=h=>{const u=Math.max(0,h/R);return Math.exp(-u/.051)*(1-sm(.16,.29,u))};
const planet=(x,y,z,o)=>{const d=Math.hypot(x,y,z)||1,a=g(d);o[0]=-x/d*a;o[1]=-y/d*a;o[2]=-z/d*a;o[3]=rho(d-R);o[4]=o[5]=o[6]=0;o[7]=a};
const bh=radii({Rs:150,ctr:{x:0,y:0,z:0}},2080),A=[0,0,0];
const hole=(x,y,z,o)=>{const a=accel(bh,x,y,z,A,0,0,0);o[0]=A[0];o[1]=A[1];o[2]=A[2];o[3]=0;o[4]=o[5]=o[6]=0;o[7]=a};
const L=s=>Math.hypot(s[1]*s[5]-s[2]*s[4],s[2]*s[3]-s[0]*s[5],s[0]*s[4]-s[1]*s[3]),r=s=>Math.hypot(s[0],s[1],s[2]);
{ // 1. ten sam rzut po 6 s dla różnych Hz
 const end=HZ.map(hz=>{const s=[0,R+400,0,300,500,0];for(let i=0;i<6*hz;i++)integrate(s,planet,1/hz);return s});
 const d=Math.max(...end.map(s=>Math.hypot(s[0]-end[2][0],s[1]-end[2][1],s[2]-end[2][2])));ok(d<1,'rzut w atmosferze po 6 s: rozrzut między 30/60/120/144 Hz '+d.toFixed(3)+' j.');
}
for(const [name,field,r0,c] of [['planeta 1,5 R',planet,1.5*R,DRAG],['czarna dziura 3 Rs',hole,450,DRAG]]){
 const o=new Float64Array(8);field(r0,0,0,o);const vc=circularSpeed(o[7],r0);
 for(const hz of HZ){const s=[r0,0,0,0,vc,0],l0=L(s);let lo=1e9,hi=0,T=name[0]==='p'?300:120;for(let i=0;i<T*hz;i++){integrate(s,field,1/hz,c,true);lo=Math.min(lo,r(s));hi=Math.max(hi,r(s))}
  ok(Math.abs(L(s)/l0-1)<1e-6&&hi/lo<1.01,`orbita kołowa, ${name}, ${hz} Hz, ${T} s: vc=${vc.toFixed(0)}, ΔL/L=${Math.abs(L(s)/l0-1).toExponential(1)}, r ${lo.toFixed(0)}–${hi.toFixed(0)}`)}
 const s=[r0,0,0,0,vc*.3,0];for(let i=0;i<60*20;i++)integrate(s,field,1/60,c,true);ok(L(s)<.8*r0*vc*.3||r(s)<r0*.7,name+': za wolny ruch nie jest podtrzymywany');
 const p=[r0,0,0,0,vc,0],l1=L(p);for(let i=0;i<600;i++)integrate(p,field,1/60,c,false);ok(L(p)<l1*.5,name+': bez swobodnego dryfu opór działa jak dotąd');
}
{ // 2. prędkość ucieczki: poniżej wraca, powyżej wychodzi poza pole (bez oporu)
 const ve=escapeSpeed(g,1.5*R,3.3*R),out=f=>{const s=[1.5*R,0,0,ve*f,0,0];for(let i=0;i<60*400;i++){integrate(s,planet,1/60,0);if(r(s)>3.3*R)return true;if(r(s)<R)return false}return false};
 ok(out(1.01)&&!out(.98),'prędkość ucieczki z 1,5 R = '+ve.toFixed(0)+': 1,01 ucieka, 0,98 wraca');
 ok(ve<Math.SQRT2*circularSpeed(g(1.5*R),1.5*R),'skończony zasięg pola: ucieczka poniżej √2·vc');
}
{ // 3. prędkość graniczna nad gruntem
 const flat=q=>(x,y,z,o)=>{o[0]=o[2]=0;o[1]=-G0*q[0];o[3]=q[1];o[7]=0};
 for(const q of [[1,1],[120/90,.19]]){const want=terminalSpeed(G0*q[0],q[1]);
  for(const hz of HZ)for(const v0 of [0,-3000]){const s=[0,0,0,0,v0,0];for(let i=0;i<40*hz;i++)integrate(s,flat(q),1/hz);ok(Math.abs(-s[4]/want-1)<.01,`prędkość graniczna rho=${q[1]}, start ${v0}, ${hz} Hz: ${(-s[4]).toFixed(1)} (wzór ${want.toFixed(1)})`)}}
}
{ // 4. brak pola poza zasięgiem
 const o=new Float64Array(8);planet(3.31*R,0,0,o);ok(o[0]===0&&o[7]===0,'planeta nie przyciąga powyżej 3,3 R');
 const s=[3.4*R,0,0,0,200,0];for(let i=0;i<600;i++)integrate(s,planet,1/60,DRAG,true);ok(s[0]===3.4*R&&s[3]===0,'ciało niezwiązane nie zbacza ku planecie');
}
{ // 5. przechwyt i odcinek
 for(const hz of HZ){const s=[900,0,0,0,0,0];let t=0;while(r(s)>bh.Rcap&&t<60){integrate(s,hole,1/hz,DRAG,true);t+=1/hz}ok(t<60,`spadek bez momentu pędu przechwycony, ${hz} Hz, ${t.toFixed(2)} s`)}
 let miss=0,n=0,s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let i=0;i<20000;i++){const u=rnd()*6.283,c=rnd()*2-1,q=Math.sqrt(1-c*c),d=[q*Math.cos(u),q*Math.sin(u),c],b=rnd()*150;const e=Math.abs(d[2])<.9?[0,0,1]:[1,0,0],p=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]],l=Math.hypot(...p);
  const at=t=>[0,1,2].map(k=>p[k]/l*b+d[k]*t),x=300+rnd()*100;const a=at(-x),z=at(600-x);n++;if(sweep(...a,...z,0,0,0)>=bh.Rcap||entry(...a,...z,0,0,0,bh.Rcap)<0)miss++}
 ok(miss===0,'krok 600 j. (12 000 j./s przy 20 kl./s) przez horyzont: '+n+' kierunków, przeoczone '+miss);
 ok(Math.abs(sweep(-10,5,0,10,5,0,0,0,0)-5)<1e-9&&hit.t===.5&&entry(-10,0,0,-5,0,0,0,0,0,2)===-1&&entry(-10,20,0,10,20,0,0,0,0,2)===-1,'odcinek obok lub przed kulą nie jest trafieniem');
}
{ // 6. reguła asysty
 const deg=Math.PI/180;ok(quality('planet',.3,30*deg)===0&&quality('planet',.95,150*deg)===0&&quality('planet',.02,150*deg)===0,'brak zysku: za krótki łuk, za wysoko, za nisko');
 ok(quality('planet',.25,120*deg)===1&&quality('planet',.5,120*deg)<1&&quality('planet',.3,80*deg)<quality('planet',.3,110*deg),'bliżej i dłużej = więcej');
 ok(gainFor(1,1e6)===RULE.cap&&gainFor(.05,5000)===0,'limit zysku '+RULE.cap+', słaby przelot = 0');
 ok(orbitShare(2000,1000,0)===0&&orbitShare(1000,1000,.2)===0,'ucieczka i atmosfera nie dostają podtrzymania orbity');
}
console.log(fail?'WYNIK: '+fail+' FAIL':'ALL PASS');process.exitCode=fail?1:0;
