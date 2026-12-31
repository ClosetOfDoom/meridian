// STEROWANIE: jedno miejsce, w którym fizyczny klawisz albo przycisk myszy zamienia się w logiczny kod akcji (F = parada, KeyX = krok…).
// Reszta gry dalej słucha dawnych kodów (e.code, G.keys) i nic nie wie o zmianach przypisań. Moduł musi być importowany w game.js jako
// PIERWSZY: jego nasłuch na window w fazie przechwytywania ma wyprzedzać wszystkie inne. Bez zmian przypisań zdarzenia przechodzą
// nietknięte (Mapa jest pusta). Zdarzenia nieprawdziwe (isTrusted=false: dotyk, pad, koło, testy) są już logiczne i nie są tłumaczone.
//  emit(kod,wciśnięty)      logiczny klawisz albo 'Mouse0..2' tą samą drogą co prawdziwy
//  press(kod,wciśnięty)     jw. dla innych urządzeń (pad): drugie wciśnięcie zatrzaśniętej akcji ją puszcza
//  latchOn(kod,trzymaj)     akcja trzymana bez palca, do ponownego naciśnięcia albo aż trzymaj() zwróci false
//  label(kod)               napis klawisza według układu klawiatury gracza (AZERTY/QWERTZ) albo przycisk pada
// Zapis: localStorage mer_klawisze_v1, osobno od zapisu gry.
export const KEY='mer_klawisze_v1';
export const GROUPS=[
 ['Ruch',[['KeyW','Do przodu'],['KeyS','Do tyłu, hamowanie'],['KeyA','W lewo'],['KeyD','W prawo'],['ShiftLeft','Bieg / dopalacz'],['ControlLeft','Wolny chód'],['Space','Skok / zawis'],['KeyC','W dół (w zawisie)'],['KeyE','Start z planety']]],
 ['Walka',[['Mouse0','Atak'],['Mouse2','Celowanie'],['Mouse1','Namierzenie celu'],['KeyF','Parada / tarcza'],['Digit1','Broń: Błysk'],['Digit2','Broń: Łuk'],['Digit3','Broń: Cosmic Bolt'],['Digit4','Broń: Stwórca'],['KeyR','Następna broń'],['KeyB','Wariant broni']]],
 ['Zdolności',[['Digit5','Koło zdolności'],['KeyX','Krok słoneczny'],['KeyG','Wzniesienie, przytrzymaj: Pęknięcie'],['KeyZ','Zejście Heliosa'],['KeyV','Chwyt'],['KeyQ','Duch Słońca'],['Tab','Mrugnięcie na orbitę'],['KeyY','Unik przed Lewiatanem']]],
 ['Świat i gra',[['KeyT','Interakcja'],['KeyM','Mapa'],['KeyJ','Następna planeta'],['KeyK','Następna osada'],['KeyN','Przewijanie doby'],['Digit0','Ustawienie kamery'],['KeyI','Odwróć oś Y'],['KeyH','Pomoc'],['KeyP','Pauza'],['KeyO','Ustawienia'],['F8','Wycisz']]]];
