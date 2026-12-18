(()=>{
 if(window.meridianFrame)return;
 window.meridianFrame=()=>{
  const {camera:c,H,S,THREE:T}=window.G,f=window.F;
  const flash=document.querySelector('#flash');
  return {time:S.t,position:c.position.toArray(),quaternion:c.quaternion.toArray(),direction:c.getWorldDirection(new T.Vector3()).toArray(),fov:c.fov,aspect:c.aspect,viewport:[innerWidth,innerHeight],player:H.pos.toArray(),rotation:H.q.toArray(),velocity:H.gv?.toArray(),speed:H.spd,boost:H.boost,buffs:{...S.buffs},grow:S.grow,spirit:f.slOn,world:f.near?.n,altitude:f.alt,air:f.air,lens:f.lens&&{position:f.lens.pos?.toArray(),r:f.lens.r,k:f.lens.k},shake:S.shake,flash:flash?getComputedStyle(flash).opacity:null,pointerLocked:!!document.pointerLockElement,planets:f.planets.map(b=>[b.n,b.ctr.toArray(),b.cutT,b.absPh,b.absK,b.mesh.visible])}
 };
 addEventListener('keydown',e=>{
  if(e.code!=='F8'||e.repeat||!window.F?.life)return;
  e.preventDefault();
  const data=JSON.stringify(window.meridianFrame(),null,2),a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download='meridian-camera-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 })
})();
