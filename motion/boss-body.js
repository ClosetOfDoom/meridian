/* CIAŁA BOSSÓW: reakcja tam, gdzie padł cios, i śmierć, która trwa. Sam obraz: HP, obrażenia, stany, zasięgi i czasy ataków są gdzie indziej
   (free.js beastUpdate, motion/abyss.js, game.js Apep i Fenrir). Kierunek i miejsce trafienia bestii zna F.combat.flinch (motion/combat-feel.js).
   ugiecie   kręgosłup dawnej bestii wygina się od ciosu w trafionym miejscu i wraca (trzy zawiasy: łuk, a nie obrót całości)
   zwiotczenie  po śmierci ciało zwija się od ogona, fala ostatniego ciosu przechodzi przez nie i gaśnie
   glowa     Apep i Fenrir (same głowy): odrzut i obrót od strony ciosu, potem bezwład */
import * as T from 'three';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const v=new T.Vector3(),w=new T.Vector3(),ax=new T.Vector3(),q=new T.Quaternion(),pq=new T.Quaternion(),r=new T.Quaternion(),X=new T.Vector3(1,0,0),Z=new T.Vector3(0,0,1);
export const HINGE=3,BEND=.2;
// obrót kości o kąt wokół osi świata
function turn(b,axis,a){b.parent.getWorldQuaternion(pq);r.setFromAxisAngle(axis,a);b.quaternion.premultiply(q.copy(pq).invert().multiply(r).multiply(pq))}
// f = F.combat.flinch(be); k = 0..1 (w szarży głowa ma zostać na torze ataku, więc ugięcie słabnie)
export function ugiecie(spine,f,k=1){
 if(!f?.dir||!(f.amp>.03)||f.t>1.4||!(k>0))return 0;const n=spine.length;
 if(f.kosc===undefined||f.t<(f.t0??9)){/* kość na linii ciosu: punkt leży na skórze, a nie na osi ciała, więc droga w głąb liczy się słabiej niż odchylenie w bok */let bd=1e18;for(let i=HINGE;i<n-HINGE;i++){const b=spine[i];if(!b)continue;const l=v.setFromMatrixPosition(b.matrixWorld).sub(f.p).dot(f.dir),d=v.lengthSq()-.9*l*l;if(d<bd){bd=d;f.kosc=i}}}f.t0=f.t;
 const c=f.kosc,a=spine[c-HINGE],b=spine[c+HINGE];if(!a||!b||!spine[c])return 0;
 v.setFromMatrixPosition(b.matrixWorld).sub(w.setFromMatrixPosition(a.matrixWorld));ax.crossVectors(v,f.dir);if(ax.lengthSq()<1e-6*v.lengthSq())return 0;ax.normalize();
 const e=BEND*f.amp*Math.cos(8*f.t)*Math.min(1,f.t/.05+.2)*k;turn(a,ax,e);turn(spine[c],ax,-2*e);turn(b,ax,e);return e}
// x = wpis w motion/deaths.js; zapamiętana poza z chwili śmierci
export function zwiotczenie(x,f){
 const s=x.be.spine;if(!s)return;x.poza??=s.map(b=>b?.quaternion.clone());const n=s.length,t=x.t,k=ease(t/2.6);x.zwrot??=x.ax.x<0?-1:1;
 for(let i=1;i<n;i++){const b=s[i];if(!b)continue;const u=1-i/n,fala=.16*Math.exp(-1.5*t)*Math.sin(9*t-Math.abs(i-(f?.kosc??n*.7))*.55);
  b.quaternion.copy(x.poza[i]).multiply(q.setFromAxisAngle(Z,x.zwrot*(k*(.035+.12*u)+fala))).multiply(q.setFromAxisAngle(X,k*.05*Math.sin(i*.7+x.ax.y*3)))}}
// głowa bossa fabularnego: g = grupa ustawiana przez grę, m = jej model
export function glowa(){
 const d=new T.Vector3(),o=new T.Vector3();let t=9,amp=0,bok=1,m0=null,p0=null;
 return {get t(){return t},get amp(){return amp},
  cios(dir,sila=1){d.copy(dir).normalize();t=0;amp=sila},
  krok(dt,g,m,zyje=true){if(!m)return;if(!m0){m0=m.quaternion.clone();p0=m.position.clone()}t+=dt;const e=t<1.6?amp*Math.exp(-4.2*t)*Math.cos(7.5*t)*Math.min(1,t/.045+.15):0;
   m.quaternion.copy(m0);m.position.copy(p0);if(Math.abs(e)>1e-3){o.copy(d).applyQuaternion(q.copy(g.quaternion).invert());bok=o.x<0?-1:1;m.position.addScaledVector(o,17*e);ax.set(-o.y,o.x,-.6*o.x);if(ax.lengthSq()>1e-6)m.quaternion.premultiply(q.setFromAxisAngle(ax.normalize(),.42*e))}
   return e},
  // bezwład po śmierci: przechył na stronę ostatniego ciosu, opadnięcie pyska, k = 0..1
  bezwlad(m,k,drzenie=0){if(!m||!m0)return;const e=ease(k);m.quaternion.premultiply(q.setFromAxisAngle(Z,-bok*1.15*e+drzenie)).premultiply(q.setFromAxisAngle(X,.55*e));m.position.y-=26*e*e},
  zeruj(m){t=9;amp=0;if(m&&m0){m.quaternion.copy(m0);m.position.copy(p0)}}}}
