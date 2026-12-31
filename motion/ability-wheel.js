// KOŁO ZDOLNOŚCI (F.wheel). Klawisz 5: przytrzymaj, wskaż ruchem myszy (strzałkami, kółkiem, prawym drążkiem pada), puść. Krótko: ostatnio
// użyta zdolność. Lewy przycisk zatwierdza od razu, prawy zamyka. Miejsca są stałe (pamięć ruchu); zmienia się tylko to, co zależy od broni i bossa.
// Koło niczego nie liczy: uruchamia zdolność tymi samymi klawiszami co gracz (motion/controls.js), więc koszty i odnowienia są te same.
// Czas nie zwalnia: S.slow i dt wchodzą do symulacji (obrażenia, fale, AI), więc zwolnienie zmieniałoby przebieg walki.
import {controls as C} from './controls.js';
const HOLD=180,R0=.55,N=8,DEG=Math.PI/180;
const ICON={
 duch:'<circle cx="12" cy="12" r="4.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
 wznies:'<path d="M12 21V5M6 11l6-7 6 7M5 21h14"/>',krok:'<path d="M4 5l7 7-7 7M12 5l7 7-7 7"/>',zejscie:'<path d="M12 2v13M6 9l6 7 6-7M3 21h18M7 18l-2 3M17 18l2 3"/>',
 mrug:'<circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-25 12 12)"/>',chwyt:'<circle cx="12" cy="8" r="6"/><path d="M4 12c0 6 3 10 8 10s8-4 8-10M4 12l3 3M20 12l-3 3"/>',
 kopula:'<path d="M2 19a10 10 0 0 1 20 0zM12 9v10M7 11c-1 3-1 5-1 8M17 11c1 3 1 5 1 8"/>',rzut:'<ellipse cx="15.5" cy="12" rx="7" ry="5"/><path d="M1 8h6M0 12h5M1 16h6"/>',
 unik:'<path d="M20 4c-9 0-13 4-13 11M2 10l5 6 6-5M14 20h7"/>',wariant:'<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>',planeta:'<circle cx="10" cy="13" r="7"/><path d="M19 3v6M16 6h6"/>'};
