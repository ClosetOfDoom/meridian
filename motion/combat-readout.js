import * as T from 'three';
import {setText} from './dom.js';
// COMBAT2: informacja o obrażeniach. Pokazuje wyłącznie to, co gra policzyła (HP zdjęte celowi, odporność typu statku,
// płyta pancerza i odsłonięty rdzeń bossa); nie ma krytyków, bo mechanika ich nie zna.
// Oszczędność: stała pula elementów (MAX), trafienia w ten sam cel w oknie MERGE sumują się w jednej liczbie,
// nadmiar wypiera najsłabszą liczbę. Zadane: ciepła biel/złoto przy celu. Otrzymane: czerwień przy środku ekranu z łukiem kierunku.
export const MAX=6,MERGE=.55,LIFE=.95;
const STYLE={
 hit:['#fff4d6','',1],strong:['#ffd25a','',1.28],kill:['#ffb938','ZNISZCZONY',1.4],
 resist:['#9db4cc','ODPORNOŚĆ',.9],armor:['#8fc4ff','PANCERZ',.95],shield:['#7fe3ff','TARCZA',.95],break:['#d8ecff','PANCERZ PĘKŁ',1.2],
 weak:['#ff8a2a','SŁABY PUNKT',1.3],immune:['#9aa3b5','ODPORNY',.85]};
