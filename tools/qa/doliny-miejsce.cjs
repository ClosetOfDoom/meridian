// Szukanie miejsca na dolinę (motion/valley-plan.js SITES): dno równe na całej długości, strona dzienna, słońce skośnie do osi, bez rekwizytów planety
// na trasie, na LODOWEJ ponad poziomem morza. Deterministyczne: te same kierunki przy każdym uruchomieniu. node tools/qa/doliny-miejsce.cjs [adres]
const {open}=require('../../test/kinetic/lib.cjs');
(async()=>{const s=await open(process.argv[2]||'http://127.0.0.1:4180/',{}),p=s.p;await p.waitForFunction(()=>F.props,null,{timeout:120000});
const r=await p.evaluate(()=>{F.vales=null;/* sam grunt planety, bez masywów, które już stoją */const T=G.THREE,V=(...a)=>new T.Vector3(...a),out={sun:G.sunDir.toArray()};
 for(const [n,S0,S1,HL,HW] of [['PIASKOWA',.45,.72,800,110],['LODOWA',.35,.7,800,110]]){const b=K.planet(n),R=b.R,res=[];const pc=b.pcol,cell=new Map(),key=(x,y,z)=>Math.round(x/400)+','+Math.round(y/400)+','+Math.round(z/400);
  for(let i=0;i<pc.length;i+=5){const x=pc[i]-b.ctr.x,y=pc[i+1]-b.ctr.y,z=pc[i+2]-b.ctr.z,k=key(x,y,z);(cell.get(k)||cell.set(k,[]).get(k)).push([x,y,z,pc[i+3],pc[i+4]])}
  let tried=0;for(let i=1;i<60000;i++){const z=1-2*((i*.754877)%1),a=i*2.399963,q=Math.sqrt(1-z*z),d=V(q*Math.cos(a),z,q*Math.sin(a)),sd=d.dot(G.sunDir);if(sd<S0||sd>S1||Math.abs(z)>.9)continue;
   const h0=F.heightAt(b,d);if(b.sea!==undefined&&h0<R*(1+b.sea)+25)continue;
   const e=V(0,1,0).cross(d).normalize(),s=e.clone().cross(d);const sunT=G.sunDir.clone().addScaledVector(d,-sd).normalize();
   for(let k=0;k<12;k++){const t=k*Math.PI/12,X=e.clone().multiplyScalar(Math.cos(t)).addScaledVector(s,-Math.sin(t)),Z=e.clone().multiplyScalar(Math.sin(t)).addScaledVector(s,Math.cos(t));
    const al=Math.abs(sunT.dot(Z));if(al<.35||al>.85)continue;tried++;
    const H=(x,z)=>F.heightAt(b,V().copy(d).multiplyScalar(R).addScaledVector(X,x).addScaledVector(Z,z).normalize())-h0;
    let bad=0,ok=true;const m=[];
    for(let j=-4;j<=4&&ok;j++){const zz=j*200,c=H(0,zz),l=H(-HW,zz),r=H(HW,zz);m.push(c);const tilt=Math.abs(l-r);if(tilt>26||Math.max(l,r,c)-Math.min(l,r,c)>26){ok=false;break}bad+=tilt*.5+Math.abs((l+r)/2-c)}
    if(!ok)continue;let kink=0;for(let j=1;j<8;j++)kink+=Math.abs(m[j-1]+m[j+1]-2*m[j]);const span=Math.max(...m)-Math.min(...m);if(span>90||Math.min(...m)+h0<(b.sea!==undefined?R*(1+b.sea)+20:0))continue;
    let side=0;for(let j=-3;j<=3;j++)for(const x of [-420,420])side+=Math.min(60,H(x,j*200)-m[j+4]);side/=14;
    res.push({s:bad+kink*.8+span*.25-side*.8,bad:+bad.toFixed(1),kink:+kink.toFixed(1),span:+span.toFixed(1),side:+side.toFixed(1),d,X,Z,sd,al})}}
  res.sort((a,b)=>a.s-b.s);
  const best=[];for(const c of res.slice(0,400)){let hit=0;const p0=c.d.clone().multiplyScalar(R);for(let j=-850;j<=850;j+=200)for(let x=-200;x<=200;x+=200){}
   const seen=new Set();for(let j=-900;j<=900;j+=150)for(let x=-300;x<=300;x+=150){const w=p0.clone().addScaledVector(c.X,x).addScaledVector(c.Z,j).normalize().multiplyScalar(F.heightAt(b,p0.clone().addScaledVector(c.X,x).addScaledVector(c.Z,j).normalize()));for(let a=-1;a<2;a++)for(let e=-1;e<2;e++)for(let f=-1;f<2;f++)for(const o of cell.get(key(w.x+a*400,w.y+e*400,w.z+f*400))||[])seen.add(o)}
   let core=0,wall=0;for(const o of seen){const w=V(o[0],o[1],o[2]).sub(p0),x=w.dot(c.X),z=w.dot(c.Z);if(Math.abs(z)<820&&Math.abs(x)<150+o[3])core++;else if(Math.abs(z)<900&&Math.abs(x)<420)wall++}
   c.core=core;c.wall=wall;best.push(c)}
  best.sort((a,b)=>(a.s+a.core*14+a.wall*1.5)-(b.s+b.core*14+b.wall*1.5));
  out[n]={tried,ok:res.length,best:best.slice(0,8).map(c=>({s:+c.s.toFixed(1),bad:c.bad,kink:c.kink,span:c.span,side:c.side,core:c.core,wall:c.wall,sd:+c.sd.toFixed(2),al:+c.al.toFixed(2),d:c.d.toArray().map(v=>+v.toFixed(5)),Z:c.Z.toArray().map(v=>+v.toFixed(5))}))}}
 return out});
console.log(JSON.stringify(r,null,0).replace(/\{"s"/g,'\n{"s"'));await s.close()})().catch(e=>{console.error(String(e).slice(0,1500));process.exit(1)})
