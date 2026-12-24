'use strict';
/* Zapis, zadanie sojusznika, sekret i odporność sanktuarium (Orion; inne miejsca wołają ten sam test ze swoim id).
   Stare zapisy (v3 i v4 bez pola pos.s) z bohaterem przy Orionie, w środku nowej wieży i pod posadzką; zapis na sanktuarium po odświeżeniu;
   zadanie z rozmowy; astrolabium (T) zapamiętane w pamięci świata i bez nagrody; ataki: osłona, komunikat, budowla cała, brak w spisie planet.
   node test/godlike/orion/zapis.cjs http://127.0.0.1:4173/ */
const {run}=require('./lib.cjs');
const test=id=>run(id+'/zapis',async({ok,scene,M})=>{
 const KEY='mer_save_v1',base={layout:3,t:1,res:222,unl:['ZIELONA'],vol:{m:.8,v:.9,s:.8},b:{},pos:null};
 /* położenia starego zapisu liczone z układu gry: siedziba strażnika względem ZIELONEJ */
 const rel=await scene(null,p=>p.evaluate(()=>{const b=F.planets[0],q=(x,y,z)=>W(x,y,z).sub(b.ctr).divideScalar(b.R).toArray();return Object.fromEntries(Object.entries(MD.old).map(([k,v])=>[k,q(...v)]))}));
 const at=(v,r)=>({[KEY]:JSON.stringify({...base,v,...(v===4?{memory:null,story:null}:{}),pos:{layout:3,pl:'ZIELONA',rel:r,q:[0,0,0,1]}})});
 for(const [n,v,r,want] of [['v4 obok strażnika w locie',4,rel.obok,'free'],['v3 obok strażnika w locie',3,rel.obok,'free'],['v4 w środku nowej wieży',4,rel.wieza,'pad'],['v4 pod nową posadzką',4,rel.pod,'pad'],['v4 w miejscu strażnika',4,rel.straznik,'pad']]){
  const x=await scene(at(v,r),p=>p.evaluate(()=>{const r={res:F.res,p:LA(),landed:F.landed?.n||null,near:F.near?.n};B.hover(true);B.step(150);r.after=LA();r.hp=G.S.hp;r.wall=inside().d;const q=L();r.over=+(q.y-SC.P.floor(q.x,q.z)).toFixed(1);r.dist=Math.round(q.length());F.save();r.sv=JSON.parse(localStorage.mer_save_v1).v;return r}));
  ok(x.res===222&&x.hp>0&&x.sv===4&&x.wall<=0&&x.dist<700&&(want==='pad'?x.landed===M.name&&Math.hypot(x.p[0]-M.pad[0],x.p[2]-M.pad[1])<46:x.landed===null),`stary zapis ${n}: ${want==='pad'?'taras lądowania':'bez zmian'}, bez utknięcia`,x)}
 /* sojusznik po akcie I: zadanie, zapis na sanktuarium, wczytanie */
 const seed={[KEY]:JSON.stringify({...base,v:4,memory:null,story:{v:1,st:'done',ch:'give',cv:2,out:'saved',t:900,tries:1,kills:0},b:{[id]:{rep:5,ally:true,met:true,qd:0}},saga:{v:1,collar:1}})};
 const a=await scene(seed,p=>p.evaluate(()=>{const r={};stand(...MD.talk);for(let i=0;i<30;i++){B.turn(W(0,MD.face,0),.4);B.step()}B.key('KeyT');B.step(40);let d=B.dlg();r.ops=[];for(let i=0;i<8&&!F.quest;i++){if(!d){B.step(20);B.key('KeyT');B.step(10);d=B.dlg();if(!d)break}r.ops.push(d.op);let k=d.op.findIndex(o=>/Biorę to zadanie/.test(o));if(k<0)k=d.op.length-1;B.key('Digit'+(k+1));B.step(4);d=B.dlg()}
   r.q=F.quest&&{who:F.quest.b.d.id,type:F.quest.type,need:F.quest.need};if(F.talk)B.key('Escape');B.step(10);r.p=LA();F.save();r.sv=localStorage.mer_save_v1;return r}));
 ok(a.q?.who===id&&a.q.need>0,'T przy strażniku jako sojuszniku: „Biorę to zadanie” zakłada zadanie',{q:a.q,ops:a.ops});
 const P=JSON.parse(a.sv).pos;ok(P.s?.id===id&&(P.pl==='ZIELONA'&&Array.isArray(P.rel)||id!=='orion'&&(Array.isArray(P.rel)||Array.isArray(P.abs))),'zapis na sanktuarium: pole pos.s obok dotychczasowych pól położenia',P);
 const b=await scene({[KEY]:a.sv},p=>p.evaluate(()=>{const r={landed:F.landed?.n||null,p:LA(),q:F.quest?.b.d.id||null,hp:G.S.hp};B.step(60);r.after=LA();return r}));
 ok(b.landed===M.name&&Math.hypot(b.after[0]-a.p[0],b.after[1]-a.p[1],b.after[2]-a.p[2])<1.5&&b.q===id,'po wczytaniu bohater stoi w tym samym miejscu, zadanie trwa',{przed:a.p,...b});
 /* sekret */
 const c=await scene(seed,p=>p.evaluate(()=>{const r={},A=SC.D.secret,s=SC,K='sanct:'+s.id+':'+A.key;stand(A.x+MD.secret.at[0],A.z+MD.secret.at[1]);B.step(20);
   /* przyrząd z celowaniem: bez patrzenia na cel nic się nie zapisuje, potem kamera na cel */
   if(A.aim){const to=k=>{for(let i=0;i<60;i++){B.turn(W(A.x+(A.aim[0]-A.x)*k,120,A.z+(A.aim[1]-A.z)*k),.4);B.step()}};to(-1);r.zla=F.hint.interact()?.[0];B.key('KeyT');B.step(5);r.pudlo=!F.memory.has('secret_found',{id:K})&&s.view.on===0&&document.getElementById('msg').textContent.includes(A.miss[0]);to(1);r.dobra=F.hint.interact()?.[0]}else r.pudlo=true;
   r.hint=F.hint.interact();r.before=s.view.sky;const res=F.res,rep=F.beings.map(b=>b.rep).join();B.key('KeyT');let mx=0;for(let i=0;i<30*8;i++){B.step();if(!window.__CAM&&i%10===0){G.camera.position.copy(W(...MD.secret.cam));s.view.update(0)}mx=Math.max(mx,s.view.sky)}r.sky=mx;r.on=+s.view.on.toFixed(2);r.mem=F.memory.has('secret_found',{id:K});r.same=F.res===res&&rep===F.beings.map(b=>b.rep).join();r.again=F.hint.interact()?.[0];F.save();r.sv=localStorage.mer_save_v1;return r}));
 ok(c.hint?.[1]==='sanct'&&c.before===0&&c.sky>=1&&c.on===1&&c.mem&&c.same&&c.pudlo&&(!c.dobra||c.dobra!==c.zla),'sekret: T przy przyrządzie zapala gwiazdozbiór na niebie, bez nagrody; bez namierzenia celu nic się nie dzieje',{...c,sv:undefined});
 const d=await scene({[KEY]:c.sv},p=>p.evaluate(()=>{B.step(30);G.camera.position.copy(W(...MD.secret.cam));SC.view.update(.02);return {on:SC.view.on,sky:SC.view.sky,mem:F.memory.has('secret_found',{id:'sanct:'+SC.id+':'+SC.D.secret.key})}}));
 ok(d.mem&&d.on===1&&d.sky>=1,'sekret zapamiętany po wczytaniu',d);
 /* ataki */
 const e=await scene(seed,p=>p.evaluate(()=>{const s=SC,r={},T=G.THREE;const base={n:F.planets.length,k:s.P.solids.length,p:s.O.toArray()};
   F.restorePos({layout:F.LAYOUT,abs:W(...MD.attack.from).toArray()});G.S.hover=true;B.step(20);
   const shoot=(wpn,get,sec,name)=>{B.key('Digit'+(wpn+1));B.step(8);for(let i=0;i<40;i++){B.turn(get(),.5);B.step()}s.sayT=0;const a0=s.anger||0;/* celowanie trzymane jeszcze chwilę po puszczeniu ładowania, jak u gracza */
    B.btn(2,true);B.btn(0,true);for(let i=0;i<sec*B.hz;i++){B.turn(get().sub(G.camera.position).add(G.H.pos),.5);B.step()}B.btn(0,false);B.step(12);B.btn(2,false);let on=s.view.wardOn;for(let i=0;i<90;i++){B.step();on=on||s.view.wardOn}r[name]={ward:(s.anger||0)-a0,on,msg:document.getElementById('msg').textContent.includes('OSŁONA')}};
   shoot(1,()=>W(...MD.attack.shot),1.4,'luk');shoot(2,()=>W(...MD.attack.body),3,'bolt');
   /* fala miecza przez cały taras */
   shoot(0,()=>W(0,20,0),2.2,'blysk');
   /* miecz z bliska */
   stand(...MD.attack.sword[0]);for(let i=0;i<20;i++){B.turn(W(...MD.attack.sword[1]),.5);B.step()}B.key('Digit1');B.step(6);const a1=s.anger||0;for(let j=0;j<3;j++){B.btn(0,true);B.step(2);B.btn(0,false);for(let i=0;i<20;i++)B.step()}r.miecz=(s.anger||0)-a1;
   /* Stwórca: nowa planeta obok sanktuarium odrzucona, materia nietknięta */
   const R0=F.res=5000;stand(...MD.pad);B.key('Digit4');B.step(6);for(let i=0;i<30;i++){B.turn(W(0,400,-600),.5);B.step()}B.btn(0,true);B.step(3);B.btn(0,false);B.step(20);const nb=F.planets[base.n];r.stworca={res:R0-F.res,d:nb?Math.round(nb.ctr.distanceTo(s.O)-nb.R):null};
   {const o=F.planets.length;const R=s.D.bounds+s.D.top+4600;r.blok=F.sanct.blocks(W(0,0,3000),4600)&&F.sanct.blocks(W(0,0,R-10),4600)&&!F.sanct.blocks(W(0,0,R+10),4600)&&F.planets.length===o}
   r.R=s.D.bounds+s.D.top;r.stoi=s.P.solids.length===base.k&&s.O.toArray().join()===base.p.join()&&!F.planets.includes(s.W)&&!!s.view.lods[0]&&s.be.g.visible;
   stand(...MD.spot);r.chodzi=F.landed?.n;
   /* Stwórca: planeta tuż obok, ale poza obwiednią budowli, jest dozwolona jak dawniej; marsz po tarasie bez zmian */
   {const m=F.planets.length;F.restorePos({layout:F.LAYOUT,abs:W(-17113,9880,0).toArray()});G.S.hover=true;F.res=5000;B.key('Digit4');for(let i=0;i<60;i++){B.turn(W(0,0,0),.5);B.step()}B.btn(0,true);B.step(3);B.btn(0,false);B.step(90);const b=F.planets[m];r.obok={jest:!!b,d:b?Math.round(b.ctr.distanceTo(s.O)-b.R):null,res:5000-F.res};
    stand(...MD.pad);const z0=L();for(let i=0;i<20;i++){B.turn(W(...MD.attack.march),.5);B.step()}B.down('KeyW');B.step(60);B.up('KeyW');B.step(10);r.obok.marsz=+z0.distanceTo(L()).toFixed(1);r.obok.na=F.landed?.n}
   return r}));
 ok(e.luk.ward>0&&e.luk.msg,'strzała w kamień: osłona i komunikat',e.luk);ok(e.bolt.ward>0,'Cosmic Bolt w strażnika: osłona',e.bolt);ok(e.blysk.ward>0,'fala Błysku przez taras: osłona',e.blysk);ok(e.miecz>0,'miecz z bliska w kamień: osłona',e.miecz);
 ok(e.blok&&(e.stworca.d===null?e.stworca.res===0:e.stworca.d>e.R),'Stwórca: nowa planeta nie obejmie sanktuarium',e.stworca);
 ok(e.obok.jest&&e.obok.d>e.R&&e.obok.d<1500&&e.obok.res===150&&e.obok.na===M.name&&e.obok.marsz>20,'Stwórca: planeta tuż poza obwiednią powstaje, a po sanktuarium dalej da się chodzić',e.obok);
 ok(e.stoi&&e.chodzi===M.name,'sanktuarium stoi, nie jest planetą i dalej da się po nim chodzić',{stoi:e.stoi,chodzi:e.chodzi});
},{manual:true,id});
module.exports=test;if(require.main===module)test('orion');
