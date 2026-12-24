import {CON} from './sectors.js';

// Tangent planes preserve the local stellar patterns, including the polar sector.
function shape(c){
 const v=c.s.map(([h,d])=>{
  const a=h*Math.PI/12,b=d*Math.PI/180;
  return [Math.cos(b)*Math.cos(a),Math.sin(b),-Math.cos(b)*Math.sin(a)]
 });
 const mean=i=>v.reduce((k,p)=>k+p[i],0)/v.length;
 const a=Math.atan2(-mean(2),mean(0)),b=Math.atan2(mean(1),Math.hypot(mean(0),mean(2)));
 const pts=v.map(([x,y,z])=>[x*Math.sin(a)+z*Math.cos(a),(x*Math.cos(a)-z*Math.sin(a))*Math.sin(b)-y*Math.cos(b)]);
 const bounds=i=>{const t=pts.map(p=>p[i]);return [Math.min(...t),Math.max(...t)]};
 const [l,r]=bounds(0),[u,d]=bounds(1),size=Math.max(r-l,(d-u)*1.32);
 return pts.map(([x,y])=>[(x-(l+r)/2)/size,(y-(d+u)/2)/size])
}
const forms=CON.map(shape),tau=Math.PI*2;
const name=i=>CON[i].n.split(' ·')[0];
function mist(w,h){
 const sky=document.createElement('canvas');sky.width=w;sky.height=h;
 const ctx=sky.getContext('2d');let seed=523;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 ctx.fillStyle='#030717';ctx.fillRect(0,0,w,h);
 ctx.globalCompositeOperation='lighter';
 for(let i=0;i<1300;i++){
  const t=rand(),x=t*w,y=h*(.85-.68*t+.12*Math.sin(10*t)+(rand()+rand()-1)*.34);
  const r=(.012+.22*rand()**3)*h;
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,t<.36?'#1737a412':t>.69?'#096da613':'#64329512');g.addColorStop(1,'#00000000');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 for(let i=0;i<w*h/165;i++){
  const x=rand()*w,y=rand()*h,r=rand()**9*1.35+.4;
  ctx.fillStyle=rand()<.13?'#ffcd97':'#aacbff';ctx.globalAlpha=.12+rand()*.56;ctx.fillRect(x,y,r,r)
 }
 return sky
}
export function atlas(G,release){
 const {S,H,camera,keys}=G;
 const root=document.createElement('section');
 root.id='atlas';root.hidden=true;
 root.innerHTML=`<style>
 #atlas{position:fixed;inset:0;z-index:2100;background:#030717;color:#eef6ff;font:14px system-ui;cursor:default}
 #atlas:not([hidden]){display:grid;grid-template-columns:1fr clamp(240px,23vw,358px);grid-template-rows:auto 1fr auto}
 #atlas header,#atlas footer{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;padding:15px 3vw;background:#060c1c;border-block:1px solid #6783ac47;gap:12px}
 #atlas strong{font:normal clamp(17px,2vw,32px) Georgia;letter-spacing:.14em}
 #atlas small,#atlas footer{font:600 11px system-ui;letter-spacing:.14em;color:#93b5da}
 #atlas aside{padding:2vw;overflow:auto;background:linear-gradient(155deg,#10213b,#070c1e 55%);border-left:1px solid #7ed4ff44}
 #atlas h2{font:normal clamp(23px,2vw,36px) Georgia;margin:12px 0 4px;color:#ffe1a3}
 #atlas p{line-height:1.55;margin:9px 0 16px;color:#c1d9ee}
 #atlas button,#atlas select{font:600 13px system-ui;letter-spacing:.04em;border:1px solid #87b9d45e;background:#101e34;color:white;padding:10px 13px;border-radius:4px;cursor:pointer}
 #atlas button:hover,#atlas button:focus-visible{background:#264361}
 #atlas aside button,#atlas select{width:100%;margin-top:8px}
 #atlas .trip{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0}#atlas .trip button{margin:0;padding:8px 6px}
 #atlas #route{background:#ffcf77;color:#1f1420}
 #atlas canvas{width:100%;height:100%;min-width:0;min-height:0;touch-action:none;display:block}
 #atlas hr{border:0;border-top:1px solid #95c7ff36;margin:18px 0}
 @media(min-width:741px) and (max-height:820px){#atlas aside{padding:12px 17px;font-size:13px}#atlas p{margin:5px 0 7px;line-height:1.32}#atlas hr{margin:10px 0}#atlas h2{margin:4px 0}#atlas aside button,#atlas select{padding:7px;margin-top:5px}}
 @media(max-width:740px){#atlas:not([hidden]){grid-template-columns:1fr;grid-template-rows:auto 1fr 30% auto}#atlas header,#atlas footer{padding:8px}#atlas footer span,#atlas header small{display:none}#atlas aside{padding:10px 18px}}
 </style><header><strong>✧ ATLAS NIEBA</strong><small></small><button id="leave">Wróć do gry　 M</button></header>
 <canvas></canvas><aside></aside><footer><span>WYBIERZ KONSTELACJĘ　 /　 KÓŁKO • ZBLIŻENIE</span><button id="prev">←</button><button id="zoom"></button><button id="next">→</button></footer>`;
 document.body.append(root);
 const $=q=>root.querySelector(q),cv=$('canvas'),ctx=cv.getContext('2d');
 const marker=document.createElement('div');document.body.append(marker);
 marker.style.cssText='position:fixed;pointer-events:none;z-index:52;text-shadow:0 1px 5px #000,0 0 6px #000;color:#ffe38d;font:bold 13px system-ui;text-align:center;transform:translate(-50%,-50%)';
 let sel=4,zoom=0,detail=false,hover=-1,star=-1,route=null,paused,locked,w,h,bg,spots=[],last=0;
 G.echoRoute=q=>{route=q;G.echoPoint=q?.p;marker.hidden=true};
 const being=i=>window.F?.beings?.find(b=>b.c===CON[i]);
 const distance=p=>Math.round(H.pos.distanceTo(p)).toLocaleString('pl-PL')+' j.';
 function panel(){
  const ex=S.mode==='free'&&window.F?.echoes,mission=ex?ex.info(sel):null;
  const c=CON[sel],b=being(sel),idx=star<0?(b?.d.star??0):star,s=c.s[idx],p=c.pts?.[idx];
  $('header small').textContent=window.F?'SOJUSZE   '+F.beings.filter(x=>x.ally).length+' / '+CON.length:'ARCHIWUM GWIAZD';
  $('#zoom').textContent=detail?'Wszystkie sektory  −':'Zbliżenie  +';
  $('aside').innerHTML=`<small>SEKTOR　0${sel+1}　/　09</small><h2>${name(sel)}</h2><i>${c.en}</i>
  <p>${b?b.d.name+'<br>'+b.d.title:''}</p>
  ${b?'<small>'+(b.ally?'✦ SOJUSZNIK':b.met?'NAPOTKANO':'NIEODKRYTY')+(F.quest?.b===b?' • MISJA':'')+'</small>':''}
  <hr><small>GWIAZDA　 /　 ${c.s.length} W SEKTORZE</small>
  <select aria-label="Gwiazda">${c.s.map((s,i)=>'<option '+(i===idx?'selected':'')+' value="'+i+'">'+s[2]+(i===b?.d.star?'　✦':'')+'</option>').join('')}</select>
  <p>RA ${s[0]} h　 DEC ${s[1]}°<br>${p?'Odległość　'+distance(p):''}</p>
  ${p?'<button id="route">Wyznacz kurs　↗</button>':''}
  ${route?'<button id="clear">'+(route.echo?'Przerwij ekspedycję':'Usuń kurs · '+route.name)+'</button>':''}
  ${mission?`<hr><small style="color:#80edee">ECHA　 /　 ${ex.count()} Z 9</small>
  <h3 style="margin:7px 0;color:#ffdfae;font:21px Georgia">${mission.title}</h3>
  <div style="line-height:1.45">${mission.action} · ${mission.n} cele · ${mission.limit} s</div>
  <div style="color:#83f0d7;margin:6px 0">${mission.best?'Rekord '+mission.best+' s':'Pierwszy sukces · +'+mission.reward+' materii'}</div>
  <button id="expedition" style="border-color:#65cfdb;background:#114154">${ex.active?.i===sel?'Zacznij od nowa':ex.active?'Zmień ekspedycję':mission.best?'Pobij rekord':'Podejmij ekspedycję'}　↗</button>
  <p style="font-size:12px">Co 3 echa prąd gwiezdny trwa o 0,4 s dłużej.</p>`:''}
  ${window.F?.life&&S.mode==='free'?`<hr><small>PODRÓŻ</small><div class="trip">${F.life.worlds.map((b,i)=>b.absT||b.cutT?'':`<button data-trip="${i}">${b.n}</button>`).join('')}<button data-trip="river">Dżungla · rzeka</button><button data-trip="KeyL">Konwój</button>${F.landed?.eco&&F.life.zone?.site?'<button data-trip="KeyK">Następna osada</button>':''}</div>`:''}
  <hr><small>SCHEMAT NIEBA</small><p>Układy pokazano w osobnych skalach. Zbliż widok, by wybrać gwiazdę.</p>`;
  // cele podróży z jednego miejsca (M); skróty J, K, U, L działają dalej
  for(const q of root.querySelectorAll('[data-trip]'))q.onclick=()=>{const t=q.dataset.trip;close();if(t.startsWith('Key'))dispatchEvent(new KeyboardEvent('keydown',{code:t}));else if(t==='river')F.life.travel(0,0,true);else F.life.travel(+t,0)};
  $('select').onchange=e=>{star=+e.target.value;detail=true;panel()};
  if(mission)$('#expedition').onclick=()=>{if(ex.start(sel))close();else $('#expedition').textContent='Brak bezpiecznej trasy'};
  if(p)$('#route').onclick=()=>{ex?.stop?.();route={p,name:s[2]};close()};
  if(route)$('#clear').onclick=()=>{ex?.stop?.();route=null;marker.hidden=true;panel()}
 }
 function resize(){
  w=cv.clientWidth;h=cv.clientHeight;
  const d=Math.min(devicePixelRatio,2);cv.width=w*d;cv.height=h*d;ctx.setTransform(d,0,0,d,0,0);
  bg=mist(w,h)
 }
 function circle(x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,tau)}
 function draw(t){
  if(root.hidden)return;
  requestAnimationFrame(draw);
  if(t-last<16)return;
  last=t;zoom+=(+detail-zoom)*.16;if(Math.abs(+detail-zoom)<.004)zoom=+detail;
  ctx.drawImage(bg,0,0);spots=[];
  const base=Math.min(w/3.5,h/2.95),focus=Math.min(w*.71,h*.94);
  ctx.strokeStyle='#99caff26';ctx.lineWidth=1;
  for(let i=1;i<=5;i++){circle(w/2,h/2,i*h*.15);ctx.stroke()}
  for(let j=0;j<180;j++){
   const a=t*.000018+j*tau/180,r=h*.45;
   ctx.beginPath();ctx.moveTo(w/2+r*Math.cos(a),h/2+r*Math.sin(a));ctx.lineTo(w/2+(r+(j%5?3:9))*Math.cos(a),h/2+(r+(j%5?3:9))*Math.sin(a));ctx.stroke()
  }
  CON.forEach((c,i)=>{
   if(i!==sel&&zoom===1)return;
   ctx.globalAlpha=i===sel?1:1-zoom;
   const b=being(i),hot=i===sel||hover===i,col=hot?'#ffda8b':b?.ally?'#65ffe1':'#9cdcff';
   const z=i===sel?zoom:0,x=w/2+(i%3-1)*w*.32*(1-z),y=(Math.floor(i/3)+.45)*h/3*(1-z)+h*.47*z;
   const k=base*.665*(1-z)+focus*z;
   const pts=forms[i].map(([a,b])=>[x+a*k,y+b*k]);
   if(!detail)spots.push({x,y,i});
   ctx.lineWidth=hot?1.8:1.2;ctx.strokeStyle=col;ctx.shadowColor=col;ctx.shadowBlur=hot?11:5;
   for(const [a,b] of c.e){
    ctx.beginPath();ctx.moveTo(...pts[a]);ctx.lineTo(...pts[b]);ctx.stroke()
   }
   ctx.shadowBlur=0;
   pts.forEach(([u,v],j)=>{
    const main=j===(b?.d.star??0),active=i===sel&&j===(star<0?(b?.d.star??0):star);
    const r=(main?4:1.6+c.s[j][3]*.64)*(1+.09*Math.sin(t*.003+j))*(1+z*.55);
    const glow=ctx.createRadialGradient(u,v,0,u,v,r*7);
    glow.addColorStop(0,col);glow.addColorStop(.21,col+'66');glow.addColorStop(1,col+'00');
    ctx.fillStyle=glow;ctx.fillRect(u-r*7,v-r*7,r*14,r*14);
    ctx.fillStyle='#fff';circle(u,v,r);ctx.fill();
    if(main||active){
     ctx.fillStyle=col;ctx.fillRect(u-r*4,v-.55,r*8,1.1);ctx.fillRect(u-.55,v-r*4,1.1,r*8);
     if(active){circle(u,v,r*3.7+Math.sin(t*.003)*2);ctx.stroke()}
    }
    if(z>.95)spots.push({x:u,y:v,i,j})
   });
   ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#05091d';ctx.fillStyle=col;
   if(z<.5){
    const text=(b?.ally?'✦ ':'')+name(i);
    ctx.font='600 '+Math.max(10,Math.min(16,w/68))+'px system-ui';
    ctx.strokeText(text,x,y+base*.446,w*.3);ctx.fillText(text,x,y+base*.446,w*.3)
   }else if(z>.95){
    ctx.font='600 14px system-ui';
    const used=[];
    pts.forEach(([u,v],j)=>{
     const text=c.s[j][2],width=ctx.measureText(text).width;
     let tx,ty;
     for(const [dx,dy] of [[0,-19],[0,29],[1,5],[-1,5],[0,-40],[0,49],[1,30],[-1,-20]]){
      tx=Math.max(width/2+6,Math.min(w-width/2-6,u+dx*(width/2+18)));ty=v+dy;
      if(ty>14&&ty<h-5&&!used.some(([a,b,l])=>Math.abs(ty-b)<19&&Math.abs(tx-a)<(l+width)/2+7)&&!pts.some(([a,b])=>Math.abs(ty-5-b)<13&&Math.abs(tx-a)<width/2+8))break
     }
     used.push([tx,ty,width]);ctx.strokeText(text,tx,ty);ctx.fillText(text,tx,ty);spots.push({x:tx,y:ty-6,i,j})
    })
   }
  });ctx.globalAlpha=1
 }
 function hit(e){
  const {left,top}=cv.getBoundingClientRect();
  let best=null,dist=detail?35:Math.min(w,h)*.206;
  for(const p of spots){const d=Math.hypot(e.clientX-left-p.x,e.clientY-top-p.y);if(d<dist){best=p;dist=d}}
  return best
 }
 cv.onpointermove=e=>{const p=hit(e);hover=p?.i??-1;cv.style.cursor=p?'pointer':'default'};
 cv.onclick=e=>{const p=hit(e);if(!p)return;sel=p.i;star=p.j??-1;detail=true;panel()};
 cv.onwheel=e=>{e.preventDefault();e.stopPropagation();if(!detail&&hover>=0&&sel!==hover){sel=hover;star=-1}detail=e.deltaY<0;panel()};
 const move=d=>{sel=(sel+d+CON.length)%CON.length;star=-1;panel()};
 $('#prev').onclick=()=>move(-1);$('#next').onclick=()=>move(1);$('#zoom').onclick=()=>{detail=!detail;panel()};
 function open(){
  locked=!!document.pointerLockElement;paused=!!window.__PAUSE;
  if(window.F)F.pauseAtlas(true);else document.exitPointerLock?.();
  release();for(const k in keys)keys[k]=false;S.aim=S.lmb=S.lmbDown=S.lmbUp=false;
  root.hidden=false;window.__atlasOpen=true;detail=false;zoom=0;hover=-1;panel();resize();requestAnimationFrame(draw)
 }
 function close(){
  root.hidden=true;window.__atlasOpen=false;
  window.F?.pauseAtlas(paused);
  if(locked&&!paused)G.grab()
 }
 $('#leave').onclick=close;
 addEventListener('resize',()=>{if(!root.hidden)resize()});
 addEventListener('keydown',e=>{
  if(e.code==='F8'||e.ctrlKey||e.altKey||e.metaKey)return;
  if(root.hidden&&(e.code!=='KeyM'||!S.running||S.over||window.F?.talk))return;
  e.stopImmediatePropagation();
  if(e.code==='KeyM'||e.code==='Escape'){e.preventDefault();if(!e.repeat)root.hidden?open():close();return}
  if(e.target.tagName==='SELECT')return;
  if(e.code==='ArrowRight')move(1);
  if(e.code==='ArrowLeft')move(-1);
  if(e.code==='Equal'||e.code==='Minus'){detail=e.code==='Equal';panel()}
 },true);
 for(const type of ['mousedown','mouseup','pointerdown','pointerup','mousemove','wheel','touchstart','touchend','touchmove'])root.addEventListener(type,e=>e.stopPropagation());
 G.routeUpdate=()=>{
  marker.hidden=!route||S.over||window.__PAUSE||!S.running||!!window.F?.talk;
  if(marker.hidden)return;
  const p=route.p.clone().applyMatrix4(camera.matrixWorldInverse);
  const x=p.x*camera.projectionMatrix.elements[0],y=-p.y*camera.projectionMatrix.elements[5];
  const d=Math.max(.001,Math.abs(x)/.78,Math.abs(y)/.72,-p.z);
  marker.style.left=50+50*x/d+'%';marker.style.top=50+50*y/d+'%';
  marker.style.marginTop=route.echo?'36px':'0';marker.textContent=(p.z>=0?'↶ ': '◇ ')+route.name+' · '+distance(route.p)
 }
}
