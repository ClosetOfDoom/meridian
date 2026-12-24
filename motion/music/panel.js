/* Panel ścieżki dźwiękowej (tylko ?audio=1 albo ?dev=1). Klawisz F9 chowa i pokazuje. */
import {STATES,pick} from './logic.js';
export function panel(M){
 const el=document.createElement('div');el.id='muz';el.style.cssText='position:fixed;left:10px;bottom:10px;z-index:3100;width:430px;max-height:72vh;overflow:auto;background:#070b1ef0;color:#dfe7ff;border:1px solid #42507f;border-radius:8px;padding:10px;font:12px/1.45 system-ui;pointer-events:auto';
 const btn='background:#1c2750;color:#dfe7ff;border:1px solid #42507f;border-radius:4px;padding:3px 7px;margin:2px 3px 2px 0;cursor:pointer;font:inherit';
 el.innerHTML='<b>MUZYKA</b> <span style="opacity:.6">F9 chowa panel</span><div id="mz-n" style="white-space:pre-wrap;margin:6px 0"></div><div id="mz-b"></div>'
  +'<label>napięcie <input id="mz-i" type="range" min="0" max="1" step=".02" value="1" style="width:140px;vertical-align:middle"> <span id="mz-iv"></span></label><br>'
  +'<label>wymuś stan <select id="mz-s" style="'+btn+'"><option value="">(z gry)</option>'+Object.keys(STATES).map(s=>'<option>'+s+'</option>').join('')+'</select></label><div id="mz-l" style="margin-top:6px"></div><div id="mz-g" style="white-space:pre-wrap;opacity:.7;margin-top:6px"></div>';
 document.body.append(el);const $=q=>el.querySelector(q);for(const e of ['pointerdown','mousedown','click','wheel'])el.addEventListener(e,x=>x.stopPropagation());
 const ids=()=>Object.values(M.tracks).filter(t=>t.file&&!M.bad.has(t.id)).map(t=>t.id),step=k=>{const L=ids(),i=L.indexOf(M.state());M.preview(L[(i+k+L.length)%L.length])};
 const B=(t,f)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.style.cssText=btn;b.onclick=()=>{f();b.blur();draw()};$('#mz-b').append(b)};
 B('◀',()=>step(-1));B('odtwórz / z gry',()=>M.previewing?M.preview(null):M.preview(M.state()||ids()[0]));B('▶',()=>step(1));
 B('przed pętlą',()=>{const t=M.tracks[M.state()];if(t)M.engine.seek(Math.max(0,(t.loopEnd||M.engine.decks.find(d=>d.t===t)?.el.duration||9)-6))});
 B('przejście',()=>{const L=ids(),i=L.indexOf(M.state());M.preview(L[(i+1)%L.length])});B('uderzenie',()=>M.engine.impact());
 B('motyw: stary początek',()=>M.preview('theme',0));B('motyw: nowy początek',()=>M.preview(pick(M.tracks,'MAIN_MENU',{bad:new Set(M.bad.keys())})));
 $('#mz-i').oninput=e=>M.previewLevel(+e.target.value);$('#mz-s').onchange=e=>{M.forceState(e.target.value);e.target.blur()};
 const T=document.createElement('table');T.style.cssText='width:100%;border-collapse:collapse';$('#mz-l').append(T);
 for(const t of Object.values(M.tracks)){const r=T.insertRow(),a=r.insertCell(),v=r.insertCell();a.dataset.id=t.id;a.style.cursor='pointer';a.onclick=()=>{if(t.file)M.preview(t.id);draw()};
  if(t.file){const s=document.createElement('input');s.type='range';s.min=0;s.max=1.5;s.step=.05;s.value=1;s.style.width='80px';s.title='głośność utworu';s.oninput=()=>M.engine?.setVol(t.id,+s.value);v.append(s)}}
 const mm=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 function draw(){if(el.hidden)return;const E=M.engine,t=M.tracks[M.state()];
  $('#mz-n').textContent=!E?'czeka na pierwszy klik':'stan: '+M.gameState()+(M.previewing?'  (podgląd)':'')+'\nutwór: '+(t?t.title:'cisza')+(M.want?'  → '+M.want:'')+'   '+mm(M.pos)+'\nnapięcie '+M.level.toFixed(2)+'   filtr '+Math.round(E.lowpass)+' Hz   przyciszenie '+E.duck.toFixed(2)+'\ntory '+E.active+'   warstwy '+E.layers.map(l=>l.name+' '+l.gain).join(', ')+'   pętle '+E.loops;
  $('#mz-iv').textContent=(+$('#mz-i').value).toFixed(2);
  for(const c of T.querySelectorAll('[data-id]')){const q=M.tracks[c.dataset.id],on=q.id===M.state();c.textContent=(on?'► ':'')+q.title+(q.file?'':'  – brak pliku')+(M.bad.has(q.id)?'  – błąd: '+M.bad.get(q.id):'');c.style.color=on?'#ffd884':M.bad.has(q.id)?'#ff8f8f':q.file?'':'#77809f'}
  $('#mz-g').textContent=M.log.slice(-6).map(l=>JSON.stringify(l)).join('\n')}
 addEventListener('keydown',e=>{if(e.code==='F9'&&!e.repeat){el.hidden=!el.hidden;e.preventDefault()}});setInterval(draw,250);draw();return el}