export const TOGGLES=[['ShiftLeft','Bieg / dopalacz'],['ControlLeft','Wolny chód'],['Mouse2','Celowanie'],['KeyF','Tarcza'],['KeyV','Chwyt'],['Digit5','Koło zdolności']];
const NAME=new Map(GROUPS.flatMap(g=>g[1])),
 // dawne skróty bez miejsca na liście: wolno je zająć, ale ekran o tym mówi
 OLD={Digit6:'zadanie strażnika',Digit7:'obrona osady',Digit8:'skok do czarnej dziury',KeyL:'skok do konwoju',KeyU:'lot nad rzekę w dżungli',ArrowUp:'ruch strzałkami',ArrowDown:'ruch strzałkami',ArrowLeft:'ruch strzałkami',ArrowRight:'ruch strzałkami',ShiftRight:'drugi Shift'},
 BLOCK=/^(Escape|Meta\w*|OS\w*|ContextMenu|PrintScreen|F1|F5|F6|F11|F12|Alt\w*|Power|Browser\w*|Launch\w*|Unidentified|)$/,
 MENU=new Set(['KeyP','KeyO','KeyM','F8']),FREE=new Set(['KeyP','KeyO','KeyM','KeyT']),
 LABEL={Space:'SPACJA',ShiftLeft:'SHIFT',ShiftRight:'PRAWY SHIFT',ControlLeft:'CTRL',ControlRight:'PRAWY CTRL',Tab:'TAB',Enter:'ENTER',Backspace:'BACKSPACE',CapsLock:'CAPS LOCK',Escape:'ESC',Mouse0:'LPM',Mouse1:'ŚPM',Mouse2:'PPM',Mouse3:'MYSZ 4',Mouse4:'MYSZ 5',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'},
 PADS={xbox:['A','B','X','Y','LB','RB','LT','RT','VIEW','MENU','L3','R3','↑','↓','←','→'],ps:['✕','○','□','△','L1','R1','L2','R2','CREATE','OPTIONS','L3','R3','↑','↓','←','→'],nin:['B','A','Y','X','L','R','ZL','ZR','−','+','L3','R3','↑','↓','←','→']},
 // przyciski pada (układ „standard”) dla akcji; sama obsługa w motion/gamepad.js
 PADOF={Space:0,KeyX:1,KeyY:1,KeyT:2,KeyC:2,KeyE:2,KeyV:3,Digit5:4,KeyF:5,Mouse2:6,Mouse0:7,KeyM:8,KeyP:9,ShiftLeft:10,Mouse1:11,KeyQ:12,KeyB:13,KeyR:15};
const now=()=>performance.now(),game=()=>window.G,S=()=>window.G?.S,F=()=>window.F,canvas=()=>document.getElementById('c');
let st={v:1,bind:{},tog:{},pad:{sens:1,dead:.16}},map=new Map(),layout=null,learned={},mode='kb',padKind='xbox',ver=0,grab=null,box=null,panelSync=null;
const held=new Map(),latch=new Map(),subs=[];let eat=-1e9;
const known=c=>typeof c==='string'&&/^(Key[A-Z]|Digit\d|Numpad\w+|Arrow\w+|F\d+|Mouse[0-4]|Shift(Left|Right)|Control(Left|Right)|Space|Tab|Enter|Backspace|CapsLock|Backquote|Minus|Equal|Bracket(Left|Right)|Backslash|Semicolon|Quote|Comma|Period|Slash|IntlBackslash|Intl\w+|Insert|Delete|Home|End|Page(Up|Down))$/.test(c)&&!BLOCK.test(c);
function build(){map=new Map();for(const a in st.bind)map.set(st.bind[a],a);for(const a in st.bind)if(!map.has(a))map.set(a,null);ver++;for(const f of subs)f()}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(_){}};
{try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&o.v===1){
  for(const [t] of TOGGLES)if(o.tog?.[t]===true)st.tog[t]=true;
  for(const [k,a,b] of [['sens',.3,2.5],['dead',.05,.4]])if(Number.isFinite(o.pad?.[k]))st.pad[k]=Math.min(b,Math.max(a,o.pad[k]));
  // przypisania tylko dla znanych akcji i tylko w całości bez powtórzeń
  const b={};for(const a of NAME.keys())if(known(o.bind?.[a])&&o.bind[a]!==a)b[a]=o.bind[a];
  const all=[...NAME.keys()].map(a=>b[a]||a);if(new Set(all).size===all.length)st.bind=b}}catch(_){}build()}
const phys=a=>st.bind[a]||a,logical=c=>map.has(c)?map.get(c):c;
const owner=c=>{for(const a of NAME.keys())if(phys(a)===c)return a;return null};

/* ——— nazwy klawiszy ——— */
navigator.keyboard?.getLayoutMap?.().then(m=>{layout=m;ver++;for(const f of subs)f()}).catch(()=>{});
export function keyLabel(c){
 if(LABEL[c])return LABEL[c];if(/^Digit\d$/.test(c))return c.slice(5);if(/^Numpad/.test(c))return 'NUM '+c.slice(6).toUpperCase();
 const k=layout?.get(c)||learned[c];if(k&&k.length===1&&k.trim())return k.toUpperCase();return c.replace(/^Key/,'').toUpperCase()}
