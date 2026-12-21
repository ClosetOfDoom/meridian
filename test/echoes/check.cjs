module.exports=async({ev,key,p,assert})=>{
 await key('m');await p.locator('#expedition').click();
 assert(await ev(()=>!!F.echoes.active&&!window.__atlasOpen&&!!G.echoPoint));
 await key('m');await p.locator('#clear').click();await key('m');
 assert(await ev(()=>!F.echoes.active&&!G.echoPoint));
 console.log(await ev(()=>{
 const x=F.echoes,h=G.H,axis=new G.THREE.Vector3(1,0,0),old=F.res;
 const check=(v,m)=>{if(!v)throw Error(m)};
 const trial=i=>{
  check(x.start(i),'no space '+i);
  const a=x.active;
  h.pos.copy(G.echoPoint).addScaledVector(a.axis,-300);x.update(.02);x.update(.02);
  check(a.live,'inactive '+i);const before=a.time;
  x.update(0);check(a.time===before,'pause');
  for(let j=0;j<a.n;j++){
   const p=G.echoPoint.clone();
   if(a.k===0){
    const end=p.clone().addScaledVector(a.axis,60),start=h.pos.clone();
    for(let k=1;k<=12;k++){h.pos.lerpVectors(start,end,k/12);x.update(.05)}
   }else if(a.k===1){
    const e=p.clone().addScaledVector(axis,160);
    check(!x.hit(e,e,1),'false hit');
    check(x.hit(e,p,1),'hit');
   }else{
    const start=h.pos.clone();
    for(let k=1;k<=6;k++){h.pos.lerpVectors(start,p,k/6);x.update(.03)}
    F.slOn=false;x.update(.03);check(a.hold===0,'reset');F.slOn=true;
    for(let k=0;k<41;k++)x.update(.05);F.slOn=false
   }
   check(a.step===j+1,'step '+i+' '+j)
  }
  check(!x.active&&!G.echoPoint,'cleanup');
 };
 x.start(0);h.pos.copy(G.echoPoint);x.update(.05);x.update(40);check(!x.active&&F.res===old,'timeout');
 for(let i=0;i<9;i++)trial(i);
 const total=F.res-old;check(total===1440&&x.count()===9,'payout');
 trial(0);check(F.res-old===total,'duplicate');
 const stored=JSON.parse(localStorage.getItem('mer_save_v1')).echoes;
 x.load(undefined);check(!x.count(),'legacy');x.load(stored);check(x.count()===9,'save');
 return [x.count(),total]
 }));console.log("Echoes PASS")
}