const sec=x=>String(Math.max(.1,Math.ceil(x*10)/10)).replace('.',',')+' s';
export function abilityWheel(G,F){
 const {S}=G,W=F.W,A=F.aureola,Y=F.style;
 // ————— kiedy wolno: '' = tak, inaczej powód do pokazania —————
 const base=()=>S.over?'odradzasz się':F.dock?'najpierw odleć ze statku':F.swim?'nie w wodzie':F.jcOn?'trwa skok':F.life?.trip?'trwa podróż':Y.active?'trwa zejście':'';
 // sztuki miecza działają tylko z Błyskiem: koło samo zmienia broń, zamiast tego wymagać
 const sword=()=>base()||(S.aim?'puść celowanie':'');
 const ring=c=>base()||(F.megaT>0?'trwa wyrzut w górę':A.st.over?'tarcza się odbudowuje · '+Math.round(A.st.energy)+'%':A.st.lock>0?'tarcza się odbudowuje':A.st.blade?'pierścień jest w locie':A.st.energy<=c?'za mało energii pierścienia':'');
 const orbit=()=>{const b=base();if(b)return b;if(F.blink.cool>0)return 'odnowienie '+sec(F.blink.cool);const c=F.blink.find();return !c?'wyceluj w planetę':c.wall?'zasłania '+c.wall:''};
 const target=()=>{const g=F.grav;return g.pick()||(g.level>3&&!F.landed?g.sky.pick():null)};
 const grip=()=>base()||(W.wpn===3?'nie z bronią Stwórca':W.ch||W.lz?'trwa ładowanie broni':F.lift>0||F.megaT>0?'trwa start':A.st.over?'tarcza się odbudowuje':!target()&&!F.grav.shield.length?'wyceluj w skałę albo wroga':A.st.energy<7?'za mało energii pierścienia':'');
 const boss=()=>F.boss?.encounter?.open&&F.boss.state!=='dead';
 const TELL=/^(tele|tail|volley|nova|well|ambush)$/;
 // ————— uruchomienie: kroki czekają na czas gry (S.t), nie na zegar, więc działają też przy spadku płynności —————
 const jobs=[];let pump=0;
 const run=(...steps)=>{jobs.push({steps,i:0,t:S.t,r:performance.now()});if(!pump)pump=requestAnimationFrame(tick)};
 function tick(){pump=0;for(const j of [...jobs]){for(let g=0;g<8;g++){const s=j.steps[j.i];if(!s){jobs.splice(jobs.indexOf(j),1);break}
   if(!s(S.t-j.t,performance.now()-j.r))break;j.i++;j.t=S.t;j.r=performance.now()}}
  if(jobs.length)pump=requestAnimationFrame(tick)}
 const wait=(sec,cond)=>(t,r)=>t>=sec&&(!cond||cond())||t>1.2||r>4000,down=c=>()=>(C.emit(c,true),true),up=c=>()=>(C.emit(c,false),true);
 const tap=c=>[down(c),wait(.03),up(c)];
 const blade=c=>()=>W.wpn===0?run(...tap(c)):run(...tap('Digit1'),wait(.02),...tap(c));
 const LIST={
  duch:{n:'Duch Słońca',k:['KeyQ'],d:'światło, które odpędza ciemność',why:()=>F.spWant?'':S.over?'odradzasz się':F.slLock||F.sl<=3?'za mało światła · '+Math.round(F.sl)+'%':'',on:()=>F.spWant,go:()=>run(...tap('KeyQ'))},
  wznies:{n:'Wzniesienie',k:['KeyG'],d:'cios, który podrywa wrogów w górę; przytrzymane G na ziemi: Słoneczne Pęknięcie',why:()=>sword()||(W.wpn===0&&W.cd>.0001?'trwa cios':''),go:blade('KeyG'),sw:1},
  krok:{n:'Krok słoneczny',k:['KeyX'],d:'unik w stronę ruchu; w locie W: mrugnięcie do celu, A lub D: beczka',why:()=>sword()||(Y.st.stepCd>0?'odnowienie '+sec(Y.st.stepCd):''),go:blade('KeyX'),sw:1},
  zejscie:{n:'Zejście Heliosa',k:['KeyZ'],d:'z lotu: szarża na cel albo w ziemię',why:()=>F.landed||F.aerial?.target()||F.near&&F.alt<2600?sword():'namierz cel albo zejdź niżej',go:blade('KeyZ'),sw:1},
  mrug:{n:'Mrugnięcie',k:['Tab'],d:'skok na orbitę planety w celowniku',why:orbit,go:()=>run(...tap('Tab'))},
  chwyt:{n:'Chwyt',k:['KeyV'],d:'skała do ręki albo lasso; ten sam klawisz puszcza',why:grip,go:()=>{C.emit('KeyV',true);C.latchOn('KeyV',()=>F.grav.busy||F.grav.st.ctl)}},
  kopula:{n:'Słoneczna Kopuła',k:['KeyF','KeyQ'],d:'osłona dla ciebie i sojuszników',why:()=>ring(12),on:()=>A.st.dome,go:()=>{const t=S.t;C.emit('KeyF',true);C.latchOn('KeyF',()=>A.st.dome||S.t-t<.4);run(wait(.03),...tap('KeyQ'))}},
  rzut:{n:'Rzut pierścieniem',k:['KeyF','Mouse2'],d:'pierścień tnie i wraca do ręki',why:()=>ring(A.RULE.blade.cost)||(S.aim?'puść celowanie':A.st.cd>0?'odnowienie '+sec(A.st.cd):''),
   go:()=>run(down('KeyF'),wait(.1,()=>A.holds&&A.arc>.6),down('Mouse2'),wait(.03),up('Mouse2'),wait(.03),up('KeyF'))},
  unik:{n:'Unik',k:['KeyY'],d:'zejście z toru ataku Lewiatana',why:()=>base()||(!TELL.test(F.boss.state)?'czekaj na zapowiedź ataku':F.boss.encounter.dodged?'już użyty w tym ataku':''),go:()=>run(...tap('KeyY'))},
  moc:{n:'Moc promienia',k:['KeyB'],d:'Korona, Protuberancja, Supernowa',why:()=>W.ch||W.lz?'trwa ładowanie broni':F.kills<3?'od 3 zniszczonych statków':'',go:()=>run(...tap('KeyB'))},
  rekwizyt:{n:'Rekwizyt',k:['KeyB'],d:'co postawi Stwórca',why:()=>F.jcOn?'trwa skok':'',go:()=>run(...tap('KeyB'))},
  planeta:{n:'Rodzaj planety',k:['ShiftLeft','KeyB'],d:'jaki świat stworzy Stwórca',why:()=>F.unl.length<2?'odkryj kolejny rodzaj planety':'',go:()=>run(()=>{document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyB',shiftKey:true,bubbles:true}));document.body.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyB',bubbles:true}));return true})}};
 for(const k in LIST)LIST[k].id=k;
 // stałe miejsca zgodnie z zegarem od góry; broń Bolt i Stwórca podmieniają tylko „swoje” pola
 const layout=()=>[LIST.duch,W.wpn===2?LIST.moc:W.wpn===3?LIST.rekwizyt:LIST.wznies,boss()?LIST.unik:LIST.krok,W.wpn===3?LIST.planeta:LIST.zejscie,LIST.mrug,LIST.chwyt,LIST.kopula,LIST.rzut];
 // na padzie część zdolności jest tylko w kole: wtedy bez napisu, zamiast klawisza, którego gracz nie ma w ręku
 const shortcut=a=>C.mode!=='pad'?a.k.map(C.label).join(' + '):a.k.every(C.onPad)&&a.id!=='planeta'?a.k.map(C.label).join(' + '):'';
 F.prompt?.classList.add('wprompt');
 // ————— stan i obraz —————
 const st={open:false,down:false,t:0,x:0,y:0,sel:-1,last:null,uses:0,free:false,items:[],why:[]};let el=null,cap=null,timer=0,refresh=0,toastT=0;const eat=new Set();
 const can=()=>S.running&&S.mode==='free'&&!F.talk&&!window.__PAUSE&&!window.__atlasOpen&&!S.over&&!C.isOpen;
 function build(){if(el)return;el=wheelDom();el.hidden=true;document.body.append(el);cap=el.querySelector('.cap')}
 function paint(){
  const it=layout();for(let i=0;i<N;i++){const a=it[i],w=a.why()||'',c=el.cells[i],sig=a.id+'|'+w+'|'+!!a.on?.()+'|'+(st.sel===i)+'|'+C.ver;st.items[i]=a;st.why[i]=w;if(c.sig===sig)continue;c.sig=sig;
   if(c.id!==a.id){c.id=a.id;c.svg.innerHTML=ICON[ICON[a.id]?a.id:a.id==='moc'||a.id==='rekwizyt'?'wariant':'planeta'];c.name.textContent=a.n;c.el.dataset.id=a.id}
   c.key.textContent=shortcut(a);c.why.textContent=w||(a.on?.()?'włączone':'');c.el.classList.toggle('off',!!w);c.el.classList.toggle('on',!!a.on?.());c.el.classList.toggle('sel',st.sel===i);c.path.setAttribute('class','s'+(st.sel===i?' sel':'')+(w?' off':''));
   c.el.setAttribute('aria-disabled',String(!!w));c.el.setAttribute('aria-selected',String(st.sel===i))}
  const a=it[st.sel],w=st.why[st.sel],t=a?a.n+' · '+(w||(a.sw&&W.wpn!==0?'zmieni broń na Błysk · ':'')+a.d):C.mode==='pad'?'wskaż prawym drążkiem':'wskaż ruchem myszy';
  if(cap._t!==t){cap._t=t;cap.textContent=t}cap.classList.toggle('off',!!w);
  const l=Math.hypot(st.x,st.y);el.dot.style.opacity=l>6?1:0;el.dot.style.transform='rotate('+Math.atan2(st.x,-st.y)+'rad)'}
 function open(){if(st.open||!can())return false;build();st.open=true;st.x=st.y=0;st.sel=-1;el.classList.remove('toast');el.hidden=false;clearTimeout(toastT);document.body.classList.add('wheel');paint();refresh=setInterval(()=>{if(!can())close(false);else paint()},120);return true}
 function close(run){if(!st.open)return;const i=st.sel;st.open=false;clearInterval(refresh);el.hidden=true;document.body.classList.remove('wheel');if(run&&i>=0)use(st.items[i])}
 function use(a){const w=a.why();if(w){toast(a.n+' · '+w);G.AU?.tone?.(180,140,.12,'triangle',.05);return false}st.last=a.id;st.uses++;a.go();return true}
 // sam napis pod środkiem: powód, gdy nic się nie uruchomiło
 function toast(t){build();clearTimeout(toastT);el.classList.add('toast');el.hidden=false;cap._t=cap.textContent=t;cap.classList.add('off');toastT=setTimeout(()=>{if(!st.open){el.hidden=true;el.classList.remove('toast')}},1400)}
 // kierunek z myszy albo drążka; w środku nic nie jest wybrane
 function point(x,y,dead){const l=Math.hypot(x,y);st.x=x;st.y=y;const s=l<dead?-1:Math.round((Math.atan2(x,-y)/DEG+360)%360/(360/N))%N;if(s!==st.sel){st.sel=s;paint()}else{el.dot.style.opacity=l>6?1:0;el.dot.style.transform='rotate('+Math.atan2(x,-y)+'rad)'}}
 const step=d=>{const s=st.sel<0?(d>0?0:N-1):(st.sel+d+N)%N,a=s*360/N*DEG;point(Math.sin(a)*70,-Math.cos(a)*70,30)};
 function press(e){
  if(st.open){close(true);st.down=false;return} // tryb przełączania: drugie naciśnięcie zatwierdza
  if(!can())return;st.down=true;st.t=e.timeStamp;clearTimeout(timer);
  if(C.toggled('Digit5'))open();else timer=setTimeout(()=>{if(st.down)open()},HOLD)}
 function lift(e){if(!st.down)return;st.down=false;clearTimeout(timer);if(C.toggled('Digit5'))return;
  if(st.open){if(st.sel>=0||e.timeStamp-st.t>=HOLD)return close(true);close(false)} // zacięta klatka: krótkie naciśnięcie zostaje krótkie
  if(!can())return;
  const a=layout().find(x=>x.id===st.last);if(a)use(a);else toast('Przytrzymaj '+C.label('Digit5')+' i wskaż zdolność')}
 function cancel(){st.down=false;clearTimeout(timer);close(false)}
 // ————— wejście: przed resztą gry, po tłumaczeniu klawiszy —————
 const stop=e=>{e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()};
 addEventListener('keydown',e=>{
  if(e.code==='Digit5'&&!F.talk&&!window.__PAUSE&&!window.__atlasOpen){if(!e.repeat)press(e);stop(e);return}
  if(!st.open)return;
  if(e.code==='ArrowRight'||e.code==='ArrowDown'){step(1);stop(e)}else if(e.code==='ArrowLeft'||e.code==='ArrowUp'){step(-1);stop(e)}
  else if(e.code==='Enter'){close(true);stop(e)}else if(e.code==='Escape'){cancel();stop(e)}
  else if(/^(Digit\d|Tab)$/.test(e.code))stop(e)},true);
 addEventListener('keyup',e=>{if(e.code==='Digit5')lift(e)},true);
 addEventListener('mousemove',e=>{if(!st.open)return;e.stopImmediatePropagation();
  if(document.pointerLockElement){const k=Math.min(1,95/(Math.hypot(st.x+e.movementX,st.y+e.movementY)||1));point((st.x+e.movementX)*k,(st.y+e.movementY)*k,30)}
  else point(e.clientX-innerWidth/2,e.clientY-innerHeight/2,30)},true);
 addEventListener('mousedown',e=>{if(!st.open)return;stop(e);eat.add(e.button);if(e.button===0){st.down=false;close(true)}else if(e.button===2)cancel()},true);
 addEventListener('mouseup',e=>{if(eat.delete(e.button))stop(e)},true); // puszczenie przycisku trzymanego sprzed otwarcia przechodzi do gry
 addEventListener('wheel',e=>{if(!st.open)return;e.stopImmediatePropagation();const n=performance.now();if(n-(st.wh||0)<90)return;st.wh=n;step(e.deltaY>0?1:-1)},{capture:true,passive:true});
 addEventListener('blur',cancel);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
 return {st,open,close,cancel,use,point,step,layout,LIST,get isOpen(){return st.open},get busy(){return jobs.length>0},get uses(){return st.uses}}}