const RANK={immune:0,resist:1,armor:1,shield:1,hit:2,strong:3,weak:4,break:5,kill:6};
export const fmt=n=>{const r=Math.round(n*10)/10;return r<=0&&n>0?'<0,1':String(r).replace('.',',')};
export function readout(G,F){
 const {S,H,camera}=G,root=document.createElement('div');root.id='cmbt';
 root.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;contain:strict;z-index:1';
 document.getElementById('hud')?.append(root);
 const mk=(css,p=root)=>{const e=document.createElement('div');e.style.cssText=css;p.append(e);return e};
 const pool=Array.from({length:MAX},()=>{
  const el=mk('position:absolute;left:0;top:0;text-align:center;white-space:nowrap;opacity:0;will-change:transform,opacity;font:800 20px/1 system-ui;text-shadow:0 0 3px #000,0 1px 2px #000c'),num=mk('',el);
  const sub=mk('font:700 9px/1.3 system-ui;letter-spacing:.1em;opacity:.9',el);
  return {el,num,sub,o:null,v:0,t:9,born:0,type:'hit',p:new T.Vector3(),pop:0,dx:0,op:0,col:''}});
 // kierunek otrzymanych obrażeń i zapowiedzi: łuk wokół środka ekranu (SVG, obracany transformem)
 const arc=(col,w)=>{const e=mk('position:absolute;left:50%;top:50%;width:0;height:0;opacity:0;will-change:transform,opacity');
  e.innerHTML='<svg width="420" height="420" viewBox="-210 -210 420 420" style="position:absolute;left:-210px;top:-210px"><path d="M-62 -176A187 187 0 0 1 62 -176L40 -162A167 167 0 0 0 -40 -162Z" fill="'+col+'" fill-opacity="'+w+'" stroke="#000" stroke-opacity=".45" stroke-width="1.5"/></svg>';return {el:e,p:new T.Vector3(),t:0,op:0,has:false}};
 const hurtA=arc('#ff3324',.86),warnA=arc('#ffb03a',.7);
 const took=mk('position:absolute;left:50%;top:50%;opacity:0;will-change:transform,opacity;font:900 26px/1 system-ui;color:#ff5140;text-shadow:0 0 4px #000,0 0 10px #7a0800');
 const tk={v:0,t:9,op:0};let threatO=null,shown=0;
 const v=new T.Vector3(),st={shown:0,merged:0,evicted:0,maxVisible:0};
 const op=(e,x)=>{x=x<.01?0:+x.toFixed(2);if(e.op!==x){e.op=x;e.el.style.opacity=x}};
 function hit(o,p,n,{type='hit',killed=false,strong=false,stagger=false,pct=0}={}){
  if(F.vitals&&!F.vitals.opts.nums)return; // przełącznik „Liczby obrażeń” w panelu P/O
  let k=killed?'kill':type==='hit'&&strong?'strong':type;
  let e=pool.find(e=>e.o===o&&e.t<MERGE&&(e.type==='immune')===(k==='immune')&&!(e.type==='kill'));
  if(e){e.v+=n;st.merged++;if(RANK[k]<RANK[e.type])k=e.type}
  else{e=pool.find(e=>e.t>=LIFE);
   if(!e){e=pool.reduce((a,b)=>RANK[b.type]<RANK[a.type]||RANK[b.type]===RANK[a.type]&&b.t>a.t?b:a);if(RANK[e.type]>RANK[k]&&e.t<.3)return;st.evicted++}
   e.o=o;e.v=n;e.born=S.t;st.shown++;shown++;e.dx=((shown*37)%41)-20}
  e.t=0;e.pop=1;e.type=k;e.p.copy(p);
  const [col,lab]=STYLE[k];if(e.col!==col)e.el.style.color=e.col=col;
  setText(e.num,k==='immune'?'0':fmt(e.v));
  setText(e.sub,k==='resist'&&pct?lab+' −'+Math.round(pct*100)+'%':lab||(stagger?'WYTRĄCENIE':''));
  e.px=Math.round(20*STYLE[k][2]+Math.min(6,e.v*.4))}
 function taken(n,src){if(n>=900)return;tk.v=tk.t<.6?tk.v+n:n;tk.t=0;setText(took,'−'+fmt(tk.v));hurtA.has=!!src;if(src)hurtA.p.copy(src);hurtA.t=1}
 function threat(o,p,sec=.15){if(threatO&&threatO!==o&&warnA.t>0&&warnA.p.distanceToSquared(H.pos)<p.distanceToSquared(H.pos))return;threatO=o;warnA.p.copy(p);warnA.t=sec;warnA.has=true}
 // kąt na ekranie do punktu świata (0 = góra); off=true gdy poza środkiem kadru
 function bearing(p){v.copy(p).applyMatrix4(camera.matrixWorldInverse);// jak w strzelankach: 0 = z przodu, w prawo zgodnie z zegarem; cel prawie pionowo nad/pod: góra/dół
  const a=Math.abs(v.y)>2*Math.hypot(v.x,v.z)?(v.y>0?0:Math.PI):Math.atan2(v.x,-v.z);
  const w=-v.z,x=w>0?v.x/w*camera.projectionMatrix.elements[0]:9,y=w>0?v.y/w*camera.projectionMatrix.elements[5]:9;return {a,off:w<=0||Math.abs(x)>.85||Math.abs(y)>.8}}
 function update(dt){
  let vis=0;const hide=!!(F.talk||S.over);
  for(const e of pool){if(e.t>=LIFE){op(e,0);continue}
   e.t+=dt;e.pop=Math.max(0,e.pop-dt*7);
   v.copy(e.p).project(camera);const inFront=v.z<1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05;
   const k=e.t/LIFE;if(!inFront||hide||k>=1){op(e,0);continue}
   vis++;const w=innerWidth,h=innerHeight,z=(1+.45*e.pop)*(e.px||20)/20;
   // liczba odsuwa się w bok i w górę od punktu trafienia, żeby nie zasłaniać celu ani bohatera
   const x=(v.x*.5+.5)*w+26+e.dx*.5,y=(.5-v.y*.5)*h-22-34*(1-(1-k)*(1-k));
   e.el.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-50%) scale('+z.toFixed(3)+')';
   op(e,k<.6?1:(1-k)/.4)}
  st.maxVisible=Math.max(st.maxVisible,vis);
  // otrzymane
  tk.t+=dt;{const k=tk.t/1.1,o=hide||k>=1?0:k<.5?1:(1-k)*2;if(o)took.style.transform='translate(-50%,-50%) translate(-96px,'+(64+26*k).toFixed(1)+'px) scale('+(1+.5*Math.max(0,1-tk.t*8)).toFixed(3)+')';if(tk.op!==o){tk.op=o;took.style.opacity=o.toFixed(2)}}
  hurtA.t=Math.max(0,hurtA.t-dt/.9);if(hurtA.t>0&&hurtA.has&&!hide){hurtA.el.style.transform='rotate('+bearing(hurtA.p).a.toFixed(3)+'rad)';op(hurtA,Math.min(1,hurtA.t*1.6))}else op(hurtA,0);
  warnA.t=Math.max(0,warnA.t-dt);if(warnA.t<=0)threatO=null;
  if(warnA.t>0&&!hide){const b=bearing(warnA.p);if(b.off){warnA.el.style.transform='rotate('+b.a.toFixed(3)+'rad)';op(warnA,.55+.45*Math.sin(S.t*16))}else op(warnA,0)}else op(warnA,0)}
 function clear(){for(const e of pool){e.t=9;e.o=null;op(e,0)}hurtA.t=warnA.t=0;tk.t=9;op(hurtA,0);op(warnA,0);took.style.opacity=0;tk.op=0}
 return {hit,taken,threat,update,clear,pool,stats:st,took:tk,arcs:{hurt:hurtA,warn:warnA},root}
}
