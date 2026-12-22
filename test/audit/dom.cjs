'use strict';
// Koszt DOM w zywej petli: liczniki CDP Performance (przeliczenia stylu, layout) na klatke. node dom.cjs URL
// Bohater zawieszony przy NEMEA, zywa petla 15 s: HUD nie moze tworzyc nowych wezlow ani wymuszac layoutu co klatke.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:480,height:270}});p.setDefaultTimeout(1800000);
 const ev=(f,a)=>p.evaluate(f,a);
 await p.addInitScript(()=>{window.__NORAF=true});
 await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await p.waitForFunction(()=>F.props&&F.cosmos.protos._ready);
 const cdp=await p.context().newCDPSession(p);await cdp.send('Performance.enable');
 await ev(()=>{const {H,THREE:T}=G,b=F.planets.find(b=>b.n==='NEMEA');H.pos.copy(b.ctr).add(new T.Vector3(0,0,b.R*1.6));H.spd=0;G.S.hover=true;
  let n=0;window.__fr=()=>n;G.renderer.setAnimationLoop(t=>{n++;__M.frame(t)})});
 await p.waitForTimeout(3000);
 await ev(()=>{window.__mut={};new MutationObserver(ms=>{for(const m of ms){if(m.type==='attributes')continue;const t=m.target.nodeType===3?m.target.parentElement:m.target;const k=(t.id?'#'+t.id:'')+(t.className&&typeof t.className==='string'?'.'+t.className.split(' ')[0]:'')+'<'+t.tagName+'> '+m.type+' in '+(t.parentElement?.id||t.parentElement?.className||t.parentElement?.tagName)+' :: '+(t.textContent||'').slice(0,40);__mut[k]=(__mut[k]||0)+1}}).observe(document.body,{childList:true,characterData:true,subtree:true})});
 const get=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
 const a=await get(),f0=await ev(()=>__fr());await p.waitForTimeout(15000);const b=await get(),f1=await ev(()=>__fr());
 const fr=f1-f0,per=k=>((b[k]-a[k])/fr);
 const out={frames:fr,recalcPerFrame:+per('RecalcStyleCount').toFixed(2),recalcMs:+(per('RecalcStyleDuration')*1000).toFixed(3),layoutPerFrame:+per('LayoutCount').toFixed(2),layoutMs:+(per('LayoutDuration')*1000).toFixed(3),scriptMs:+(per('ScriptDuration')*1000).toFixed(2),nodes:[a.Nodes,b.Nodes],listeners:[a.JSEventListeners,b.JSEventListeners],docs:b.Documents,heapMB:[+(a.JSHeapUsedSize/1e6).toFixed(1),+(b.JSHeapUsedSize/1e6).toFixed(1)]};console.log(JSON.stringify(out));
 const mut=Object.entries(await ev(()=>__mut)).sort((a,b)=>b[1]-a[1]).slice(0,12);console.log(JSON.stringify(mut));
 assert(out.frames>200,'za malo klatek');assert(out.nodes[1]-out.nodes[0]<=out.frames*.05,'wezly DOM rosna: '+out.nodes);
 assert(out.layoutPerFrame<.1,'layout co klatke');assert(mut.every(([k,v])=>v<out.frames*.1),'mutacje DOM co klatke: '+JSON.stringify(mut));
 console.log('HUD DOM PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