/* ————— obraz: pierścień z pustym środkiem, żeby bohater i celownik zostały widoczne ————— */
const css=`
#wheel{position:fixed;left:50%;top:50%;--d:clamp(330px,64vh,640px);width:var(--d);height:var(--d);transform:translate(-50%,-50%);z-index:24;pointer-events:none;font:700 12px/1.2 system-ui;color:#fff6dc;text-align:center}
#wheel[hidden]{display:none}
#wheel>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
#wheel path.s{fill:#1a1440;fill-opacity:.86;stroke:#000;stroke-width:3}
#wheel path.s.off{fill:#11132a;fill-opacity:.72}
#wheel path.s.sel{fill:#ffcf5a;fill-opacity:.96}
#wheel path.s.sel.off{fill:#5a4a6a;fill-opacity:.95}
#wheel .c{position:absolute;width:25%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:2px}
#wheel .c svg{width:calc(var(--d)*.05);height:calc(var(--d)*.05);fill:none;stroke:#ffcf5a;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#wheel .c b{font-size:calc(var(--d)*.0265);font-weight:800;line-height:1.08;max-width:84%}
#wheel .c kbd:empty{display:none}
#wheel .c kbd{font:900 calc(var(--d)*.0235)/1.25 Inter,system-ui,sans-serif;color:#17122e;background:#ffe08a;border:2px solid #000;border-radius:5px;padding:0 6px;white-space:nowrap}
#wheel .c i{font-style:normal;font-size:calc(var(--d)*.0225);line-height:1.12;color:#ffb9a8;max-width:86%}
#wheel .c i:empty{display:none}
#wheel .c.off b{color:#b9b0d8}#wheel .c.off svg{stroke:#8d84ad}#wheel .c.off kbd{background:#8d84ad}
#wheel .c.on i{color:#7affc8}
#wheel .c.sel b,#wheel .c.sel.on i{color:#17122e}#wheel .c.sel svg{stroke:#17122e}
#wheel .c.sel.off b{color:#fff}#wheel .c.sel.off svg{stroke:#fff}
#wheel .dot{position:absolute;inset:0;opacity:0}
#wheel .dot::before{content:'';position:absolute;left:50%;top:18.5%;margin-left:-7px;border:7px solid transparent;border-top:0;border-bottom:10px solid #ffcf5a}
#wheel .cap{position:absolute;left:50%;top:calc(100% + 7px);transform:translateX(-50%);white-space:nowrap;font:700 14px system-ui;color:#fff6dc;background:#1a1440e6;border:2px solid #000;border-radius:8px;box-shadow:0 0 0 2px #ffcf5a;padding:4px 14px}
#wheel .cap.off{color:#ffb9a8}
#wheel.toast>*:not(.cap){display:none}#wheel.toast .cap{top:62%}
@media (prefers-reduced-motion:no-preference){#wheel:not([hidden]){animation:wheelIn .09s ease-out}@keyframes wheelIn{from{opacity:.2;transform:translate(-50%,-50%) scale(.94)}}}
body.wheel #hud .wprompt{visibility:hidden}`;
export function wheelDom(){
 if(!document.getElementById('wheelCss')){const s=document.createElement('style');s.id='wheelCss';s.textContent=css;document.head.append(s)}
 const e=document.createElement('div');e.id='wheel';e.setAttribute('role','menu');e.setAttribute('aria-label','Koło zdolności');
 const p=(r,a)=>(100+r*Math.sin(a)).toFixed(2)+' '+(100-r*Math.cos(a)).toFixed(2),R=98,r=R*R0,h=Math.PI/N,g=.018;let d='';
 for(let i=0;i<N;i++){const a=i*2*h;d+=`<path class="s" vector-effect="non-scaling-stroke" d="M${p(R,a-h+g)}A${R} ${R} 0 0 1 ${p(R,a+h-g)}L${p(r,a+h-g*1.6)}A${r} ${r} 0 0 0 ${p(r,a-h+g*1.6)}Z"/>`}
 e.innerHTML=`<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="99" fill="none" stroke="#ffcf5a" stroke-width="1"/>${d}</svg>`;
 const paths=e.querySelectorAll('path.s');
 e.cells=[...paths].map((path,i)=>{const c=document.createElement('div'),a=i*2*h,m=(1+R0)/2*49;c.className='c';c.setAttribute('role','menuitem');c.style.left=50+m*Math.sin(a)+'%';c.style.top=50-m*Math.cos(a)+'%';c.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"></svg><b></b><kbd></kbd><i></i>';e.append(c);return {el:c,path,svg:c.children[0],name:c.children[1],key:c.children[2],why:c.children[3]}});
 e.dot=document.createElement('div');e.dot.className='dot';const cap=document.createElement('div');cap.className='cap';cap.setAttribute('role','status');e.append(e.dot,cap);return e}
// pierwsze malowanie kosztuje klatkę, więc motion/ui-warm.js rysuje ten wzór raz w menu
export function wheelSample(){const e=wheelDom();e.removeAttribute('id');e.id='wheel';e.setAttribute('aria-hidden','true');e.style.opacity=.008;e.cells.forEach((c,i)=>{c.svg.innerHTML=ICON.duch;c.name.textContent='Zejście Heliosa';c.key.textContent='F + Q';c.why.textContent='tylko na planecie';if(i<2)c.path.setAttribute('class','s '+(i?'sel':'off'))});e.dot.style.opacity=1;e.lastChild.textContent='Koło';return e}