const padLabel=i=>PADS[padKind][i]??'';
const label=a=>mode==='pad'&&a in PADOF?padLabel(PADOF[a]):keyLabel(phys(a));
// podpowiedzi gry mają wpisane na stałe dawne klawisze: podmiana całych słów, gdy gracz ma inne przypisania, układ albo pada
const WORD={T:'KeyT',E:'KeyE',F:'KeyF',V:'KeyV',Q:'KeyQ',X:'KeyX',Z:'KeyZ',G:'KeyG',B:'KeyB',R:'KeyR',C:'KeyC',S:'KeyS',M:'KeyM',J:'KeyJ',K:'KeyK',N:'KeyN',H:'KeyH',P:'KeyP',Y:'KeyY',I:'KeyI',TAB:'Tab',SPACJA:'Space',SHIFT:'ShiftLeft',Shift:'ShiftLeft',LPM:'Mouse0',PPM:'Mouse2',1:'Digit1',4:'Digit4',5:'Digit5'};
let wordVer=-1,wordMode='',words={},plain=true;
// keys=true tylko dla samych nazw klawiszy: w zwykłym zdaniu cyfra to liczba, nie broń
function relabel(t,keys=false){
 if(wordVer!==ver||wordMode!==mode){wordVer=ver;wordMode=mode;words={};plain=true;for(const w in WORD){const l=label(WORD[w]);words[w]=l;if(l!==w&&w!=='Shift'||w==='Shift'&&l!=='SHIFT')plain=false}
  words.WASD=mode==='pad'?'LEWY DRĄŻEK':['KeyW','KeyA','KeyS','KeyD'].map(label).join('');words.MYSZ=mode==='pad'?'PRAWY DRĄŻEK':'MYSZ';if(words.WASD!=='WASD')plain=false}
 return plain?t:t.split(/(<[^>]*>)/).map(p=>p[0]==='<'?p:p.replace(/[\p{L}\p{N}]+/gu,w=>Object.hasOwn(words,w)&&(keys||!/^\d$/.test(w))?words[w]:w)).join('')}
function setMode(m,kind){if(kind)padKind=kind;if(m===mode&&!kind)return;mode=m;window.__PAD=m==='pad';ver++;for(const f of subs)f()}

/* ——— wysyłanie logicznych zdarzeń ——— */
function emit(a,down,src){
 if(a[0]==='M'){const c=canvas();if(c)c.dispatchEvent(new MouseEvent(down?'mousedown':'mouseup',{button:+a[5],bubbles:true,cancelable:true,clientX:innerWidth/2,clientY:innerHeight/2}));return}
 const t=src?.target?.isConnected?src.target:document.body||window;
 t.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:a,bubbles:true,cancelable:true,repeat:!!src?.repeat,shiftKey:!!src?.shiftKey}))}
function unlatch(a){if(!latch.has(a))return false;latch.delete(a);emit(a,false);return true}
const unlatchAll=()=>{for(const a of [...latch.keys()])unlatch(a)};
let latchTimer=0;
function latchOn(a,keep=null){latch.set(a,{keep,bad:0});if(!latchTimer)latchTimer=setInterval(()=>{
 for(const [k,l] of latch)if(l.keep){l.bad=l.keep()?0:l.bad+1;if(l.bad>2)unlatch(k)}
 if(![...latch.values()].some(l=>l.keep)){clearInterval(latchTimer);latchTimer=0}},100)}
const skipUp=new Set();
function press(a,down){
 if(down){if(FREE.has(a))unlatchAll();if(unlatch(a)){skipUp.add(a);return}emit(a,true)}
 else if(skipUp.delete(a))return;else emit(a,false)}
// utrata okna: puść wszystko (wcześniej W albo Shift „zostawały” po Alt+Tab, bo gra nie dostawała keyup)
function releaseAll(){for(const [c,h] of [...held]){held.delete(c);if(!h.skip&&h.l&&h.l[0]!=='M')emit(h.l,false)}unlatchAll()}
addEventListener('blur',releaseAll);

