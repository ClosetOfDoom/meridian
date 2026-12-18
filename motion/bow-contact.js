import * as T from 'three';
const V=(...a)=>new T.Vector3(...a);
export const drawProgress=(hold,charge)=>hold<=.22?
  .37*T.MathUtils.clamp(hold/.22,0,1):.37+.63*T.MathUtils.clamp(charge,0,1);

// Coordinate adapter for the current mkBow() in free.js. The parent of B.g is the scene.
// Pass calibrated empty Object3Ds on the palms, NOT the unanimated bind positions.
// No damage, sounds, projectile spawns or input state are changed here.
export function makeBowContact(B,gripSocket,nockSocket,{size=.32,gripZ=5.2,tipZ=15.5}={}){
  const grip=V(),nock=V(),target=V(),dir=V(),up=V(),local=V(),offset=V(),tip=V(),shaft=V();
  const ps=B.str.geometry.getAttribute('position');
  if(ps.count!==3||!gripSocket||!nockSocket) throw Error('Expected three string points and both hand sockets');
  // Return vectors are reused. Clone tip on release if retaining the world position.
  const result={tip,grip,shaftError:0,pull:0};
  function update(aimWorld,normalWorld,grow=1){
    const g=B.g,a=B.ar;
    if(!Number.isFinite(grow)||grow<=0) return null;
    gripSocket.getWorldPosition(grip);nockSocket.getWorldPosition(nock);
    dir.copy(aimWorld).normalize();up.copy(normalWorld).normalize();
    if(dir.lengthSq()<.5||up.lengthSq()<.5||Math.abs(dir.dot(up))>.999) return null;
    // The projected up vector controls roll even on the opposite hemisphere of a planet.
    g.up.copy(up);g.scale.setScalar(size*grow);g.position.copy(grip);
    g.lookAt(target.copy(grip).add(dir));
    offset.set(0,0,gripZ*g.scale.z).applyQuaternion(g.quaternion);
    g.position.sub(offset);g.updateWorldMatrix(true,false);
    g.worldToLocal(local.copy(nock));
    ps.setXYZ(0,0,10,-.5);ps.setXYZ(1,local.x,local.y,local.z);ps.setXYZ(2,0,-10,-.5);
    ps.needsUpdate=true;
    a.position.copy(local);a.quaternion.identity();a.updateWorldMatrix(true,false);
    a.localToWorld(tip.set(0,0,tipZ));
    shaft.subVectors(grip,nock);
    result.shaftError=shaft.addScaledVector(dir,-shaft.dot(dir)).length();
    result.pull=gripZ-local.z;
    return result;
  }
  return {update};
}
