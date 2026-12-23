'use strict';
/* KINETIC: tryb celowania (PPM) w 8 kierunkach ruchu przy 30/60/120 Hz.
   Sprawdza: (1) barki patrzą wzdłuż kierunku celowania (F.hd), (2) miednica w kierunku ruchu (przód/bok) albo przeciwnie
   (tył, backpedal), (3) poślizg stopy podporowej (jak slip.cjs), (4) stopy na terenie.
   node test/kinetic/strafe.cjs URL */
const L=require('./lib.cjs'),assert=require('node:assert/strict');
const dirs={W:[1,0],WD:[1,1],D:[0,1],SD:[-1,1],S:[-1,0],SA:[-1,-1],A:[0,-1],WA:[1,-1]};
(async()=>{
 const g=await L.open(process.argv[2]);const rows=[];
 try{
  const HZ=(process.env.HZ||'30,60,120').split(',').map(Number),ONLY=process.env.DIRS?.split(',');
  for(const hz of HZ)for(const [name,[f,s]] of Object.entries(dirs)){if(ONLY&&!ONLY.includes(name))continue;
   const r=await g.p.evaluate(([f,s,hz])=>{
    const {THREE:T,H,S,keys}=G,b=K.planet('PIASKOWA');
    const d=G.sunDir.clone().multiplyScalar(4).add(new T.Vector3(.3,1,.2)).normalize();
    K.land('PIASKOWA',d.toArray(),[0,0,1]);S.aim=true;
    keys.KeyW=f>0;keys.KeyS=f<0;keys.KeyD=s>0;keys.KeyA=s<0;
    K.step(Math.round(1.2*hz),hz);
    const face=(l,r)=>{const n=H.pos.clone().sub(b.ctr).normalize(),v=K.B[l].getWorldPosition(new T.Vector3()).sub(K.B[r].getWorldPosition(new T.Vector3()));return v.cross(n).projectOnPlane(n).normalize()};
    const feet=['Left','Right'].map(k=>({f:K.B[k+'Foot'],t:K.B[k+'ToeBase']})),rec=[[],[]];
    let chest=0,pelvis=0,n=0;const prev=H.pos.clone();
    for(let i=0;i<Math.round(1.5*hz);i++){
     K.step(1,hz);G.heroModel.updateWorldMatrix(true,true);
     const nn=H.pos.clone().sub(b.ctr).normalize(),mv=H.pos.clone().sub(prev).projectOnPlane(nn);prev.copy(H.pos);
     const hd=F.hd.clone().projectOnPlane(nn).normalize();
     chest=Math.max(chest,Math.acos(Math.min(1,face('LeftArm','RightArm').dot(hd)))*180/Math.PI);
     if(mv.length()>1e-4){mv.normalize();const back=mv.dot(hd)<-.2,want=back?mv.clone().negate():mv;
      pelvis+=Math.acos(Math.min(1,face('LeftUpLeg','RightUpLeg').dot(want)))*180/Math.PI;n++}
     feet.forEach((o,k)=>{const P=o.f.getWorldPosition(new T.Vector3()).add(o.t.getWorldPosition(new T.Vector3())).multiplyScalar(.5);
      rec[k].push({rel:P.clone().sub(b.ctr),n:nn.clone(),alt:K.cm(K.alt(b,P))})});
    }
    const slips=[];for(const r of rec){const mn=Math.min(...r.map(x=>x.alt));for(let i=1;i<r.length;i++)if(r[i].alt<mn+3&&r[i-1].alt<mn+3)slips.push(K.cm(r[i].rel.clone().sub(r[i-1].rel).projectOnPlane(r[i].n).length()))}
    const mean=slips.reduce((a,b)=>a+b,0)/Math.max(1,slips.length),minAlt=Math.min(...rec.flat().map(x=>x.alt));
    K.clearKeys();
    return {v:+F.stepInfo.v.toFixed(1),chest:+chest.toFixed(1),pelvis:+(pelvis/Math.max(1,n)).toFixed(1),slip:+(mean*hz).toFixed(1),minAlt:+minAlt.toFixed(1)};
   },[f,s,hz]);
   r.dir=name;r.hz=hz;r.info=await g.p.evaluate(()=>[F.stepInfo.armed,F.stepInfo.fixed,__MS.strafe.back,+__MS.strafe.yaw.toFixed(2),G.S.clip?.n,F.W?.swing,G.S.aim]);rows.push(r);console.log(JSON.stringify(r));
  }
  for(const r of rows){
   assert(r.chest<12,'barki odchodzą od celowania '+JSON.stringify(r));
   assert(r.pelvis<25,'miednica nie idzie za ruchem '+JSON.stringify(r));
   assert(r.slip<60,'poślizg stopy (cm/s) '+JSON.stringify(r));
   assert(r.minAlt>-4&&r.minAlt<14,'stopy poza terenem '+JSON.stringify(r));
  }
  assert.deepEqual(g.errors,[]);
  console.log('KINETIC strafe PASS',rows.length);
 }finally{await g.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