/* ——— wejście: klawiatura ——— */
const stop=e=>{e.stopImmediatePropagation();e.preventDefault()};
const menu=()=>window.__PAUSE||window.__atlasOpen||!S()?.running;
const TAPPED=220; // ms: krótkie F to parada, krótkie V szarpnięcie; zatrzask dopiero po dłuższym przytrzymaniu (czas zdarzenia, nie obsługi: zacięcie klatki nie zamienia krótkiego w długie)
const canLatch=(h,e)=>st.tog[h.l]&&h.l!=='Digit5'&&!menu()&&!F()?.talk&&(!/^Key[FV]$/.test(h.l)||e.timeStamp-h.t>TAPPED);
function learn(e){const k=e.key;if(!layout&&k?.length===1&&!e.shiftKey&&!e.altKey&&!e.ctrlKey&&/^(Key|Back|Semi|Quo|Com|Per|Sla|Bra|Min|Equ|Int)/.test(e.code)&&learned[e.code]!==k){learned[e.code]=k;ver++}}
function onKey(e){
 if(!e.isTrusted)return;const down=e.type==='keydown',c=e.code;
 if(grab){stop(e);if(down&&!e.repeat)grabbed(c);return}
 learn(e);
 if(box&&!box.hidden){e.stopImmediatePropagation();if(!down)held.delete(c);if(down&&c==='Escape'){e.preventDefault();closeBox()}else if(down&&c==='Tab')trap(e);return}
 if(mode==='pad'&&down)setMode('kb');
 if(/^(TEXTAREA|SELECT)$/.test(e.target?.tagName)||e.target?.tagName==='INPUT'&&e.target.type!=='range')return;
 if(!down){const h=held.get(c);held.delete(c);
  if(!h){const l=logical(c);if(l!==c&&!menu()){stop(e);if(l)emit(l,false,e)}return}
  if(h.skip)return stop(e);if(canLatch(h,e)){latchOn(h.l);return stop(e)}
  if(h.l!==c){stop(e);emit(h.l,false,e)}return}
 // Ctrl to wolny chód: przy przechwyconej myszy Ctrl+S, D, A, R… nie mogą otwierać okien przeglądarki (Ctrl+W, T, N chroni niżej)
 if(e.ctrlKey&&document.pointerLockElement&&/^(Key|Digit)/.test(c))e.preventDefault();
 if(e.repeat){const h=held.get(c);if(h&&(h.skip||h.l!==c)){stop(e);if(!h.skip)emit(h.l,true,e)}return}
 let l=logical(c);
 if(menu()){if(!MENU.has(l)&&!(l===null&&MENU.has(c)))l=c}
 else if(F()?.talk&&/^(Digit[1-5]|Space|Escape)$/.test(c))l=c; // rozmowa: cyfry i spacja zawsze takie, jak pisze w oknie
 if(l===null){held.set(c,{skip:true});return stop(e)}
 if(FREE.has(l))unlatchAll();
 if(unlatch(l)){held.set(c,{skip:true});return stop(e)}
 held.set(c,{l,t:e.timeStamp});if(l!==c){stop(e);emit(l,true,e)}}
addEventListener('keydown',onKey,true);addEventListener('keyup',onKey,true);

/* ——— wejście: mysz ——— */
function onMouse(e){
 if(!e.isTrusted)return;const down=e.type==='mousedown',c='Mouse'+e.button;
 if(grab){if(down){if(e.button>2||grab.a[0]==='M'){stop(e);if(!e.button)eat=now();grabbed(c)}else{grabEnd();say()}}else if(e.button>2)e.preventDefault();return}
 if(e.button>2&&S()?.running)e.preventDefault(); // boczne przyciski cofałyby stronę
 if(down){if(e.target!==canvas()||!S()?.running||box&&!box.hidden)return;if(mode==='pad')setMode('kb');
  const l=logical(c);if(l===c&&e.button>2)return;if(l!==c&&!document.pointerLockElement)game().grab?.();
  if(l===null){held.set(c,{skip:true});return stop(e)}
  if(unlatch(l)){held.set(c,{skip:true});return stop(e)}
  held.set(c,{l,t:e.timeStamp});if(l!==c){stop(e);emit(l,true,e)}return}
 const h=held.get(c);if(!h)return;held.delete(c);
 if(h.skip)return stop(e);if(canLatch(h,e)){latchOn(h.l);return stop(e)}
 if(h.l!==c){stop(e);emit(h.l,false,e)}}
