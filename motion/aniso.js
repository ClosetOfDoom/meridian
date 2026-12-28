/* OSTROŚĆ TEKSTUR POD KĄTEM (gfx.aniso): filtrowanie anizotropowe wszystkich tekstur z mipmapami, które gra już wysłała na kartę.
   Ustawia sam parametr próbkowania na gotowej teksturze, bez ponownego wysyłania obrazu (zmiana texture.anisotropy wymagałaby needsUpdate).
   Tekstury dochodzą w trakcie gry (nowa planeta), więc scena jest przeglądana po kawałku: STEP obiektów na klatkę. */
const STEP=90;
export function aniso(G){
 const {renderer,scene,gfx}=G,gl=renderer.getContext(),ext=gl.getExtension('EXT_texture_filter_anisotropic');if(!ext)return ()=>{};
 const top=gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT),seen=new WeakMap(),stack=[];let want=1,wait=0,dirty=false;
 function one(t){
  if(!t?.isTexture||t.isVideoTexture||t.isDepthTexture||t.isCubeTexture||t.isRenderTargetTexture||t.minFilter<1004||!t.generateMipmaps&&!t.mipmaps?.length)return; // 1004+: filtry z mipmapami
  const h=renderer.properties.get(t).__webglTexture,k=Math.min(top,Math.max(want,t.anisotropy||1));if(!h||seen.get(t)===k+':'+t.version)return;
  const kind=t.isDataArrayTexture||t.isCompressedArrayTexture?gl.TEXTURE_2D_ARRAY:t.isData3DTexture?0:gl.TEXTURE_2D;if(!kind)return;
  renderer.state.bindTexture(kind,h);gl.texParameterf(kind,ext.TEXTURE_MAX_ANISOTROPY_EXT,k);seen.set(t,k+':'+t.version)}
 function mat(m){for(const k in m){const v=m[k];if(v?.isTexture)one(v)}if(m.uniforms)for(const k in m.uniforms)one(m.uniforms[k]?.value)}
 return dt=>{
  if(want!==gfx.aniso){want=gfx.aniso;stack.length=0;wait=0}
  if(want<=1&&!dirty)return; // presety bez anizotropii: zero pracy
  if(!stack.length){if((wait-=dt)>0)return;wait=2;dirty=true;stack.push(scene)}
  for(let i=0;i<STEP&&stack.length;i++){const o=stack.pop();if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])mat(m);for(const c of o.children)stack.push(c)}
  if(want<=1&&!stack.length)dirty=false; // jedno przejście przywraca zwykłe filtrowanie
 }}
