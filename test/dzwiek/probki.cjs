'use strict';
/* Próbki z motion/body-synth.js przez OfflineAudioContext (ten sam tor co w grze: źródło, filtr, wzmocnienie): widmo, obwiednia, różnice między
   materiałami większe niż między wariantami jednego materiału, brak przesterowania i trzasków. Test mierzy, nie ocenia brzmienia.
   node test/dzwiek/probki.cjs http://127.0.0.1:4173/ [katalog na WAV do odsłuchu] */
const fs=require('node:fs'),path=require('node:path');const {open}=require('../kinetic/lib.cjs');
const SR=48000,out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
function wav(f,a){const b=Buffer.alloc(44+a.length*2);b.write('RIFF',0);b.writeUInt32LE(36+a.length*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(SR,24);b.writeUInt32LE(SR*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(a.length*2,40);
 for(let i=0;i<a.length;i++)b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,a[i]))*32767),44+i*2);fs.writeFileSync(f,b)}
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
 for(let L=2;L<=n;L<<=1){const a=-2*Math.PI/L;for(let i=0;i<n;i+=L)for(let k=0;k<L/2;k++){const c=Math.cos(a*k),s=Math.sin(a*k),p=i+k,q=p+L/2,x=re[q]*c-im[q]*s,y=re[q]*s+im[q]*c;re[q]=re[p]-x;im[q]=im[p]-y;re[p]+=x;im[p]+=y}}}
const EDGE=[40,125,250,500,1000,2000,4000,8000,16000];
function measure(a){
 let peak=0,e=0;for(const v of a){peak=Math.max(peak,Math.abs(v));e+=v*v}
 // obwiednia: energia w oknach 5 ms; zanik = czas od szczytu do -20 dB
 const w=SR*.005|0,env=[];for(let i=0;i+w<=a.length;i+=w){let s=0;for(let k=0;k<w;k++)s+=a[i+k]**2;env.push(s/w)}
 const m=env.indexOf(Math.max(...env));let d=env.length-1;while(d>m&&env[d]<env[m]*.01)d--;
 let cum=0,t90=0;for(let i=0;i<a.length;i++){cum+=a[i]**2;if(cum>=.9*e){t90=i/SR;break}}
 const N=65536,re=new Float64Array(N),im=new Float64Array(N);re.set(a.subarray(0,Math.min(N,a.length)));fft(re,im);
 const band=EDGE.slice(1).map(()=>0);let c=0,s=0;for(let k=1;k<N/2;k++){const f=k*SR/N,p=re[k]**2+im[k]**2;c+=f*p;s+=p;for(let b=0;b<band.length;b++)if(f>=EDGE[b]&&f<EDGE[b+1])band[b]+=p}
 return {peak:+peak.toFixed(3),rms:+Math.sqrt(e/a.length).toFixed(4),srodek:Math.round(c/s),atak:+(m*.005*1000).toFixed(0),zanik:+((d-m)*5).toFixed(0),t90:+(t90*1000).toFixed(0),pasma:band.map(b=>+(10*Math.log10(b/s+1e-5)).toFixed(1))}}
