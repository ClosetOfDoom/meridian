// GRAWITACJA (F.grav): jeden silnik chwytu dla trzech mocy ręki bohatera.
//  CHWYT      V przytrzymane na skale: skała wisi przed dłonią; kółko = bliżej / dalej (do końca = Pancerz: skały krążą i przyjmują pociski),
//             LPM = rzut po widocznym torze, PPM = druga skała, PPM z dwiema = zderzenie; puszczenie V, Z albo Esc = bezpieczne odłożenie
//  LARIAT     V na wrogu, statku, bossie, podporze: splot włókien zaciska pętlę. Mały wróg leci do bohatera, bohater leci do dużego celu,
//             średni statek zmienia tor, odsłonięty Lewiatan zostaje chwilę związany, nadwątlona podpora wychodzi z posad
//  PĘD        V w ostatniej chwili przed nadlatującą skałą: wyciągnięta dłoń ją zatrzymuje, energia idzie do magazynu pierścienia
//             (wspólnego z Aureolą) i zasila JEDNO z: Shift zryw, LPM cięcie, F tarcza, F+LPM fala, LPM ze skałą w dłoni odrzut
// Krótkie V = szarpnięcie (mały cel leci do bohatera). Przy broni Stwórca V dalej wybiera typ planety (free.js).
//
// Ruch: regulator dojścia o tłumieniu krytycznym z limitem siły (przyspieszenie = siła poziomu / masa), stały krok wewnętrzny 1/120 s,
// więc 30, 60 i 120 Hz dają ten sam tor, a dt 0,1 s jest stabilne. Skała w chwycie: o.grip (tor liczymy tutaj, nie wzór orbity) i
// o.mine (nie zderza się z bohaterem ani ze statkami przez stare reguły). Po odłożeniu wraca na orbitę liczoną wzorem (orbits.adopt).
//
// PLANETY (poziomy IV i V): ciało kind 'planet', ruch, ochrona, zderzenia i zapis położenia w motion/celestial-grip.js (F.grav.sky); tutaj tylko wejście,
// poza, sploty i podpisy.
import * as T from 'three';
import {gravityFx,PATH} from './gravity-fx.js';
import {meteors} from './meteor-swarm.js';
import {controls} from './controls.js';
import {celestial,costOf as skyCost,NAMES as SKYN} from './celestial-grip.js';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const RULE={tap:.25,cone:.10,range:[520,640,760,760,760],mass:[3.4,8.6,80,80,80],force:[1700,4200,9500,9500,9500],shield:[2,4,6,6,6],need:[0,10,30,55,90],
 dist:{start:62,min:0,max:210,step:26},steal:{window:.95,perfect:.32},charge:{keep:6,decay:12},lasso:{range:[460,560,680,680,680],life:9,bossCd:14,bind:1.6},step:1/120,point:2.25};
export const massOf=s=>Math.pow(s/20,3);
// koszt z energii pierścienia (wspólnej z tarczą): chwyt, trzymanie na sekundę, rzut
export const costOf=m=>({grab:4+3*Math.sqrt(m),hold:.9+1.05*Math.sqrt(m),fling:3+2*Math.sqrt(m)});
export const speedOf=(m,k=0)=>clamp(380/Math.pow(m,.15),230,440)*(1+.6*k);
// obrażenia z pędu: rosną z masą i prędkością względną, z twardym limitem
export const damageOf=(m,v,k=0)=>Math.min(13+4*k,3.1*Math.sqrt(m)*v/320*(1+.45*k));
/* dojście do celu to (poruszającego się z tv) z limitem przyspieszenia: blisko a = −w²x − 2wv (tłumienie krytyczne), daleko prędkość z drogi hamowania */
const _x=new T.Vector3(),_d=new T.Vector3();
export function seek(p,v,to,tv,w,amax,dt,vmax=560){
 const n=Math.max(1,Math.ceil(dt/RULE.step-1e-6)),h=dt/n;
 for(let i=0;i<n;i++){_x.copy(to);if(tv)_x.addScaledVector(tv,-(n-1-i)*h);_x.sub(p);const L=_x.length(),sp=Math.min(w*.5*L,Math.sqrt(1.1*amax*L),vmax);
  if(L>1e-6)_x.multiplyScalar(sp/L);if(tv)_x.add(tv);_d.subVectors(_x,v).multiplyScalar(2*w);const a=_d.length();if(a>amax)_d.multiplyScalar(amax/a);
  v.addScaledVector(_d,h);p.addScaledVector(v,h)}}
