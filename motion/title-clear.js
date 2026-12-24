/* Duży tytuł (#msg: strażnik, sektor, lądowanie) ustępuje dymkowi z wypowiedzią (.bub): gdy prostokąty miałyby się nałożyć, tytuł staje się mały i idzie
   w lewy albo prawy górny róg, a na wąskim ekranie pod dymek. Zostaje tam, dopóki nie zgaśnie, więc nie skacze, kiedy dymek znika.
   update() raz na klatkę, po ustawieniu dymków (F.post); prostokąty czyta tylko wtedy, gdy widać i tytuł, i dymek. */
const GAP=10,TAIL=14;
export function titleClear(doc=document){
 const st=doc.createElement('style');st.textContent=`body:not(.talking) #msg.side{left:max(20px,2.2vw);right:auto;top:9%;max-width:30vw;text-align:left;font-size:clamp(13px,1.5vw,22px);-webkit-text-stroke:2px #000;transform:none}
body:not(.talking) #msg.side.r{left:auto;right:max(20px,2.2vw);text-align:right}body:not(.talking) #msg.side.under{left:50%;right:auto;top:var(--under);transform:translateX(-50%);text-align:center;max-width:70vw}#msg.side small{font-size:.62em;margin-top:3px;letter-spacing:.08em}`;doc.head.appendChild(st);
 const el=doc.getElementById('msg'),c=el.classList,range=doc.createRange();let text='';
 // sam napis, bez pustego pasa na całą szerokość ekranu
 const box=()=>{const r={left:1e9,top:1e9,right:-1e9,bottom:-1e9};for(const n of [el,el.querySelector('small')])for(const c of n?.childNodes||[])if(c.nodeType===3){range.selectNodeContents(c);const q=range.getBoundingClientRect();r.left=Math.min(r.left,q.left);r.top=Math.min(r.top,q.top);r.right=Math.max(r.right,q.right);r.bottom=Math.max(r.bottom,q.bottom)}return r};
 const hit=(a,b)=>a.left<b.right+GAP&&a.right>b.left-GAP&&a.top<b.bottom+TAIL+GAP&&a.bottom>b.top-GAP;
 return ()=>{
  if(!c.contains('on')){if(c.contains('side')&&getComputedStyle(el).opacity==='0'){c.remove('side','r','under')}return}
  if(el.textContent!==text){text=el.textContent;c.remove('side','r','under')}
  const B=[...doc.querySelectorAll('.bub')].filter(b=>b.classList.contains('on')&&b.style.display!=='none').map(b=>b.getBoundingClientRect()).filter(r=>r.width);
  if(!B.length)return;
  const bad=()=>{const r=box();return B.some(b=>hit(r,b))};
  if(!bad())return;
  for(const k of [['side'],['side','r'],['side','under']]){c.remove('side','r','under');c.add(...k);if(k[1]==='under')el.style.setProperty('--under',Math.min(innerHeight*.8,Math.max(...B.map(b=>b.bottom))+TAIL+GAP+2)+'px');if(!bad())return}}}
