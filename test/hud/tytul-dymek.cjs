'use strict';
/* Duży tytuł (#msg) i dymek z wypowiedzią (.bub) nigdy się nie nakładają: dolot do każdego strażnika na trzech ekranach (powitanie + „NAZWA · [T] porozmawiaj”,
   tytuł sektora, tytuł lądowania w sanktuarium), prostokąty porównywane co klatkę, gdy widać oba. Tytuł bez dymka zostaje duży na środku.
   Dymek nie zachodzi też na pasek celu („★ CEL…”) ani nie wychodzi nad górny brzeg ekranu; czwarte podejście stoi tuż pod olbrzymem, gdzie głowa jest ponad kadrem.
   node test/hud/tytul-dymek.cjs http://127.0.0.1:4173/ */
const {open}=require('../chronicle/gracz.cjs');const VP=[[1280,720],[844,390],[390,780]];
(async()=>{const {p,errors,close}=await open(process.argv[2],{w:1280,h:720});let bad=0;const ok=(c,m,d)=>{console.log((c?'PASS ':'FAIL ')+m+(d?' '+JSON.stringify(d):''));if(!c)bad++};
 for(const [w,h] of VP){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150);
  const R=await p.evaluate(()=>{const T=G.THREE,m=document.getElementById('msg'),rg=document.createRange(),out=[];B.hz=30;
   const txt=()=>{const Q=[m,m.querySelector('small')].flatMap(n=>[...(n?.childNodes||[])]).filter(c=>c.nodeType===3).map(c=>{rg.selectNodeContents(c);return rg.getBoundingClientRect()});return {left:Math.min(...Q.map(q=>q.left)),top:Math.min(...Q.map(q=>q.top)),right:Math.max(...Q.map(q=>q.right)),bottom:Math.max(...Q.map(q=>q.bottom))}};
   const goal=[...document.body.children].find(e=>e.style.position==='fixed'&&e.textContent[0]==='★');if(!goal)throw Error('brak paska celu');
   const bar=r=>{const g=goal.getBoundingClientRect();for(const e of document.querySelectorAll('.bub.on')){const b=e.getBoundingClientRect();if(!b.width||getComputedStyle(e).display==='none')continue;r.dymki++;const x=Math.min(g.right,b.right)-Math.max(g.left,b.left),y=Math.min(g.bottom,b.bottom)-Math.max(g.top,b.top);if(g.width&&x>0){r.podPaskiem++;if(y>0){r.cel++;r.cx??=[Math.round(x),Math.round(y)]}}if(b.top<0)r.nad++}};
   const look=(r)=>{bar(r);if(!m.classList.contains('on'))return;const a=txt();for(const e of document.querySelectorAll('.bub.on')){const b=e.getBoundingClientRect();if(!b.width)continue;r.oba++;const x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>0&&y>0){r.zle++;r.ex??=[m.textContent.slice(0,30),Math.round(x),Math.round(y)]}}if(a.left<-1||a.right>innerWidth+1||a.top<0||a.bottom>innerHeight){r.poza++;r.px??=[m.className,m.textContent.slice(0,40),...[a.left,a.top,a.right,a.bottom].map(Math.round),...[...document.querySelectorAll('.bub.on')].map(e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom].map(Math.round)})]}};
   for(const b of F.beings){const r={id:b.d.id,oba:0,zle:0,poza:0,dymki:0,podPaskiem:0,cel:0,nad:0},q=b.g.quaternion,h=b.d.h;for(const [x,y,z] of [[30,.35,1.25],[-60,.9,1.4],[0,.2,.95],[8,.02,.62]]){
     F.restorePos({layout:F.LAYOUT,abs:b.g.position.clone().add(new T.Vector3(0,h*3,h*14).applyQuaternion(q)).toArray()});B.step(4);b.greeted=false;b.bubT=0;F.nearB=null;F.sector=null;
     F.restorePos({layout:F.LAYOUT,abs:b.g.position.clone().add(new T.Vector3(x,h*y,Math.max(90,h*z)).applyQuaternion(q)).toArray()});G.S.hover=true;const to=b.g.position.clone().add(new T.Vector3(0,h*.6,0).applyQuaternion(q));
     for(let i=0;i<110;i++){B.turn(to,.4);B.step();look(r);if(i===45)G.msg('LĄDOWANIE','test tytułu po dymku')}}
    out.push(r)}
   // bez dymka tytuł jest duży i na środku
   for(const e of document.querySelectorAll('.bub'))e.classList.remove('on');F.restorePos({layout:F.LAYOUT,abs:[0,60000,0]});B.step(60);G.msg('TYTUŁ BEZ DYMKA','próba');B.step(5);const a=txt();return {out,sam:{side:m.classList.contains('side'),dx:Math.round((a.left+a.right)/2-innerWidth/2)}}});
  for(const r of R.out)ok(r.oba>20&&!r.zle&&!r.poza,`${w}×${h} ${r.id}: tytuł i dymek obok siebie, bez nakładania`,r);
  for(const r of R.out)ok(r.dymki>60&&r.podPaskiem>10&&!r.cel&&!r.nad,`${w}×${h} ${r.id}: dymek pod paskiem celu i w ekranie`,{dymki:r.dymki,podPaskiem:r.podPaskiem,cel:r.cel,nad:r.nad,cx:r.cx});
  ok(!R.sam.side&&Math.abs(R.sam.dx)<8,`${w}×${h}: tytuł bez dymka zostaje na środku`,R.sam)}
 ok(!errors.length,'bez błędów strony',errors.length?errors.slice(0,3):null);await close();console.log((bad?'FAIL ':'PASS ')+'tytul-dymek'+(bad?': '+bad:''));process.exitCode=bad?1:0})().catch(e=>{console.error(e);process.exit(1)});