addEventListener('mousedown',onMouse,true);addEventListener('mouseup',onMouse,true);
// klik, który właśnie ustawił przycisk myszy, nie może od razu zacząć kolejnego przypisania
addEventListener('click',e=>{if(e.isTrusted&&now()-eat<600){eat=-1e9;stop(e)}},true);
addEventListener('contextmenu',e=>{if(box&&!box.hidden)e.preventDefault()},true);
addEventListener('auxclick',e=>{if(e.isTrusted&&e.button>2&&S()?.running)e.preventDefault()},true);
addEventListener('mousemove',e=>{if(mode==='pad'&&e.isTrusted&&Math.abs(e.movementX)+Math.abs(e.movementY)>2)setMode('kb')},{capture:true,passive:true});

/* ——— Ctrl+W ——— */
// Strona nie może zablokować Ctrl+W, T, N. Na pełnym ekranie Chrome oddaje te klawisze grze (keyboard.lock), w oknie zostaje pytanie przed zamknięciem.
document.addEventListener('fullscreenchange',()=>{try{document.fullscreenElement?navigator.keyboard?.lock?.(['KeyW','KeyA','KeyS','KeyD','KeyT','KeyN']).catch(()=>{}):navigator.keyboard?.unlock?.()}catch(_){}});
addEventListener('beforeunload',e=>{if([...held.values()].some(h=>h.l==='ControlLeft')&&!menu()){e.preventDefault();e.returnValue=''}});
// pad: moduł wczytuje się dopiero, gdy przeglądarka go zgłosi
addEventListener('gamepadconnected',()=>{import('./gamepad.js').then(m=>m.gamepad(controls)).catch(e=>console.error('gamepad',e))});

/* ——— zmiana przypisania ——— */
function bind(a,c,swap=false){
 if(!NAME.has(a))return {bad:'nieznana akcja'};
 if(BLOCK.test(c)||!known(c))return {bad:'„'+keyLabel(c)+'” zajmuje przeglądarka albo system'};
 const o=owner(c);if(o===a)return {ok:true};if(o&&!swap)return {conflict:o};
 releaseAll();const mine=phys(a),put=(x,y)=>{if(x===y)delete st.bind[x];else st.bind[x]=y};put(a,c);if(o)put(o,mine);build();save();
 return {ok:true,note:/^Control/.test(c)?'Uwaga: Ctrl z W, T albo N to skróty przeglądarki.':OLD[c]&&!o?'Zastępuje dawny skrót: '+OLD[c]+'.':''}}
function reset(){releaseAll();st.bind={};st.tog={};st.pad={sens:1,dead:.16};build();save()}
function toggle(a,on){unlatchAll();if(on)st.tog[a]=true;else delete st.tog[a];save();for(const f of subs)f()}
function pad(k,v){st.pad[k]=v;save()}

