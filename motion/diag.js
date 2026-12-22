// Diagnostyka awarii (lokalnie, bez telemetrii): bufor ostatnich 120 klatek, pierwszy stos bledu,
// utrata/przywrocenie kontekstu WebGL. Dane zapisu gracza nie sa tu kopiowane.
// window.__diag.report() zwraca obiekt do wklejenia w zgloszeniu (DevTools: copy(__diag.report())).
const N=120;
export function diag(G,snap){
 const ring=new Array(N);let head=0,count=0,frames=0;
 const errors=[];let first=null,box=null,lost=0,restored=0;
 function note(){
  if(box)return;
  box=document.createElement('div');
  box.style.cssText='position:fixed;left:8px;bottom:8px;max-width:46vw;z-index:9999;font:12px/1.35 monospace;color:#ffd6d6;background:rgba(60,0,0,.82);padding:6px 8px;border:1px solid #ff6b6b;pointer-events:none;white-space:pre-wrap';
  document.body.appendChild(box)
 }
 function show(){note();const e=errors[errors.length-1];box.textContent='BLAD ('+errors.length+'x, ostatni: '+e.tag+'): '+e.msg+'\nszczegoly: konsola, __diag.report()'}
 function fail(tag,e,ctx){
  const rec={tag,msg:String(e?.message||e),stack:String(e?.stack||''),ctx:ctx||null,frame:frames,at:performance.now(),state:safe()};
  errors.push(rec);if(errors.length>50)errors.splice(1,1);
  if(!first){first=rec;console.error('[diag] pierwszy blad',tag,e,ctx||'')}
  else if(errors.length<=5)console.error('[diag]',tag,e);
  show();return rec
 }
 function safe(){try{return snap()}catch(e){return {snapError:String(e)}}}
 function frame(now,dt){frames++;ring[head]={now:+now.toFixed(1),dt:+(dt||0).toFixed(4),...safe()};head=(head+1)%N;count=Math.min(N,count+1)}
 addEventListener('error',e=>fail('window.error',e.error||e.message,{src:e.filename,line:e.lineno,col:e.colno}));
 addEventListener('unhandledrejection',e=>fail('unhandledrejection',e.reason));
 const cv=G.renderer.domElement;
 cv.addEventListener('webglcontextlost',e=>{lost++;fail('webglcontextlost',new Error('kontekst WebGL utracony'))});
 cv.addEventListener('webglcontextrestored',()=>{restored++;console.warn('[diag] kontekst WebGL przywrocony')});
 function report(){
  const r=G.renderer.info;
  return {frames,errors,first,lost,restored,
   gl:{calls:r.render.calls,triangles:r.render.triangles,geometries:r.memory.geometries,textures:r.memory.textures,programs:r.programs?.length},
   last:Array.from({length:count},(_,i)=>ring[(head-count+i+N)%N])}
 }
 const api={fail,frame,report,get errors(){return errors},get first(){return first}};
 window.__diag=api;return api
}