/* odległość: średnia różnica pasm [dB] + 6 dB za każde podwojenie czasu energii */
const dist=(a,b)=>a.pasma.reduce((s,x,i)=>s+Math.abs(x-b.pasma[i]),0)/a.pasma.length+6*Math.abs(Math.log2((a.t90+5)/(b.t90+5)));
(async()=>{const dir=process.argv[3];if(dir)fs.mkdirSync(dir,{recursive:true});const s=await open(process.argv[2]),{p}=s;
 try{
  const list=await p.evaluate(async()=>{const m=await import('./motion/body-synth.js');return m.NAMES.flatMap(n=>Array.from({length:m.variantsOf(n)},(_,v)=>[n,v]))});
  const render=ev=>p.evaluate(async([ev,SR])=>{const m=await import('./motion/body-synth.js'),D=ev.map(([t,n,v,g=1,r=1,cut=17000])=>({t,d:m.render(n,v,SR),g,r,cut})),len=Math.max(...D.map(x=>x.t+x.d.length/SR/x.r)),c=new OfflineAudioContext(1,Math.ceil((len+.02)*SR),SR);
   for(const x of D){const b=c.createBuffer(1,x.d.length,SR);b.copyToChannel(x.d,0);const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;s.playbackRate.value=x.r;f.type='lowpass';f.frequency.value=x.cut;g.gain.value=x.g;s.connect(f).connect(g).connect(c.destination);s.start(x.t)}
   const a=(await c.startRendering()).getChannelData(0),u=new Uint8Array(a.buffer);let t='';for(let i=0;i<u.length;i+=32768)t+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(t)},[ev,SR]).then(b=>{const q=Buffer.from(b,'base64');return new Float32Array(q.buffer.slice(q.byteOffset,q.byteOffset+q.length))});
  const M={},A={};for(const [n,v] of list){const a=await render([[0,n,v]]);(M[n]??=[]).push(measure(a));(A[n]??=[]).push(a);if(dir)wav(path.join(dir,n.replace(':','-')+(M[n].length>1||list.some(x=>x[0]===n&&x[1]===1)?'-'+(v+1):'')+'.wav'),a)}
  for(const n in M)console.log('     '+n.padEnd(13)+JSON.stringify(M[n][0]));
  const all=Object.values(M).flat();ok('każda próbka ma sygnał, nie przesterowuje, kończy się ciszą',all.every(x=>x.rms>.002&&x.peak<=.96)&&all.length===list.length,{n:all.length,szczyt:Math.max(...all.map(x=>x.peak))});
  for(const fam of ['step','hit']){const K=Object.keys(M).filter(n=>n.startsWith(fam));let min=1e9,who='';for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++){let d=1e9;for(const a of M[K[i]])for(const b of M[K[j]])d=Math.min(d,dist(a,b));if(d<min){min=d;who=K[i]+' / '+K[j]}}
   let inn=0,wi='';for(const n of K)for(const a of M[n])for(const b of M[n]){const d=dist(a,b);if(d>inn){inn=d;wi=n}}
   ok(`${fam}: najbliższe dwa materiały różnią się bardziej niż najdalsze warianty jednego materiału`,min>inn*1.1&&min>3,{najblizsze:who,dB:+min.toFixed(1),warianty:wi,wariantydB:+inn.toFixed(1)});
   // podobieństwo przebiegów: korelacja pierwszych 60 ms (1 = ta sama próbka)
   let cr=0,cw='';for(const n of K)for(let i=0;i<A[n].length;i++)for(let j=0;j<i;j++){let x=0,y=0,z=0;for(let k=0;k<SR*.06;k++){const u=A[n][i][k],v=A[n][j][k];x+=u*v;y+=u*u;z+=v*v}const c=x/Math.sqrt(y*z);if(c>cr){cr=c;cw=n}}
   ok(`${fam}: warianty to różne przebiegi (korelacja < .9)`,cr<.9,{max:+cr.toFixed(2),gdzie:cw})}
  const c=n=>M[n].reduce((s,x)=>s+x.srodek,0)/M[n].length,z=n=>M[n].reduce((s,x)=>s+x.t90,0)/M[n].length;
  ok('kierunek różnic: gleba niżej niż kamień, lód najwyżej z twardych, metal dzwoni dłużej niż kamień, woda dłużej niż gleba',c('step:soil')<c('step:stone')&&c('step:ice')>c('step:stone')&&z('step:metal')>z('step:stone')*2&&z('step:water')>z('step:soil'),{srodek:['soil','stone','ice'].map(n=>Math.round(c('step:'+n))),t90:['stone','metal','soil','water'].map(n=>Math.round(z('step:'+n)))});
  ok('trafienia: ciało nisko i krótko, metal wysoko i długo',c('hit:flesh')<c('hit:metal')/3&&z('hit:metal')>z('hit:flesh')*1.5,{srodek:['flesh','rock','armor','shield','metal'].map(n=>[n,Math.round(c('hit:'+n)),Math.round(z('hit:'+n))])});
  if(dir){ // sekwencje do odsłuchu: osiem kroków biegu na każdym materiale, trafienia i tarcza po kolei
   const seq=(n,fam,dt)=>Array.from({length:8},(_,i)=>[i*dt,fam+n,(i*3+(i>3?1:0))%4,.9*(1-.12*(i%3)),1+.03*((i*5)%4-1.5)]);
   for(const n of ['stone','sand','soil','foliage','metal','ice','water','wood'])wav(path.join(dir,'SEKWENCJA-bieg-'+n+'.wav'),await render(seq(n,'step:',.32)));
   wav(path.join(dir,'SEKWENCJA-trafienia-cialo-metal-tarcza-skala-pancerz.wav'),await render(['flesh','metal','shield','rock','armor'].flatMap((n,i)=>[[i*2.4,'hit:'+n,0],[i*2.4+1,'hit:'+n,1]])));
   wav(path.join(dir,'SEKWENCJA-miecz-tarcza-parada-unik-skok-start.wav'),await render(['summon','dismiss','raise','block','perfect','parry','dodge','jump','thud','takeoff','boost','splash'].map((n,i)=>[i*1.6,n,0])));console.log('WAV: '+dir)}
  ok('0 błędów strony',!s.errors.length,s.errors.slice(0,3));
 }finally{await s.close()}
 const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS '+out.length);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