/* ——— ekran ustawień ——— */
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
function styles(){if(document.getElementById('ctlCss'))return;const s=el('style');s.id='ctlCss';s.textContent=`
 #ctlBox{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;background:#05040fdd;font:600 13px/1.35 system-ui;color:#fff6dc;text-shadow:none;letter-spacing:0}
 #ctlBox[hidden]{display:none}
 #ctlBox .w{background:#1a1440;border:3px solid #000;border-radius:14px;box-shadow:0 0 0 3px #ffcf5a;width:min(980px,95vw);max-height:93vh;display:flex;flex-direction:column}
 #ctlBox .h{display:flex;align-items:center;gap:10px;padding:14px 20px 10px;border-bottom:2px solid #000}
 #ctlBox .h b{font:900 22px Playfair Display,Georgia,serif;color:#ffcf5a;flex:1}
 #ctlBox .m{min-height:34px;padding:7px 20px;background:#11132a;color:#cdbdff;display:flex;gap:10px;align-items:center}
 #ctlBox .m.warn{color:#ffd0c4;background:#3a1420}
 #ctlBox .g{overflow:auto;padding:8px 20px 14px;display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:4px 26px;align-items:start}
 #ctlBox h4{font:700 14px system-ui;color:#ffcf5a;margin:10px 0 4px}
 #ctlBox .r{display:grid;grid-template-columns:1fr 118px;align-items:center;gap:8px;min-height:30px}
 #ctlBox button{cursor:pointer;font:700 12px system-ui;border:1px solid #ffda8b77;background:#11132a;color:#ffe9bd;border-radius:6px;padding:6px 10px}
 #ctlBox .r button{width:100%;padding:5px 4px}
 #ctlBox .r button.moved{border-color:#8fe6ff;color:#8fe6ff}
 #ctlBox .r button.wait,#ctlBox button.go,#ctlBox button[aria-pressed=true]{background:#ffcf5a;color:#17122e;border-color:#ffcf5a}
 #ctlBox button:focus-visible,#ctlBox input:focus-visible,.gfx .ctl:focus-visible{outline:2px solid #8fe6ff;outline-offset:2px}
 #ctlBox input{width:100%;accent-color:#ffc928}
 #ctlBox .p{color:#cdbdff;font-weight:500;font-size:12px}`;document.head.append(s)}
let back=null,btns={},msgEl=null;
function say(t='Kliknij przypisanie i naciśnij nowy klawisz. Esc: anuluj, Delete: wartość domyślna.',warn=false,...acts){msgEl.className='m'+(warn?' warn':'');msgEl.replaceChildren(el('span','',t),...acts);msgEl.setAttribute('role',warn?'alert':'status')}
function grabEnd(){grab=null;sync()}
function grabbed(c){const {a}=grab;grabEnd();
 if(c==='Escape')return say();if(c==='Delete')c=a;
 const r=bind(a,c);if(r.bad)return say('Nie da się: '+r.bad+'.',true);
 if(r.conflict){const y=el('button','go','Zamień'),n=el('button','','Zostaw');y.onclick=()=>{const q=bind(a,c,true);say('Zamieniono: '+NAME.get(a)+' = '+keyLabel(phys(a))+', '+NAME.get(r.conflict)+' = '+keyLabel(phys(r.conflict))+'. '+(q.note||''));sync();btns[a].focus()};n.onclick=()=>{say();btns[a].focus()};
  say('„'+keyLabel(c)+'” ma już: '+NAME.get(r.conflict)+'.',true,y,n);y.focus();return}
 sync();say(NAME.get(a)+' = '+keyLabel(phys(a))+'. '+(r.note||'Zapisano.'))}
