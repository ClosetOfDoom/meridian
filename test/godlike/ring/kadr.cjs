'use strict';
/* RING: kadr rozmowy. Dla 9 opiekunów i trzech ekranów (1280×720, 1920×1080, 844×390) liczy z prawdziwej siatki (wierzchołki po kościach):
   ile wysokości rozmówcy widać nad oknem dialogu, gdy mówi i gdy wybierasz odpowiedź, oraz czy głowa, tors i dłonie bohatera
   są w wolnej części ekranu, gdy mówi on. Potem mieści w oknie wszystkie węzły wszystkich drzew.
   node test/godlike/ring/kadr.cjs http://127.0.0.1:4173/ */
const {open}=require('../../chronicle/gracz.cjs');
const VP=[[1280,720],[1920,1080],[844,390]];
(async()=>{
 const {p,errors,close}=await open(process.argv[2],{w:1280,h:720});let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++};
 await p.evaluate(()=>{const {H,S,THREE:T}=G,V=(...a)=>new T.Vector3(...a),cam=G.camera;B.hz=60;
  window.KD={};const box=()=>document.querySelector('#dlg .box').getBoundingClientRect();
  const px=v=>{const q=v.clone().project(cam);return {x:(q.x+1)/2*innerWidth,y:(1-q.y)/2*innerHeight,z:q.z}};
  // próbka wierzchołków siatki rozmówcy w pikselach (po skinningu)
  const verts=o=>{const out=[],v=V();o.m.updateMatrixWorld(true);o.m.traverseVisible(m=>{if(!m.isMesh)return;const n=m.geometry.attributes.position.count,k=Math.max(1,Math.floor(n/900));for(let i=0;i<n;i+=k){m.getVertexPosition(i,v);out.push(px(v.clone().applyMatrix4(m.matrixWorld)))}});return out};
  KD.npc=o=>{cam.updateMatrixWorld();const P=verts(o).filter(q=>q.z<1),bt=box().top,ys=P.map(q=>q.y).sort((a,b)=>a-b),a=ys[Math.floor(ys.length*.004)],b=ys[Math.ceil(ys.length*.996)-1],top=Math.max(0,a),bot=Math.min(bt,b),xs=P.filter(q=>q.y<bt&&q.y>0);
   return {vis:Math.max(0,bot-top)/(b-a),head:a/innerHeight,inX:xs.filter(q=>q.x>=0&&q.x<=innerWidth).length/Math.max(1,xs.length),size:(b-a)/innerHeight,box:1-bt/innerHeight}};
  const BN={};G.heroModel.traverse(o=>{if(o.isBone)BN[o.name.replace(/^mixamorig:?/,'')]=o});
  KD.hero=()=>{cam.updateMatrixWorld();G.heroRoot.updateMatrixWorld(true);const bt=box().top,w=n=>BN[n].getWorldPosition(V()),h=w('Head'),top=h.clone().add(h.clone().sub(w('Neck')).multiplyScalar(1.6)),r={};
   const pts={top,head:h,chest:w('Spine2'),hips:w('Hips'),lh:w('LeftHand'),rh:w('RightHand')};let okk=true;for(const k in pts){const q=px(pts[k]);r[k]=+((q.y)/innerHeight).toFixed(2);if(!(q.z<1&&q.x>0&&q.x<innerWidth&&q.y>0&&q.y<bt))okk=false,r.out=(r.out||'')+k+' '}
   r.ok=okk;r.box=+(bt/innerHeight).toFixed(2);r.size=+((px(pts.hips).y-px(pts.top).y)/innerHeight).toFixed(2);return r};
  KD.go=(o,dir=0)=>{for(let i=0;i<5&&F.talk;i++)B.key('Escape');B.step(30);const q=o.g.quaternion,a=dir*.9,d=Math.max(110,o.d.h*1.25);const pos=o.g.position.clone().add(V(Math.sin(a)*d+30,o.d.h*.35,Math.cos(a)*d).applyQuaternion(q));
   F.landed=null;H.pos.copy(pos);H.gv.set(0,0,0);S.hover=true;H.spd=0;H.q.setFromUnitVectors(V(0,0,1),o.g.position.clone().sub(pos).normalize());F.nearB=null;B.step(3);if(!F.talk)B.key('KeyT');return F.talk===o};
  KD.run=o=>{const r={id:o.d.id,on:KD.go(o)};B.step(300);r.hud=[...document.querySelectorAll('#hud>*')].filter(e=>e.id!=='msg'&&getComputedStyle(e).display!=='none'&&!e.getAnimations().length&&+getComputedStyle(e).opacity>.01).length;{const m=document.getElementById('msg');r.intro=m.classList.contains('on')&&/POROZMAWIAJ/i.test(m.textContent)}r.speak=KD.npc(o);r.shot1=F.stage.st.shot;B.key('Space');B.step(150);r.pick=KD.npc(o);r.shot2=F.stage.st.shot;
   const n=F.DLG[o.d.id].tree,op=[...document.querySelectorAll('#dlg .op div')].map(x=>x.textContent.slice(1));let k=-1;for(const key in n)if(n[key].t===document.querySelector('#dlg .tx').textContent)k=n[key].o.findIndex(x=>x[1]&&n[x[1]]);r.k=k;r.n=op.length;
   if(k>=0){B.key('Digit'+(k+1));B.step(96);r.hero=KD.hero();r.shot3=F.stage.st.shot}for(let i=0;i<5&&F.talk;i++)B.key('Escape');B.step(120);r.view=!!(cam.view&&cam.view.enabled);return r}});
 const f=x=>(x*100).toFixed(0)+'%';
 for(const [w,h] of VP){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150);
  const R=await p.evaluate(()=>F.beings.map(KD.run)),t=`${w}×${h}`;
  for(const r of R){ok(r.on&&r.speak.vis>=.6&&r.speak.head>=0&&r.speak.inX>.9&&r.pick.vis>=.6&&r.pick.head>=0,`${t} ${r.id}: rozmówca odsłonięty ${f(r.speak.vis)} gdy mówi, ${f(r.pick.vis)} przy ${r.n} odpowiedziach (okno ${f(r.speak.box)}/${f(r.pick.box)}, wzrost ${f(r.speak.size)}, czubek ${f(r.speak.head)}, w szerokości ${f(r.speak.inX)})`);
   ok(r.k<0||r.shot3==='hero'&&r.hero.ok,`${t} ${r.id}: bohater mówi, głowa, tors i dłonie nad oknem ${JSON.stringify(r.hero)}`);ok(!r.hud&&!r.intro,`${t} ${r.id}: tytuł postaci i HUD nie leżą na rozmówcy (${r.hud})`);ok(!r.view,`${t} ${r.id}: po rozmowie kadr bez przesunięcia`)}
  // wszystkie węzły wszystkich drzew: tekst i odpowiedzi w całości w oknie, okno w ekranie
  const L=await p.evaluate(()=>{const o=F.beings[0],D=F.DLG,out={n:0,bad:[],max:0,who:''};KD.go(o);const fit=e=>e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1;
   const long={t:'Ostatni pies poszedł za sygnałem i nie wrócił. '.repeat(6).slice(0,280),o:Array.from({length:5},(_,i)=>['Bardzo długa odpowiedź numer '+(i+1)+', żeby sprawdzić zawijanie',null,0])};
   for(const id of Object.keys(D).concat('__długi'))for(const [k,n] of id==='__długi'?[['x',long]]:Object.entries(D[id].tree)){if(!n?.t)continue;F.storyDialog({who:'qa',name:'Orion, Olbrzym Pasa',title:'Łowca trzech gwiazd',node:'q',tree:{q:n}});B.key('Space');const e=document.querySelector('#dlg'),b=e.querySelector('.box'),r=b.getBoundingClientRect(),els=[...e.querySelectorAll('.tx,.op div,.nm')];out.n++;
    const h=r.height/innerHeight;if(h>out.max){out.max=h;out.who=id+'/'+k}if(r.top<0||r.bottom>innerHeight+1||!fit(b)||els.some(x=>{const q=x.getBoundingClientRect();return q.left<0||q.right>innerWidth+1||q.bottom>innerHeight+1||q.top<r.top-1||!fit(x)})||e.querySelectorAll('.op div').length!==n.o.length)out.bad.push(id+'/'+k)}
   for(let i=0;i<5&&F.talk;i++)B.key('Escape');return out});
  ok(L.n>30&&!L.bad.length&&L.max<=(h<500?.62:.45),`${t}: ${L.n} węzłów rozmów mieści się w oknie, najwyższe ${f(L.max)} ekranu (${L.who}) ${L.bad.slice(0,6)}`)}
 ok(!errors.length,'bez błędów strony '+errors.slice(0,2));await close();console.log(bad?'FAIL kadr: '+bad:'PASS kadr');process.exit(bad?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
