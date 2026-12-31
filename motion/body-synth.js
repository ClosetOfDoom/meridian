// Próbki ciała i broni liczone w kodzie: czysty DSP bez WebAudio i bez plików (działa też w node: test/dzwiek/probki.cjs).
// render(nazwa, wariant, sr) -> Float32Array, zawsze ten sam wynik dla tych samych argumentów. Budowa: krótkie ziarna szumu
// (grain), zestrojone rezonanse uderzonej bryły (modes) i przesuwane tony (sweep). Głośność wyrównana w render().
export const STEP=['stone','sand','soil','foliage','metal','ice','water','wood','snow'];
export const HIT=['flesh','metal','shield','rock','armor','hull','wood','ice'];
const MISC=['thud','splash','flap','clink','dodge','jump','takeoff','boost','summon','dismiss','raise','block','perfect','parry','trzask','upadek','glaz','krysztal','miekko','bas','plazma','poglos'];
/* liczba wariantów: kroki i trafienia powtarzają się najczęściej */
const VARIANTS={bas:2,plazma:3,poglos:2,flap:3,clink:4,trzask:3,upadek:3,glaz:3,krysztal:3};
export const NAMES=[...STEP.map(n=>'step:'+n),...HIT.map(n=>'hit:'+n),...MISC];
export const variantsOf=n=>n.startsWith('step:')?4:n.startsWith('hit:')?3:VARIANTS[n]||1;
const TAU=Math.PI*2;
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
function kit(sec,sr,R){
 const out=new Float32Array(Math.ceil(sec*sr));
 /* ziarno szumu: pasmo f (typ lp/hp/bp, dobroć q, f1 = koniec przesunięcia), narastanie att, zanik dec (stała czasu) */
 function grain(t0,amp,type,f,q,att,dec,f1=f){
  const n0=Math.max(0,Math.round(t0*sr)),len=Math.min(out.length-n0,Math.ceil((att+dec*7)*sr));let x1=0,x2=0,y1=0,y2=0,b0=0,b1=0,b2=0,a1=0,a2=0;
  for(let i=0;i<len;i++){
   if(i%32===0){const u=Math.min(1,i/sr/(att+dec*3)),fc=Math.min(sr*.45,f*Math.pow(f1/f,u)),w=TAU*fc/sr,al=Math.sin(w)/(2*q),c=Math.cos(w),a0=1+al;
    if(type==='lp'){b0=(1-c)/2;b1=1-c;b2=b0}else if(type==='hp'){b0=(1+c)/2;b1=-1-c;b2=b0}else{b0=al;b1=0;b2=-al}
    b0/=a0;b1/=a0;b2/=a0;a1=-2*c/a0;a2=(1-al)/a0}
   const x=R()*2-1,y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;const t=i/sr;
   out[n0+i]+=y*amp*(t<att?t/att:Math.exp(-(t-att)/dec))}}
 /* rezonanse: [częstotliwość, amplituda, zanik]; det = rozstrojenie całej bryły, każdy składnik jeszcze lekko osobno */
 function modes(t0,list,det=1,att=.0008){
  const n0=Math.round(t0*sr);
  for(const [f0,a,d] of list){const f=f0*det*(1+(R()-.5)*.02),w=TAU*f/sr,ph=R()*TAU,len=Math.min(out.length-n0,Math.ceil(d*8*sr));if(f>sr*.45)continue;
   for(let i=0;i<len;i++){const t=i/sr;out[n0+i]+=Math.sin(w*i+ph)*a*Math.min(1,t/att)*Math.exp(-t/d)}}}
 /* ton z f0 na f1 w czasie dur; obwiednia: narastanie att, zanik dec od końca narastania */
 function sweep(t0,f0,f1,dur,amp,att,dec,harm=0){
  const n0=Math.round(t0*sr),len=Math.min(out.length-n0,Math.ceil((att+dec*7)*sr));let ph=0;
  for(let i=0;i<len;i++){const t=i/sr,f=f0*Math.pow(f1/f0,Math.min(1,t/dur));ph+=TAU*f/sr;
   out[n0+i]+=(Math.sin(ph)+harm*Math.sin(2*ph)+harm*.5*Math.sin(3*ph))*amp*(t<att?t/att:Math.exp(-(t-att)/dec))}}
 /* rozsypane drobne ziarna: n sztuk w oknie, gęściej na początku */
 function crumbs(t0,win,n,amp,type,lo,hi,q,dec){for(let i=0;i<n;i++){const u=R();grain(t0+win*u*u,amp*(.35+.65*R())*(1-.6*u),type,lo+(hi-lo)*R(),q,.0006,dec*(.6+.8*R()))}}
 return {out,grain,modes,sweep,crumbs,R}}
