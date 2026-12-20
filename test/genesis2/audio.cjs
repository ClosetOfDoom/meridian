const {chromium}=require('playwright');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
try {
const p=await browser.newPage();
if(process.env.MERIDIAN_THREE)await p.route('**/three/build/three.module.js',r=>r.fulfill({path:require('path').join(process.env.MERIDIAN_THREE,'build/three.module.js'),headers:{'content-type':'application/javascript'}}));
await p.goto(process.argv[2]+'motion/soundscape.js');
const samples=await p.evaluate(async()=>{
 const {soundscape}=await import('/motion/soundscape.js');
 const T=await import('/three/build/three.module.js');
 const c=new OfflineAudioContext(2,24000*10,24000),m=c.createGain(),nb=c.createBuffer(1,48000,24000);
 let seed=122;const n=nb.getChannelData(0);for(let i=0;i<n.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;n[i]=seed/2147483648-1}
 m.connect(c.destination);
 const a={ctx:c,m,nb,on:true},s=soundscape({AU:a,S:{},right:new T.Vector3(1,0,0)},{eco:1});
 const advance=t=>{a.on=t<9;s.update(t,t<4?1:0,new T.Vector3((t-3)*6,0,0),{cross:()=>[0,5]},t>=6,0,new T.Matrix4())};
 advance(0);
 const jobs=[];
 for(let i=1;i<100;i++)jobs.push(c.suspend(i/10).then(()=>{advance(i/10);return c.resume()}));
 const out=await c.startRendering();await Promise.all(jobs);s.dispose();
 const data=new Int16Array(out.length*2);
 for(let j=0;j<2;j++){const v=out.getChannelData(j);for(let i=0;i<v.length;i++){
 if(!Number.isFinite(v[i])||Math.abs(v[i])>=1)throw Error('audio clip');data[i*2+j]=v[i]*32767
 }}
 return Array.from(data)
});
const rms=(t,j)=>Math.sqrt(samples.slice(48000*t,48000*(t+.5)).filter((v,i)=>i%2===j).reduce((s,x)=>s+x*x,0)/12000);
console.log([1,4,6,9.5].map(t=>[rms(t,0),rms(t,1)]));
if(!(rms(1,1)>rms(1,0)&&rms(4,0)>rms(4,1)&&rms(6,1)>0&&rms(9.5,0)<5))throw Error('pan/mute');
console.log('PASS')
}finally{await browser.close()}})()
