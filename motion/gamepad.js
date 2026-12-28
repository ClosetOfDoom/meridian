// PAD (układ „standard” z Gamepad API). Wczytywany dopiero po zdarzeniu gamepadconnected, pętla działa tylko, gdy jakiś pad jest podłączony.
// Drążki i przyciski zamienia na te same logiczne klawisze co klawiatura (motion/controls.js); kamera dostaje S.dx / S.dy jak z myszy.
//  lewy drążek ruch (lekko wychylony: wolny chód), prawy kamera albo kierunek na kole, RT atak, LT celowanie, RB parada / tarcza,
//  LB koło zdolności, A skok / zawis, B unik, X interakcja (w zawisie: w dół, na planecie przytrzymany: start), Y chwyt (łup zostaje w dłoni do ponownego Y),
//  L3 bieg / dopalacz do puszczenia drążka, R3 namierzenie, krzyżak: Duch Słońca, wariant, broń; View mapa, Menu pauza.
const CURVE=1.7,RATE=2.7/.0021,UPRATE=1.9/.0021,ON=.5,OFF=.38; // RATE: obrót kamery w rad/s przeliczony na „piksele” myszy
const S=()=>window.G?.S,F=()=>window.F;
// martwa strefa okrągła, z wyrównaniem od zera i krzywą: małe wychylenie = precyzyjnie, pełne = pełna prędkość
export function shape(x,y,dead,curve=CURVE){const l=Math.hypot(x,y);if(l<=dead)return [0,0,0];const m=Math.min(1,(l-dead)/(.98-dead)),k=Math.pow(m,curve)/l;return [x*k,y*k,m]}
let live=null;
export function gamepad(C){
 if(live)return live.start();
 const down=new Set(),btn=[],was=[];let raf=0,last=0,idx=-1,sprint=false,grip=false,dodge='',use='',useT=0,opt=0,rep=0;
 const set=(a,on)=>{if(on===down.has(a))return;on?down.add(a):down.delete(a);C.press(a,on)};
 const tap=a=>{C.press(a,true);setTimeout(()=>C.press(a,false),70)};
 function release(){for(const a of [...down])set(a,false);if(grip){grip=false;C.emit('KeyV',false)}sprint=false;dodge=use=''}
 const kind=id=>/054c|sony|dual(sense|shock)|playstation/i.test(id)?'ps':/057e|nintendo|joy-?con|pro controller/i.test(id)?'nin':'xbox';
 const find=()=>{const l=navigator.getGamepads?.()||[];return l[idx]?.connected?l[idx]:[...l].find(p=>p?.connected&&(p.mapping==='standard'||p.axes.length>=4))||null};
 const hit=i=>btn[i]&&!was[i];
 // ————— menu: ruch zaznaczenia krzyżakiem albo lewym drążkiem —————
 function nav(root,sel,back,first,side=true){ // first: co ma być zaznaczone od razu po wejściu; side: czy krzyżak w bok też chodzi po liście
  const f=[...root.querySelectorAll(sel)].filter(e=>e.offsetParent!==null);if(!f.length)return;
  const dy=(btn[13]?1:0)-(btn[12]?1:0),dx=side?(btn[15]?1:0)-(btn[14]?1:0):0,t=performance.now(),held=Math.min(50,t-(nav.t||t));nav.t=t;rep-=held; // przycięta klatka liczy się najwyżej za 50 ms: krótkie naciśnięcie to zawsze jeden krok
  const go=(dx||dy)&&(!nav.on||rep<=0);if(go)rep=nav.on?110:380;nav.on=!!(dx||dy);
 
  let cur=document.activeElement;if(!f.includes(cur)&&first){const n=root.querySelector(first);if(n){n.tabIndex=n.tabIndex<0?-1:n.tabIndex;n.focus({focusVisible:true,preventScroll:true});cur=n}}
  const i=f.indexOf(cur);
  if(go){if(dx&&cur?.type==='range'&&i>=0){dx>0?cur.stepUp():cur.stepDown();cur.dispatchEvent(new Event('input',{bubbles:true}));cur.dispatchEvent(new Event('change',{bubbles:true}))}
   else{const n=f[i<0?0:(i+(dy||dx)+f.length)%f.length];if(n.tabIndex<0)n.tabIndex=-1;n.focus({focusVisible:true});n.scrollIntoView({block:'nearest'})}}
  if(hit(0)&&i>=0)cur.click();if(hit(1))back?.()}
 function talk(){const o=[...document.querySelectorAll('#dlg .op div')];
  if(hit(12)||hit(14))opt--;if(hit(13)||hit(15))opt++;opt=o.length?(opt+o.length)%o.length:0;
  o.forEach((e,i)=>{e.style.outline=i===opt?'3px solid #8fe6ff':''});
  if(hit(0))o.length?tap('Digit'+(opt+1)):tap('Space');if(hit(1))tap('Escape')}
 function menus(){
  if(C.isOpen){nav(document.getElementById('ctlBox'),'button,input',C.close);return true}
  const s=S();if(!s?.running){const g=document.getElementById('gfxBox');
   if(g&&g.style.display!=='none')nav(g,'button,input,summary',()=>g.click());else{const m=document.getElementById('start');if(m&&m.style.display!=='none')nav(m,'#bF,#bC,#bI,#bG',null,'#bF')}return true}
  if(window.__atlasOpen){if(hit(14))tap('ArrowLeft');if(hit(15))tap('ArrowRight');if(hit(3))tap((frame.zoom=!frame.zoom)?'Equal':'Minus');if(hit(1)||hit(8))tap('KeyM');
   else{const r=document.getElementById('atlas');if(r)nav(r,'[data-trip]',null,null,false)}return true} // mapa: w bok konstelacje, w pionie cele podróży, Y zbliżenie
  if(window.__PAUSE){if(hit(9)||hit(1))tap('KeyP');else{const r=document.getElementById('sr')?.parentElement.parentElement;if(r)nav(r,'button,input,summary,#sr,#sn',null,'#sr')}return true}
  if(F()?.talk){talk();return true}
  return false}
 // ————— klatka —————
 function read(p){
  for(let i=0;i<16;i++){was[i]=!!btn[i];const b=p.buttons[i],v=b?Math.max(b.value||0,b.pressed?1:0):0;btn[i]=v>(was[i]?.25:ON)}
  return btn.some((b,i)=>b!==was[i])}
 function frame(t){
  raf=requestAnimationFrame(frame);const p=find();if(!p)return;const dt=Math.min(.05,Math.max(0,(t-last)/1000));last=t;idx=p.index;
  const [lx,ly,lm]=shape(p.axes[0]||0,p.axes[1]||0,C.opts.pad.dead,1),[rx,ry]=shape(p.axes[2]||0,p.axes[3]||0,C.opts.pad.dead),changed=read(p);
  if((changed||lm||rx||ry)&&C.mode!=='pad')C.setMode('pad',kind(p.id));
  if(C.mode!=='pad'){if(down.size||grip)release();return}
  // zmiana ekranu (pauza, rozmowa, mapa): puść wszystko, a przycisk trzymany przy wejściu nie działa w nowym miejscu, dopóki nie wróci
  if(menus()){if(down.size||grip)release();frame.menu=true;useT=0;return}
  if(frame.menu){if(btn.some(Boolean))return;frame.menu=false;opt=0}
  const s=S(),f=F(),w=f?.wheel;
  // ruch: ośmiu kierunków wystarcza grze; histereza, żeby palec na granicy nie migał klawiszem
  const ax=(v,a,b)=>{set(b,v>(down.has(b)?.3:.4));set(a,v<-(down.has(a)?.3:.4))};
  if(lm>0){const k=1/Math.hypot(lx,ly);ax(lx*k,'KeyA','KeyD');ax(ly*k,'KeyW','KeyS')}else for(const a of ['KeyA','KeyD','KeyW','KeyS'])set(a,false);
  if(hit(10))sprint=!sprint;if(lm===0)sprint=false;set('ShiftLeft',sprint);
  set('ControlLeft',!!f?.landed&&!sprint&&lm>0&&lm<(down.has('ControlLeft')?.6:.5));
  set('Digit5',btn[4]);
  if(w?.isOpen){ // koło: prawy drążek wybiera, atak i kamera czekają
   const a=p.axes[2]||0,b=p.axes[3]||0,l=Math.hypot(a,b);if(l>.5)w.point(a*80,b*80,30); // puszczony drążek zostawia wybór
   if(hit(0))w.close(true);if(hit(1))w.cancel();frame.wheel=true;return}
  if(frame.wheel){if([0,1,5,6,7].some(i=>btn[i]))return;frame.wheel=false}
  if(rx||ry){const k=C.opts.pad.sens*dt;s.dx+=rx*RATE*k;s.dy+=ry*UPRATE*k;if(f?.aim?.lock?.o)f.aim.lock.user=.4}
  set('Mouse0',btn[7]);set('Mouse2',btn[6]);set('KeyF',btn[5]);set('Space',btn[0]);
  if(hit(1)){dodge=f?.boss?.encounter?.open?'KeyY':'KeyX';set(dodge,true)}else if(!btn[1]&&dodge){set(dodge,false);dodge=''}
  if(hit(2)){useT=t;use=f?.hint?.interact()?'KeyT':!f?.landed&&f?.hover?.on?'KeyC':'';if(use)set(use,true)}else if(!btn[2]){useT=0;if(use){set(use,false);use=''}}
  else if(!use&&useT&&t-useT>450&&f?.landed){useT=0;tap('KeyE')} // start dopiero po przytrzymaniu: krótkie X obok rozmówcy nie może odlecieć
  // chwyt: jedno naciśnięcie bierze, drugie odkłada; kciuk wraca na drążek i celuje
  if(hit(3)){if(grip){grip=false;C.emit('KeyV',false)}else if(!C.unlatch('KeyV')){grip=true;C.emit('KeyV',true)}}
  else if(grip&&!btn[3]&&!f?.grav?.busy&&!f?.grav?.st.ctl){grip=false;C.emit('KeyV',false)}
  if(hit(11)){C.emit('Mouse1',true);C.emit('Mouse1',false)}
  if(hit(8))tap('KeyM');if(hit(9))tap('KeyP');if(hit(12))tap('KeyQ');if(hit(13))tap('KeyB');if(hit(15))tap('KeyR');
  if(hit(14)&&f?.W)tap('Digit'+((f.W.wpn+3)%4+1))}
 function start(){if(!raf&&find()){last=performance.now();raf=requestAnimationFrame(frame)}return live}
 addEventListener('gamepaddisconnected',()=>{if(find())return;cancelAnimationFrame(raf);raf=0;idx=-1;btn.length=was.length=0;const mine=C.mode==='pad';release();C.setMode('kb');
  // pad padł w trakcie gry: pauza zamiast bezradnego bohatera
  if(mine&&S()?.running&&S().mode==='free'&&!S().over&&!window.__PAUSE&&!F()?.talk)F()?.pauseAtlas?.(true)});
 live={start,release,down,get on(){return !!raf}};window.__PADAPI=live;return start()}
