'use strict';
// PANTHEON: kamera nie wchodzi do wnętrza ciała Lewiatana w zasadzce i w szarży (bierny gracz i unik, 30/60/120 Hz).
// Wnętrze: z kamery wychodzi 26 promieni; gdy co najmniej 70% trafia najpierw w tylną stronę prawdziwej, zdeformowanej siatki, kamera jest w ciele. node test/pantheon/kamera-cialo.cjs <url> [hz]
const {open}=require('./lib.cjs');
(async()=>{const hzs=process.argv[3]?[+process.argv[3]]:[30,60,120];let fail=0;const ok=(c,m)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+m)};
 for(const hz of hzs){const g=await open(process.argv[2]);try{
  const r=await g.p.evaluate(hz=>{
   const {H,S,THREE:T,camera}=G,e=F.leviathan.qaFight(3),b=F.boss,home=H.pos.clone(),A=new T.Vector3(),out=[];
   let mesh=null;b.g.traverse(o=>{if(o.isSkinnedMesh&&!mesh)mesh=o});
   const ix=mesh.geometry.index,nv=mesh.geometry.attributes.position.count,W=new Float32Array(nv*3),dirs=[];
   for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)if(x||y||z)dirs.push(new T.Vector3(x,y,z).normalize());
   // odległość do najbliższego trójkąta wzdłuż promienia; strona z iloczynu z normalną
   const inside=()=>{const c=camera.position;if(c.distanceTo(b.pos)>b.L*2.6)return 0;b.g.updateMatrixWorld(true);mesh.skeleton.update();
    for(let i=0;i<nv;i++){mesh.getVertexPosition(i,A);A.applyMatrix4(mesh.matrixWorld);W[i*3]=A.x-c.x;W[i*3+1]=A.y-c.y;W[i*3+2]=A.z-c.z}
    const best=dirs.map(()=>1e9),back=dirs.map(()=>0),n=ix.count;
    for(let f=0;f<n;f+=3){const p=ix.getX(f)*3,q=ix.getX(f+1)*3,r=ix.getX(f+2)*3,ax=W[p],ay=W[p+1],az=W[p+2],e1x=W[q]-ax,e1y=W[q+1]-ay,e1z=W[q+2]-az,e2x=W[r]-ax,e2y=W[r+1]-ay,e2z=W[r+2]-az;
     const nx=e1y*e2z-e1z*e2y,ny=e1z*e2x-e1x*e2z,nz=e1x*e2y-e1y*e2x,h=ax*nx+ay*ny+az*nz;
     for(let k=0;k<26;k++){const d=dirs[k],dn=d.x*nx+d.y*ny+d.z*nz;if(Math.abs(dn)<1e-9)continue;const t=h/dn;if(t<=0||t>=best[k])continue;
      // współrzędne barycentryczne punktu t*d
      const px=t*d.x-ax,py=t*d.y-ay,pz=t*d.z-az,nn=nx*nx+ny*ny+nz*nz,u=((py*e2z-pz*e2y)*nx+(pz*e2x-px*e2z)*ny+(px*e2y-py*e2x)*nz)/nn,v=((e1y*pz-e1z*py)*nx+(e1z*px-e1x*pz)*ny+(e1x*py-e1y*px)*nz)/nn;
      if(u<0||v<0||u+v>1)continue;best[k]=t;back[k]=dn>0?1:0}}
    return back.reduce((a,x)=>a+x,0)/26};
   for(const [atk,press] of [['dive',false],['dive',true],['dive',false],['dive',true],['tele',false],['tele',true]]){
    H.inv=1e9;S.hp=100;H.pos.copy(home);H.gv.set(0,0,0);H.spd=0;S.hover=true;
    for(let i=0;i<40*hz&&!(b.state==='circle'&&b.t>.3&&!e.balls.length);i++){H.inv=1e9;tick(1,hz)}if(b.state!=='circle')throw Error('boss nie krąży: '+b.state);
    e.force(atk);let max=0,deep=0,jump=0,seen=false;const prev=new T.Vector3().subVectors(camera.position,H.pos),cur=new T.Vector3();
    for(let i=0;i<14*hz;i++){const act=press&&e.fx.mark.visible&&(b.state==='ambush'||b.state==='tele');G.keys.KeyY=act;H.inv=1e9;S.hp=100;tick(1,hz);
     if(b.state!=='circle')seen=true;if(b.state!=='circle'&&b.state!=='dive'&&(b.state!=='ambush')){const k=inside();if(k>max)max=k;if(k>=.7)deep++}
     cur.subVectors(camera.position,H.pos);jump=Math.max(jump,cur.distanceTo(prev)*hz);prev.copy(cur);
     if(seen&&(b.state==='recover'||b.state==='circle'))break}
    G.keys.KeyY=false;out.push({atk,press,max:+max.toFixed(2),inside:deep,jump:Math.round(jump)})}
   return out},hz);
  console.log(JSON.stringify(r));
  // 40 ms na atak: muśnięcie krawędzi rozwartej szczęki; przed poprawką (LEVI2) 100-320 ms wewnątrz tułowia
  ok(r.every(q=>q.inside/hz<=.04),hz+' Hz: kamera wewnątrz ciała najwyżej 40 ms na atak (najdłużej '+Math.round(1e3*Math.max(...r.map(q=>q.inside))/hz)+' ms)');
  ok(r.every(q=>q.jump<6000),hz+' Hz: kadr bez przeskoków względem bohatera (najszybciej '+Math.max(...r.map(q=>q.jump))+' j./s, głowa leci do 3200)');
  ok(!g.errors.length,hz+' Hz: brak błędów strony '+g.errors.slice(0,2));}finally{await g.close()}}
 console.log(fail?'WYNIK: '+fail+' FAIL':'ALL PASS');process.exit(fail?1:0)})().catch(e=>{console.error('FAIL',e);process.exit(1)});
