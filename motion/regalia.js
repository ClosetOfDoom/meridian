import * as T from 'three';
// Turned metal with chased borders and a recessed enamel band.
export function bracers(model){
 const points=[[.065,.047],[.077,.053],[.081,.066],[.075,.074],[.07,.088],[.063,.17],[.065,.185],[.067,.19],[.065,.204],[.059,.208],[.057,.222],[.05,.224]];
 const geo=new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),16);
 const colors=[],v=geo.attributes.position;
 for(let i=0;i<v.count;i++){
  const y=v.getY(i),c=new T.Color(y>.077&&y<.184?0x182439:y>.189&&y<.203?0x84f6ff:0xf9b746);
  c.multiplyScalar(.81+.19*Math.cos(i*.5236));colors.push(c.r,c.g,c.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.5,roughness:.34,emissive:0x261402});
 for(const side of ['Left','Right']){
  let arm;model.traverse(b=>{if(b.isBone&&b.name.endsWith(side+'ForeArm'))arm=b});
  if(arm){const m=new T.Mesh(geo,mat);m.name='SolarBracer'+side;arm.add(m)}
 }
}
// Swept overlapping scale plates share the existing segment transforms and hit volumes.
export function plates(){
 const v=[],idx=[],col=[],N=24,rings=[[-1,.14],[-.61,.71],[-.28,.97],[.08,1.015],[.17,.958],[.22,.91],[.54,.8],[.87,.46],[1,.12]];
 for(let j=0;j<rings.length;j++){
  const [z,r]=rings[j];
  for(let i=0;i<N;i++){
   const a=2*Math.PI*i/N,crest=Math.pow(Math.max(0,Math.sin(a)),24),flute=(1+Math.cos(a*6))*.5;
   const R=r*(1+.072*flute+.34*crest*Math.max(0,1-Math.abs(z+.28)*2));
   v.push(Math.cos(a)*R,Math.sin(a)*R,z-(.11*flute+.21*crest)*r);
   const c=j===4?1.65:j===5?.29:.56+flute*.32+crest*.22;col.push(c,c,j===4?c*.58:c);
   if(j){const k=N*j+i,l=N*j+(i+1)%N;idx.push(k-N,l-N,k,l-N,l,k)}
  }
 }
 const geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();return geo
}
export function rime(scene){
 const skull=scene.getObjectByName('Skull');if(!skull)return;
 const m=new T.MeshStandardMaterial({color:0x5485ac,metalness:.43,roughness:.29,emissive:0x35c8ff});
 const shape=new T.ConeGeometry(.095,.58,5);
 for(const side of [-1,1])for(let i=0;i<3;i++){
  const fin=new T.Mesh(shape,m);fin.name='Rime';fin.position.set(side*(.4+.064*i),.32-i*.15,.22-i*.03);
  fin.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(side*.58,.64-i*.18,-1).normalize());
  fin.scale.setScalar(1-.13*i);skull.add(fin)
 }
}
