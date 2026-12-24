// Sterowanie dotykowe: lewy kciuk = lot (joystick → WASD), prawy kciuk = kamera, przyciski akcji.
// Wszystko przez te same zdarzenia klawiszy/myszy co na komputerze, więc gra nie ma osobnej ścieżki sterowania.
const SG=()=>window.G.S,KEY=(c,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,bubbles:true}));
const css=document.createElement('style');css.textContent=`
#tc{position:fixed;inset:0;z-index:22;pointer-events:none;display:none;font-family:'Trebuchet MS',sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
body.playing #tc{display:block}
#tc.off{display:none!important}
#tc .zone{position:absolute;pointer-events:auto;touch-action:none}
#tc .zl{left:0;bottom:0;width:42%;height:72%}
#tc .zr{right:0;top:0;width:58%;height:100%}
#tc .base{position:absolute;width:128px;height:128px;margin:-64px 0 0 -64px;border-radius:50%;border:3px solid #ffffff55;background:#00000033;display:none}
#tc .knob{position:absolute;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:#ffc928cc;border:3px solid #000;display:none}
#tc .b{position:absolute;pointer-events:auto;touch-action:none;display:flex;align-items:center;justify-content:center;border-radius:50%;border:4px solid #000;background:#ffc928d9;color:#000;font-weight:900;font-size:13px;letter-spacing:.04em;box-shadow:3px 3px 0 #000;-webkit-tap-highlight-color:transparent;text-align:center;line-height:1.1}
#tc .b.on{background:#fff;transform:scale(.94)}
#tc .b.c{background:#8fe6ffd9}
#tc .b.s{width:46px;height:46px;font-size:12px}
#tc .b.hide{display:none}
#tc .b.m{border-width:3px;font-size:10px}
@media (max-height:420px){#tc .b.l{width:68px!important;height:68px!important}}
`;document.head.appendChild(css);
const root=document.createElement('div');root.id='tc';document.body.appendChild(root);
const zl=document.createElement('div');zl.className='zone zl';const zr=document.createElement('div');zr.className='zone zr';
const base=document.createElement('div');base.className='base';const knob=document.createElement('div');knob.className='knob';
root.append(zr,zl,base,knob);
// joystick
const dirs={KeyW:0,KeyS:0,KeyA:0,KeyD:0};let jid=null,jx=0,jy=0;
const setDir=(c,v)=>{if(!!dirs[c]!==v){dirs[c]=v?1:0;KEY(c,v)}};
function jmove(e){const dx=e.clientX-jx,dy=e.clientY-jy,R=64,m=Math.hypot(dx,dy),k=m>R?R/m:1;knob.style.left=(jx+dx*k)+'px';knob.style.top=(jy+dy*k)+'px';
  const T=.32*R;setDir('KeyW',dy<-T);setDir('KeyS',dy>T);setDir('KeyA',dx<-T);setDir('KeyD',dx>T)}
function jend(){jid=null;base.style.display=knob.style.display='none';for(const c in dirs)setDir(c,false)}
zl.addEventListener('pointerdown',e=>{if(jid!==null)return;jid=e.pointerId;try{zl.setPointerCapture(jid)}catch(_){}jx=e.clientX;jy=e.clientY;base.style.cssText='display:block;left:'+jx+'px;top:'+jy+'px';knob.style.cssText='display:block;left:'+jx+'px;top:'+jy+'px';e.preventDefault()});
zl.addEventListener('pointermove',e=>{if(e.pointerId===jid)jmove(e)});
for(const ev of ['pointerup','pointercancel'])zl.addEventListener(ev,e=>{if(e.pointerId===jid)jend()});
// kamera
let lid=null,lx=0,ly=0;const SENS=1.5;
zr.addEventListener('pointerdown',e=>{if(lid!==null)return;lid=e.pointerId;try{zr.setPointerCapture(lid)}catch(_){}lx=e.clientX;ly=e.clientY;e.preventDefault()});
zr.addEventListener('pointermove',e=>{if(e.pointerId!==lid)return;{const S=SG();S.dx+=(e.clientX-lx)*SENS;S.dy+=(e.clientY-ly)*SENS}lx=e.clientX;ly=e.clientY});
for(const ev of ['pointerup','pointercancel'])zr.addEventListener(ev,e=>{if(e.pointerId===lid)lid=null});
// przyciski
function btn(txt,cls,pos,size,down,up){const b=document.createElement('div');b.className='b '+cls;b.innerHTML=txt;b.style.cssText=pos+';width:'+size+'px;height:'+size+'px';
  let id=null;b.addEventListener('pointerdown',e=>{if(id!==null)return;id=e.pointerId;try{b.setPointerCapture(id)}catch(_){}b.classList.add('on');down&&down(b);e.preventDefault();e.stopPropagation()});
  for(const ev of ['pointerup','pointercancel'])b.addEventListener(ev,e=>{if(e.pointerId!==id)return;id=null;b.classList.remove('on');up&&up(b)});root.appendChild(b);return b}
