/* Duży tytuł (#msg: strażnik, sektor, lądowanie) ustępuje dymkowi z wypowiedzią (.bub): gdy prostokąty miałyby się nałożyć, tytuł staje się mały i idzie
   w lewy albo prawy górny róg, a na wąskim ekranie pod dymek. Zostaje tam, dopóki nie zgaśnie, więc nie skacze, kiedy dymek znika.
   Dymek z kolei zsuwa się pod pasek celu („★ CEL…”, bez id: rozpoznawany po gwiazdce) i pod górny brzeg ekranu, gdy głowa olbrzyma jest za wysoko.
   update() raz na klatkę, po ustawieniu dymków (F.post); prostokąty czyta tylko wtedy, gdy widać i tytuł, i dymek. */
const GAP=10,TAIL=14;
export function titleClear(doc=document){
 const st=doc.createElement('style');st.textContent=`body:not(.talking) #msg.side{left:max(20px,2.2vw);right:auto;top:9%;max-width:30vw;text-align:left;font-size:clamp(13px,1.5vw,22px);-webkit-text-stroke:2px #000;transform:none}
body:not(.talking) #msg.side.r{left:auto;right:max(20px,2.2vw);text-align:right}body:not(.talking) #msg.side.under{left:50%;right:auto;top:var(--under);transform:translateX(-50%);text-align:center;max-width:70vw}#msg.side small{font-size:.62em;margin-top:3px;letter-spacing:.08em}`;doc.head.appendChild(st);
 let goal=null;const el=doc.getElementById('msg'),c=el.classList,range=doc.createRange();let text='';
 // sam napis, bez pustego pasa na całą szerokość ekranu
 const box=()=>{const r={left:1e9,top:1e9,right:-1e9,bottom:-1e9};for(const n of [el,el.querySelector('small')])for(const c of n?.childNodes||[])if(c.nodeType===3){range.selectNodeContents(c);const q=range.getBoundingClientRect();r.left=Math.min(r.left,q.left);r.top=Math.min(r.top,q.top);r.right=Math.max(r.right,q.right);r.bottom=Math.max(r.bottom,q.bottom)}return r};
 const hit=(a,b)=>a.left<b.right+GAP&&a.right>b.left-GAP&&a.top<b.bottom+TAIL+GAP&&a.bottom>b.top-GAP;
 const push=new WeakMap();
 // dymek pod paskiem celu i w ekranie; przesunięcie w margin-top, bo top i left ustawia rzut 3D co klatkę
 const seat=(b,g)=>{const r=b.getBoundingClientRect(),m=push.get(b)||0,top=r.top-m;if(!r.width)return;let y=6;if(g&&r.left<g.right+GAP&&r.right>g.left-GAP)y=g.bottom+GAP;const d=top<y?Math.round(y-top):0;if(d!==m){push.set(b,d);b.style.marginTop=d?d+'px':''}};
 return ()=>{
  const on=[...doc.querySelectorAll('.bub')].filter(b=>b.classList.contains('on')&&b.style.display!=='none');
  if(on.length){goal??=[...doc.body.children].find(e=>e.style.position==='fixed'&&e.textContent[0]==='★');const g=goal?.getBoundingClientRect();for(const b of on)seat(b,g?.width?g:null)}
  if(!c.contains('on')){if(c.contains('side')&&getComputedStyle(el).opacity==='0'){c.remove('side','r','under')}return}
  if(el.textContent!==text){text=el.textContent;c.remove('side','r','under')}
  const B=on.map(b=>b.getBoundingClientRect()).filter(r=>r.width);
  if(!B.length)return;
  const bad=()=>{const r=box();return B.some(b=>hit(r,b))};
  if(!bad())return;
  for(const k of [['side'],['side','r'],['side','under']]){c.remove('side','r','under');c.add(...k);if(k[1]==='under')el.style.setProperty('--under',Math.min(innerHeight*.8,Math.max(...B.map(b=>b.bottom))+TAIL+GAP+2)+'px');if(!bad())return}}}
