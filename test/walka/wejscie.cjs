'use strict';
/* REAKCJA NA WEJŚCIE I CIĘŻAR CIOSU (motion/duel.js, motion/blade-contact.js, motion/deaths.js) przy 30, 60 i 120 Hz:
   naciśnięcie nigdy nie ginie (w trakcie ciosu, po Koronie, po paradzie i strzale), cios startuje w klatce naciśnięcia, klinga rusza przed upływem
   0,14 s, ruch i celowanie skracają powrót po trafieniu, ale nie skracają blokady następnego ciosu; zatrzymanie klipu mieści się w widełkach klasy
   ciosu, nie sumuje się przy wielu celach i nie zatrzymuje świata; reakcje trafionych zależą od siły i kierunku.
   node test/walka/wejscie.cjs http://127.0.0.1:4173/ [30,60,120] */
const {open}=require('../flota/lib.cjs');const RATES=(process.argv[3]||'60,30,120').split(',').map(Number);let fail=0;
const ok=(m,c,d)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+m+(c&&!process.env.V?'':'  '+JSON.stringify(d)))};
(async()=>{const o=await open(process.argv[2],{w:640,h:360}),{p,errors}=o;
 try{
  await p.evaluate(()=>{const {S,H,keys,THREE:T}=G,W=F.W,V=()=>new T.Vector3(),K=window.K={hz:60};
   F.life.travel(F.life.worlds.findIndex(w=>w.n==='NEMEA'));step(300,30);F.life.hour(12);step(60,60);
   const z=()=>F.life.zone;K.foes=z().people.filter(o=>!o.person&&o.hp>0).sort((a,b)=>(b.hostile?1:0)-(a.hostile?1:0)).slice(0,3);
   K.up=()=>H.pos.clone().sub(F.landed.ctr).normalize();K.dir=()=>G.camera.getWorldDirection(V()).projectOnPlane(K.up()).normalize();
   K.pin=(o,w)=>{const l=w.clone().applyMatrix4(z().frame.clone().invert());o.x=l.x;o.z=l.z;o.stun=Math.max(o.stun||0,.05);o.hop=0};
   K.where=()=>K.foes.map(()=>H.pos.clone().addScaledVector(K.dir(),-400));
   K.tick=(n=1)=>{for(let i=0;i<n;i++){S.hp=100;H.inv=9;const w=K.where();K.foes.forEach((o,j)=>{o.hp=99;K.pin(o,w[j])});__M.update(1/K.hz)}};
   K.sec=s=>K.tick(Math.round(s*K.hz));
   K.key=(c,d)=>{keys[c]=d;dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}))};
   K.rest=()=>{for(const k in keys)if(keys[k])K.key(k,false);S.aim=S.lmb=S.lmbDown=S.lmbUp=false;F.style.reset();F.duel.cancel();F.contact.reset();W.cd=0;W.wpn=0;K.sec(1.1);if(K.spot){H.pos.copy(K.spot);H.gv.setScalar(0);F.gy=undefined;K.sec(.1)}W.cd=0};K.spot=H.pos.clone();
   // gra przez sec sekund; press(t): naciśnięcie LPM w chwili t na 50 ms; zwraca starty ruchów [nazwa, chwila]
   K.play=(sec,press=null,each=null)=>{const out=[];let pt=99,pn='',down=false;const n=Math.round(sec*K.hz);for(let i=0;i<n;i++){const t=i/K.hz;if(press!==null&&!down&&t>=press-1e-6&&t<press+.05){S.lmb=S.lmbDown=true;down=true}if(down&&S.lmb&&t>=press+.05){S.lmb=false;S.lmbUp=true}
     K.tick(1);each?.(t,i);const c=S.clip;if(c&&/^Sun_/.test(c.n)&&(c.n!==pn||c.t<pt-.02))out.push([W.sunMove,+t.toFixed(3)]);pt=c?.t??99;pn=c?.n||''}return out}});
  for(const hz of RATES){await p.evaluate(h=>{K.hz=h},hz);const f=1/hz,h=hz+' Hz ';
   const q=await p.evaluate(()=>{const r={Dawn:[],Crown:[],East:[]};for(const [id,end] of [['Dawn',.5],['Crown',.66],['East',.66]])for(let t=.034;t<end+.2;t+=.1){K.rest();F.duel.start(id);r[id].push([+t.toFixed(2),K.play(1.2,t).filter(x=>x[1]>0)])}return r});
   const lock={Dawn:.48,Crown:.65,East:.64},next={Dawn:'Zenith',Crown:'Dawn',East:'Dawn'};
   for(const id in q)ok(h+id+': naciśnięcie w dowolnej chwili daje dokładnie jeden następny cios, od razu po blokadzie',q[id].every(([t,s])=>s.length===1&&s[0][0]===next[id]&&Math.abs(s[0][1]-Math.max(t,lock[id]))<=2.1*f+.005),q[id]);
   const en=await p.evaluate(()=>{const {S,H,keys}=G,W=F.W,R={},b=()=>F.blade?.().getWorldPosition(new G.THREE.Vector3()).sub(H.pos);
    const C={postój:()=>{},bieg:()=>{K.key('KeyW',true);K.sec(.6)},sprint:()=>{K.key('KeyW',true);K.key('ShiftLeft',true);K.sec(.9)},skok:()=>{K.key('Space',true);K.sec(.06);K.key('Space',false);K.sec(.15)},lądowanie:()=>{K.key('Space',true);K.sec(.06);K.key('Space',false);let n=0;while(F.ja<=.5&&n++<60)K.tick();while(F.ja>.05&&n++<900)K.tick()},
     'krok słoneczny':()=>{K.key('KeyX',true);K.key('KeyX',false);K.sec(.04)},'opuszczona tarcza':()=>{K.key('KeyF',true);K.sec(.7);K.key('KeyF',false);K.tick(1)},'po celowaniu':()=>{S.aim=true;K.sec(.5);S.aim=false},mrugnięcie:()=>{K.key('KeyV',true);K.tick(1);K.key('KeyV',false);K.sec(.04)}};
    for(const k in C){K.rest();C[k]();const p0=b();let mv=-1,hit=-1;const h0=W.hits||0;const s=K.play(.8,0,t=>{if(mv<0&&b().distanceTo(p0)>1)mv=t;if(hit<0&&(W.hits||0)>h0)hit=t});R[k]=[s[0]?.[1]??-1,+mv.toFixed(3),+hit.toFixed(3)]}
    const Q={parada:()=>{K.key('KeyF',true);K.tick(2);K.key('KeyF',false);K.tick(1)},strzał:()=>{S.aim=true;K.sec(.4);S.lmb=S.lmbDown=true;K.sec(.06);S.lmb=false;S.lmbUp=true;K.tick(1);S.aim=false}};R.q={};
    for(const k in Q){K.rest();Q[k]();R.q[k]=K.play(1.1,0).filter(x=>x[0]==='Dawn')}return R});
   const qq=en.q;delete en.q;ok(h+'cios startuje w klatce naciśnięcia, klinga rusza przed 0,14 s, trafienie po 0,31 s: '+Object.keys(en).join(', '),Object.values(en).every(x=>x[0]>=0&&x[0]<=f+.001&&x[1]>=0&&x[1]<=.14&&Math.abs(x[2]-.31)<=1.6*f+.01),en);
   ok(h+'naciśnięcie w trakcie parady i tuż po strzale nie ginie',qq.parada.length===1&&qq.parada[0][1]<.6&&qq['strzał'].length===1&&qq['strzał'][0][1]<.2,qq);
   const rec=await p.evaluate(()=>{const {S,H}=G,R={};for(const id of ['Dawn','East','Crown'])for(const how of ['ruch','celowanie','nic']){K.rest();F.duel.start(id);const a=K.play(.1);if(how==='ruch')K.key('KeyW',true);if(how==='celowanie')S.aim=true;const hits=F.W.hits||0;let end=-1,cut=-1;K.play(.9,null,t=>{if(cut<0&&(F.W.hits||0)>hits)cut=t+.1;if(end<0&&!S.clip)end=t+.1});R[id+' '+how]=[+cut.toFixed(3),+end.toFixed(3)];K.key('KeyW',false);S.aim=false}
    // blokada tempa: ruch po trafieniu nie pozwala uderzyć wcześniej
    K.rest();F.duel.start('Crown');K.key('KeyW',true);R.lock=K.play(1.2,.6).filter(x=>x[1]>0);K.key('KeyW',false);return R});
   ok(h+'ruch i celowanie przejmują postać 0,15–0,3 s po trafieniu, bez wejścia klip gra do końca',['Dawn','East','Crown'].every(id=>['ruch','celowanie'].every(k=>{const [c,e]=rec[id+' '+k];return c>0&&e-c>=.14&&e-c<=.3+f})&&rec[id+' nic'][1]>rec[id+' ruch'][1]+.05),rec);
   ok(h+'skrócony powrót nie przyspiesza następnego ciosu',rec.lock.length===1&&rec.lock[0][1]>=.65-2.1*f,rec.lock);
   const w=await p.evaluate(()=>{const {S}=G,R={};for(const [n,cnt] of [['jeden',1],['trzy',3],['pudło',0]])for(const id of ['Dawn','East','Crown']){K.rest();const d=K.dir(),sd=d.clone().cross(K.up());const keep=K.where;K.where=()=>K.foes.map((o,j)=>j<cnt?G.H.pos.clone().addScaledVector(d,13).addScaledVector(sd,(j-1)*(cnt>1?5:0)):G.H.pos.clone().addScaledVector(d,-400));
      const rx=[];let stop=0,peak=0,wt=0;const hs=F.nova.stats.hitstops;const t0=S.t,hd0=G.camera.position.clone();F.contact.log.length=0;F.duel.start(id);const N=Math.round(.7*K.hz);for(let i=0;i<N;i++){K.tick(1);K.foes.forEach((o,j)=>{if(j<cnt&&o.rx&&!rx[j])rx[j]=[o.rx.kind,+o.rx.amp.toFixed(2)]});const s=F.nova.hitstop;if(s>0)stop+=1/K.hz;peak=Math.max(peak,s)}const starts=F.nova.stats.hitstops-hs;wt=S.t-t0;
      R[n+' '+id]={peak:+peak.toFixed(3),stop:+stop.toFixed(3),starts,hit:new Set(F.contact.log.filter(x=>x.how!=='blocked').map(x=>x.o)).size,world:+(wt-N/K.hz).toFixed(3),rx};K.where=keep;for(const o of K.foes)o.rx=null}return R});
   const lim={Dawn:[.025,.04],East:[.045,.07],Crown:[.06,.085]}; // widełki z dyrektywy IMPACT (motion/impact.js STOP)
   ok(h+'zatrzymanie klipu w widełkach klasy, raz na cios, także przy trzech celach; świat biegnie dalej',Object.entries(w).every(([k,r])=>{const id=k.split(' ')[1];if(k.startsWith('pudło'))return r.starts===0&&r.hit===0;return r.hit>=1&&r.starts===1&&r.peak>=lim[id][0]-f-.001&&r.peak<=lim[id][1]+.001&&Math.abs(r.world)<.01}),w);
   ok(h+'trzy cele naprawdę trafione jednym ciosem',['East','Crown'].some(id=>w['trzy '+id].hit>=2),w);
   ok(h+'reakcja rośnie z siłą ciosu',w['jeden Dawn'].rx[0]&&w['jeden Crown'].rx[0]&&w['jeden Crown'].rx[0][1]>w['jeden Dawn'].rx[0][1]*1.2,[w['jeden Dawn'].rx,w['jeden Crown'].rx]);
  }
  ok('bez błędów strony',!errors.length,errors.slice(0,3));
 }finally{await o.close()}
 console.log(fail?'FAILED '+fail:'ALL PASS');if(fail)process.exitCode=1})().catch(e=>{console.error(e);process.exitCode=1});
