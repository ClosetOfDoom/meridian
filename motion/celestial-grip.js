// CIAŁA NIEBIESKIE (F.grav, poziomy IV i V): chwyt, przesuwanie, odkładanie i zderzanie planet.
//  IV  jedna planeta: V przytrzymane na planecie, gdy nic mniejszego nie jest na celowniku; kółko bliżej / dalej; LPM wyrzut z orbity; puszczenie V = odłożenie
//  V   dwie planety: PPM chwyta drugą, kółko rozstawia parę (dłuższy rozbieg = silniejsze zderzenie), PPM z dwiema = zderzenie; LPM może posłać planetę w inną planetę albo w czarną dziurę
// Planeta NIE jest bryłą fizyki. Ruch to przesunięcie (bez obrotu, więc kierunek od środka i współrzędne powierzchni zostają te same) środka b.ctr
// razem ze wszystkim, co gra trzyma w układzie świata: shift(). Przesunięcie od układu fabularnego pamięta b.off; zapis niesie tylko b.off.
// Strefa osady (motion/habitat.js) ma macierze pieczone w świecie, dlatego powstaje dopiero na planecie, która stoi (haczyk w motion/frontier.js),
// a planeta zatrzymuje się, zanim bohater do niej dotrze; bohater nisko nad nią jedzie razem z nią.
import * as T from 'three';
import {seek} from './gravity-grip.js';
import {impactFx} from './celestial-fx.js';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const SKY={R0:16800,air:1.16,gap:1200,far:110000,reach:4.6,near:.6,mass:[2.2,40],speed:8000,force:2600,cast:1.1,step:1/120,cool:180,vE:11000,smash:25,
 dist:[1.7,6],span:[1.22,2.6,1.35],strength:{LODOWA:.7,PIASKOWA:.85,ZIELONA:1}};
export const massOf=b=>Math.pow(b.R*(b.size??1)/SKY.R0,3)*(b.n==='LODOWA'?.6:b.n==='PIASKOWA'?1.1:1);
export const costOf=m=>({grab:14+6*Math.cbrt(m),hold:1.2+.9*Math.cbrt(m),fling:12+4*Math.cbrt(m)});
/* Wynik zderzenia: stosunek mas (4µ/M), prędkość względna do prędkości wiązania pary, kąt uderzenia (sin = parametr zderzenia / suma promieni), wytrzymałość składu.
   x < 0,5 rany powierzchni · < 1 częściowe rozbicie · < 1,7 rozpad lżejszej · dalej rozpad obu; skośne uderzenie tylko ociera; mała stworzona planeta wolno wchodzi w dużą */
export function outcomeOf({m1,m2,r1,r2,v,sin=0,k=1,small=false}){
 const M=m1+m2,mu=m1*m2/M,vE=SKY.vE*Math.sqrt(M/((r1+r2)/SKY.R0)),x=(v/vE)**2*4*mu/M/k*(1-.8*sin*sin),ratio=Math.max(m1,m2)/Math.min(m1,m2);
 const kind=small&&ratio>6&&sin<.7&&(v/vE)**2<1.7?'merge':sin>.7&&x<1.4?'graze':x<.5?'surface':x<1?'partial':x<1.7?'major':'catastrophic';
 return {kind,x,vE,ratio}}
