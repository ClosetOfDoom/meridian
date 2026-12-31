import * as T from 'three';
/* Drgnięcie powietrza przy uderzeniach wysokiej energii: jeden rozchodzący się pierścień, który załamuje gotowy obraz w ostatnim przebiegu
   (uniform uSH w game.js). Bez dodatkowego przebiegu i bez własnej geometrii; przy zerowej sile shader pomija cały blok.
   Podpina się pod F.impacts: kończące, naładowane, parada i ostatni wybuch pęknięcia. Siłę skaluje ustawienie ruchu obrazu (gfx.motion);
   w próżni nie ma czego załamywać, więc tam zostaje tylko ułamek dla uderzeń plazmy naładowanej. */
const SIZE={finisher:5,charged:11,parry:4},POW={finisher:.55,charged:1,parry:.6};
export function shockLens(G,F){
 const u=G.comic.uniforms.uSH,p=new T.Vector3(),c=new T.Vector3(),st={made:0};let t=9,life=.26,size=5,pow=0;
 function hit(e){
  if(!(e.cls in SIZE))return;const w=POW[e.cls]*Math.min(1.3,.6+.4*e.power)*(F.landed?1:e.cls==='charged'?.5:0);
  if(w<.05||t<life&&w<pow*(1-t/life))return;p.copy(e.p);t=0;pow=w;size=SIZE[e.cls]*Math.max(1,Math.sqrt(G.S.grow||1))*(e.weapon==='rupture'?2.2:1);life=e.cls==='charged'?.34:.24;st.made++}
 function update(dt){
  if(t>=life){if(u.value.w)u.value.w=0;return}
  t+=dt;const k=Math.min(1,t/life),cam=G.camera;c.copy(p).project(cam);const d=cam.position.distanceTo(p),r=size*(.25+1.15*(1-(1-k)*(1-k)))/d/(2*Math.tan(cam.fov*Math.PI/360));
  u.value.set(c.x*.5+.5,c.y*.5+.5,Math.min(r,.6),c.z<1&&c.z>-1?pow*(1-k)*(1-k)*(G.gfx?.motion??1):0)}
 return {hit,update,st}}
