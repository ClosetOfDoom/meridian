const SC=[
 {au:'en1',d:11.81,en:'In the beginning, there was Silence. The stars burned, the worlds turned, and between them slept the Constellations, guardians of the night sky.',tx:'Na początku była Cisza. Gwiazdy świeciły, światy się obracały, a między nimi spały Konstelacje, strażnicy nocnego nieba.',shots:[['i','y1',0,3.5,[1.0,1.22,-2,1]],['i','y2',3.1,6.5,[1.2,1.02,2,-1]],['i','y3',6.1,9.2,[1.02,1.25,-3,2]],['i','y1',8.8,12.4,[1.3,1.0,0,0]]]},
 {au:'en2',d:13.71,en:'Then came the Void. Black holes opened their jaws and devoured the worlds, one by one, until only one remained, the last, on the edge between day and night.',tx:'Potem przyszła Pustka. Czarne dziury otworzyły paszcze i zaczęły pożerać światy, jeden po drugim, aż został tylko jeden, ostatni, na granicy dnia i nocy.',sfx:'sfx_void',shots:[['i','y4',0,3.1,[1.0,1.25,-3,1]],['i','y5',2.7,5.9,[1.1,1.3,3,0]],['i','y6',5.5,8.7,[1.3,1.02,2,-1]],['i','y7',8.3,13.4,[1.0,1.2,0,0]]]},
 {au:'en3',d:10.37,en:'There, on the Twilight Meridian, where the sun and the night share one sky, a child was born. Nameless. Homeless.',tx:'Tam, na Południku Zmierzchu, gdzie słońce i noc dzielą jedno niebo, urodziło się dziecko. Bez imienia. Bez domu.',shots:[['i','y8',0,4.8,[1.0,1.35,-6,3]],['i','y9',4.4,10.8,[1.2,1.0,2,-1]]]},
 {au:'en4',d:12.83,en:'When the Void reached for the last world, the dying Sun looked upon the child and gave it all its fire. Armor forged from twilight. A blade of golden light.',tx:'Gdy Pustka sięgnęła po ostatni świat, umierające Słońce spojrzało na dziecko i oddało mu cały swój ogień. Zbroję ze zmierzchu. Ostrze ze złotego promienia.',sfx:'sfx_ignite',shots:[['i','y10',0,3.6,[1.0,1.2,-3,0]],['i','y11',3.2,5.6,[1.0,1.15,3,0]],['i','y12',5.2,8.8,[1.0,1.15,-3,0]],['i','y12',8.4,12.4,[1.18,1.1,-4,2]]],flash:5400},
 {au:'en5',d:12.2,en:'The child rose from the ashes of the world as something more. A lord of light, who can shatter planets and swallow black holes, to free the light trapped within.',tx:'Dziecko wstało z popiołów świata jako ktoś więcej. Władca światła, który potrafi łamać planety i połykać czarne dziury, by uwolnić uwięzione w nich światło.',shots:[['i','y13',0,3.3,[1.0,1.15,0,0]],['i','y14',2.9,5.9,[1.15,1.0,3,0]],['i','y15',5.5,8.7,[1.0,1.15,0,0]],['i','y16',8.3,12.2,[1.0,1.15,0,0]]]},
 {au:'en6',d:7.0,en:'They named him Meridian. World Breaker. And his journey has only just begun.',tx:'Nazwano go Meridian. Łamacz Światów. A jego droga dopiero się zaczyna.',title:true,shots:[['i','y18',0,3.3,[1.04,1.0,0,0]],['i','y17',2.9,12.4,[1.0,1.15,-2,0]]]}
];
const FOCY={y11:.3,y12:.3,y13:.3,y14:.3,y15:.25,y16:.3,y17:.05,y18:.05};
const FOC={y1:.5,y2:.62,y3:.5,y4:.7,y5:.55,y6:.62,y7:.5,y8:.62,y9:.45,y10:.5,y11:.4,y12:.45,y13:.48,y14:.38,y15:.5,y16:.5,y17:.34,y18:.5};
const GAP=1.7,LEAD=1.0,BASE='assets/intro/';
const KEY=/^(cisza|konstelacje|pustka|czarne|dziury|ostatni|dziecko|ogień|słońce|zbroję|ostrze|promienia|władca|światła|planety|meridian|łamacz|światów|droga|zmierzchu)/i;
export function playIntro(done){
  if(document.getElementById('intro')){return}
  const root=document.createElement('div');root.id='intro';
  root.style.cssText='position:fixed;inset:0;z-index:200;background:#000;overflow:hidden;font-family:inherit;cursor:pointer;opacity:0;transition:opacity .8s';
  root.innerHTML=`<style>
  #intro .st{position:absolute;inset:0;overflow:hidden;filter:brightness(1.22) contrast(1.04) saturate(1.12)}
  #intro .sh{position:absolute;inset:-4%;width:108%;height:108%;object-fit:cover;background-size:cover;background-position:center;opacity:0;will-change:transform,opacity;background-color:#000}
  #intro .bar{position:absolute;left:0;right:0;height:10vh;background:#000;z-index:5;transition:height 1.8s cubic-bezier(.2,.8,.2,1)}
  #intro .vg{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 62%,#0007 100%);z-index:4;pointer-events:none}
  #intro canvas.fx{position:absolute;inset:0;z-index:3;mix-blend-mode:screen;pointer-events:none;opacity:.7}
  #intro canvas.gr{position:absolute;inset:0;width:100%;height:100%;z-index:6;mix-blend-mode:overlay;opacity:.14;pointer-events:none}
  #intro .sbg{position:absolute;left:0;right:0;bottom:0;height:32vh;background:linear-gradient(0deg,#000c 0,#0006 55%,#0000 100%);z-index:5;pointer-events:none}
  #intro .sub{position:absolute;left:50%;bottom:calc(10vh + 3vh);transform:translateX(-50%);width:max-content;max-width:min(880px,92vw);text-align:center;z-index:7;padding:.55em 1.1em .6em;background:#05060dd9;border:3px solid #000;outline:2px solid #ffc928;border-radius:8px;box-shadow:6px 6px 0 #000;font-weight:900;line-height:1.25;opacity:0;transition:opacity .35s ease}
  #intro .sub .pl{display:block;color:#fff;font-size:clamp(16px,2.2vw,28px);letter-spacing:.02em;-webkit-text-stroke:4px #000;paint-order:stroke fill;text-shadow:3px 3px 0 #000}
  #intro .sub .en{display:block;color:#ffc928;font-size:clamp(16px,2.2vw,28px);font-style:italic;letter-spacing:.02em;-webkit-text-stroke:3px #000;paint-order:stroke fill;text-shadow:2px 2px 0 #000}
  #intro .sub.on{opacity:1}
  @keyframes pop{0%{opacity:0;transform:translateY(.35em) scale(1.2);filter:blur(5px)}100%{opacity:1;transform:none;filter:none}}
  @keyframes popk{0%{opacity:0;transform:translateY(.4em) scale(1.45);filter:blur(7px)}60%{opacity:1;filter:blur(0)}100%{opacity:1;transform:none;filter:none}}
  #intro .ch{position:absolute;left:5vw;top:calc(10vh + 3vh);z-index:7;opacity:0;pointer-events:none;color:#fff;text-shadow:2px 2px 0 #000,0 0 18px #000}
  #intro .ch b{display:block;font-size:clamp(11px,1.3vw,15px);letter-spacing:.5em;color:#ffc928}
  #intro .ch i{display:block;font-style:normal;font-weight:900;font-size:clamp(20px,3.2vw,40px);letter-spacing:.14em;margin-top:4px;-webkit-text-stroke:2px #000;paint-order:stroke fill}
  #intro .ttl{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;background:radial-gradient(circle,#0009 0,#0000 62%);opacity:0;transition:opacity 1s}
  #intro .ttl .t{display:flex;font-weight:900;font-size:clamp(48px,12.5vw,170px);line-height:1;letter-spacing:.04em;color:#ffc928;-webkit-text-stroke:clamp(3px,.6vw,8px) #000;paint-order:stroke fill;text-shadow:0 8px 0 #000,0 0 60px #ff9a20aa}
  #intro .ttl .t span{display:inline-block;opacity:0;background:linear-gradient(180deg,#fff6c0,#ffc928 45%,#ff8a1a);-webkit-background-clip:text;background-clip:text}
  #intro .ttl .s{font-weight:900;font-size:clamp(14px,2.6vw,34px);color:#e6dcff;letter-spacing:.4em;margin-top:10px;text-shadow:2px 2px 0 #000,0 0 18px #000;opacity:0}
  #intro .skip{position:absolute;right:22px;top:calc(10vh + 14px);z-index:9;color:#fffb;font-size:13px;letter-spacing:.2em;border:1px solid #fff5;padding:8px 14px;background:#0007;touch-action:manipulation}
  #intro .lg{position:absolute;right:22px;top:calc(10vh + 58px);z-index:9;display:flex;border:1px solid #fff5;background:#0007;touch-action:manipulation}#intro .lg b{padding:8px 13px;font-size:13px;letter-spacing:.18em;color:#fff9;cursor:pointer}#intro .lg b.a{background:#ffc928;color:#000}@media (max-aspect-ratio:1/1){#intro .lg{top:calc(4vh + 52px)}}@media (max-height:520px){#intro .lg{top:calc(6vh + 52px)}}
  #intro .skip:hover{color:#fff;border-color:#fff}
  #intro .fl{position:absolute;inset:0;z-index:10;background:#fff;opacity:0;pointer-events:none}
  @media (max-aspect-ratio:1/1){#intro .bar{height:4vh}#intro .sub{bottom:calc(4vh + 2vh)}#intro .skip{top:calc(4vh + 8px)}#intro .ch{top:calc(4vh + 2vh)}}
  @media (max-height:520px){#intro .bar{height:6vh}#intro .sub{bottom:calc(6vh + 2.5vh);font-size:clamp(16px,3vw,28px)}#intro .skip{top:calc(6vh + 8px)}#intro .ch{top:calc(6vh + 2vh)}}
  </style>
  <div class="st"></div><canvas class="fx"></canvas>
  <canvas class="gr"></canvas><div class="vg"></div><div class="sbg"></div>
  <div class="bar" style="top:0"></div><div class="bar" style="bottom:0"></div>
  <div class="ch"><b></b><i></i></div>
  <div class="sub"></div><div class="ttl"><div class="t"></div><div class="s">ŁAMACZ ŚWIATÓW</div></div>
  <div class="skip">POMIŃ  [ESC]</div><div class="lg"><b data-l="pl">PL</b><b data-l="en">EN</b></div><div class="fl"></div>`;
  document.body.appendChild(root);requestAnimationFrame(()=>root.style.opacity=1);
  let CUR=null,LG='pl';try{LG=localStorage.getItem('mer_lg')==='en'?'en':'pl'}catch(e){}
  const q=s=>root.querySelector(s),sub=q('.sub'),cv=q('canvas.fx'),cx=cv.getContext('2d'),st=q('.st'),ch=q('.ch'),gr=q('canvas.gr'),gx=gr.getContext('2d');
  root.querySelectorAll('.bar').forEach(b=>{b.style.height='28vh';requestAnimationFrame(()=>requestAnimationFrame(()=>b.style.height=''))});
  let alive=true,timers=[],auds=[],zc=1;
  const T=(ms,f)=>{const id=setTimeout(()=>{if(alive)f()},ms);timers.push(id)};
  let VM=.8,VV=.9;try{const o=JSON.parse(localStorage.getItem('mer_save_v1'));if(o&&o.vol){VM=o.vol.m;VV=o.vol.v}}catch(e){}
  const mk=(n,vol)=>{const a=new Audio(BASE+n+'.mp3');a.volume=n==='music'?vol:Math.min(1,vol*VV/.9);auds.push(a);return a};
  const music=mk('music',.0);let mvol=0;
  const narr=SC.map(s=>mk(s.au,1));SC.forEach(s=>{if(s.sfx)s.sfxA=mk(s.sfx,.8)});
  // wszystkie ujęcia budujemy z góry (preload)
  const mkEl=h=>{const el=document.createElement('div');const fy=((FOCY[h[1]]||.5)*100),pos=((FOC[h[1]]||.5)*100)+'% '+fy+'%',u=`url(${BASE}${h[1]}.jpg)`;
    if(innerHeight>innerWidth*1.1){el.innerHTML=`<i style="position:absolute;inset:-8%;background:url(${BASE}t${h[1]}.jpg) ${pos}/cover;filter:brightness(.8) saturate(1.2)"></i><i style="position:absolute;left:0;right:0;top:20%;height:46%;background:${u} ${pos}/cover;box-shadow:0 0 40px 20px #0008"></i>`}
    else{el.style.backgroundImage=u;el.style.backgroundPosition=pos;const bar=innerHeight<=520?6:10;el.style.cssText+=`;inset:auto;left:-2%;width:104%;top:${bar-1}vh;height:${100-2*bar+2}vh`}
    el.className='sh';el.style.transformOrigin='50% '+fy+'%';return el};
  // delikatny pył w świetle (bez efektów "z gry")
  let W=0,H=0,parts=[],gW=0,gH=0;
  const glow=document.createElement('canvas');glow.width=glow.height=32;
  {const g=glow.getContext('2d'),r=g.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,'#fff');r.addColorStop(.3,'#ffd890');r.addColorStop(1,'#0000');g.fillStyle=r;g.fillRect(0,0,32,32)}
  function rs(){W=cv.width=innerWidth;H=cv.height=innerHeight;gW=gr.width=Math.ceil(innerWidth/6);gH=gr.height=Math.ceil(innerHeight/6)}rs();addEventListener('resize',rs);
  const N=Math.min(60,Math.round(innerWidth*innerHeight/22000));
  for(let i=0;i<N;i++)parts.push({x:Math.random(),y:Math.random(),z:.25+Math.random(),r:.8+Math.random()*2.2,s:.02+Math.random()*.05,ph:Math.random()*6});
  let raf=0,last=performance.now(),gf=0;
  function loop(now){if(!alive)return;raf=requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;cx.clearRect(0,0,W,H);
    cx.globalCompositeOperation='lighter';
    for(const p of parts){p.y-=p.s*p.z*dt*2.2;p.x+=Math.sin(now/1700+p.ph)*dt*.01;if(p.y<-.03){p.y=1.03;p.x=Math.random()}
      cx.globalAlpha=(.15+.4*p.z)*(.6+.4*Math.sin(now/500+p.ph*3));const sz=p.r*p.z*6;cx.drawImage(glow,p.x*W-sz/2,p.y*H-sz/2,sz,sz)}
    cx.globalCompositeOperation='source-over';
    if((gf++)%3===0){const im=gx.createImageData(gW,gH),d=im.data;for(let i=0;i<d.length;i+=4){const v=Math.random()*255;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}gx.putImageData(im,0,0)}
    if(mvol<.5&&!root._out){mvol=Math.min(.5,mvol+dt*.12)}music.volume=Math.max(0,Math.min(1,mvol*VM/.8))}
  raf=requestAnimationFrame(loop);
  // ujęcia: wejście crossfadem, ruch kamery, wyjście
  function runShot(h,xfade){const el=h.el=mkEl(h);st.appendChild(el);const [type,,a,b,kb]=h,dur=(b-a)*1000;
    el.style.transition=`opacity ${xfade}ms ease`;el.style.zIndex=++zc;
    if(type==='v'){try{el.currentTime=0;el.play().catch(()=>{})}catch(e){}
      el.animate([{transform:'scale(1.02)'},{transform:'scale(1.09)'}],{duration:dur+xfade,fill:'forwards',easing:'ease-out'})}
    else{let [z0,z1,px,py]=kb;if(innerHeight>innerWidth){px*=.3;py*=.5;z0=1+(z0-1)*.5;z1=1+(z1-1)*.6}
      el.animate([{transform:`scale(${z0})`},{transform:`scale(${z1}) translate(${px}%,${py}%)`}],{duration:dur+xfade+400,fill:'forwards',easing:'cubic-bezier(.25,0,.55,1)'})}
    void el.offsetWidth;requestAnimationFrame(()=>el.style.opacity=1);
    T(dur+xfade+200,()=>{el.style.opacity=0;setTimeout(()=>el.remove(),xfade+300)})}
  function flash(a,ms){const f=q('.fl');f.animate([{opacity:0},{opacity:a,offset:.12},{opacity:0}],{duration:ms,easing:'ease-out'})}
  function show(i){const s=SC[i];
    s.shots.forEach((h,k)=>{const xf=h[0]==='v'?260:(k===0?1200:900);T(h[2]*1000,()=>runShot(h,xf))});
    {const sp=t=>t.match(/[^.!?]+[.!?]+/g)||[t],rp=sp(s.tx).map(x=>x.trim()),re=sp(s.en||'').map(x=>x.trim()),ok=re.length===rp.length;
     const ls=[],le=[];rp.forEach((t,k)=>{if(ls.length&&(t.length<28||ls[ls.length-1].length<28)){ls[ls.length-1]+=' '+t;le[le.length-1]+=' '+(ok?re[k]:'')}else{ls.push(t);le.push(ok?re[k]:'')}});
     if(!ok){ls.length=0;le.length=0;ls.push(s.tx);le.push(s.en||'')}
     const tot=ls.reduce((a,l)=>a+l.length,0);let at=350;const span=s.d*1000*.96;
     ls.forEach((l,k)=>{const dur=span*l.length/tot;T(at,()=>{CUR=[l,le[k]];paintSub();sub.classList.remove('on');void sub.offsetWidth;sub.classList.add('on')});
       if(k<ls.length-1||!s.title)T(at+dur-320,()=>sub.classList.remove('on'));at+=dur})}
    T(250,()=>{try{narr[i].play().catch(()=>{})}catch(e){}});
    if(s.sfxA)T(100,()=>{try{s.sfxA.play().catch(()=>{})}catch(e){}});
    if(s.flash)T(s.flash-120,()=>flash(.9,1100));
    if(s.title){T((s.d+.3)*1000,()=>{sub.classList.remove('on');titleReveal()})}}
  function titleReveal(){const t=q('.ttl'),tt=q('.ttl .t'),ss=q('.ttl .s');t.style.opacity=1;tt.innerHTML='MERIDIAN'.split('').map(c=>`<span>${c}</span>`).join('');
    [...tt.children].forEach((sp,k)=>sp.animate([{opacity:0,transform:'scale(1.8) translateY(30px)',filter:'blur(12px)'},{opacity:1,transform:'none',filter:'blur(0)'}],{duration:1100,delay:k*120,fill:'forwards',easing:'cubic-bezier(.2,.9,.2,1)'}));
    T(200,()=>flash(.5,1200));
    ss.animate([{opacity:0,letterSpacing:'1em'},{opacity:1,letterSpacing:'.4em'}],{duration:1800,delay:1300,fill:'forwards',easing:'ease-out'})}
  const need=[...new Set(SC.flatMap(s=>s.shots.filter(h=>h[0]==='i').map(h=>h[1])))];
  const pre=Promise.race([Promise.all(need.map(n=>{const im=new Image();im.src=BASE+n+'.jpg';return (im.decode?im.decode():Promise.resolve()).catch(()=>{})})),new Promise(r=>setTimeout(r,9000))]);
  function start(){
  // oś czasu
  let at=LEAD*1000;SC.forEach((s,i)=>{T(at,()=>show(i));at+=(s.d+GAP)*1000});
  const total=at+4200;
  T(LEAD*1000-400,()=>{try{music.play().catch(()=>{})}catch(e){}});
  T(total-4200,()=>{root._out=true;const iv=setInterval(()=>{mvol=Math.max(0,mvol-.03);if(mvol<=0)clearInterval(iv)},120)});
  T(total,finish);
  }
  pre.then(()=>{if(alive)start()});
  function finish(){if(!alive)return;alive=false;cancelAnimationFrame(raf);timers.forEach(clearTimeout);root.style.opacity=0;
    let v=music.volume;const iv=setInterval(()=>{v=Math.max(0,v-.08);music.volume=v;auds.forEach(a=>{if(a!==music)a.volume=Math.max(0,a.volume-.1)});if(v<=0){clearInterval(iv);auds.forEach(a=>{try{a.pause()}catch(e){}})}},60);
    removeEventListener('keydown',key,true);removeEventListener('resize',rs);setTimeout(()=>{root.remove();try{done&&done()}catch(e){console.error(e)}},850)}
  function key(e){if(e.code==='Escape'||e.code==='Space'||e.code==='Enter'){e.stopImmediatePropagation();e.preventDefault();finish()}}
  addEventListener('keydown',key,true);
  function paintSub(){if(!CUR)return;const L=LG==='en'?1:0;sub.innerHTML='<span class="'+(L?'en':'pl')+'"></span>';sub.firstChild.textContent=CUR[L]||CUR[0]}
  function setLg(l){LG=l;try{localStorage.setItem('mer_lg',l)}catch(e){}root.querySelectorAll('.lg b').forEach(b=>b.classList.toggle('a',b.dataset.l===l));paintSub()}
  root.querySelectorAll('.lg b').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();setLg(b.dataset.l)}));
  addEventListener('keydown',e=>{if(e.code==='KeyL'&&root.isConnected)setLg(LG==='en'?'pl':'en')});
  setLg(LG);
  q('.skip').addEventListener('click',e=>{e.stopPropagation();finish()});
  return {skip:finish};
}
