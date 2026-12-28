'use strict';
/* Wspólne dla testów walka/latacze i walka/postoj (nie jest testem): window.przybadz(świat) ląduje na dowolnym z sześciu światów.
   0 NEMEA, 1 SARGA, 2 VELIN przez podróż do osady; nazwa świata bez osady: równy, oświetlony ląd. Zwraca bohatera w układzie strefy. */
exports.SWIATY=[['NEMEA',0],['SARGA',1],['VELIN',2],['ZIELONA','ZIELONA'],['PIASKOWA','PIASKOWA'],['LODOWA','LODOWA']];
exports.przybycie=p=>p.evaluate(()=>{const T=G.THREE;
 window.lokalnie=q=>{const l=q.clone().applyMatrix4(F.life.zone.frame.clone().invert());return [l.x,l.z]};
 window.przybadz=w=>{if(typeof w==='number'){F.life.travel(w===0?1:0);step(225,30);F.life.travel(w);step(225,30);F.life.hour(12);step(60,30);return lokalnie(G.H.pos)}
  const V=(...a)=>new T.Vector3(...a),H=G.H,bd=F.planets.find(q=>q.n===w);let n=null;for(let i=0;i<6000&&!n;i++){const y=.86-1.2*((i*.618034)%1),a=i*2.4,r=Math.sqrt(1-y*y),v=V(r*Math.cos(a),y,r*Math.sin(a)),sl=v.dot(bd.sun||G.sunDir);if(sl<.55||sl>.85)continue;const h=F.heightAt(bd,v);let flat=true;for(const e of [V(1,0,0),V(0,1,0),V(0,0,1)])if(Math.abs(F.heightAt(bd,v.clone().addScaledVector(e,34/bd.R).normalize())-h)>5)flat=false;if(flat&&h>bd.R*1.004&&(!bd.sea||h>bd.sea+12))n=v}
  F.life.travel(0);step(225,30);F.landed=null;H.gv.setScalar(0);H.spd=0;H.pos.copy(bd.ctr).addScaledVector(n,F.heightAt(bd,n)+1);F.landed=bd;F.gy=undefined;F.lb=1;F.lp=H.pos.clone();F.lq=H.q.clone();F.hd=V(1,0,0).projectOnPlane(n).normalize();F.ja=F.jv=0;F.jcOn=false;F.swim=0;step(260,30);return lokalnie(H.pos)};
 window.postaw=(x,z)=>{const H=G.H,b=F.landed,q=new T.Vector3(x,0,z).applyMatrix4(F.life.zone.frame).sub(b.ctr).normalize();H.pos.copy(b.ctr).addScaledVector(q,F.heightAt(b,q)+1);H.gv.setScalar(0);H.spd=0;F.gy=undefined;F.ja=F.jv=0}});