export function gravity(G,F){
 const {S,H,camera,burst,SFX}=G,A=F.aureola,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),fx=gravityFx(G),rnd=G.rnd;
 const st={key:false,t:0,wpn:0,base:0,charge:0,chargeT:0,cut:null,note:'',noteT:0,bossCd:0,fling:0,flingSide:1,pose:[0,0],inc:null,ctl:false,shieldT:0,orbitA:0,recoil:0,lean:0,halo:false,stealK:0,smashT:0,ms:0,preview:{n:0,hit:false,end:V()},
  count:{grab:0,throw:0,hit:0,clash:0,steal:0,perfect:0,lasso:0,snap:0,drop:0,tear:0,yank:0,shield:0,blocked:0,dash:0,cut:0,broken:0},last:null};
 const slots=[null,null],shield=[],flying=[],loose=[],ghost=[null,null];let L=null;
 const a=V(),b=V(),c=V(),d=V(),e=V(),n=V(),cd=V(),aimP=V(),tv=V(),seg=V(),lastH=H.pos.clone(),delta=V(),q=new T.Quaternion(),hands=[V(),V()],ZERO=V(),X1=V(1,0,0);
 const say=(s,t=1.5)=>{st.note=s;st.noteT=t},tone=(f0,f1,s,k,v)=>G.AU?.tone?.(f0,f1,s,k,v);
 const newId=()=>F.damage.newId();
 // ————— poziom: z dotychczasowych liczników (zniszczone statki, sojusze, pokonany boss) —————
 const points=()=>st.base+(F.kills|0)+5*(F.beings?.filter(x=>x.ally).length||0)+(F.memory?.has?.('boss_defeated')?12:0);
 const level=()=>{const p=points();let l=1;for(let i=1;i<5;i++)if(p>=RULE.need[i])l=i+1;return l};
 const flightOk=()=>!F.landed&&!F.dock;
 const free=()=>S.mode==='free'&&S.running!==false&&!S.over&&!F.talk&&!window.__PAUSE&&!F.dock&&!F.swim&&!F.life?.trip&&!F.jcOn&&!(F.megaT>0)&&!F.style?.active&&!(F.lift>0);
 const held=()=>slots[0]||slots[1],busy=()=>!!(slots[0]||slots[1]||L);
 // nietykalne: scena fabuły, cumowanie, uchodźcy, konwój z zadania, Arka
 function guarded(s){return !!(s.noLock||s===F.dock||F.refugee?.cv?.units.includes(s)||F.storyRaid?.cv?.units.includes(s)||s===F.saga?.dbg?.ark?.e||F.eco?.convoys?.some(k=>(k.refugees||k.hunted)&&k.units.includes(s)))}
 // ————— ciała —————
 function body(t){if(t.kind==='rock')return {kind:'rock',o:t.o,p:t.o.p,v:V(),r:t.o.s,m:massOf(t.o.s)};
  if(t.kind==='junk'){F.orbits.swing(t.o,t.o.p);return {kind:'junk',o:t.o,p:t.o.p,v:V(),r:t.o.scale*1.5,m:Math.max(.08,massOf(t.o.scale*1.5)*.45)}}return null}
 const own=B=>{B.o.grip=1;B.o.mine=true},alive=B=>B.o.alive!==false,free0=B=>{B.o.grip=0;B.o.mine=false};
 // koniec sterowania: ciało wraca do ruchu liczonego wzorem, bez skoku
 function settle(B){const o=B.o;free0(B);if(!alive(B))return;
  if(B.kind==='junk'||o.plane)F.orbits.adopt(o);else{const sp=o.orb*o.rr;o.a=Math.atan2(o.p.z,o.p.x);o.rr=Math.hypot(o.p.x,o.p.z);o.orb=clamp(sp,-45,45)/Math.max(o.rr,300)}}
 function shatter(B){if(!alive(B)){free0(B);return}st.count.broken++;free0(B);
  if(B.kind==='rock'){const i=G.A.indexOf(B.o);if(i>=0)G.astBreak(i,0)}else{B.o.alive=false;burst(B.p,16,150,.8,4,0xd7bd88);SFX.boom?.(.4)}}
 const drift=(B,cap=55)=>{B.v.clampLength(0,cap);loose.push({b:B,t:0})};
 // ————— celowanie: promień kamery, tak jak celownik na ekranie —————
 const ray=()=>cd.set(0,0,-1).applyQuaternion(camera.quaternion);
 function score(p,r){a.subVectors(p,camera.position);const l=a.length();if(l<1)return 9;return Math.acos(clamp(a.dot(cd)/l,-1,1))-Math.atan2(r,l)}
 function pick({rocks=true,foes=true}={}){
  ray();const lv=level(),R=RULE.range[lv-1],RL=RULE.lasso.range[lv-1];let best=null,bs=RULE.cone;
  const test=(kind,o,p,r,range,bias=0)=>{const g=p.distanceTo(H.pos);if(g-r>range)return;const s=score(p,r);if(s>RULE.cone)return;const k=Math.max(s,-.02)+g*4e-5+bias;if(k<bs){bs=k;best={kind,o,p,r,d:g}}};
  if(rocks&&flightOk()){for(const o of G.A)if(o.alive&&!o.mine)test('rock',o,o.p,o.s,R);
   for(const o of F.orbits.junk)if(o.alive&&!o.mine){F.orbits.swing(o,b);if(b.distanceToSquared(H.pos)<R*R)test('junk',o,b,o.scale*1.3,R,.03)}}
  if(foes){for(const t of F.style.targets(RL+2600)){if(t.kind==='ship'&&(guarded(t.o)||F.landed))continue;
     // długie ciało Lewiatana: liczy się odcinek przy bohaterze, nie środek
     const rg=t.kind==='beast'&&t.o.encounter?.rig;if(rg?.joint)for(let i=9;i<19;i+=3)test(t.kind,t.o,rg.joint(i,V()),t.o.L*.085,RL,-.015);
     test(t.kind,t.o,t.p,t.r*.85,RL,-.015)}
   const z=F.life?.zone;if(z&&F.landed){for(const o of z.people||[])if(o.hostile&&!o.person&&o.hp>0&&o.world)test('mob',o,o.world,3.2,190,-.02);
    for(const o of z.sky?.actors||[])if(o.hostile&&o.hp>0&&o.world)test('sky',o,o.world,4,230,-.02)}
   if(F.near||F.landed)supports(test)}
  return best}
 // element konstrukcji pod celownikiem (promień kamery przez bryły elementów)
 function supports(test){for(const s of F.structure?.list||[]){if(s.removed||!s.alive||s.center.distanceTo(H.pos)>s.radius+230)continue;let bk=1e9,be=null;
  b.copy(camera.position).sub(s.origin).applyQuaternion(s.inv);n.copy(cd).applyQuaternion(s.inv);
  for(const el of s.els){if(!el.alive)continue;let t0=0,t1=420;for(const k of ['x','y','z']){const h=(el.h[k]||.5)+.6,o=b[k]-el.c[k],v=n[k];if(Math.abs(v)<1e-6){if(Math.abs(o)>h)t1=-1;continue}const u=(-h-o)/v,w=(h-o)/v;t0=Math.max(t0,Math.min(u,w));t1=Math.min(t1,Math.max(u,w))}if(t0<=t1&&t0<bk){bk=t0;be=el}}
  if(be)test('support',{s,el:be},V().copy(be.c).applyQuaternion(s.q).add(s.origin),Math.max(3,Math.hypot(be.h.x,be.h.z)),210,.02)}}
 function segDist(p,p0,p1){seg.subVectors(p1,p0);const l=seg.lengthSq(),t=l>0?clamp(d.subVectors(p,p0).dot(seg)/l,0,1):0;return d.copy(p0).addScaledVector(seg,t).distanceTo(p)}
 // odcinek ręka → cel wolny od planet i czarnych dziur
 function clear(p0,p1){
  for(const h of F.bhs||[])if(segDist(h.ctr,p0,p1)<h.Rs*1.02)return false;
  for(const w of F.planets||[]){if(w.absT>0)continue;const R=w.R*(w.size??1);if(segDist(w.ctr,p0,p1)>R*1.3)continue;
   for(let i=1;i<14;i++){e.lerpVectors(p0,p1,i/14).sub(w.ctr);const l=e.length();if(l>R*1.35)continue;if(l<F.heightAt(w,e.multiplyScalar(1/l))-1.5)return false}}
  return true}
 // ————— energia pierścienia —————
 const pay=x=>{if(A.st.over||A.st.energy<x)return false;A.st.energy-=x;A.st.wait=Math.max(A.st.wait,.6);return true};
 const drain=x=>{A.st.energy=Math.max(0,A.st.energy-x);A.st.wait=Math.max(A.st.wait,.6);return A.st.energy>0};
 const halo=on=>{if(on===st.halo)return;st.halo=on;if(on)A.request('ASCENDANT_HALO',{owner:'graw'});else A.release('graw')};
 const POOR='ZA MAŁO ENERGII PIERŚCIENIA';
 // ————— chwyt —————
 function grab(t,side=0){if(t.kind==='planet')return grabSky(t,side);const B=body(t);if(!B)return false;const lv=level();
  if(B.m>RULE.mass[lv-1]){say('ZA CIĘŻKA · potrzebny poziom '+(B.m>RULE.mass[1]?'III':'II'),1.8);snapFx(B.p,.5);if(B.kind==='junk')F.orbits.adopt(B.o);return false}
  if(!pay(costOf(B.m).grab)){say(POOR);if(B.kind==='junk')F.orbits.adopt(B.o);return false}
  own(B);swarm.forget(B.o);
  slots[side]={b:B,k:0,t:0,dist:RULE.dist.start+B.r*.7,mode:'hold',wind:-1,pt:V(),has:false,cast:clamp(t.d/1500,.09,.34),ten:0,side:side?-1:1,charge:0,seen:0,force:V(0,0,-1)};
  st.count.grab++;halo(true);SFX.sword?.(0);tone(95,210,.35,'sine',.13);return true}
 function grabSky(t,side){const no=sky.lock(t.o),B=sky.body(t.o),lim=sky.SKY.mass[level()-4];if(no){say(no,1.8);return false}if(B.m>lim){say('TEN ŚWIAT JEST ZA CIĘŻKI · potrzebny poziom V',2);return false}if(A.st.over||A.st.energy<sky.costOf(B.m).grab){say(POOR);return false}
  const s={b:B,k:0,t:0,dist:0,mode:'hold',wind:-1,pt:V(),has:true,cast:1,ten:.2,side:side?-1:1,charge:0,seen:0,force:V(0,0,-1)};slots[side]=s;sky.begin(s);halo(true);SFX.sword?.(0);tone(48,92,1.1,'sine',.2);return true}
 const planet=s=>s?.b.kind==='planet';
 // punkt zawieszenia: przed dłonią, z boku celownika, dalej dla dużych
 function anchor(s,out){const B=s.b,two=slots[0]&&slots[1],w=s.wind>=0?-16*sm(0,.13,.13-s.wind):0;
  return out.copy(H.pos).addScaledVector(G.fwd,34+s.dist*.62+B.r*1.05+w).addScaledVector(G.right,s.side*(15+B.r*(two?.95:.80)+s.dist*.07)).addScaledVector(G.up,7+B.r*.22+Math.sin(S.t*1.4+s.side)*1.6)}
 const amaxOf=m=>clamp(RULE.force[level()-1]/m,190,2200),wOf=m=>clamp(8.5/Math.pow(m,.2),3.4,9.5);
 function stepSlot(i,dt){const s=slots[i];if(!s)return;const B=s.b;s.t+=dt;
  if(planet(s)){const why=sky.hold(s,dt);if(why){if(s.k<1)release(i);else lose(i,why)}return}
  if(!alive(B)){lose(i,'cel zniszczony');return}
  if(s.k<1){s.k=Math.min(1,s.k+dt/s.cast);if(s.k<1)return;tone(160,90,.3,'triangle',.12);burst(B.p,16,70+B.r*2,.4,2.4,0xffc860);st.recoil=Math.max(st.recoil,.5)}
  if(s.mode==='brake'){ // Kradzież Pędu: hamowanie tuż przed dłonią
   s.brakeT+=dt;c.copy(H.pos).addScaledVector(s.dir,-(B.r+15));seekHard(B,c,s.w,dt);
   if(s.brakeT>.62){if(st.key){s.mode='hold';s.has=false}else{B.v.copy(s.dir).multiplyScalar(-26);release(i)}}return}
  if(!drain(costOf(B.m).hold*dt)){say('ENERGIA WYCZERPANA');lose(i,'energia');return}
  if(s.mode==='smash')return;
  anchor(s,c);if(!s.has){s.pt.copy(c);s.has=true}tv.subVectors(c,s.pt).multiplyScalar(1/dt).clampLength(0,420);s.pt.copy(c);
  const far=B.p.distanceTo(c);seek(B.p,B.v,c,tv,wOf(B.m),amaxOf(B.m),dt);keepOut(B);
  s.ten+=(clamp(far/170+B.v.length()/900,0,1)*.8-s.ten)*(1-Math.exp(-8*dt));
  if(far>RULE.range[level()-1]*1.7){lose(i,'zerwany');return}
  // zasłonięty przez planetę: sploty puszczają po chwili
  s.seen=clear(H.pos,B.p)?0:s.seen+dt;if(s.seen>.35){say('SPLOT ZERWANY · zasłonięty');lose(i,'zasłona');return}
  if(s.wind>=0){s.wind-=dt;if(s.wind<0)launch(i)}}
 // dokładna sprężyna krytyczna (zatrzymanie pędzącej skały bez przeskoku przez bohatera)
 function seekHard(B,to,w,dt){_x.subVectors(B.p,to);const k=Math.exp(-w*dt);_d.copy(B.v).addScaledVector(_x,w);B.p.copy(to).addScaledVector(_x,k).addScaledVector(_d,dt*k);B.v.addScaledVector(_d,-w*dt).multiplyScalar(k)}
 // trzymana skała nie wchodzi w grunt
 function keepOut(B){const w=F.near;if(!w)return;a.subVectors(B.p,w.ctr);const l=a.length();if(l>w.R*1.6||l<1)return;const h=F.heightAt(w,b.copy(a).multiplyScalar(1/l))+B.r*.8;if(l<h){B.p.copy(w.ctr).addScaledVector(b,h);const vn=B.v.dot(b);if(vn<0)B.v.addScaledVector(b,-vn)}}
 const leave=(i,B,s,t,ten,push)=>{ghost[i]={p:B.p.clone(),r:B.r,t,t0:t,side:s.side,ten,push,mode:0,live:push?B:null}};
 function release(i){const s=slots[i];if(!s)return;slots[i]=null;st.count.drop++;leave(i,s.b,s,.28,.1);if(planet(s))sky.let(s.b);else drift(s.b)}
 function lose(i,why){const s=slots[i];if(!s)return;slots[i]=null;st.count.snap++;st.last=why;leave(i,s.b,s,.22,1);if(planet(s))sky.let(s.b);else if(alive(s.b))drift(s.b);else free0(s.b);snapFx(s.b.p,.7)}
 function snapFx(p,k=1){tone(520,90,.22,'sawtooth',.07*k);if(!F.vfx)return;a.subVectors(p,H.pos);const l=a.length();for(let i=0;i<14;i++){const u=i/14;F.vfx.add.emit(H.pos.x+a.x*u,H.pos.y+a.y*u,H.pos.z+a.z*u,rnd(-40,40),rnd(-40,40),rnd(-40,40),.45,1.7+l*.002,.2,1,.7,.3,.9*k,0,1,0,0,0,2)}}
 function dropAll(){release(0);release(1);if(L)letGo();st.ctl=false;halo(false)}
 // ————— rzut —————
 // najbliższy cel pod celownikiem, z wyprzedzeniem o jego prędkość; inaczej punkt na planecie albo daleko przed bohaterem
 const lk={o:null,p:V(),v:V(),r:0};
 function aimPoint(dt){ray();let best=null,bs=.085;for(const t of F.style.targets(2600)){if(t.kind==='ship'&&guarded(t.o))continue;const s=score(t.p,t.r);if(s<bs){bs=s;best=t}}
  if(best){if(lk.o!==best.o)lk.v.set(0,0,0);else if(dt>0){d.subVectors(best.p,lk.p).multiplyScalar(1/dt);if(d.length()<1600)lk.v.lerp(d,1-Math.exp(-9*dt))}lk.o=best.o;lk.p.copy(best.p);lk.r=best.r;aimP.copy(best.p);return best}
  lk.o=null;aimP.copy(camera.position).addScaledVector(cd,1300);
  for(const w of F.planets||[]){if(w.absT>0)continue;const R=w.R*(w.size??1);a.subVectors(camera.position,w.ctr);const k=a.dot(cd),h=k*k-a.lengthSq()+R*R;if(h>0){const t=-k-Math.sqrt(h);if(t>0&&t<camera.position.distanceTo(aimP))aimP.copy(camera.position).addScaledVector(cd,t)}}
  return null}
 function velocity(B,k,out){const sp=speedOf(B.m,k);b.copy(aimP);if(lk.o)b.addScaledVector(lk.v,clamp(B.p.distanceTo(aimP)/sp,0,3));return out.subVectors(b,B.p).normalize().multiplyScalar(sp)}
 // przyciąganie najbliższej planety: tor rzutu i podgląd liczą to samo
 function pullOf(p,out){out.set(0,0,0);for(const w of F.planets||[]){if(w.absT>0)continue;const R=w.R*(w.size??1);d.subVectors(w.ctr,p);const l=d.length();if(l<R*2.6&&l>1)out.addScaledVector(d,70*(R/l)*(R/l)/l)}return out}
 const sp0=V(),sv0=V(),g0=V();
 function preview(B,charge,alpha,dt){const t=aimPoint(dt);sp0.copy(B.p);velocity(B,charge,sv0);let k=0,hit=false;const h=1/19,w=F.near;
  for(;k<PATH;k++){fx.pathPts[k].copy(sp0);if(t){b.copy(t.p).addScaledVector(lk.v,k*h);if(sp0.distanceTo(b)<t.r*.6+B.r){hit=true;k++;break}}
   if(w&&k%3===0){a.subVectors(sp0,w.ctr);const l=a.length();if(l<w.R*1.4&&l<F.heightAt(w,a.multiplyScalar(1/l))){hit=true;k++;break}}
   sv0.addScaledVector(pullOf(sp0,g0),h);sp0.addScaledVector(sv0,h)}
  fx.setPath(k,alpha,hit,sp0,t?Math.max(t.r*.7,B.r):B.r,camera.position);st.preview.n=k;st.preview.hit=hit;st.preview.end.copy(sp0)}
 function fling(i){const s=slots[i];if(!s||s.k<1||s.wind>=0||s.mode!=='hold')return false;
  if(planet(s)){if(!pay(sky.costOf(s.b.m).fling)){say(POOR);return false}if(!sky.hurl(s.b))return false;slots[i]=null;st.count.throw++;st.fling=.42;st.flingSide=s.side;st.recoil=1.6;leave(i,s.b,s,1.5,.2,true);return true}
  if(!pay(costOf(s.b.m).fling)){say(POOR);return false}
  if(st.charge>=8){s.charge=useCharge();say('ODRZUT PĘDEM')}s.wind=.13;st.fling=.42;st.flingSide=s.side;return true}
 function launch(i){const s=slots[i],B=s.b;slots[i]=null;aimPoint(0);velocity(B,s.charge,B.v);shoot(B,s.charge);leave(i,B,s,1.5,.2,true)}
 function shoot(B,k=0){flying.push({b:B,t:0,k,hit:new Set(),id:newId()});st.count.throw++;st.recoil=1;n.copy(B.v).normalize();
  F.vfx?.ring(B.p,n,{size:B.r*3.2,life:.42,color:0xffc060,prio:2});F.vfx?.flash(B.p,{size:B.r*2.1,life:.14,color:0xffd58a,prio:2});F.vfx?.pulse(B.p,{intensity:5,distance:260,color:0xffb050,life:.25});
  burst(B.p,24,150+B.r*3,.5,3,0xffb040);S.shake=Math.max(S.shake,Math.min(.4,.16+.05*Math.sqrt(B.m)));SFX.boom?.(.35+.12*Math.sqrt(B.m));tone(260,60,.4,'triangle',.16)}
 // jedyne miejsce, w którym skała rani: wspólny system obrażeń F.damage (nagroda gracza, jedno trafienie na numer ataku)
 function wound(t,dmg,p,dir,hid){if(t.kind==='ship'&&guarded(t.o))return false;
  // punkty siły: pancerz, tarcza i odporności celu liczy motion/damage.js; boss ma HP = punkty, więc bez przelicznika
  const r=F.damage.apply(t.o,{amount:dmg*(t.o.boss||t.o.encounter?1:RULE.point),type:'blast',source:'player',dir:dir.clone(),point:p.clone(),id:hid});if(!r)return false;F.style.strike(1);return true}
 function stepFly(dt){if(!flying.length)return;const foes=F.style.targets(5200);
  for(let j=flying.length-1;j>=0;j--){const f=flying[j];if(!f)continue;const B=f.b;f.t+=dt;if(!alive(B)){free0(B);flying.splice(j,1);continue}
   const m=Math.max(1,Math.ceil(dt/RULE.step-1e-6)),h=dt/m;let gone=false;
   for(let i=0;i<m&&!gone;i++){c.copy(B.p);B.v.addScaledVector(pullOf(B.p,g0),h);B.p.addScaledVector(B.v,h);
    for(const t of foes){if(f.hit.has(t.o)||segDist(t.p,c,B.p)>B.r*1.05+t.r*.72)continue;f.hit.add(t.o);
     // statek fabuły: skała odbija się cała (odłamki też ranią), wytraca pęd i odpływa
     if(t.kind==='ship'&&guarded(t.o)){n.subVectors(B.p,t.p).normalize();B.p.copy(t.p).addScaledVector(n,t.r*.72+B.r*1.1);B.v.reflect(n);if(B.v.dot(n)<0)B.v.negate();flying.splice(j,1);drift(B,120);F.vfx?.ring(B.p,n,{size:B.r*4,life:.4,color:0x9fd0ff,prio:2});tone(420,180,.25,'triangle',.1);gone='odbita';break}
     n.copy(B.v).normalize();const v=B.v.length(),dmg=damageOf(B.m,v,f.k);e.copy(B.p).addScaledVector(n,B.r*.8);impact(e,n,B.r,1+f.k);wound(t,dmg,e,n,f.id);st.count.hit++;st.last={dmg,kind:t.kind,type:t.o.type,m:B.m,v};
     if(t.kind==='ship')t.o.ov?.addScaledVector(n,clamp(v*B.m*.5,60,520));
     // ciężka skała przechodzi przez lekki statek i traci pęd; każda inna rozbija się na celu
     if(t.kind==='ship'&&B.m>5&&t.r<60&&v>150)B.v.multiplyScalar(.62);else{shatter(B);gone=true}break}
    if(gone)break;
    if(F.sanct?.strike?.(c,B.p,B.r*.5)){shatter(B);gone=true;break}
    for(const w of F.planets||[]){if(w.absT>0)continue;a.subVectors(B.p,w.ctr);const l=a.length();if(l>w.R*1.4)continue;b.copy(a).multiplyScalar(1/l);if(l<F.heightAt(w,b)+B.r*.35){ground(B,b,f);gone=true;break}}
    if(!gone)for(const w of F.bhs||[])if(B.p.distanceTo(w.ctr)<w.Rs*1.1){shatter(B);gone=true;break}}
   if(!gone)for(const o of G.A){if(!o.alive||o===B.o||o.p.distanceTo(B.p)>=(o.s+B.r)*.95)continue;const other=o.mine?flying.find(x=>x.b.o===o)?.b:null;if(o.mine&&!other)continue;
    clash(B,other||{kind:'rock',o,p:o.p,v:V(),r:o.s,m:massOf(o.s)},f.id);gone=true;break}
   if(gone==='odbita')continue;
   if(gone){free0(B);const k=flying.indexOf(f);if(k>=0)flying.splice(k,1);continue}
   trail(B,f,dt);if(f.t>7){flying.splice(j,1);drift(B,120)}}}
 function trail(B,f,dt){if(!F.vfx||B.p.distanceTo(camera.position)>3000)return;const k=Math.min(9,Math.round(300*dt)+1);for(let i=0;i<k;i++){a.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(B.r*.85);const u=Math.random()*dt,g=.35+.45*Math.random();
  F.vfx.add.emit(B.p.x+a.x-B.v.x*u,B.p.y+a.y-B.v.y*u,B.p.z+a.z-B.v.z*u,B.v.x*.12+a.x*.5,B.v.y*.12+a.y*.5,B.v.z*.12+a.z*.5,.55+.4*Math.random(),B.r*.42,B.r*.05,1,g*.8,.08+.2*f.k,.75,0,1.6,0,0,0,1.2)}}
 function impact(p,dir,r,k=1){fx.blast(p,Math.max(r*1.5*k,p.distanceTo(camera.position)*.055),.8);F.vfx?.flash(p,{size:Math.min(r*2.6*k,p.distanceTo(camera.position)*.16),life:.2,color:0xffcf80,prio:3});F.vfx?.ring(p,dir,{size:r*4.6*k,life:.5,color:0xff9a40,prio:3});F.vfx?.pulse(p,{intensity:9,distance:420,color:0xffa050,life:.35});
  burst(p,46,260+r*4,.9,4.5,0xffa040);burst(p,22,150,.7,6,0xb8a6c4);S.shake=Math.max(S.shake,clamp(.7-p.distanceTo(H.pos)/2600,.12,.55)*Math.min(k,1.4));const go=()=>SFX.boom?.(.9+.25*k);G.AU?.at?G.AU.at(p,go,2600):go()}
 function ground(B,up,f){const p=B.p.clone(),pw=damageOf(B.m,B.v.length(),f.k);impact(p,up,B.r,1);F.structure?.hit?.(p,B.r*1.3,pw);F.solids?.area?.(p,B.r*1.2,pw*.6);F.life?.hit?.(p,B.r+12,pw,null);shatter(B)}
 // ————— zderzenie dwóch mas: rozżarzony styk, pierścień fali, odłamki z istniejącej puli —————
 function clash(X,Y,hid){const p=V().addScaledVector(X.p,Y.r).addScaledVector(Y.p,X.r).multiplyScalar(1/(X.r+Y.r)),ax=V().subVectors(X.p,Y.p).normalize(),r=X.r+Y.r,vr=e.subVectors(X.v,Y.v).length(),mm=Math.min(12,X.m+Y.m);
  st.count.clash++;const rk=F.combat?.rocks,n0=rk?.stats.spawned||0;shatter(X);shatter(Y);
  if(rk){const it=rk.items,k=Math.min(it.length,rk.stats.spawned-n0);for(let i=it.length-k;i<it.length;i++){const x=it[i];x.hot=1;x.v.addScaledVector(ax,-x.v.dot(ax)*.6).multiplyScalar(1.25)}}
  F.vfx?.flash(p,{size:Math.min(r*.8,p.distanceTo(camera.position)*.08),life:.16,color:0x7a3408,prio:3});fx.blast(p,r*1.15,1.1);d.subVectors(camera.position,p).normalize().multiplyScalar(.9).addScaledVector(ax,.55).normalize();F.vfx?.ring(p,d,{size:r*4.2,life:.9,color:0x4a2004,prio:3});F.vfx?.ring(p,d,{size:r*2.8,life:.5,color:0x0c2448,prio:3});F.vfx?.pulse(p,{intensity:6,distance:700,color:0xff9a48,life:.6});
  if(F.vfx){const k=F.vfx.count(170,p,30);for(let i=0;i<k;i++){a.set(rnd(-1,1),rnd(-1,1),rnd(-1,1));a.addScaledVector(ax,-a.dot(ax)*.82).normalize().multiplyScalar(rnd(90,420));F.vfx.add.emit(p.x,p.y,p.z,a.x,a.y,a.z,rnd(.5,1.7),rnd(1.4,r*.09+2),.3,1,rnd(.2,.5),.05,1,0,2.6,0,0,0,1.5)}
   const kd=F.vfx.count(30,p,8);for(let i=0;i<kd;i++)F.vfx.dust.emit(p.x+rnd(-r,r)*.4,p.y+rnd(-r,r)*.4,p.z+rnd(-r,r)*.4,rnd(-60,60),rnd(-60,60),rnd(-60,60),rnd(1.2,2.4),r*.22,r*.6,.16,.10,.13,.22,0,1,0,0,0,1)}
  S.shake=Math.max(S.shake,clamp(.95-p.distanceTo(H.pos)/2200,.2,.8));const go=()=>{SFX.boom?.(1.8);tone(70,28,.9,'sine',.24)};G.AU?.at?G.AU.at(p,go,3200):go();
  const R=70+r*1.9,dm=Math.min(9,2.2*Math.sqrt(mm)*(1+vr/900));for(const t of F.style.targets(R+3200)){const g=t.p.distanceTo(p)-t.r*.6;if(g>R)continue;n.subVectors(t.p,p).normalize();if(wound(t,dm*(1-.6*clamp(g/R,0,1)),t.p,n,hid)&&t.kind==='ship')t.o.ov?.addScaledVector(n,240)}
  st.lastClash={r,R,dm,p}}
 function startSmash(){const [X,Y]=slots;if(!X||!Y||X.k<1||Y.k<1||X.mode!=='hold'||Y.mode!=='hold')return false;if(planet(X)&&!sky.smash(X.b,Y.b))return false;for(const s of slots){s.mode='smash';s.wind=-1}st.smashT=0;st.fling=.7;st.flingSide=0;tone(60,240,.5,'sawtooth',.1);return true}
 function stepSmash(dt){const X=slots[0],Y=slots[1];if(!X||!Y||X.mode!=='smash'||Y.mode!=='smash'){for(const s of slots)if(s?.mode==='smash'){s.mode='hold';s.has=false}return}
  st.smashT+=dt;if(planet(X)){if(!sky.moving.get(X.b.o)?.skip){slots[0]=slots[1]=null;leave(0,X.b,X,.5,1);leave(1,Y.b,Y,.5,1)}return}
  const P=X.b,Q=Y.b,m=Math.max(1,Math.ceil(dt/RULE.step-1e-6)),h=dt/m;
  for(let i=0;i<m;i++){a.subVectors(Q.p,P.p);const l=a.length()||1;a.multiplyScalar(1/l);
   // krótki rozbieg na zewnątrz i mocne ściągnięcie: cięższa skała rusza wolniej
   const f=st.smashT<.12?-900:4200*clamp(st.smashT/.3,.4,1.4);P.v.addScaledVector(a,f*h/Math.max(.7,Math.cbrt(P.m)));Q.v.addScaledVector(a,-f*h/Math.max(.7,Math.cbrt(Q.m)));
   for(const B of [P,Q]){const vn=B.v.dot(a);B.v.addScaledVector(a,-vn).multiplyScalar(Math.exp(-6*h)).addScaledVector(a,clamp(vn,-820,820));B.p.addScaledVector(B.v,h).addScaledVector(G.fwd,190*h)} // para odlatuje przed bohatera, wybuch nie zasłania kadru
   if(P.p.distanceTo(Q.p)<(P.r+Q.r)*.88){slots[0]=slots[1]=null;leave(0,P,X,.18,1);leave(1,Q,Y,.18,1);clash(P,Q,newId());return}}
  if(st.smashT>1.6)for(const s of slots){s.mode='hold';s.has=false}}
 // ————— Pancerz: skały krążą wokół bohatera i zasłaniają go przed ciosami i pociskami —————
 function toShield(i){const s=slots[i];if(!s||s.k<1)return false;const cap=RULE.shield[level()-1];if(shield.length>=cap){say('PANCERZ PEŁNY · '+cap);return false}if(s.b.m>6){say('ZA DUŻA NA PANCERZ');return false}
  slots[i]=null;shield.push({b:s.b,hp:2+Math.round(s.b.m),pt:V(),has:false});st.shieldT=26;st.count.shield++;say('PANCERZ '+shield.length+'/'+cap);tone(180,360,.4,'sine',.1);leave(i,s.b,s,.25,.2);return true}
 function shieldR(){let r=0;for(const x of shield)r=Math.max(r,x.b.r);return 40+r*1.3}
 function stepShield(dt){if(!shield.length)return;st.shieldT-=dt;st.orbitA+=dt*1.55;if(st.shieldT<=0||!flightOk()||S.over){clearShield();return}
  for(let i=shield.length-1;i>=0;i--)if(!alive(shield[i].b)){free0(shield[i].b);shield.splice(i,1)}
  const R=shieldR();for(let i=0;i<shield.length;i++){const x=shield[i],w=st.orbitA+i/shield.length*Math.PI*2,B=x.b;c.copy(H.pos).addScaledVector(G.right,Math.cos(w)*R).addScaledVector(G.fwd,Math.sin(w)*R).addScaledVector(G.up,Math.sin(w+.6)*R*.19+4);
   if(!x.has){x.pt.copy(c);x.has=true}tv.subVectors(c,x.pt).multiplyScalar(1/dt).clampLength(0,300);x.pt.copy(c);seek(B.p,B.v,c,tv,7,1600,dt,700);keepOut(B)}}
 function clearShield(){for(const x of shield.splice(0))drift(x.b)}
 // pocisk z kierunku w (od bohatera do źródła): przyjmuje go skała najbliżej tego kierunku
 function cover(w,p,hits=1){let best=null,bk=Math.cos(.80);for(const x of shield){const k=a.subVectors(x.b.p,H.pos).normalize().dot(w);if(k>bk){bk=k;best=x}}if(!best)return false;
  best.hp-=hits;st.count.blocked++;burst(p||best.b.p,18,150,.5,3,0xffc070);F.vfx?.ring(best.b.p,w,{size:best.b.r*2.4,life:.3,color:0x9fd0ff,prio:2});SFX.hit?.();if(best.hp<=0){shield.splice(shield.indexOf(best),1);shatter(best.b)}return true}
 {const on=A.onHurt;A.onHurt=(v,src,info)=>{const r=on(v,src,info);if(r===true||!shield.length||v>=900||info?.blockable===false||/gravity|rock|fire|fall/.test(info?.kind||''))return r;
   const p=src?.isVector3?src:info?.point,w=V();if(info?.dir&&info.dir.lengthSq()>1e-6)w.copy(info.dir).normalize().negate();else if(p?.isVector3)w.subVectors(p,H.pos).normalize();else return r;return cover(w,null,Math.ceil(v/12))?true:r}}
 {const ic=A.intercept;A.intercept=(p0,p1,r,info)=>{const x=ic(p0,p1,r,info);if(x||!shield.length||info?.blockable===false)return x;
   for(const y of shield)if(segDist(y.b.p,p0,p1)<y.b.r*1.1+(r||0)){const pt=d.clone();cover(V().subVectors(y.b.p,H.pos).normalize(),pt);return {point:pt,reflect:false,dir:V().subVectors(p1,p0).normalize(),rest:0}}return null}}
 // ————— LARIAT —————
 const CLS={fighter:'small',cutter:'small',transport:'mid',miner:'mid',freighter:'mid',mother:'large'},SHIPM={fighter:1,cutter:1.5,transport:4,miner:5,freighter:9,mother:60};
 function rope(t){const cls=t.kind==='mob'||t.kind==='sky'?'small':t.kind==='support'?'support':t.kind==='beast'?(t.o.encounter?'boss':'large'):CLS[t.o.type]||'mid';
  if(level()<2&&cls!=='small'&&cls!=='support'){say('LARIAT · potrzebny poziom II');snapFx(t.p,.5);return false}
  if(cls==='boss'&&st.bossCd>0){say('LEWIATAN WYMYKA SIĘ PĘTLI · '+Math.ceil(st.bossCd)+' s');return false}
  if(t.kind!=='support'&&t.kind!=='mob'&&!clear(H.pos,t.p)){say('CEL ZASŁONIĘTY');snapFx(t.p,.4);return false}
  if(!pay(cls==='small'?6:10)){say(POOR);return false}
  L={kind:t.kind,o:t.o,r:t.r,p:t.p.clone(),cls,t:0,k:0,cast:clamp(t.d/1300,.1,.4),ten:.15,over:0,block:0,pull:0,rest:Math.max(60,t.d),m:SHIPM[t.o.type]||1,bind:0,far:t.d,auto:false};
  st.count.lasso++;if(flightOk())halo(true);SFX.sword?.(1);tone(420,150,.35,'triangle',.12);return true}
 function ropePos(l){const o=l.o;if(l.kind==='ship')return l.p.copy(o.m.position);
  if(l.kind==='beast'){const rg=l.cls==='boss'&&o.encounter?.rig;if(rg?.joint){let g0=1e18;for(let i=9;i<19;i+=3){rg.joint(i,a);const g=a.distanceToSquared(H.pos);if(g<g0){g0=g;l.p.copy(a)}}l.r=o.L*.085;return l.p}return l.p.copy(o.pos)}
  if(l.kind==='support')return l.p.copy(o.el.c).applyQuaternion(o.s.q).add(o.s.origin);
  l.p.copy(o.world);if(l.kind==='mob')l.p.addScaledVector(n.subVectors(l.p,F.landed.ctr).normalize(),2.2*(o.sc||1));return l.p}
 function ropeAlive(l){const o=l.o;if(l.kind==='ship')return o.m.visible&&!(o.dead>0)&&!(o.dying>0)&&!(o.suck>0)&&!guarded(o);if(l.kind==='beast')return o.state!=='dead'&&o.state!=='hidden'&&o.state!=='tamed'&&o.g.visible!==false;if(l.kind==='support')return o.el.alive&&!o.s.removed;return o.hp>0&&!!F.landed&&!!o.world}
 const unrope=(t,ten)=>{ghost[0]={p:L.p.clone(),r:L.r,t,t0:t,side:1,ten,mode:1};L=null};
 function letGo(){if(!L)return;unrope(.25,.1);st.count.drop++}
 function snapRope(why){if(!L)return;st.last=why;st.count.snap++;snapFx(L.p,1);if(L.cls==='boss')st.bossCd=RULE.lasso.bossCd;unrope(.25,1);st.recoil=1;S.shake=Math.max(S.shake,.14)}
 function stepRope(dt){if(!L)return;const l=L;l.t+=dt;if(!ropeAlive(l)){letGo();return}ropePos(l);const D=l.p.distanceTo(H.pos);
  if(l.k<1){l.k=Math.min(1,l.k+dt/l.cast);if(l.k<1)return;tone(140,300,.25,'sine',.14);F.vfx?.ring(l.p,a.subVectors(l.p,H.pos).normalize(),{size:l.r*2+8,life:.35,color:0xffd070,prio:2});SFX.hit?.();st.recoil=.7}
  if(l.kind!=='support'&&l.kind!=='mob'&&!clear(H.pos,l.p)){l.block+=dt;if(l.block>.2){say('LARIAT ZERWANY · zasłona');snapRope('zasłona');return}}else l.block=0;
  if(!drain({small:5,mid:8,large:9,support:9,boss:14}[l.cls]*dt)){say('ENERGIA WYCZERPANA');snapRope('energia');return}
  let want=.2;
  if(l.cls==='large')want=heroTo(l,D,dt);
  else if(l.kind==='ship'){const o=l.o,vel=o.free?o.vl:o.ov;
   if(l.cls==='small')c.copy(H.pos).addScaledVector(G.fwd,58+l.r).addScaledVector(G.right,18).addScaledVector(G.up,6);else{ray();c.copy(H.pos).addScaledVector(cd,Math.min(l.rest,420))}
   d.subVectors(c,l.p);const far=d.length();if(far>1)d.multiplyScalar(Math.min(far*2.2,l.cls==='small'?560:330)/far);d.sub(vel);const need=d.length(),lim=1500/l.m*dt;if(need>lim)d.multiplyScalar(lim/need);vel.add(d);
   want=clamp(.22+far/900+need/1500*(l.cls==='small'?.7:1.1)+(l.cls==='mid'?.06:.03)*l.t,0,1.2);l.far=far;if(l.auto&&(far<26||l.t>2.2)){vel.multiplyScalar(.2);st.count.yank++;letGo();return}}
  else if(l.kind==='mob'||l.kind==='sky'){const z=F.life.zone,o=l.o;if(!z?.frame){letGo();return}q.setFromRotationMatrix(z.frame).invert();d.copy(H.pos).addScaledVector(F.hd||G.fwd,l.kind==='mob'?6:9);if(l.kind==='sky')d.addScaledVector(G.up,4);d.sub(o.world).applyQuaternion(q);o.cool=Math.max(o.cool||0,1.1);
   const flat=l.kind==='mob',g=flat?Math.hypot(d.x,d.z):d.length(),sp=Math.min(g,(flat?62:80)*dt);if(g>.01){if(flat){o.x+=d.x/g*sp;o.z+=d.z/g*sp}else o.m.position.addScaledVector(d,sp/g)}
   l.far=g;want=.3+g/280;if(g<1.6||l.t>3.8){st.count.yank++;F.life.hit?.(o.world,2,1,null);letGo();return}}
  else if(l.cls==='boss'){ // związanie: odsłonięte miejsce zostaje odsłonięte trochę dłużej, raz na RULE.lasso.bossCd
   const be=l.o;if(be.state==='recover'&&l.bind<RULE.lasso.bind){const k=Math.max(0,Math.min(dt*.6,RULE.lasso.bind-l.bind,be.t));be.t-=k;l.bind+=k;want=.5+l.t*.13}else want=.7+l.t*.17;be.vel?.multiplyScalar(Math.exp(-.35*dt));if(want>=1.12){say('LEWIATAN ZRYWA SPLOT');snapRope('boss');return}}
  else if(l.cls==='support'){const el=l.o.el,weak=el.hp/el.max<=.72||el.max<=[3,6,12,12,12][level()-1];l.pull+=dt/(weak?.95:1.7);want=.25+l.pull*.68;st.recoil=Math.max(st.recoil,l.pull*.5);a.subVectors(H.pos,l.p).normalize();
   if(Math.random()<dt*26)G.emit?.(l.p.x+rnd(-3,3),l.p.y+rnd(-3,3),l.p.z+rnd(-3,3),a.x*20,a.y*20,a.z*20,.6,1.6,0xffb060,1);
   if(l.pull>=1){if(weak){const p=l.p.clone(),dir=a.clone();F.structure.hit(p,Math.max(6,l.r+3),el.hp+1,{nearest:true,core:.01});st.count.tear++;impact(p,dir,Math.min(14,l.r+3),1);say('PODPORA WYRWANA');letGo()}else{say('PODPORA TRZYMA · najpierw ją nadwątl');snapRope('podpora')}return}}
  if(!L)return;
  l.ten+=(want-l.ten)*(1-Math.exp(-7*dt));l.over=l.ten>.97?l.over+dt:Math.max(0,l.over-dt*2);
  if(l.over>.45){say('LARIAT PĘKŁ');snapRope('napięcie');return}if(l.t>RULE.lasso.life||D-l.r>RULE.lasso.range[2]*2)letGo()}
 // bohater leci do dużego celu i zatrzymuje się przed nim
 function heroTo(l,D,dt){const x=D-(l.r*(l.kind==='beast'?1.5:1.05)+75);l.far=x;if(x<6){letGo();return .2}
  if(flightOk()){d.subVectors(l.p,H.pos).normalize().multiplyScalar(Math.min(300,x*1.9));F.hover.v.lerp(d,1-Math.exp(-8*dt))}return clamp(.35+x/1600,0,.9)}
 function hurl(){if(!L||L.k<1||L.kind!=='ship'||L.cls==='large')return false;const l=L;ray();const vel=l.o.free?l.o.vl:l.o.ov;vel.addScaledVector(cd,clamp(760/Math.sqrt(l.m),180,760));wound(l,1,l.p,cd,newId());st.fling=.42;st.flingSide=1;st.count.yank++;S.shake=Math.max(S.shake,.2);tone(300,70,.35,'triangle',.15);letGo();return true}
 // ————— KRADZIEŻ PĘDU —————
 // liczy się tylko skała puszczona przez rój: stojące, orbitujące i rzucone przez gracza niczego nie dają
 const inc0={o:null,f:null,t:0,v:0,miss:0};
 function incoming(){let t0=1e9;for(const f of swarm.list){const o=f.o;if(!o.alive||o.mine)continue;a.subVectors(H.pos,o.p);const v=f.v.length(),l=a.length(),al=a.dot(f.v)/v;if(al<0||v<90)continue;const miss=Math.sqrt(Math.max(0,l*l-al*al)),t=(al-o.s-12)/v;if(miss>o.s+42||t>3.2||t>=t0)continue;t0=t;inc0.o=o;inc0.f=f;inc0.t=t;inc0.v=v;inc0.miss=miss}return t0<1e9?inc0:null}
 function steal(){const x=st.inc;if(!x||x.t>RULE.steal.window||A.st.over)return false;
  const perfect=x.t<RULE.steal.perfect,B=body({kind:'rock',o:x.o});B.v.copy(x.f.v);own(B);swarm.forget(x.o);if(slots[0]){if(slots[1])release(1);slots[1]=slots[0];slots[1].side=-1;slots[1].has=false}
  const dir=B.v.clone().normalize(),D=Math.max(6,B.p.distanceTo(H.pos)-B.r-15);
  slots[0]={b:B,k:1,t:0,dist:RULE.dist.start,mode:'brake',wind:-1,pt:V(),has:false,cast:.01,ten:1,side:1,charge:0,seen:0,dir,brakeT:0,w:Math.max(13,x.v/D*1.05),force:dir.clone().negate()};
  const gain=Math.min(100,(20+17*Math.sqrt(B.m))*(perfect?1.5:1)*clamp(x.v/340,.6,1.3));st.charge=Math.min(100,st.charge+gain);st.chargeT=RULE.charge.keep;A.st.store=Math.max(st.charge,Math.min(100,A.st.store+gain));A.st.storeT=RULE.charge.keep;
  st.count.steal++;if(perfect){st.count.perfect++;F.style.strike(1)}st.last={steal:gain,perfect,t:x.t};H.inv=Math.max(H.inv,.35);halo(true);st.recoil=1.2;st.stealK=perfect?1:.6;
  const p=V().copy(H.pos).addScaledVector(dir,-14);F.vfx?.flash(p,{size:perfect?7:5,life:.2,color:0xff9a30,prio:3});F.vfx?.ring(p,dir,{size:perfect?58:40,life:.55,color:0x5a2a04,prio:3});F.vfx?.ring(p,dir,{size:perfect?34:24,life:.4,color:0x123a78,prio:3});F.vfx?.pulse(p,{intensity:7,distance:320,color:0xffd080,life:.5});
  S.shake=Math.max(S.shake,perfect?.42:.3);SFX.seal?.();tone(perfect?520:380,60,.6,'triangle',.22);say(perfect?'PĘD SKRADZIONY · IDEALNIE':'PĘD SKRADZIONY',1.4);return true}
 function useCharge(){const u=st.charge;st.charge=0;A.st.store=Math.max(0,A.st.store-u);return u/100}
 function dash(){if(st.charge<8||!free()||!flightOk()||busy())return false;const k=useCharge();st.count.dash++;H.spd=Math.max(H.spd,340+980*k);H.gv.addScaledVector(G.fwd,260*k);H.inv=Math.max(H.inv,.18);S.hover=false;F.vfx?.ring(H.pos,G.fwd,{size:70,life:.45,color:0xffd070,prio:2});burst(H.pos,40,260,.6,3,0xffc860);tone(180,900,.4,'triangle',.16);say('ZRYW');return true}
 {const mul=F.style.mul;F.style.mul=()=>mul()*(st.cut?1+.9*st.cut.k:1)}
 // ————— wejście —————
 addEventListener('keydown',ev=>{if(ev.repeat||S.mode!=='free')return;
  if((ev.code==='KeyZ'||ev.code==='Escape')&&busy()){dropAll();st.key=false;if(ev.code==='KeyZ')ev.stopImmediatePropagation();return}
  if(ev.code==='KeyZ'&&shield.length&&!F.landed){clearShield();ev.stopImmediatePropagation();return}
  if(ev.code!=='KeyV'||F.W.wpn===3||F.W.ch||F.W.lz||!free())return;press()},true);
 addEventListener('keydown',ev=>{if(!ev.repeat&&/^Shift/.test(ev.code)&&S.mode==='free'&&st.charge>=8)dash()});
 addEventListener('keyup',ev=>{if(ev.code==='KeyV')lift()});
 addEventListener('blur',()=>lift());
 addEventListener('wheel',ev=>{if(!st.key||S.mode!=='free'||ev.ctrlKey)return;ev.stopImmediatePropagation();const i=slots[0]?0:1,s=slots[i],k=ev.deltaY>0?-1:1;
  if(s){if(s.mode!=='hold'||s.k<1)return;if(planet(s)){for(const x of slots)if(x)sky.wheel(x,k);return}s.dist=Math.min(RULE.dist.max,s.dist+k*RULE.dist.step);if(s.dist<RULE.dist.min){s.dist=RULE.dist.min;toShield(i)}}else if(L)L.rest=clamp(L.rest+k*50,80,640)},{capture:true,passive:true});
 function press(){st.key=true;st.t=0;st.wpn=F.W.wpn;st.ctl=false;st.inc=incoming();if(steal())return;if(A.holds)return;
  const t=pick()||(level()>3&&flightOk()?sky.pick():null);if(t){if(t.kind==='planet')grab(t);else if(t.kind==='rock'||t.kind==='junk')grab(t);else rope(t)}else if(shield.length){st.ctl=true;halo(true)}else say(level()>3&&sky.st.far?'PLANETA ZA DALEKO · podleć bliżej':'CHWYT · wyceluj w skałę albo wroga',1.1)}
 function lift(){if(!st.key)return;st.key=false;const tap=st.t<RULE.tap;st.ctl=false;
  if(L){if(tap&&L.cls==='small'){L.auto=true;return}if(tap&&L.kind==='ship'&&L.cls==='mid'){const vel=L.o.free?L.o.vl:L.o.ov;vel.addScaledVector(a.subVectors(H.pos,L.p).normalize(),420/Math.sqrt(L.m))}letGo()}
  for(const i of [0,1]){const s=slots[i];if(!s||s.mode!=='hold'||s.wind>=0)continue;if(tap&&!planet(s)&&s.b.m<=1.8){s.tug=true;continue}release(i)}}
 // ————— klatka: decyzje przed bronią —————
 function pre(dt){
  if(window.__PAUSE)return; // pauza zamraża chwyt; puszczone w niej V odkłada skałę po powrocie
  st.noteT=Math.max(0,st.noteT-dt);st.bossCd=Math.max(0,st.bossCd-dt);st.fling=Math.max(0,st.fling-dt);st.recoil*=Math.exp(-5*dt);if(st.cut&&(st.cut.t-=dt)<=0)st.cut=null;if(st.key)st.t+=dt;
  // zgromadzony pęd nie przeżywa magazynu: impuls tarczy go zużywa, czas go gasi
  if((st.chargeT-=dt)<=0)st.charge=Math.max(0,st.charge-RULE.charge.decay*dt);st.charge=Math.min(st.charge,A.st.store);if(st.charge<1)st.charge=0;
  if(!free()){if(busy()||st.halo)dropAll();clearShield();st.key=false;st.inc=null;return}
  if(!flightOk()&&(held()||shield.length||st.halo)){release(0);release(1);clearShield();halo(false)}
  if(st.key&&F.W.wpn!==st.wpn){dropAll();st.key=false;return}
  // F po kradzieży: pęd przelewa się w energię tarczy
  if(st.charge>0&&A.st.up&&A.st.energy<99.5){const k=Math.min(st.charge,46*dt,100-A.st.energy);st.charge-=k;A.st.store=Math.max(0,A.st.store-k);A.st.energy+=k}
  if(A.holds)return;
  if(st.key&&(busy()||st.ctl)){
   if(S.lmbDown){if(held())fling(slots[0]&&slots[0].wind<0?0:1);else if(L)hurl();else fromShield()}S.lmbDown=S.lmb=false;F.W.ch=false;
   if(S.aim){S.aim=false;if(slots[0]&&slots[1])startSmash();else if(planet(held()||null)){if(level()<5)say('DRUGA PLANETA · potrzebny poziom V',1.8);else{const t=sky.pick(held().b.o);if(t)grab(t,slots[0]?1:0);else say(sky.st.far?'PLANETA ZA DALEKO · podleć bliżej':'DRUGA PLANETA · naceluj i PPM',1.4)}}
   else if(held()&&flightOk()){const t=pick({foes:false});if(t)grab(t,slots[0]?1:0);else say('DRUGA SKAŁA · naceluj i PPM',1.2)}}}
  else if(S.lmbDown&&st.charge>=8&&F.W.wpn===0){st.cut={k:useCharge(),t:1.3};st.count.cut++;say('CIĘCIE PĘDEM');F.vfx?.flash(H.pos,{size:16,life:.2,color:0xffe0a0,prio:2})}}
 function fromShield(){if(!shield.length)return;aimPoint(0);let j=0,bk=-2;shield.forEach((x,i)=>{const k=a.subVectors(x.b.p,H.pos).normalize().dot(cd);if(k>bk){bk=k;j=i}});const x=shield[j];if(!pay(costOf(x.b.m).fling)){say(POOR);return}shield.splice(j,1);const k=st.charge>=8?useCharge():0;velocity(x.b,k,x.b.v);shoot(x.b,k);st.fling=.42;st.flingSide=1}
 // ————— klatka: ruch, po przesunięciu bohatera i świata —————
 function update(dt){if(!(dt>0))return;
  delta.subVectors(H.pos,lastH);lastH.copy(H.pos);
  if(delta.length()>Math.max(500,4200*dt)){dropAll();clearShield()} // teleport (podróż, odrodzenie) nie ciągnie skał
  else{for(const s of slots)if(s&&!planet(s)&&s.k>=1&&s.mode!=='brake'){s.b.p.add(delta);s.pt.add(delta)}for(const x of shield){x.b.p.add(delta);x.pt.add(delta)}}
  swarm.update(dt);st.inc=free()?incoming():null;
  stepSlot(0,dt);stepSlot(1,dt);if(slots[0]?.mode==='smash'||slots[1]?.mode==='smash')stepSmash(dt);
  for(let i=0;i<2;i++){const s=slots[i];if(!s||st.key||s.mode!=='hold'||s.wind>=0)continue;if(!s.tug)release(i);else if(s.has&&s.b.p.distanceTo(s.pt)<14||s.t>2.6){st.count.yank++;release(i)}}
  sky.step(dt);stepRope(dt);stepShield(dt);stepFly(dt);if(st.halo&&!busy()&&!st.ctl)halo(false);
  for(let i=loose.length-1;i>=0;i--){const x=loose[i],B=x.b;x.t+=dt;if(!alive(B)){free0(B);loose.splice(i,1);continue}
   a.subVectors(B.p,H.pos);const l=a.length()||1,near=l<B.r*1.1+16;if(near)B.v.addScaledVector(a,70*dt/l);else B.v.multiplyScalar(Math.exp(-1.1*dt));B.v.clampLength(0,130);B.p.addScaledVector(B.v,dt);keepOut(B);if(!near&&(B.v.lengthSq()<30||x.t>3.5)){loose.splice(i,1);settle(B)}}}
 // ————— poza: dłoń prowadzi masę —————
 const local=(p,o)=>o.sub(p).applyQuaternion(q).normalize();
 const rest=(i,s)=>hands[i].copy(H.pos).addScaledVector(G.right,3*s).addScaledVector(G.fwd,3).addScaledVector(G.up,2);
 function pose(dt,rig){
  const s0=slots[0],s1=slots[1],t0=L?L.p:s0?.b.p,t1=s1?.b.p,cov=A.st.up||A.st.dome||A.st.blade;
  const w0=(t0||st.ctl||st.fling>0||ghost[0])&&!cov?1:0,w1=(t1||st.fling>0&&st.flingSide<=0||ghost[1])&&!cov?1:0;
  st.pose[0]+=(w0-st.pose[0])*(1-Math.exp(-(w0?16:7)*dt));st.pose[1]+=(w1-st.pose[1])*(1-Math.exp(-(w1?16:7)*dt));
  const [l,r]=st.pose;if(l<.004&&r<.004||!rig.begin()){rest(0,1);rest(1,-1);return}
  const B=rig.bones();G.heroModel.getWorldQuaternion(q).invert();
  const f=st.fling>0?1-st.fling/.42:0,one=st.flingSide!==0,wind=st.fling>0&&one&&f<.38?Math.sin(f*2.6*Math.PI):0,ex=st.fling>0&&one?sm(.3,.55,f):0,k=st.recoil*.35,mass=clamp((s0?.b.m||0)/8,0,1),tr=Math.sin(S.t*23)*.014*(L?L.ten:mass);
  if(l>.004){B.LeftArm.getWorldPosition(b);if(t0)c.copy(t0);else if(ghost[0])c.copy(ghost[0].p);else c.copy(H.pos).addScaledVector(G.fwd,120).addScaledVector(G.right,20);
   local(b,c);const x=clamp(c.x,-.35,.95),y=clamp(c.y,-.75,.9)+tr,z=Math.max(.35,c.z);
   rig.turn('Spine1',0,1,0,.20+.12*mass-.55*wind+.30*ex,l);rig.turn('Spine2',0,1,0,.16-.45*wind+.28*ex,l);rig.turn('Spine1',1,0,0,-.10*mass-.12*k+.16*ex,l);
   rig.aim('LeftArm','LeftForeArm',x+.18*k+.9*wind,y-.08+.25*wind,z-1.5*wind,l);rig.aim('LeftForeArm','LeftHand',x-.06-.3*k+.2*wind,y+.05+.35*k+.8*wind,z-.7*wind,l);
   rig.aim('LeftHand','LeftHandMiddle1',x*.4+.05,y+.95-.6*ex,z*.55+.35*ex,l*.95);rig.turn('Head',0,1,0,.10,l);if(r<.01){rig.aim('RightArm','RightForeArm',-.58,-.66,-.42,l*.85);rig.aim('RightForeArm','RightHand',-.34,-.72,.22,l*.8)}}
  if(r>.004){B.RightArm.getWorldPosition(b);if(t1)c.copy(t1);else if(ghost[1])c.copy(ghost[1].p);else c.copy(H.pos).addScaledVector(G.fwd,120).addScaledVector(G.right,-20);local(b,c);const x=clamp(c.x,-.95,.35),y=clamp(c.y,-.75,.9)-tr,z=Math.max(.35,c.z);
   rig.turn('Spine1',0,1,0,-.20,r);rig.turn('Spine2',0,1,0,-.16,r);rig.aim('RightArm','RightForeArm',x,y-.08,z,r);rig.aim('RightForeArm','RightHand',x+.06,y+.05,z,r)}
  // zderzanie: obie ręce schodzą się przed piersią
  if(s0?.mode==='smash'||st.fling>0&&!one){const m=clamp(st.smashT/.3,0,1);rig.aim('LeftForeArm','LeftHand',-.55,.1,.8,m);rig.aim('RightForeArm','RightHand',.55,.1,.8,m)}
  B.LeftHand.getWorldPosition(hands[0]);(B.LeftHandMiddle1||B.LeftHand).getWorldPosition(b);hands[0].lerp(b,1.15);B.RightHand.getWorldPosition(hands[1]);(B.RightHandMiddle1||B.RightHand).getWorldPosition(b);hands[1].lerp(b,1.15)}
 // ————— obraz —————
 const mid=V(),force=V(),Gp={A:null,B:null,C:mid,R:1,k:1,ten:0,mode:0,dir:1,force:null,alpha:1,charge:0,shell:1,width:.9,hand:1,rear:0,strand:1};
 const show=(i,o)=>{Gp.ten=Gp.mode=Gp.charge=Gp.rear=0;Gp.k=Gp.dir=Gp.alpha=Gp.shell=Gp.hand=Gp.strand=1;Gp.width=.9;Gp.force=null;Gp.A=hands[i];fx.grip(i,Object.assign(Gp,o))};
 function bow(A0,B0,side,ten){mid.lerpVectors(A0,B0,.42);const l=A0.distanceTo(B0),k=l*(.20-.15*ten);mid.addScaledVector(G.right,side*k).addScaledVector(G.up,k*.55+Math.sin(S.t*2.1)*l*.012)}
 // pierścień za plecami przy chwycie: pochylony i niżej, żeby nie zasłaniał z kamery bohatera, dłoni ani skały; blask przygaszony
 const TQ=new T.Quaternion(),TP=V(0,.42,-.30);
 function halfHalo(dt){st.lean+=((st.halo?1:0)-st.lean)*(1-Math.exp(-7*dt));const k=st.lean*clamp(A.arc,0,1);if(k<.01||A.st.up||A.st.dome||A.st.blade)return;const R=G.ring;TQ.setFromAxisAngle(X1,-1.02*k);R.quaternion.premultiply(TQ);R.position.lerp(TP,.85*k);R.scale.multiplyScalar(1-.10*k);const m=A.fx.metal;m.emissiveIntensity=Math.min(m.emissiveIntensity,1.6-1.15*k)}
 function draw(dt){fx.tick(dt);halfHalo(dt);let path=false;
  for(let i=0;i<2;i++){const s=slots[i],g=ghost[i];
   if(i===0&&L){const l=L;bow(hands[0],l.p,1,Math.min(1,l.ten));force.subVectors(hands[0],l.p).normalize();ghost[0]=null;swirl(l.p,l.r,dt,-1);
    show(0,{B:l.p,R:Math.max(l.r*(l.kind==='ship'?.85:1),2.6),k:l.k,ten:clamp(l.ten,0,1),mode:1,dir:-1,force,shell:l.k<1?0:l.cls==='boss'?.55:.4,width:F.landed?.42:1.05});continue}
   if(s){const B=s.b,br=s.mode==='brake';ghost[i]=null;bow(hands[i],B.p,s.side,s.ten);if(!br)s.force.lerp(B.v.lengthSq()>120?a.copy(B.v).normalize():a.subVectors(H.pos,B.p).normalize(),1-Math.exp(-7*dt)).normalize();
    const ch=br?st.stealK*Math.exp(-s.brakeT*1.6):Math.max(s.charge,st.charge/100*.6),out=B.v.dot(a.subVectors(B.p,H.pos))>20;
    show(i,{B:B.p,R:B.r*1.03,k:s.k,ten:s.mode==='smash'?.9:s.ten,dir:br?-1:s.wind>=0||out?1:-1,force:s.force,charge:ch,shell:sm(.7,1,s.k)});swirl(B.p,B.r,dt,br?-3:1);
    if(br&&F.vfx)for(let j=0;j<Math.min(6,Math.ceil(200*dt));j++){a.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(B.r).add(B.p);d.subVectors(hands[i],a).multiplyScalar(2.4);F.vfx.add.emit(a.x,a.y,a.z,d.x,d.y,d.z,.4,2.4,.6,1,.78,.35,.9,0,2.6)}
    if(!path&&s.k>=1&&s.mode==='hold'&&st.key&&!(planet(s)&&slots[0]&&slots[1])){path=true;if(planet(s))skyPath(B);else preview(B,Math.max(s.charge,st.charge/100),.95,dt)}continue}
   if(g){g.t-=dt;if(g.t<=0){ghost[i]=null;fx.hide(i)}else{const k=g.t/g.t0;if(g.live){ // rzucona skała niesie ze sobą rozżarzoną powłokę, sploty zostają przy dłoni i gasną
     if(!g.live.o.grip){ghost[i]=null;fx.hide(i);continue}g.p.copy(g.live.p);const q0=clamp(1-(g.t0-g.t)/.22,0,1);force.copy(g.live.v).normalize();bow(hands[i],g.p,g.side,0);show(i,{B:g.p,R:g.r*1.02,rear:.96*(1-q0),dir:1,strand:q0,hand:q0,force,ten:.75,charge:.35+.4*k,shell:sm(0,.35,k)});continue}
    bow(hands[i],g.p,g.side,g.ten);show(i,{B:g.p,R:g.r,rear:.9*(1-k),ten:g.ten,mode:g.mode,dir:-1,alpha:k,shell:k*.7,hand:k})}continue}
   if(st.ctl&&i===0&&shield.length){const x=shield[0];bow(hands[0],x.b.p,1,.2);show(0,{B:x.b.p,R:x.b.r,ten:.2,alpha:.7,shell:.5});continue}
   fx.hide(i)}
  if(st.ctl&&shield.length&&!path){path=true;preview(shield[0].b,st.charge/100,.8,dt)}
  if(!path)fx.setPath(0,0);
  if(shield.length){q.setFromAxisAngle(X1,-Math.PI/2).premultiply(H.q);fx.setOrbit(H.pos,q,shieldR(),Math.min(1,st.shieldT/3)*.8);for(const x of shield)swirl(x.b.p,x.b.r,dt*.5,1)}else fx.setOrbit(H.pos,H.q,1,0);
  let j=0;for(const f of swarm.list){if(j>2)break;const o=f.o;a.subVectors(H.pos,o.p);const v=f.v.length()||1,t=(a.dot(f.v)/v-o.s-12)/v;if(t<0||t>5||o.mine)continue;fx.warnAt(j++,o.p,o.s,1-t/3.2,sm(5,3.4,t)*.95,camera.position)}for(;j<3;j++)fx.warnAt(j,ZERO,1,0,0,camera.position);
  hud()}
 function skyPath(B){const p=sky.preview(B.o,fx.pathPts,PATH);fx.setPath(p.n,.9,p.hit,p.end,p.t&&p.t.kind==='planet'?p.t.o.R:B.r,camera.position)}
 // pył wciągany z powierzchni po spirali
 function swirl(p,r,dt,k){if(!F.vfx||!(Math.random()<dt*46))return;a.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize();b.crossVectors(a,G.up).normalize();const R=r*(1.15+.35*Math.random()),gold=Math.random()<.5;F.vfx.add.emit(p.x+a.x*R,p.y+a.y*R,p.z+a.z*R,b.x*r*1.7*k,b.y*r*1.7*k,b.z*r*1.7*k,.7,Math.max(.7,r*(r>800?.022:.055)),.2,gold?1:.45,.76,gold?.35:1,.85,0,2.2,-a.x*r*1.4,-a.y*r*1.4,-a.z*r*1.4,.4)}
 let el=null,shown='';const soft=x=>'<span style="opacity:.82;font-weight:600">'+(window.__TOUCH?x:controls.relabel(x))+'</span>',HELP={small:'LPM ciśnij · puść V: uwolnij',mid:'mysz zmienia tor · LPM ciśnij',large:'lecisz do celu · puść V: uwolnij',boss:'odsłonięte miejsce związane',support:'ciągnij, aż puści'};
 function hud(){if(!el){const h=document.getElementById('hud');if(!h)return;el=document.createElement('div');el.id='gravHud';el.setAttribute('role','status');el.style.cssText='position:absolute;left:50%;bottom:21%;transform:translateX(-50%);max-width:94vw;text-align:center;color:#ffe9ac;font:700 clamp(11px,1.05vw,15px) system-ui;letter-spacing:.06em;text-shadow:0 0 9px #ff9a2a,0 1px 3px #000;pointer-events:none;display:none;padding:5px 14px;border-radius:12px;background:#0a0a1e8c';h.append(el)}
  let t='';const add=x=>{t+=(t?'<br>':'')+x},s=held(),touch=!!window.__TOUCH;
  if(st.noteT>0)add(st.note);else if(st.inc&&st.inc.t<2.4)add(st.inc.t<RULE.steal.window?'<span style="color:#fff3c8">'+(touch?'CHWYT':controls.label('KeyV'))+' · ZATRZYMAJ SKAŁĘ</span>':'<span style="color:#ff9a6a">SKAŁA NADLATUJE</span>');
  if(st.key&&!touch){if(planet(s))add(soft(slots[0]&&slots[1]?(sky.canSmash(slots[0].b,slots[1].b)||'PPM zderz światy · '+SKYN[sky.pred(slots[0].b,slots[1].b).kind]+' · kółko rozstaw: siła')+' · puść V: odłóż':'LPM wyrzuć z orbity · '+(level()>4?'PPM druga planeta · ':'')+'kółko dalej / bliżej · puść V: odłóż'));else if(s)add(soft(slots[0]&&slots[1]?'LPM rzut · PPM zderz obie · puść V: odłóż':'LPM rzut · PPM druga skała · kółko bliżej, do końca: pancerz · puść V: odłóż'));else if(L&&L.k>=1)add(soft(HELP[L.cls]));else if(st.ctl)add(soft('LPM rzut skałą z pancerza · Z rozpuść'))}
  if(st.charge>=8&&!s)add('<span style="color:#ffd070">PĘD '+Math.round(st.charge/5)*5+'</span> '+soft(touch?'DOPAL. zryw · ATAK cięcie · TARCZA osłona':'Shift zryw · LPM cięcie · F tarcza · F+LPM fala'));
  if(t!==shown){shown=t;el.innerHTML=t;el.style.display=t?'block':'none'}}
 // ————— podpięcie bez dodatkowych linii w game.js: pre / pose / draw / reset aureoli i F.post —————
 const swarm=meteors(G,F),sky=celestial(G,F,{say,tone,pay,drain,poor:()=>say(POOR),level,blast:(p,r,l)=>fx.blast(p,r,l)});sky.costOf=skyCost;
 {const f=A.pre;A.pre=dt=>{f(dt);pre(dt)}}{const f=A.pose;A.pose=(dt,rig)=>{f(dt,rig);pose(dt,rig)}}{const f=A.draw;A.draw=dt=>{f(dt);draw(dt)}}
 {const f=A.reset;A.reset=()=>{f();reset()}}{const f=F.post;F.post=dt=>{f(dt);const t0=performance.now();update(dt);st.ms=st.ms*.98+(performance.now()-t0)*.02}}
 function reset(){dropAll();sky.halt();clearShield();st.halo=false;st.key=false;st.charge=0;st.cut=null;st.noteT=0;swarm.reset();lastH.copy(H.pos)}
 const live=()=>({slots:(slots[0]?1:0)+(slots[1]?1:0),rope:L?1:0,shield:shield.length,flying:flying.length,loose:loose.length,sky:sky.busy,swarm:swarm.list.length});
 return {st,fx,sky,RULE,swarm,slots,shield,flying,loose,hands,get rope(){return L},get level(){return level()},get points(){return points()},get busy(){return busy()},pick,press,lift,dropAll,guarded,live,clear,reset,steal,incoming,
  save:()=>{const pl=sky.save(),o={v:1,k:Math.min(9999,st.base+(F.kills|0))};if(pl)o.pl=pl;return o},load:o=>{sky.load(o?.pl);st.base=o&&Number.isFinite(o.k)?clamp((o.k|0)-(F.kills|0),0,9999):0}}
}