function sync(){for(const a in btns){const b=btns[a],w=grab?.a===a;b.textContent=w?'naciśnij…':keyLabel(phys(a));b.classList.toggle('wait',w);b.classList.toggle('moved',!w&&!!st.bind[a]);b.setAttribute('aria-label',NAME.get(a)+': '+keyLabel(phys(a))+', zmień')}panelSync?.()}
function trap(e){const f=[...box.querySelectorAll('button,input')].filter(x=>x.offsetParent);const i=f.indexOf(document.activeElement);if(e.shiftKey?i<=0:i===f.length-1){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}}
function openBox(){styles();back=document.activeElement;releaseAll();
 if(!box){box=el('div');box.id='ctlBox';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Sterowanie');
  const w=el('div','w'),h=el('div','h'),g=el('div','g'),d=el('button','','Przywróć domyślne'),ok=el('button','go','GOTOWE');msgEl=el('div','m');d.dataset.sterowanie='reset';ok.dataset.sterowanie='gotowe';
  d.onclick=()=>{reset();sync();say('Przywrócono domyślne sterowanie.')};ok.onclick=closeBox;h.append(el('b','','Sterowanie'),d,ok);
  for(const [n,list] of GROUPS){const c=el('div');c.append(el('h4','',n));for(const [a,l] of list){const r=el('div','r'),b=btns[a]=el('button');b.type='button';b.dataset.akcja=a;b.onclick=()=>{grab={a};sync();say('Naciśnij klawisz dla: '+l+'. Esc: anuluj, Delete: domyślny.')};r.append(el('span','',l),b);c.append(r)}g.append(c)}
  const t=el('div');t.append(el('h4','','Przytrzymanie albo przełączanie'));const tb=[];
  for(const [a,l] of TOGGLES){const r=el('div','r'),b=el('button');b.type='button';b.dataset.tryb=a;b.onclick=()=>{toggle(a,!st.tog[a]);sync()};tb.push([a,l,b]);r.append(el('span','',l),b);t.append(r)}
  t.append(el('div','p','Przełączanie: pierwsze naciśnięcie włącza, następne wyłącza. Krótkie F dalej paruje.'));g.append(t);
  const p=el('div'),ps=el('div','p');p.append(el('h4','','Pad'),ps);const rs=[];
  for(const [k,l,a,b,s] of [['sens','Czułość kamery',.3,2.5,.1],['dead','Martwa strefa',.05,.4,.01]]){const r=el('label','r'),i=el('input');i.type='range';i.min=a;i.max=b;i.step=s;i.dataset.pad=k;i.oninput=()=>pad(k,+i.value);rs.push([k,i]);r.append(el('span','',l),i);p.append(r)}
  const pl=el('div','p');p.append(pl);g.append(p);w.append(h,msgEl,g);box.append(w);document.body.append(box);
  panelSync=()=>{for(const [a,l,b] of tb){b.textContent=st.tog[a]?'przełącz':'przytrzymaj';b.setAttribute('aria-pressed',String(!!st.tog[a]));b.setAttribute('aria-label',l+': '+b.textContent)}
   for(const [k,i] of rs)i.value=st.pad[k];const on=[...navigator.getGamepads?.()||[]].find(Boolean),n=i=>padLabel(i);
   ps.textContent=on?'Podłączony: '+on.id.slice(0,44):'Niepodłączony. Podłącz go i naciśnij dowolny przycisk.';
   pl.textContent='Lewy drążek ruch, prawy kamera · '+n(7)+' atak · '+n(6)+' celowanie · '+n(5)+' parada i tarcza · '+n(1)+' unik · '+n(0)+' skok i zawis · '+n(10)+' bieg i dopalacz · '+n(4)+' koło zdolności · '+n(3)+' chwyt · '+n(2)+' interakcja, w zawisie w dół, na planecie przytrzymany start · '+n(11)+' namierzenie · '+[12,13,14,15].map(n).join(' ')+' Duch Słońca, wariant, broń · '+n(8)+' mapa · '+n(9)+' pauza'}}
 box.hidden=false;sync();say();btns.KeyW.focus()}
function closeBox(){if(grab)grab=null;box.hidden=true;back?.focus?.()}
subs.push(()=>{if(box&&!box.hidden)sync()});
// wiersz w panelu ustawień (pauza i menu główne; motion/gfx.js)
export function controlsRow(){styles();const w=el('div'),b=el('button','ctl','Klawisze, przełączanie i pad');w.innerHTML='<h4 style="margin-top:12px">Sterowanie</h4><div class="ps"></div>';b.type='button';b.dataset.sterowanie='otworz';b.onclick=e=>{e.stopPropagation();openBox()};w.lastChild.append(b);return w}

export const controls={emit,press,latchOn,unlatch,unlatchAll,releaseAll,latched:a=>latch.has(a),label,keyLabel,padLabel,onPad:a=>a in PADOF,relabel,phys,logical,bind,reset,toggle,pad,setMode,open:openBox,close:()=>box&&!box.hidden&&closeBox(),on:f=>subs.push(f),
 get isOpen(){return !!box&&!box.hidden},get mode(){return mode},get ver(){return ver},get opts(){return st},toggled:a=>!!st.tog[a]};
window.__CTL=controls;