/* ——— przepisy: [czas, funkcja(k, d)], d = rozstrojenie wariantu ±7% ——— */
const RECIPE={
 // krok: pięta w chwili 0, palce ~40-60 ms później (kontakt pochodzi z pięty lub całej podeszwy)
 'step:stone':[.24,(k,d)=>{k.grain(0,1.1,'hp',2600*d,.7,.0004,.0045);k.modes(0,[[196,.55,.020],[342,.42,.016],[610,.22,.010]],d);k.grain(.004,.32,'bp',1700*d,1.2,.002,.022);k.grain(.047+.012*k.R(),.4,'bp',2300*d,1,.001,.010);k.crumbs(.02,.09,5,.22,'hp',3500,6500,.8,.003)}],
 'step:sand':[.30,(k,d)=>{k.sweep(0,82*d,56,.05,.30,.006,.030);k.grain(0,.9,'bp',1500*d,.55,.016,.052,820);k.grain(.045,.5,'bp',2400*d,.6,.020,.040,1300);k.crumbs(.01,.17,22,.28,'bp',2200,5200,1.6,.004)}],
 'step:soil':[.26,(k,d)=>{k.sweep(0,118*d,64,.05,.34,.003,.026);k.grain(0,1.5,'bp',430*d,.7,.004,.030,260);k.grain(.004,.55,'bp',980*d,.8,.005,.022);k.grain(.05,.8,'bp',560*d,.7,.006,.024);k.crumbs(.012,.10,9,.34,'bp',900,2300,1.4,.006)}],
 'step:foliage':[.34,(k,d)=>{k.sweep(0,92*d,56,.05,.34,.004,.030);k.grain(0,.30,'lp',620*d,.8,.005,.030);k.crumbs(0,.20,26,.62,'hp',2600*d,6800,.9,.0055);k.grain(.02,.42,'bp',4200*d,.7,.030,.050,2600)}],
 // śnieg: miękkie zapadnięcie, potem gęste skrzypienie ubijanych ziaren, które opada w dół
 'step:snow':[.36,(k,d)=>{k.sweep(0,70*d,46,.09,.34,.014,.050);k.grain(0,.8,'bp',390*d,.9,.026,.070,240);k.crumbs(.014,.20,60,.5,'bp',560*d,1050,5,.0075);k.grain(.05,.34,'bp',820*d,3.2,.030,.060,560)}],
 'step:metal':[.62,(k,d)=>{k.grain(0,.8,'hp',3200*d,.7,.0003,.003);k.modes(0,[[152,.42,.050],[417,.5,.110],[1093,.36,.150],[1764,.24,.120],[2681,.16,.085],[4120,.09,.050]],d);k.modes(.05,[[523,.18,.07],[1390,.14,.08]],d)}],
 'step:ice':[.28,(k,d)=>{k.sweep(0,170*d,96,.04,.22,.002,.016);k.grain(0,.8,'hp',4600*d,.7,.0004,.007);k.crumbs(.004,.10,30,.42,'hp',4400*d,8200,1.1,.0024);k.modes(.001,[[1930,.24,.022],[3140,.24,.018],[5230,.18,.012]],d);k.crumbs(.05,.10,18,.20,'bp',3000,6200,3,.0035)}],
 'step:water':[.55,(k,d)=>{k.sweep(0,150*d,70,.06,.32,.004,.040);k.grain(0,1.0,'bp',1150*d,.55,.010,.075,620);k.grain(.03,.45,'bp',2600*d,.7,.022,.060,1500);
  for(let i=0;i<7;i++){const f=(420+620*k.R())*d;k.sweep(.05+.28*k.R(),f,f*1.7,.03,.15*(.4+k.R()),.004,.013)}}],
 'step:wood':[.30,(k,d)=>{k.grain(0,.6,'bp',1900*d,.8,.0006,.005);k.modes(0,[[118,.55,.040],[214,.62,.046],[486,.40,.030],[835,.20,.018]],d);k.modes(.05,[[242,.24,.03],[560,.14,.02]],d)}],
 // trafienia
 'hit:flesh':[.42,(k,d)=>{k.sweep(0,152*d,58,.08,.55,.002,.048);k.grain(0,1.5,'bp',420*d,.6,.0015,.038,240);k.grain(.004,.75,'bp',1250*d,1.1,.004,.028,620);k.crumbs(.03,.14,12,.30,'bp',800,2200,2,.008)}],
 'hit:metal':[1.25,(k,d)=>{k.grain(0,1.1,'hp',4200*d,.7,.0003,.006);k.modes(0,[[318,.30,.10],[623,.34,.26],[1184,.42,.36],[1871,.36,.30],[2742,.28,.22],[3625,.20,.15],[5210,.12,.08]],d);k.sweep(0,170,70,.06,.42,.001,.040)}],
 'hit:shield':[1.05,(k,d)=>{k.grain(0,.55,'bp',900*d,.7,.004,.110,3400);k.sweep(0,620*d,310*d,.22,.42,.003,.200,.3);k.sweep(.004,933*d,466*d,.30,.28,.004,.240,.15);k.modes(.01,[[466,.18,.30],[698,.15,.26],[1397,.09,.2]],d,.02)}],
 'hit:rock':[.75,(k,d)=>{k.sweep(0,104*d,46,.10,.42,.001,.070);k.grain(0,1.6,'lp',1900*d,.7,.0008,.055,500);k.modes(0,[[268,.32,.030],[447,.28,.022],[790,.2,.014]],d);k.crumbs(.03,.42,26,.42,'bp',1100,4200,1.5,.009)}],
 'hit:armor':[.50,(k,d)=>{k.grain(0,.9,'bp',2600*d,.8,.0004,.006);k.modes(0,[[236,.62,.075],[412,.5,.085],[688,.38,.070],[1127,.24,.048],[1890,.12,.030]],d);k.sweep(0,120*d,52,.08,.62,.001,.055)}],
 'hit:hull':[1.1,(k,d)=>{k.grain(0,1.2,'hp',3600*d,.7,.0003,.007);k.modes(0,[[212,.42,.16],[391,.40,.22],[742,.30,.18],[1290,.20,.12],[2310,.10,.07]],d);k.sweep(0,138*d,58,.07,.5,.001,.05);k.grain(.02,.42,'bp',3100*d,.8,.03,.20,1500);k.crumbs(.05,.35,14,.18,'bp',2400,6800,3,.006)}],
 'hit:wood':[.55,(k,d)=>{k.grain(0,1.1,'bp',1500*d,.8,.0005,.010);k.modes(0,[[146,.62,.055],[263,.55,.050],[518,.34,.032],[911,.2,.018]],d);k.sweep(0,130*d,64,.05,.4,.001,.035);k.crumbs(.012,.20,16,.46,'bp',1300,4600,1.8,.005)}],
 'hit:ice':[.95,(k,d)=>{k.grain(0,1.1,'hp',5200*d,.7,.0003,.006);k.modes(0,[[1210,.26,.05],[2140,.3,.07],[3320,.26,.06],[4870,.18,.04]],d);k.sweep(0,190*d,88,.05,.32,.001,.03);k.crumbs(.015,.5,34,.34,'hp',4200,8600,1.2,.004)}],
 // łamanie świata (motion/breakage.js): pęknięcie pnia, upadek drzewa, rozpad skały, kryształu i grzyba
 trzask:[1.5,(k,d)=>{k.grain(0,1.3,'bp',1300*d,.7,.0004,.016);k.modes(0,[[118,.6,.08],[231,.5,.07],[474,.3,.04]],d);k.sweep(0,96*d,40,.12,.5,.002,.09);k.crumbs(.03,.9,46,.62,'bp',700,3600,2.2,.008);for(let i=0;i<5;i++){const t=.12+.8*k.R();k.grain(t,.55,'bp',(900+900*k.R())*d,1.4,.0005,.02);k.modes(t,[[(190+160*k.R()),.22,.05]],d)}k.sweep(.1,210*d,120,.9,.10,.2,.25,.5)}],
 upadek:[2.6,(k,d)=>{k.sweep(0,74*d,30,.22,.95,.004,.20);k.grain(0,1.3,'lp',420*d,.7,.004,.16,130);k.grain(.01,.8,'bp',2300*d,.5,.02,.34,900);k.crumbs(.02,1.1,60,.34,'bp',1200,5600,1.3,.010);k.modes(.01,[[92,.4,.14],[171,.3,.10]],d);k.sweep(.24,58*d,34,.12,.34,.006,.12);k.grain(.26,.4,'bp',1700*d,.5,.05,.5,700)}],
 glaz:[1.9,(k,d)=>{k.sweep(0,88*d,34,.16,.8,.002,.12);k.grain(0,1.7,'lp',1500*d,.7,.0008,.10,300);k.modes(0,[[204,.36,.05],[371,.3,.04]],d);k.crumbs(.04,1.2,58,.6,'bp',420,2600,1.5,.014);for(let i=0;i<5;i++)k.sweep(.15+.9*k.R(),(120+60*k.R())*d,60,.05,.26,.002,.04)}],
 krysztal:[2.0,(k,d)=>{k.grain(0,1.2,'hp',5600*d,.7,.0003,.010);k.modes(0,[[1318,.26,.4],[1975,.26,.46],[2960,.2,.36],[4186,.14,.25]],d,.001);k.crumbs(.02,1.0,52,.4,'hp',3800,9000,1.4,.006);for(let i=0;i<7;i++)k.modes(.05+.9*k.R(),[[(1500+2800*k.R()),.12,.12]],d);k.sweep(0,140*d,60,.08,.34,.001,.06)}],
 miekko:[.9,(k,d)=>{k.sweep(0,96*d,40,.14,.7,.004,.11);k.grain(0,1.1,'bp',520*d,.6,.006,.08,240);k.crumbs(.03,.4,20,.26,'bp',600,1800,1.2,.014)}],
 // warstwy mocy ciosu (F.impacts): niskie uderzenie, wyładowanie plazmy z ostrza, wybrzmienie otoczenia
 bas:[.62,(k,d)=>{k.sweep(0,118*d,36,.13,1.0,.0015,.105);k.sweep(0,61*d,31,.2,.5,.003,.13);k.grain(0,1.0,'lp',340*d,.7,.001,.030,120);k.grain(0,.22,'bp',1400*d,.8,.0004,.006)}],
 plazma:[.55,(k,d)=>{k.grain(0,.9,'bp',3300*d,1.1,.0008,.045,900);k.grain(.006,.45,'hp',5200*d,.7,.004,.060,2600);k.sweep(0,1240*d,210,.13,.30,.001,.060,.35);k.crumbs(.015,.34,34,.34,'hp',3600,8200,1.6,.0035)}],
 poglos:[1.5,(k,d)=>{k.grain(.035,.8,'lp',620*d,.6,.06,.24,180);k.grain(.09,.34,'bp',1300*d,.5,.09,.26,500);k.sweep(.03,74*d,40,.4,.34,.04,.26)}],
 // ciało i przejścia
 thud:[.5,(k,d)=>{k.sweep(0,112*d,44,.10,.60,.002,.070);k.grain(0,1.2,'bp',260*d,.6,.002,.050,140);k.grain(0,.35,'bp',800*d,.7,.003,.030)}],
 splash:[1.1,(k,d)=>{k.sweep(0,140*d,48,.12,.5,.004,.09);k.grain(0,1.1,'bp',900*d,.5,.012,.17,480);k.grain(.05,.55,'bp',2600*d,.6,.05,.17,1300);for(let i=0;i<14;i++){const f=350+700*k.R();k.sweep(.1+.6*k.R(),f,f*1.6,.04,.1*(.4+k.R()),.004,.016)}}],
 flap:[.26,(k,d)=>{k.grain(0,.8,'bp',520*d,.7,.018,.034,300);k.grain(.012,.4,'bp',1500*d,.7,.014,.022,900)}],
 clink:[.22,(k,d)=>{k.grain(0,.3,'hp',5200*d,.7,.0003,.002);k.modes(0,[[1720,.24,.020],[2370,.34,.034],[3790,.26,.026],[5310,.15,.018]],d);k.modes(.022+.02*k.R(),[[2680,.16,.02],[4420,.1,.014]],d)}],
 dodge:[.5,(k,d)=>{k.grain(0,1,'bp',420*d,.8,.055,.085,2600);k.grain(.05,.5,'bp',1900*d,.8,.05,.07,600);k.sweep(0,190,420,.16,.16,.04,.06)}],
 jump:[.4,(k,d)=>{k.grain(0,.9,'bp',420*d,.7,.022,.060,1300);k.sweep(0,96*d,170,.12,.12,.012,.05)}],
 takeoff:[1.5,(k,d)=>{k.sweep(0,84*d,42,.3,.34,.006,.16);k.grain(0,1.0,'bp',360*d,.6,.02,.28,1500);k.grain(.08,.6,'bp',800*d,.6,.22,.26,2800);k.sweep(.05,130*d,390,.7,.20,.18,.22,.2)}],
 boost:[1.5,(k,d)=>{k.sweep(0,88*d,44,.25,.55,.003,.14);k.grain(0,.9,'bp',480*d,.6,.030,.30,3400);k.sweep(0,160*d,1100,1.0,.16,.06,.30);k.sweep(.02,241*d,1650,1.0,.08,.08,.28)}],
 summon:[.75,(k,d)=>{k.grain(0,.5,'bp',1600*d,.9,.16,.060,6200);k.sweep(0,430*d,870,.24,.20,.14,.10,.25);k.modes(.17,[[1180,.22,.17],[1765,.2,.15],[2640,.14,.11],[3960,.08,.07]],d,.006)}],
 dismiss:[.55,(k,d)=>{k.grain(0,.45,'bp',4800*d,.9,.03,.090,1100);k.sweep(0,820*d,300,.28,.18,.02,.09,.2)}],
 raise:[.7,(k,d)=>{k.sweep(0,118*d,344,.30,.55,.05,.13,.25);k.grain(0,.6,'bp',600*d,.7,.09,.10,2300);k.modes(.10,[[516,.16,.16],[774,.12,.14]],d,.02)}],
 block:[.7,(k,d)=>{k.grain(0,.8,'bp',2100*d,.8,.0006,.008);k.sweep(0,210*d,72,.16,.8,.002,.085,.2);k.modes(0,[[388,.36,.12],[655,.3,.12],[1043,.2,.09]],d);k.grain(.004,.35,'bp',1300*d,.7,.01,.07,500)}],
 perfect:[1.3,(k,d)=>{k.grain(0,.8,'hp',4200*d,.7,.0004,.006);k.sweep(0,440*d,880,.10,.30,.004,.12);k.modes(0,[[880,.36,.32],[1318,.34,.34],[2217,.24,.28],[3322,.15,.2]],d);k.sweep(0,150,80,.08,.36,.002,.05)}],
 parry:[1.35,(k,d)=>{k.grain(0,1.1,'hp',5200*d,.7,.0003,.007);k.modes(0,[[1452,.36,.34],[2313,.36,.38],[3194,.28,.30],[4731,.2,.2],[6120,.12,.13]],d);k.modes(.028,[[1980,.2,.2],[2870,.18,.18]],d);k.grain(.02,.30,'bp',5600*d,1.4,.03,.05,3200);k.sweep(0,240,90,.05,.34,.001,.03)}]};
