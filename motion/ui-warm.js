// PERF: pierwsze malowanie nowego stylu HTML (gradient na cały ekran, rozmyty cień tekstu, pasek z poświatą) każe przeglądarce skompilować
// jego efekt na karcie. Zmierzone: pierwsze otrzymane obrażenia 243–257 ms przestoju, pierwszy pasek bossa 180–220 ms, w środku walki.
// Tu te same style są rysowane raz w menu, z kryciem 1/125 pod ekranem tytułowym, i zaraz znikają. Wyłączenie do porównań: ?warm=0.
import {wheelSample} from './ability-wheel.js';
const ON=new URLSearchParams(location.search).get('warm')!=='0';
export const HURT='radial-gradient(ellipse at center,rgba(255,58,26,.06) 35%,rgba(255,40,10,.55) 78%,rgba(200,16,0,.95) 100%)';
export function uiWarm(sec=2.5){
 if(!ON||!document.body)return null;
 const root=document.createElement('div');root.id='uiwarm';root.setAttribute('aria-hidden','true');root.style.cssText='position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:29';
 const add=(css,html='')=>{const e=document.createElement('div');e.style.cssText='position:absolute;opacity:.008;'+css;e.innerHTML=html;root.append(e);return e};
 // błysk: raz jako część strony, raz jako osobna warstwa (tak wygląda w trakcie zanikania)
 for(const g of [HURT,'#fff'])for(const w of ['','will-change:opacity;'])add('inset:0;'+w+'background:'+g);
 // liczby obrażeń zadanych i otrzymanych w skalach, które przyjmują przy „podskoku”; łuki kierunku
 [1,1.17,1.3,1.42,1.5].forEach((k,i)=>{
  add(`left:${200+i*90}px;top:300px;will-change:transform,opacity;font:900 26px/1 system-ui;color:#ff5140;text-shadow:0 0 4px #000,0 0 10px #7a0800;transform:translate(-50%,-50%) scale(${k})`,'−18,5');
  add(`left:${200+i*90}px;top:400px;will-change:transform,opacity;font:800 20px/1 system-ui;color:#ffd25a;text-align:center;white-space:nowrap;text-shadow:0 0 3px #000,0 1px 2px #000c;transform:translate(-50%,-50%) scale(${k*1.3})`,'<div>120</div><div style="font:700 9px/1.3 system-ui;letter-spacing:.1em;opacity:.9">SŁABY PUNKT</div>')});
 for(const [c,w,a] of [['#ff3324',.86,.21],['#ffb03a',.7,-1.3]])add(`left:50%;top:50%;width:0;height:0;will-change:transform,opacity;transform:rotate(${a}rad)`,`<svg width="420" height="420" viewBox="-210 -210 420 420" style="position:absolute;left:-210px;top:-210px"><path d="M-62 -176A187 187 0 0 1 62 -176L40 -162A167 167 0 0 0 -40 -162Z" fill="${c}" fill-opacity="${w}" stroke="#000" stroke-opacity=".45" stroke-width="1.5"/></svg>`);
 // pasek bossa z płytami i progami, komunikat na środku
 add('left:50%;top:92px;width:min(560px,70vw);transform:translateX(-50%);text-align:center','<div class="l ink" style="font-size:12px;margin-bottom:6px;color:#ffc928">LEWIATAN / I</div><div class="bar" style="position:relative"><i style="position:absolute;inset:0;background:#fff4d6;transform:scaleX(.8);transform-origin:0 50%"></i><i style="position:absolute;inset:0;background:linear-gradient(#b4122b,#ff4b3a);width:63.7%"></i></div>'
  +'<div style="display:flex;gap:4px;justify-content:center;margin-top:7px"><s style="width:34px;height:5px;background:#ff8a2a;border:1px solid #000;box-shadow:0 0 5px #ff8a2a"></s></div><div style="font:700 11px/1.3 system-ui;letter-spacing:.12em;color:#ffe9bd;margin-top:5px;text-shadow:0 1px 2px #000">FAZA I</div>');
 add('left:0;right:0;top:24%;text-align:center;font-size:clamp(20px,3.4vw,46px);color:#ffc928;-webkit-text-stroke:3px #000;paint-order:stroke fill;transform:rotate(-2deg)','<span class="ink">Lewiatan</span>');
 root.append(wheelSample());
 document.body.append(root);
 // znika dopiero po realnie narysowanych klatkach (karta w tle nie rysuje)
 let n=0;const t0=performance.now(),f=()=>{if(++n>20&&performance.now()-t0>sec*1000){root.remove();return}requestAnimationFrame(f)};requestAnimationFrame(f);
 return root}
