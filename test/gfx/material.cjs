'use strict';
/* Wygładzanie krawędzi (MSAA na buforze sceny), relief i połysk modeli, światło otoczenia z nieba planety, przeświecanie liści i śniegu.
   Prawdziwy render przy zamrożonym świecie. node test/gfx/material.cjs http://127.0.0.1:4173/ */
const {open}=require('../kinetic/lib.cjs'),base=process.argv[2]||'http://127.0.0.1:4173/';
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const u=new URL(base);u.searchParams.set('gfxlab','1');const s=await open(u.href,{render:true}),p=s.p;await p.waitForFunction(()=>window.__LAB&&F.cast?.ready);
 await p.evaluate(()=>{let now=performance.now()+100;window.L=__LAB;window.fr=(n=1,ms=16)=>{for(let i=0;i<n;i++){now+=ms;__M.frame(now)}};
  const gl=G.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  window.px=()=>{L.shot('image/jpeg',.1);const a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a};
  window.dif=(a,b)=>{let s=0;for(let i=0;i<a.length;i+=4)for(let k=0;k<3;k++)s+=Math.abs(a[i+k]-b[i+k]);return +(s/a.length*4/3).toFixed(4)};
  window.czern=a=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]+a[i+1]+a[i+2]<4)n++;return +(n/w/h*100).toFixed(2)};
  // udział ostrych schodków: sąsiednie piksele w poziomie różne o ponad 90
  window.ostre=a=>{let n=0;for(let i=0;i<a.length-4;i+=4)if(Math.abs(a[i]-a[i+4])+Math.abs(a[i+1]-a[i+5])+Math.abs(a[i+2]-a[i+6])>270)n++;return +(n/w/h*100).toFixed(3)};
  window.stop=()=>{L.freezeWorld(true);L.toggle('mblur',false)};window.dalej=()=>{L.toggle('mblur',true);L.freezeWorld(false)}});
 /* — MSAA — */
 const M=await p.evaluate(()=>{const g=G.gfx,C=g.light.color,r={pr:{}};for(const n of ['low','medium','high','ultra']){g.setPreset(n,false);r.pr[n]=C.samples}g.setPreset('high',false);
  const T=G.THREE,zly=new T.Mesh(new T.PlaneGeometry(.004,.004),new T.ShaderMaterial({uniforms:{z:{value:0}},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float z;void main(){gl_FragColor=vec4(vec3(z/z),1.);}'}));
  const proba=n=>{stop();const o={},s=[];for(const m of [0,2,4]){L.set('msaa',m);const a=px();s.push(a);o['ostre'+m]=ostre(a);o['czern'+m]=czern(a);o['probki'+m]=C.samples}
   o.roznica=dif(s[0],s[2]);L.set('msaa',4);o.wraca=dif(px(),s[2]);
   zly.position.set(0,0,-1).applyQuaternion(G.camera.quaternion).add(G.camera.position);zly.quaternion.copy(G.camera.quaternion);G.scene.add(zly);o.nan=czern(px());zly.removeFromParent();o.dzien=g.light.day;o.gl=G.renderer.getContext().getError();dalej();return o};
  fr(30);r.kosmos=proba();F.life.travel(F.life.worlds.findIndex(w=>w.n==='NEMEA'),0);fr(300);F.life.hour(11);fr(5);r.nemea=proba();return r});
 ok('MSAA zależne od presetu: Niska 0, Średnia 2, Wysoka i Ultra 4 próbki',JSON.stringify(M.pr)==='{"low":0,"medium":2,"high":4,"ultra":4}',M.pr);
 for(const n of ['kosmos','nemea']){const m=M[n];ok('MSAA, '+n+': krawędzie gładsze, obraz cały, przełącznik wraca co do piksela',m.probki0===0&&m.probki4===4&&m.roznica>.01&&m.ostre4<m.ostre0&&Math.abs(m.czern4-m.czern0)<.5&&m.wraca===0&&!m.gl&&m.dzien===(n==='nemea'),m);
  ok('MSAA, '+n+': piksel NaN nie gasi obrazu (poświata nie rozlewa czerni)',m.nan-m.czern4<.1,[m.czern4,m.nan])}
 /* — koniec — */
 const er=await p.evaluate(()=>L.errors);ok('0 błędów',!s.errors.length&&!er.length,[...s.errors,...er].slice(0,4));
 await s.close();const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS '+out.length);process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