export const NAMES={graze:'OTARCIE',surface:'RANY POWIERZCHNI',partial:'CZĘŚCIOWE ROZBICIE',major:'ROZPAD LŻEJSZEJ PLANETY',catastrophic:'ZAGŁADA OBU PLANET',merge:'POŁĄCZENIE'};
export function celestial(G,F,X){
 const {S,H,camera}=G,{say,tone}=X,fx=impactFx(G,F),A=F.aureola;
 const a=V(),b0=V(),c=V(),d=V(),n=V(),cd=V(),q=new T.Quaternion(),ZERO=V();
 const moving=new Map(),apart=new Map(),made=new Map();  // moving: planeta -> {b,v,mode,t,...}; apart: para rozsuwana po zetknięciu; made: zapisane miejsca stworzonych planet
 const st={cd:0,last:null,ms:0,count:{grab:0,moved:0,thrown:0,hit:0,cleave:0,merge:0,hole:0,home:0,fixed:0}};
 const rad=b=>b.R*(b.size??1),off=b=>b.off||(b.off=V()),home=(b,o)=>o.copy(b.ctr).sub(off(b)),whole=b=>!!b&&F.planets.includes(b)&&!(b.absT>0)&&!(b.cutT>0)&&!(b.made&&b.birth<1);
 const alt=b=>H.pos.distanceTo(b.ctr)-rad(b);
 // ————— co należy do planety —————
 // znajdźki i stacje: przydział raz, z położenia przy pierwszym spojrzeniu, żeby mijana planeta nie zabierała cudzych
 function hubOf(p,lim){let best=null,k=lim;for(const b of F.planets){if(b.absT>0)continue;const x=p.distanceTo(b.ctr)/b.R;if(x<k){k=x;best=b}}return best}
 function adopt(){for(const p of F.pks||[])if(p.hub===undefined)p.hub=hubOf(p.pos,2.25);
  for(const e of F.cosmos?.ents||[])if(e.kind==='st'&&e.hub===undefined)e.hub=e.core?null:hubOf(e.pos,2.5)}
 const keepers=b=>b.made?NONE:(b.keepers||(b.keepers=(F.beings||[]).filter(x=>x.lifted?.from===b.n))),NONE=[];
 const shiftCol=(l,x,y,z)=>{if(l)for(let i=0;i<l.length;i+=5){l[i]+=x;l[i+1]+=y;l[i+2]+=z}};
 /* jedyne miejsce, które zmienia położenie planety: środek i wszystko, co jest zapisane w świecie */
 function shift(b,v){const {x,y,z}=v;if(!(Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(z))||!x&&!y&&!z)return false;adopt();
  b.ctr.add(v);off(b).add(v);
  // siatka (woda, chmury, atmosfera to jej dzieci) i rekwizyty; w trakcie rozpadu położenia liczy animacja z ctr i absP
  if(b.absP)for(const e of b.absP)e.p0.add(v);else if(!(b.cutT>0&&b.mesh2)){b.mesh.position.copy(b.ctr);b.grp?.position.copy(b.off)}
  const u=b.cl?.material.uniforms.uHole?.value;if(u?.w>0){u.x+=x;u.y+=y;u.z+=z}
  if(b.pcol)shiftCol(b.pcol,x,y,z);if(b.col!==b.pcol)shiftCol(b.col,x,y,z);if(b.built)for(const e of b.built)shiftCol(e.c,x,y,z);
  for(const p of F.pks||[])if(p.hub===b){p.pos.add(v);p.g.position.add(v)}
  for(const e of F.cosmos?.ents||[])if(e.hub===b){e.pos.add(v);e.m.position.add(v)}
  for(const o of F.orbits?.junk||[])if(!o.grip){if(o.hub===undefined)o.hub=hubOf(a.copy(o.p).sub(v),1.8);if(o.hub===b)o.p.add(v)}
  for(const be of keepers(b)){be.g.position.add(v);const s=be.sanct;if(s){s.O.add(v);s.W.ctr.add(v);s.marker?.pos.add(v);be.g.updateMatrixWorld(true)}}
  for(const s of F.structure?.list||[])if(s.b===b){s.origin.add(v);s.center.add(v);s.mesh.position.add(v)}
  for(const k of F.eco?.convoys||[])if(k.A===b||k.B===b){a.subVectors(k.B.ctr,k.A.ctr).normalize();k.p0.copy(k.A.ctr).addScaledVector(a,k.A.R*1.5);k.p1.copy(k.B.ctr).addScaledVector(a,-k.B.R*1.5);k.L=Math.max(1,k.p0.distanceTo(k.p1));k.pose?.()}
  // statki bez napędu dryfujące przy planecie; pozostałe mają trasę liczoną ze środka planety
  for(const e of F.fleet?.all?.()||[])if((e.free||e.type==='wreck')&&!e.bh&&e.m.position.distanceTo(b.ctr)<b.R*1.8){e.m.position.add(v);e.fp?.add(v);e.pp?.add(v)}
  return true}
 // ————— gdzie wolno stać —————
 const obs=[];let on=0;const put=(p,r,o=null,k='')=>{const e=obs[on]||(obs[on]={c:V(),r:0,o:null,k:''});on++;e.c.copy(p);e.r=r;e.o=o;e.k=k};
 const beR=be=>be.sanct?be.sanct.D.bounds+be.sanct.D.top+300:(be.R||be.d.h)*1.5+200,START=V(1500,1500,0);
 function obstacles(b){on=0;for(const w of F.planets)if(w!==b&&!(w.absT>0&&w.made))put(w.ctr,rad(w)*SKY.air,w,'planet');
  for(const h of F.bhs||[])put(h.ctr,h.Rs*9+300,h,'hole');
  for(const be of F.beings||[])if(be.lifted?.from!==b.n||b.made)put(be.g.position,beR(be),be,'keeper');
  if(!b.made)put(START,7600,'start','start');}
 const key=(x,y)=>x.uid<y.uid?x.uid+'|'+y.uid:y.uid+'|'+x.uid;let uid=0;const tag=b=>b.uid??=++uid;
 // minimalna odległość środków; układ fabularny ma kilka ciaśniejszych miejsc i one zostają legalne
 function need(b,e){let r=rad(b)*(e.k==='planet'?SKY.air:e.k==='hole'?1.02:1.09)+e.r+(e.k==='planet'?SKY.gap:0);
  if(e.k==='planet'){tag(b);tag(e.o);const x=apart.get(key(b,e.o));if(x)r=Math.min(r,x.d0+(r-x.d0)*sm(0,x.T,x.t));d.copy(e.o.ctr).sub(off(e.o))}else if(e.k==='keeper'&&e.o.lifted){const w=F.planets.find(x=>x.n===e.o.lifted.from&&!x.made);d.copy(e.c);if(w)d.sub(off(w))}else d.copy(e.c);
  return b.made?r:Math.min(r,d.distanceTo(home(b,n))*.995)}
 // największe naruszenie w punkcie p; opcjonalnie wypycha p; skip = ciało, w które wolno uderzyć
 // (obie dziury leżą obok miejsca startu: droga do jednej prowadzi przez strefę drugiej, więc cel-dziura zdejmuje też te strefy)
 function clash(b,p,skip,push){let worst=0;
  for(let i=0;i<on;i++){const e=obs[i];if(skip&&(skip===e.o||skip==='any'&&(e.k==='planet'||e.k==='hole')||skip.Rs&&(e.k==='hole'||e.k==='start')))continue;
   const R=need(b,e);a.subVectors(p,e.c);const l=a.length();if(l<R){worst=Math.max(worst,R-l);if(push){if(l<1)a.set(0,1,0);else a.multiplyScalar(1/l);p.addScaledVector(a,(R-l)*1.0005+.01)}}
   // strażnicy planety też nie mogą wejść w obce ciało
   if(e.k!=='keeper'&&e.k!=='start')for(const be of keepers(b)){const r=beR(be)+(e.k==='hole'?e.r:rad(e.o)*1.09);c.copy(be.g.position).sub(b.ctr).add(p);a.subVectors(c,e.c);const m=a.length();if(m<r&&a.copy(be.g.position).sub(b.ctr).add(home(b,n)).sub(d.copy(e.c).sub(e.k==='planet'?off(e.o):ZERO)).length()>r){a.subVectors(c,e.c);worst=Math.max(worst,r-m);if(push)p.addScaledVector(a,(r-m)/Math.max(m,1)*1.0005)}}}
  return worst}
 const _p=V(),_q=V(),_h=V();
 function fence(b,p){home(b,_h);a.subVectors(p,_h);const l=a.length();if(l>SKY.far)p.copy(_h).addScaledVector(a,SKY.far/l)}
 function fit(b,p,skip=null){obstacles(b);fence(b,p);for(let i=0;i<8;i++)if(clash(b,p,skip,true)<.5)break;return clash(b,p,skip,false)}
 const legal=(b,p)=>{obstacles(b);return clash(b,p,null,false)<1&&p.distanceTo(home(b,n))<=SKY.far+1};
 // najbliższe wolne miejsce przy p (wczytanie zapisu, powrót po pochłonięciu)
 function free(b,p,out){out.copy(p);if(fit(b,out)<1)return out;const g=Math.PI*(3-Math.sqrt(5));
  for(const base of [p,home(b,_h).clone()])for(let k=0;k<=24;k++)for(let i=0;i<26;i++){const y=1-2*(i+.5)/26,r=Math.sqrt(1-y*y),w=rad(b)*k*.5;out.set(Math.cos(i*g)*r,y,Math.sin(i*g)*r).multiplyScalar(w).add(base);if(legal(b,out))return out}
  return home(b,out)}
 /* ruch do p przez jedną klatkę: tylko legalne miejsce albo mniej nielegalne niż dotąd; zwraca faktyczny krok w b0 */
 let slid=0;function move(b,p,v,skip){_p.copy(p);const w=fit(b,_p,skip);slid=_p.distanceTo(p);if(w>=1&&w>=clash(b,b.ctr,skip,false)){v?.multiplyScalar(.5);return 0}
  // część prędkości skierowana w przeszkodę znika, więc planeta ześlizguje się po granicy
  if(v){a.subVectors(_p,p);const l=a.length();if(l>1){a.multiplyScalar(1/l);const k=v.dot(a);if(k<0)v.addScaledVector(a,-k)}}
  b0.subVectors(_p,b.ctr);const L=b0.length();shift(b,b0);return L}
 // ————— ochrona —————
 function quest(b){const o=F.quest,s=F.storyObj?.target;return !!(o&&!o.done&&(o.type==='ice'&&b.n==='LODOWA'||o.type==='nav'&&!b.eco)||s?.kind==='planet'&&s.name===b.n)&&!b.made}
 function convoyOf(b){return F.storyRaid?.cv&&(F.storyRaid.cv.A===b||F.storyRaid.cv.B===b)||F.refugee&&!F.refugee.done&&(F.refugee.cv.A===b||F.refugee.cv.B===b)}
 const war=b=>{const s=F.dominion?.fighting&&F.dominion.target;return !!s&&!!b.sites?.includes(s)};
 // '' = wolno ruszyć
 function lock(b){if(!whole(b))return 'PLANETA W ROZPADZIE';if(F.landed===b||F.life?.trip?.b===b)return 'STOISZ NA TEJ PLANECIE';if(keepers(b).some(k=>k.sanct&&F.landed===k.sanct.W))return 'STOISZ W SANKTUARIUM TEJ PLANETY';
  if(alt(b)<b.R*SKY.near)return 'ZA BLISKO · odleć od powierzchni';if(convoyOf(b))return 'KTOŚ LECI NA TĘ PLANETĘ';if(war(b))return 'TRWA OBRONA OSADY';if(F.quest&&!F.quest.done&&F.quest.type==='nav'&&!b.eco&&!b.made)return 'TRWA ZADANIE NA TEJ PLANECIE';return ''}
 // '' = wolno zniszczyć
 function shield(b){return whole(b)&&!lock(b)&&!quest(b)&&!keepers(b).some(k=>k.sanct&&H.pos.distanceTo(k.sanct.O)<6000)?'':quest(b)?'TRWA ZADANIE NA TEJ PLANECIE':lock(b)||'PLANETA CHRONIONA'}
 // ————— celowanie —————
 const ray=()=>cd.set(0,0,-1).applyQuaternion(camera.quaternion);
 function hitT(p,r){a.subVectors(p,camera.position);const k=a.dot(cd),h=k*k-a.lengthSq()+r*r;return k>0&&h>0?k-Math.sqrt(h):-1}
 function pick(skip){ray();let best=null,bt=1e9;for(const b of F.planets){if(b===skip||b.absT>0||b.cutT>0)continue;const t=hitT(b.ctr,rad(b)*1.03);if(t<0||t>=bt)continue;bt=t;best=b}
  st.far=!!best&&alt(best)>best.R*SKY.reach;if(!best||st.far)return null;return {kind:'planet',o:best,p:best.ctr,r:rad(best),d:bt}}
 const body=b=>({kind:'planet',o:b,p:b.ctr,v:V(),r:rad(b),m:massOf(b)});
 function begin(s){const b=s.b.o;b.grip=1;a.subVectors(b.ctr,H.pos);s.dist=a.length()/rad(b);s.rel=a.clone().normalize().applyQuaternion(q.copy(camera.quaternion).invert());s.cast=SKY.cast;s.paid=false;s.wedge=0;st.count.grab++;moving.set(b,{b,v:s.b.v,mode:'held',t:0,m:s.b.m,s});}
 const vmaxOf=m=>SKY.speed/Math.pow(m,.08),amaxOf=m=>SKY.force/Math.pow(m,.15),wOf=m=>1.15/Math.pow(m,.06);
 /* cel trzymanej planety: kierunek z chwili chwytu niesiony przez kamerę, odległość w promieniach planety */
 // dwie planety stają po bokach kadru, w rozstawie span (krotność sumy promieni)
 let span=SKY.span[2];const mate=s=>{for(const m of moving.values())if(m.s&&m.s!==s&&m.s.k>=1&&m.s.mode==='hold')return m.s;return null};
 function anchor(s,out){const o=s.k>=1&&s.mode==='hold'?mate(s):null;
  if(o){if(s.mate!==o){if(o.mate!==s){span=SKY.span[2];s.lr=a.subVectors(s.b.p,o.b.p).dot(b0.set(1,0,0).applyQuaternion(camera.quaternion))>=0?1:-1;o.lr=-s.lr}s.mate=o}
   const w=(s.b.r+o.b.r)*span*.5,D=Math.max((s.dist*s.b.r+o.dist*o.b.r)*.5,(w+Math.max(s.b.r,o.b.r))*1.5);out.set(s.lr*w,D*.06,-D).applyQuaternion(camera.quaternion).add(H.pos);
   // jedna oparta o obce ciało: druga ustępuje, więc rozstaw pozostaje osiągalny
   if(o.wedge>.01)out.addScaledVector(a.set(o.lr*w,D*.06,-D).applyQuaternion(camera.quaternion).add(H.pos).sub(o.b.p),-.9*o.wedge);return out}
  s.mate=null;return out.copy(s.rel).applyQuaternion(camera.quaternion).multiplyScalar(s.dist*s.b.r).add(H.pos)}
 // zwraca powód zerwania albo ''
 function hold(s,dt){const b=s.b.o,m=moving.get(b);if(!m||m.s!==s||!whole(b))return 'planeta stracona';
  if(s.k<1){s.k=Math.min(1,s.k+dt/s.cast);s.ten=.2+.5*s.k;if(s.k<1)return '';const no=lock(b);if(no){say(no,1.8);return 'chroniona'}if(!X.pay(costOf(s.b.m).grab)){X.poor();return 'energia'}s.paid=true;anchor(s,s.pt);tone(52,38,1.1,'sine',.24);tone(160,70,.6,'triangle',.1);S.shake=Math.max(S.shake,.32);say((b.n||'PLANETA')+' ROZWIĄZANA Z ORBITY',2.2)}
  if(s.mode==='smash')return '';
  if(!X.drain(costOf(s.b.m).hold*dt)){say('ENERGIA WYCZERPANA');return 'energia'}
  anchor(s,_q);const B=s.b;_p.copy(b.ctr);seek(_p,B.v,_q,null,wOf(B.m),amaxOf(B.m),dt,vmaxOf(B.m));m.t+=dt;move(b,_p.clone(),B.v,null);s.wedge+=((slid>1?1:0)-s.wedge)*(1-Math.exp(-3*dt));B.r=rad(b);
  const lag=b.ctr.distanceTo(_q)/B.r;s.ten+=(clamp(.18+lag*.35+B.v.length()/vmaxOf(B.m)*.4,0,.95)-s.ten)*(1-Math.exp(-4*dt));return ''}
 const wheel=(s,k)=>{if(s.mate){span=clamp(span+k*.05,SKY.span[0],SKY.span[1]);return}s.dist=clamp(s.dist+k*.25,SKY.dist[0],SKY.dist[1])};
 function rest(b){const m=moving.get(b);if(!m)return;moving.delete(b);b.grip=0;b.mine=false;st.count.moved++;if(!m.quiet&&F.loaded)F.save?.()}
 // odłożenie: dobieg z hamowaniem, potem planeta stoi w nowym miejscu
 function let0(B){const m=moving.get(B.o);if(!m)return;if(m.s&&!m.s.paid){moving.delete(m.b);m.b.grip=0;return}m.mode='coast';m.t=0;m.s=null;m.v.clampLength(0,2600)}
 // ————— wyrzut —————
 // cel pod celownikiem: inna planeta, czarna dziura albo punkt daleko na promieniu
 function target(b){ray();let best=null,k=1e9;for(const w of F.planets)if(w!==b&&whole(w)){const t=hitT(w.ctr,rad(w)*1.05);if(t>0&&t<k){k=t;best={kind:'planet',o:w,p:w.ctr}}}
  for(const h of F.bhs||[]){a.subVectors(h.ctr,camera.position);const l=a.length();if(l<k&&Math.acos(clamp(a.dot(cd)/l,-1,1))<Math.max(.045,h.Rs*3/l)){k=l;best={kind:'hole',o:h,p:h.ctr}}}return best}
 const aimV=V();function velocity(b,out){const t=target(b),m=massOf(b);if(t)out.subVectors(t.p,b.ctr);else out.copy(camera.position).addScaledVector(cd,Math.max(6*rad(b),b.ctr.distanceTo(camera.position)+4*rad(b))).sub(b.ctr);out.normalize().multiplyScalar(vmaxOf(m)*1.1);return t}
 function hurl(B){const b=B.o,m=moving.get(b);if(!m)return false;const t=velocity(b,m.v),lv=X.level();let skip=null;
  if(t&&lv>=5){const no=t.kind==='planet'?shield(b)||shield(t.o):holeLock(b);if(no)say(no+' · planeta ją ominie',2.4);else skip=t.o}else if(t)say('POZIOM V zderza światy · planeta ominie cel',2.2);
  m.mode='thrown';m.t=0;m.s=null;m.skip=skip;st.count.thrown++;tone(90,30,1.2,'triangle',.24);G.SFX.boom?.(1.3);S.shake=Math.max(S.shake,.5);fx.push(b,m.v);return true}
 const holeLock=b=>shield(b)||(keepers(b).length?'STRAŻNIK TRZYMA TĘ PLANETĘ Z DALA OD DZIURY':'');
 const DRAG=.22,LIFE=7;
 function preview(b,pts,N,lead=0){const t=velocity(b,aimV),lv=X.level();_q.copy(b.ctr);let k=0,hit=0;const h=.12;for(;k<N;k++){pts[k].copy(_q);if(t){const r=t.kind==='hole'?t.o.Rs*9+rad(b):rad(b)+rad(t.o);if(_q.distanceTo(t.p)<r){hit=1;k++;break}}
   aimV.multiplyScalar(Math.exp(-DRAG*h));_q.addScaledVector(aimV,h)}return {n:k,hit:hit&&lv>=5,end:_q,t}}
 // ————— zderzenie —————
 function canSmash(P,Q){if(st.cd>0)return 'NIEBO DRŻY · jeszcze '+Math.ceil(st.cd)+' s';for(const B of [P,Q]){const no=shield(B.o);if(no)return no}return ''}
 function smash(P,Q){const no=canSmash(P,Q);if(no){say(no,2);return false}if(!X.pay(SKY.smash)){X.poor();return false}
  tag(P.o);tag(Q.o);for(const [B,O] of [[P,Q],[Q,P]]){const m=moving.get(B.o);m.mode='smash';m.t=0;m.skip=O.o}tone(40,120,2.4,'sawtooth',.12);say('ŁAMACZ ŚWIATÓW',2.4);return true}
 const pred=(P,Q)=>{const g=Math.max(0,P.p.distanceTo(Q.p)-P.r-Q.r),acc=3400*(1/Math.pow(P.m,.2)+1/Math.pow(Q.m,.2)),v=Math.min(Math.sqrt(2*acc*g),vmaxOf(P.m)+vmaxOf(Q.m));return outcomeOf(pair(P.o,Q.o,v,0))};
 function pair(x,y,v,sin){const k=b=>SKY.strength[b.n]??1.1;return {m1:massOf(x),m2:massOf(y),r1:rad(x),r2:rad(y),v,sin,k:Math.min(k(x),k(y)),small:!!(massOf(x)<massOf(y)?x:y).made}}
 const tell=b=>{if(b.eco&&b.sites?.length)F.memory?.record?.('faction_attacked',{faction:{NEMEA:'nemea',SARGA:'sarga',VELIN:'velin'}[b.n]||b.n,x:{how:'zderzenie'}})};
 function bump(x,y,v1,v2){const p=V().subVectors(y.ctr,x.ctr).normalize(),r1=rad(x),r2=rad(y),pt=x.ctr.clone().addScaledVector(p,r1),rel=V().subVectors(v1,v2),vn=rel.dot(p),v=Math.max(1,rel.length()),sin=clamp(Math.sqrt(Math.max(0,v*v-vn*vn))/v,0,1),o=outcomeOf(pair(x,y,v,sin));return {p,pt,rel,vn,v,sin,o}}
 /* jeden skutek na zderzenie: rany, odłamki, rozpad istniejącą animacją F.cleave (wraca po 75 s jak dotąd), połączenie istniejącym pochłonięciem */
 function impact(x,y){const mx=moving.get(x),my=moving.get(y),v1=(mx?.v||ZERO).clone(),v2=(my?.v||ZERO).clone(),I=bump(x,y,v1,v2),{p,pt,o}=I,light=massOf(x)<massOf(y)?x:y,heavy=light===x?y:x,safe=shield(x)||shield(y);let kind=safe?'graze':o.kind;
  st.count.hit++;st.last={kind,x:o.x,v:I.v,sin:I.sin,a:x.n,b:y.n,safe};st.cd=SKY.cool;
  const m1=massOf(x),m2=massOf(y),j=(1.25)*Math.max(0,I.vn)*m1*m2/(m1+m2),gone=new Set(kind==='catastrophic'?[x,y]:kind==='major'?[light]:kind==='merge'?[light]:[]);
  tag(x);tag(y);apart.set(key(x,y),{d0:x.ctr.distanceTo(y.ctr),t:0,T:4,x,y});
  for(const [b,v,m,s] of [[x,v1,m1,-1],[y,v2,m2,1]]){if(gone.has(b)){moving.delete(b);b.grip=0;b.mine=false;continue}
   v.addScaledVector(p,s*j/m).clampLength(0,2400);if(b===F.landed||alt(b)<b.R*SKY.near){moving.delete(b);continue}
   const e=moving.get(b)||{b,m};e.v=e.v||V();e.v.copy(v);e.mode='coast';e.t=0;e.s=null;e.skip=null;moving.set(b,e)}
  const pow={graze:.35,surface:.6,partial:.85,major:1,catastrophic:1.15,merge:.7}[kind]*(safe?.4:1),rm=Math.min(rad(x),rad(y));
  X.blast?.(pt,rm*(.45+.35*pow),4.2);fx.collide({x,y,p,pt,pow,kind,rm,survivor:kind==='catastrophic'?null:heavy,gone});
  if(!safe&&kind!=='merge')for(const b of [x,y])if(!gone.has(b))tell(b);
  if(kind==='merge'){st.count.merge++;const g=new T.Object3D();g.position.copy(heavy.ctr).addScaledVector(p,light===x?-rad(heavy)*.98:rad(heavy)*.98);swallow(light,{fixed:true,ph:0,g,rc:rad(light)*.4,flare:0})}
  else for(const b of gone){ // cięcie poprzecznie do osi uderzenia i do widoku: połówki rozchodzą się w kadrze
   a.subVectors(b.ctr,camera.position).normalize();n.crossVectors(p,a);if(n.lengthSq()<.01)n.crossVectors(p,V(0,1,0));if(n.lengthSq()<.01)n.set(1,0,0);n.normalize();b.off&&(b.fell=1);F.cleave(b,n.clone(),b===x?p.clone().negate():p.clone(),0);if(b.cutT>0)st.count.cleave++}
  S.shake=Math.max(S.shake,.9);const near=clamp(1.5-pt.distanceTo(H.pos)/160000,.5,1.4);G.SFX.boom?.(2.2*near);tone(46,18,3.4,'sine',.34*near);tone(120,24,1.8,'triangle',.2*near);
  say(safe?'PLANETY SIĘ ODBIJAJĄ · '+safe:NAMES[kind],3.2);return kind}
 function swallow(b,s){moving.delete(b);b.grip=0;b.mine=false;b.fell=1;b.absT=1;b.absS=s;b.absPh=0;b.absK=0;b.absTo=null;b.absP=null;if(!(b.cutT>0))b.cutT=1e-6;if(b.atmM)b.atmM.visible=false}
 // ————— klatka —————
 function step(dt){st.cd=Math.max(0,st.cd-dt);
  for(const [k,x] of apart){x.t+=dt;if(x.t>x.T+1||!F.planets.includes(x.x)||!F.planets.includes(x.y))apart.delete(k)}
  for(const m of [...moving.values()]){const b=m.b;if(moving.get(b)!==m||m.mode==='held')continue;if(!whole(b)){moving.delete(b);b.grip=0;continue}m.t+=dt;
   const N=Math.max(1,Math.ceil(dt/SKY.step-1e-6)),h=dt/N;
   if(m.mode==='smash'){const o=moving.get(m.skip);if(!o||o.mode!=='smash'){part(b,m.skip);m.mode='coast';m.t=0;m.skip=null;continue}
    if(b.uid>o.b.uid)continue; // para liczona raz
    let hit=false;_p.copy(b.ctr);_q.copy(o.b.ctr);const R=rad(b)+rad(o.b),k1=3400/Math.pow(m.m,.2),k2=3400/Math.pow(o.m,.2);
    for(let i=0;i<N&&!hit;i++){a.subVectors(_q,_p).normalize();for(const [e,s,k] of [[m,1,k1],[o,-1,k2]]){const w=e.v.dot(a)*s;e.v.addScaledVector(a,s*((w>0?w:w*Math.exp(-3*h))-w+k*h));e.v.clampLength(0,vmaxOf(e.m))}_p.addScaledVector(m.v,h);_q.addScaledVector(o.v,h);hit=_p.distanceTo(_q)<=R}
    const p1=_p.clone(),p2=_q.clone();fx.press(b,o.b,p1.distanceTo(p2)-R);move(b,p1,m.v,o.b);move(o.b,p2,o.v,b);
    if(hit||b.ctr.distanceTo(o.b.ctr)<=R*1.002)impact(b,o.b);else if(m.t>14){part(b,o.b);for(const e of [m,o]){e.mode='coast';e.t=0;e.skip=null}say('ŚWIATY SIĘ ROZMINĘŁY')}
    continue}
   if(m.mode==='thrown'){_p.copy(b.ctr);let hit=null;for(let i=0;i<N&&!hit;i++){m.v.multiplyScalar(Math.exp(-DRAG*h));_p.addScaledVector(m.v,h);const w=m.skip;if(w){if(w.Rs){if(_p.distanceTo(w.ctr)<w.Rs*9+rad(b))hit=w}else if(whole(w)&&_p.distanceTo(w.ctr)<=rad(b)+rad(w))hit=w}}
    if(m.skip&&!m.skip.Rs)fx.press(b,m.skip,_p.distanceTo(m.skip.ctr)-rad(b)-rad(m.skip));move(b,_p.clone(),m.v,m.skip);
    if(hit){if(hit.Rs){if(holeLock(b))m.skip=null;else{st.count.hole++;st.last={kind:'hole',a:b.n,b:hit.n};say((b.n||'PLANETA')+' ZNIKA W CZARNEJ DZIURZE',3);swallow(b,hit.fs||{fixed:true,ph:0,g:Object.assign(new T.Object3D(),{}),rc:hit.Rs*2.4,flare:0});if(!hit.fs)b.absS.g.position.copy(hit.ctr);continue}}else{impact(b,hit);continue}}
    if(m.t>LIFE||m.v.lengthSq()<9e4){if(m.skip&&!m.skip.Rs)part(b,m.skip);m.mode='coast';m.t=0;m.skip=null}continue}
   // dobieg; bohater nisko nad planetą, lądowanie albo podróż na nią zatrzymuje ją od razu
   const low=alt(b)<b.R*.55||F.landed===b||F.life?.trip?.b===b||keepers(b).some(k=>k.sanct&&F.landed===k.sanct.W),r=low?16:1.1;
   _p.copy(b.ctr);const v0=c.copy(m.v).clone();m.v.multiplyScalar(Math.exp(-r*dt));_p.addScaledVector(v0,(1-Math.exp(-r*dt))/r);
   const w=F.landed===b||keepers(b).some(k=>k.sanct&&F.landed===k.sanct.W)?1:sm(1,.5,alt(b)/b.R),x=b.ctr.clone();move(b,_p.clone(),m.v,null);
   if(w>0&&!F.dock){a.subVectors(b.ctr,x).multiplyScalar(w);H.pos.add(a);camera.position.add(a);if(!F.landed)F.sweepOk=false}
   if(m.v.length()<25&&legalNow(b)){m.v.set(0,0,0);rest(b)}else if(m.t>12){free(b,b.ctr.clone(),_q);b0.subVectors(_q,b.ctr);shift(b,b0);rest(b)}}
  // planeta, która zniknęła (rozpad, czarna dziura), wraca tylko w wolne miejsce; po czarnej dziurze na swoją orbitę
  for(const b of F.planets)if(b.fell&&b.absT>0&&b.absPh===2&&b.absWait<1){b.fell=0;const p=b.absS?.fixed?home(b,V()):b.ctr.clone();b0.subVectors(free(b,p,_q),b.ctr);if(b0.lengthSq()>1){shift(b,b0);st.count.home++}}
  fx.update(dt)}
 const legalNow=b=>{obstacles(b);if(clash(b,b.ctr,null,false)>=1)return false;for(const x of apart.values())if((x.x===b||x.y===b)&&x.t<x.T)return false;return true};
 function part(x,y){if(!y||y.Rs)return;tag(x);tag(y);const k=key(x,y),l=x.ctr.distanceTo(y.ctr);if(!apart.has(k)&&l<(rad(x)+rad(y))*SKY.air+SKY.gap)apart.set(k,{d0:l,t:0,T:4,x,y})}
 // natychmiastowe zatrzymanie wszystkiego w legalnym miejscu (odrodzenie, reset, nowa gra)
 function halt(){apart.clear();for(const m of [...moving.values()]){moving.delete(m.b);m.b.grip=0;m.b.mine=false;if(!whole(m.b))continue;free(m.b,m.b.ctr.clone(),_q);b0.subVectors(_q,m.b.ctr);shift(m.b,b0)}}
 // ————— zapis: samo przesunięcie od układu fabularnego —————
 function save(){const o={};let k=0;for(const b of F.planets){const v=b.off,id=b.made?b.memId&&'#'+b.memId:b.n;if(!v||!id||v.lengthSq()<1||b.absS?.fixed)continue;o[id]=[v.x,v.y,v.z].map(x=>Math.round(x*10)/10);k++}return k?o:null}
 function load(o){fx.clear();apart.clear();moving.clear();made.clear();const ok=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)&&Math.hypot(...v)<=SKY.far+1;
  if(o&&typeof o==='object')for(const [k,v] of Object.entries(o))if(k[0]==='#'&&ok(v))made.set(k.slice(1),V(...v));
  // najpierw wszystkie na zapisane miejsca, potem sprawdzenie: kolejność planet w zapisie nie ma znaczenia
  for(const b of F.planets){if(b.made||b.absT>0)continue;const v=o&&typeof o==='object'&&ok(o[b.n])?V(...o[b.n]):V();v.sub(off(b));if(v.lengthSq()>1e-12)shift(b,v)}
  for(const b of F.planets){if(b.made||b.absT>0||!(off(b).lengthSq()>1))continue;obstacles(b);if(clash(b,b.ctr,null,false)>=1||b.ctr.distanceTo(home(b,n))>SKY.far+1){free(b,b.ctr.clone(),_q);b0.subVectors(_q,b.ctr);shift(b,b0);st.count.fixed++}}}
 // stworzona planeta odtwarzana z pamięci świata: od razu w przesuniętym miejscu
 function madeAt(id,p){const v=made.get(id);return v?p.clone().add(v):p}
 function madeOff(b){const v=made.get(b.memId);if(v){off(b).copy(v);b.grp.position.copy(v)}}
 return {st,SKY,moving,apart,fx,shift,pick,body,begin,hold,anchor,wheel,let:let0,hurl,preview,smash,canSmash,pred,impact,lock,shield,holeLock,legal,free,fit,step,halt,save,load,madeAt,madeOff,whole,keepers,massOf,swallow,adopt,get busy(){return moving.size}}
}