/* głośność: najgłośniejsze 30 ms po odjęciu najniższych tonów (bas słychać słabiej); szczyt najwyżej .95 */
const LOUD=n=>n.startsWith('step:')?.085:n==='clink'?.06:n==='flap'?.07:n==='thud'?.11:n==='poglos'?.07:.13;
function loud(o,sr){const w=Math.round(.03*sr),a=1-Math.exp(-TAU*350/sr);let lp=0,s=0,m=0;const q=new Float32Array(w);
 for(let i=0;i<o.length;i++){lp+=(o[i]-lp)*a;const x=o[i]-lp*.6,e=x*x;s+=e-q[i%w];q[i%w]=e;if(s>m)m=s}return Math.sqrt(m/w)}
export function render(name,variant=0,sr=44100){
 const [sec,fn]=RECIPE[name],R=rng(hash(name)+variant*7919),k=kit(sec,sr,R),d=1+(variant?(variant%2?1:-1)*(.025+.02*variant):0);
 fn(k,d);const o=k.out;let m=1e-6;for(const v of o)m=Math.max(m,Math.abs(v));
 // warianty nie skaczą głośnością; koniec wygaszony bez trzasku
 const g=Math.min(.95/m,LOUD(name)/(loud(o,sr)||1)),e=Math.round(.02*sr);
 for(let i=0;i<o.length;i++)o[i]*=g*Math.min(1,(o.length-i)/e);
 return o}
/* ten sam plik jako Worker: wszystkie próbki powstają poza wątkiem gry (na wątku gry 3-30 ms każda) */
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)self.onmessage=e=>{const {sr}=e.data;
 for(const n of NAMES)for(let v=0;v<variantsOf(n);v++){const d=render(n,v,sr);self.postMessage({n,v,d},[d.buffer])}self.postMessage({end:1})};
