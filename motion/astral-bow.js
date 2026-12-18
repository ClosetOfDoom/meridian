import * as T from 'three';
const V=(...x)=>new T.Vector3(...x),up=V(0,1,0),fwd=V(0,0,1),tau=Math.PI*2;
const {clamp,smoothstep:sm,lerp}=T.MathUtils;
// Bevelled, tapering limbs. Each station is [height, depth, half width, half thickness].
// Separate braced and drawn profiles share the same vertices. No geometry allocation per frame.
function forge(){
 const pos=[],flex=[],tint=[],index=[];
 const gold=0xffbd4b,edge=0xffedb5,amber=0xa85818,night=0x171031,obsidian=0x352059;
 const shift=(h,d)=>[h-.058*sm(h,.32,.88)*d,-.128*sm(h,.19,.85)*d];
 function rail(points,cols,side=0){
  for(const sign of [-1,1]){
   const start=pos.length/3,m=6;
   for(let i=0;i<points.length;i++){
    const [h,z,w,r]=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    for(let n=0;n<m;n++){
     const x=Math.sin(tau*n/m),q=Math.cos(tau*n/m)*w;
     const y=h-q*Math.sin(angle),zz=.82*z+q*Math.cos(angle);
     const [Y,dz]=shift(y,1),xx=x*r+side;
     pos.push(xx,y*sign,zz);flex.push(xx,sign*Y,zz+dz);
     tint.push(...new T.Color(cols[n]).toArray());
     if(i>0){
      const o=start+i*m,aa=o+n,bb=o+(n+1)%m;
      if(sign===1)index.push(aa-m,bb-m,aa,aa,bb-m,bb);
      else index.push(aa-m,aa,bb-m,aa,bb,bb-m);
     }
    }
   }
  }
 }
 const shell=[edge,gold,obsidian,amber,obsidian,gold],rim=[edge,gold,amber,gold,amber,gold];
 const body=[[.075,0,.022,.021],[.129,.009,.038,.029],[.167,.024,.042,.034],[.212,.032,.031,.027],[.265,.032,.038,.028],[.322,.021,.045,.033],[.402,-.014,.055,.032],[.467,-.062,.051,.030],[.54,-.127,.039,.026],[.61,-.203,.031,.021],[.67,-.26,.027,.02],[.718,-.293,.026,.019],[.764,-.307,.028,.022],[.81,-.298,.023,.018],[.858,-.267,.012,.013],[.906,-.218,.001,.001]];
 rail(body,shell);
 rail([[.123,.013,.003,.001],[.202,.078,.024,.021],[.294,.10,.018,.016],[.372,.095,.009,.008],[.476,.052,.001,.001]],rim);
 rail([[.243,.005,.005,.002],[.32,-.035,.021,.021],[.431,-.119,.014,.013],[.515,-.21,.002,.001]],rim);
 rail([[.58,-.16,.005,.003],[.682,-.196,.012,.013],[.783,-.193,.001,.001]],rim);
 rail([[.648,-.246,.009,.012],[.727,-.335,.016,.018],[.819,-.394,.001,.001]],rim);
 for(const side of [-1,1]){
  const path=body.map(([h,z,w,r])=>[h,z,w*.28,r*.23]);
  for(const p of path)p[3]*=.93;
  const row=path.slice(2,-2).map(([h,z,w],j)=>[h,z,w,body[j+2][3]*.16]);
  // Raised opal inlays on each cheek of the recurve.
  const n=pos.length/3;
  rail(row,[0xd9dcff,0xbf86ff,0x854cff,0x6935ff,0x914cff,0xcac1ff]);
  for(let i=n;i<pos.length/3;i++){
    const offset=body[2+Math.floor((i-n)/6)%row.length][3]*.925*side;
    pos[i*3]+=offset;flex[i*3]+=offset;
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));
 geo.morphAttributes.position=[new T.Float32BufferAttribute(flex,3)];
 geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.32,side:T.DoubleSide}));
 mesh.frustumCulled=false;return mesh;
}
export function createAstralBow(scene,root){
 const g=new T.Group();g.name='MERIDIAN • Ekliptyka';scene.add(g);g.visible=false;
 const limb=forge();g.add(limb);
 const bright=color=>new T.MeshBasicMaterial({color,toneMapped:false});
 const gold=bright(0xffc762),ice=bright(0xedeaff),violet=bright(0x985aff),night=bright(0x140928);
 const object=(parent,geo,mat)=>{const a=new T.Mesh(geo,mat);parent.add(a);return a};
 const grip=object(g,new T.CylinderGeometry(.019,.019,.19,12),night);
 for(const side of [-1,1]){
  const cap=object(g,new T.CylinderGeometry(.024,.024,.023,12),gold);cap.position.y=side*.09;
  const gem=object(g,new T.OctahedronGeometry(.034),violet);gem.scale.set(1,1.66,1);gem.position.set(0,.222*side,.071);
  const bezel=object(g,new T.TorusGeometry(.045,.004,6,24),gold);
  bezel.rotation.y=Math.PI/2;bezel.scale.set(1,1.46,1);bezel.position.copy(gem.position);
 }
 const seg=new T.CylinderGeometry(1,1,1,6),cord=new T.Group();g.add(cord);
 const strings=[-1,1].map(()=>object(cord,seg,ice));
 const rail=object(g,seg,night),line=object(g,seg,violet);
 const head=new T.Group();g.add(head);
 const cone=object(head,new T.OctahedronGeometry(.034),gold);cone.scale.z=2;
 const core=object(head,new T.SphereGeometry(.062,28,18),bright(0x04020e));
 const gravity=new T.Group();head.add(gravity);
 const outer=object(gravity,new T.TorusGeometry(.093,.003,6,64),violet);
 const inner=object(gravity,new T.TorusGeometry(.071,.004,6,64),ice);
 const orbit=object(gravity,new T.TorusGeometry(.115,.0024,5,64,5.25),gold);
 orbit.rotation.x=1.15;
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),bright(0xffffff),24);
 const mote=new T.Object3D();sparks.frustumCulled=false;gravity.add(sparks);
 sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);
 for(let i=0;i<sparks.count;i++)sparks.setColorAt(i,[ice,gold,violet][i%3].color);
 const a=V(),b=V(),c=V(),delta=V(),axis=V(),cross=V(),normal=V(),m=new T.Matrix4(),scale=V(),world=V(),nock=V(),tip=V(),cal=V();
 const joint=key=>root.getObjectByName('mixamorig'+key)||root.getObjectByName('mixamorig:'+key);
 const L=joint('LeftHand'),R=joint('RightHand'),lmid=joint('LeftHandMiddle1'),rmid=joint('RightHandMiddle1');
 if(!L||!R||!lmid||!rmid)throw Error('Missing Meridian palm markers');
 const get=(hand,mid,x,k)=>hand.getWorldPosition(x).lerp(mid.getWorldPosition(cal),k);
 const result={tip:world,grip:a,nock:b,draw:0};
 function between(mesh,x,y,w){
   mesh.position.lerpVectors(x,y,.5);
   delta.subVectors(y,x);mesh.scale.set(w,delta.length(),w);
   mesh.quaternion.setFromUnitVectors(up,delta.normalize());
 }
 // The parent scene must be unscaled. aim and surfaceNormal are world-space unit vectors.
 function update({time,progress,charge,release=-1,aim,surfaceNormal,visibility=1}){
   g.visible=visibility>.001;if(!g.visible)return null;
   const unit=root.getWorldScale(scale).y;
   get(L,lmid,a,.82);get(R,rmid,b,.87);
   axis.copy(aim).normalize();normal.copy(surfaceNormal).normalize();
   cross.crossVectors(normal,axis);
   if(cross.lengthSq()<1e-6||!(unit>0)){g.visible=false;return null}
   cross.normalize();normal.crossVectors(axis,cross).normalize();
   g.quaternion.setFromRotationMatrix(m.makeBasis(cross,normal,axis));
   g.rotateZ(.52-.245*sm(progress,.12,.92)-.19*sm(Math.max(0,release),0,.38));
   g.position.copy(a);
   g.scale.setScalar(unit*Math.max(.015,visibility));
   g.updateWorldMatrix(true,false);g.worldToLocal(nock.copy(b));
   const fired=release>=0,returning=fired?sm(release,0,.056):0;
   const draw=sm(progress,.28,1);
   const oscillate=fired?.043*Math.sin(120*release)*Math.exp(-20*release):0;
   const bend=draw*(1-returning)+oscillate;
   limb.morphTargetInfluences[0]=bend;
   result.draw=bend;
   const tether=sm(progress,.075,.32)*(1-returning);
   nock.lerp(c.set(0,.012,-.252+oscillate),1-tether);
   const sy=.764-.058*sm(.764,.32,.88)*bend;
   const sz=-.307*.82-.128*sm(.764,.19,.85)*bend;
   between(strings[0],nock,c.set(0,-sy,sz),.0025);
   between(strings[1],nock,c.set(0,sy,sz),.0025);
   const materialized=progress>.19&&!fired;
   rail.visible=line.visible=head.visible=materialized;
   // The visible arrow is seated between the hand and shelf. The game owns the projectile.
   axis.subVectors(c.set(0,.012,0),nock).normalize();
   if(axis.z<.4)axis.copy(fwd);
   tip.copy(nock).addScaledVector(axis,.978);
   between(rail,nock,tip,.010);
   between(line,c.copy(nock).addScaledVector(up,.010),cal.copy(tip).addScaledVector(up,.010),.004);
   head.position.copy(tip);head.quaternion.setFromUnitVectors(fwd,axis);
   const power=.32+.91*Math.pow(clamp(charge,0,1),.70);
   gravity.scale.setScalar(power);core.scale.setScalar(power);
   gravity.rotation.set(.44+.29*Math.sin(time*1.6),.84,time*2.7);
   for(let i=0;i<sparks.count;i++){
     const r=(i*.618+time*.83)%1,u=i*2.4+5*r;
     const dist=.084+.24*(1-r)**2,p=mote;
     p.position.set(dist*Math.cos(u),dist*Math.sin(u),.123*(1-r)*Math.sin(i*9.3));
     p.scale.setScalar(.007*Math.sin(r*Math.PI));p.scale.y*=2;
     p.rotation.z=u;p.updateMatrix();sparks.setMatrixAt(i,p.matrix);
   }
   sparks.instanceMatrix.needsUpdate=true;
   world.copy(tip);g.localToWorld(world);return result;
 }
 function dispose(){
  sparks.dispose();g.removeFromParent();const geos=new Set(),mats=new Set();
  g.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material)});
  geos.forEach(o=>o.dispose());mats.forEach(o=>o.dispose());
 }
 return {g,limb,strings,head,rail,update,dispose};
}