const tap=c=>()=>{KEY(c,true);setTimeout(()=>KEY(c,false),60)};
btn('ATAK','l','right:22px;bottom:22px',92,()=>{const S=SG();S.lmb=true;S.lmbDown=true;if(S.mode!=='free')KEY('KeyF',true)},()=>{const S=SG();S.lmb=false;S.lmbUp=true;KEY('KeyF',false)});
btn('CELUJ','l c','right:128px;bottom:20px',70,()=>{SG().aim=true},()=>{SG().aim=false});
btn('SKOK','l','right:22px;bottom:128px',70,tap('Space'));
btn('DOPAL.','l c','right:106px;bottom:104px',64,()=>KEY('ShiftLeft',true),()=>KEY('ShiftLeft',false));
// TARCZA trzymana: obok pojawiają się RZUT (F+PPM) i KOPUŁA (F+Q). Można je dotknąć drugim palcem albo zsunąć na nie kciuk bez puszczania tarczy
const ringThrow=()=>{SG().aim=true},ringDome=tap('KeyQ');let sub=[];
const bS=btn('TARCZA','l c','right:178px;bottom:100px',60,()=>{KEY('KeyF',true);for(const x of sub)x.b.classList.remove('hide')},()=>{KEY('KeyF',false);for(const x of sub){x.b.classList.add('hide');x.b.classList.remove('on');x.in=false}});
sub=[{b:btn('RZUT','s m','right:206px;bottom:174px',50,ringThrow),go:ringThrow},{b:btn('KOPUŁA','s c m','right:250px;bottom:118px',54,ringDome),go:ringDome}].map(x=>({...x,in:false}));for(const x of sub)x.b.classList.add('hide');
bS.addEventListener('pointermove',e=>{if(!bS.classList.contains('on'))return;for(const x of sub){const r=x.b.getBoundingClientRect(),hit=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)<r.width/2+6;if(hit&&!x.in)x.go();if(hit!==x.in){x.in=hit;x.b.classList.toggle('on',hit)}}});
// CHWYT: przytrzymanie = V; stuknięcie z łupem w dłoni zatrzaskuje chwyt, żeby ten sam kciuk mógł użyć ATAK (rzut) i CELUJ (druga skała), kolejne puszcza
let gL=false,gT=0;const gBusy=()=>{const g=window.F&&window.F.grav;return !!g&&(g.busy||g.st.ctl)},bG=btn('CHWYT','l c','right:206px;bottom:24px',60,()=>{if(gL){gL=false;return}gT=performance.now();KEY('KeyV',true)},()=>{if(!gL&&gT&&performance.now()-gT<350&&gBusy())gL=true;else KEY('KeyV',false);gT=0;bG.classList.toggle('on',gL)});
setInterval(()=>{if(gL&&!gBusy()){gL=false;bG.classList.remove('on');KEY('KeyV',false)}},150);
btn('BROŃ','s','right:22px;top:96px',46,tap('KeyR'));
btn('☀ Q','s c','right:76px;top:96px',46,tap('KeyQ'));
btn('E','s','right:130px;top:96px',46,tap('KeyE'));
btn('II','s c','right:184px;top:96px',46,tap('KeyP'));
const bT=btn('ROZMOWA','l','left:50%;bottom:24px;margin-left:-40px',80,tap('KeyT'));bT.classList.add('hide');
setInterval(()=>{const F=window.F;const talk=F&&F.talk,near=F&&F.nearB&&!talk;bT.classList.toggle('hide',!near);root.classList.toggle('off',!!talk||!!window.__PAUSE)},200);
// pełny ekran + poziomo po starcie gry
function fs(){try{const d=document.documentElement;if(!document.fullscreenElement&&(d.requestFullscreen||d.webkitRequestFullscreen)){const r=(d.requestFullscreen||d.webkitRequestFullscreen).call(d);r&&r.catch&&r.catch(()=>{})}screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}
for(const id of ['bF','bC'])document.getElementById(id)&&document.getElementById(id).addEventListener('click',fs,true);
addEventListener('blur',()=>{jend();lid=null;SG().aim=false});
