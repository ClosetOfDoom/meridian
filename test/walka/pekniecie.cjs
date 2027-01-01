// SŁONECZNE PĘKNIĘCIE (motion/solar-rupture.js): stuknięcie G bez zmian, przytrzymanie G uruchamia pęknięcie; obrażenia idą za czołem, każdy cel raz;
// ten sam wynik przy 30/60/120 Hz; czas odnowienia; w locie się nie uruchamia; po wielu użyciach bez przyrostu geometrii, tekstur i obiektów sceny.
//   node test/walka/pekniecie.cjs URL
'use strict';const L=require('../kinetic/lib.cjs');let bad=0,n=0;const ok=(t,c,x)=>{n++;if(!c)bad++;console.log((c?'OK   ':'FAIL ')+t+(c||x===undefined?'':'  '+JSON.stringify(x)))};
(async()=>{const g=await L.open(process.argv[2],{render:true}),p=g.p;try{
 await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});
 await p.evaluate(()=>{const {H,S}=G,T=G.THREE,V=(...a)=>new T.Vector3(...a);F.life.travel(F.life.worlds.findIndex(w=>w.n==='SARGA'));for(let i=0;i<200;i++)__M.update(1/30);
  const Z=F.life.zone,at=(x,z)=>V(x,0,z).applyMatrix4(Z.frame).sub(F.landed.ctr).normalize(),key=(t,c)=>dispatchEvent(new KeyboardEvent(t,{code:c}));
  window.R={foes:[],key,put(){const b=F.landed,q=at(0,100);H.pos.copy(b.ctr).addScaledVector(q,F.heightAt(b,q)+1.1);H.gv.setScalar(0);H.spd=0;F.gy=undefined;F.ja=F.jv=0;F.hd.copy(at(0,300)).sub(q).projectOnPlane(q).normalize()},
   clear(){for(const q of R.foes){const i=Z.people.indexOf(q);if(i>=0)Z.people.splice(i,1)}R.foes=[]},
   run(hz,hold,dists,sec=2.2){for(const m of Z.sky.actors)m.hostile=false;for(let k=Z.people.length-1;k>=0;k--)if(Z.people[k].raid)Z.people.splice(k,1);R.clear();F.rupture.clear();F.rupture.A.last=-99;F.duel.cancel();F.W.cd=0;F.style.reset?.();R.put();for(let i=0;i<30;i++){H.inv=9;S.hp=100;__M.update(1/60)}R.put();
    R.foes=dists.map((d,i)=>({x:0,z:100+d,id:200+i,home:{x:0,z:100+d},hostile:true,raid:true,phase:.3,yaw:Math.PI,sc:1.55,walk:0,hp:500,cool:99,warn:0}));Z.people.push(...R.foes);
    const pin=()=>R.foes.forEach((o,i)=>{o.x=0;o.z=100+dists[i];o.stun=3;o.hop=0;o.kx=o.kz=0;o.cool=99});for(let i=0;i<20;i++){pin();H.inv=9;__M.update(1/60)}
    const c0=F.rupture.st.casts,out=R.foes.map(()=>[]);let cast=-1,t=0,prev=R.foes.map(o=>o.hp);key('keydown','KeyG');if(!hold){__M.update(1/hz);key('keyup','KeyG')}
    while(t<sec+.4){pin();H.inv=9;S.hp=100;__M.update(1/hz);t+=1/hz;if(cast<0&&F.rupture.st.casts>c0){cast=t;prev=R.foes.map(o=>o.hp);continue}if(cast>=0)R.foes.forEach((o,i)=>{if(o.hp<prev[i]-1e-6)out[i].push([+(t-cast).toFixed(3),+(prev[i]-o.hp).toFixed(2)]);prev[i]=o.hp})}
    key('keyup','KeyG');return {casts:F.rupture.st.casts-c0,cast:+cast.toFixed(3),out,er:F.rupture.burst.length,len:+F.rupture.A.len.toFixed(1)}}}});
 const D=[30,60,90,124];
 const tap=await p.evaluate(()=>R.run(60,false,[40]));ok('stuknięcie G: cięcie wznoszące bez pęknięcia',tap.casts===0,tap);
 const by={};for(const hz of [30,60,120]){const r=by[hz]=await p.evaluate(([hz,D])=>R.run(hz,true,D),[hz,D]),f=1/hz;
  ok(`${hz} Hz: przytrzymane G uruchamia jedno pęknięcie w chwili cięcia`,r.casts===1&&Math.abs(r.cast-.34)<=1.6*f+.01,r);
  ok(`${hz} Hz: każdy cel obrywa dokładnie raz`,r.out.every(o=>o.length===1),r.out);
  ok(`${hz} Hz: dalszy cel obrywa później, w tempie czoła (62–138 j./s)`,r.out.every((o,i)=>o.length&&o[0][0]>=(D[i]-26)/138&&o[0][0]<=(D[i]+6)/62+f&&(!i||o[0][0]>=r.out[i-1][0]?.[0])),r.out)}
 ok('odstępy wybuchów nierówne i liczba wybuchów 6–20',await p.evaluate(()=>{const s=F.rupture.burst.map(b=>b.s),d=s.slice(1).map((x,i)=>x-s[i]),m=d.reduce((a,b)=>a+b,0)/d.length;return s.length>=6&&s.length<=20&&Math.sqrt(d.reduce((a,b)=>a+(b-m)**2,0)/d.length)>1.2}));
 ok('odnowienie: drugie użycie przed czasem nie rusza',await p.evaluate(()=>{const c=F.rupture.st.casts;return F.rupture.cooldown>0&&F.rupture.cast(F.hd)===false&&F.rupture.st.casts===c}));
 ok('w locie się nie uruchamia',await p.evaluate(()=>{const l=F.landed;F.rupture.A.last=-99;F.landed=null;const r=F.rupture.cast(G.fwd);F.landed=l;return r===false}));
 const leak=await p.evaluate(()=>{const cnt=()=>{let n=0;G.scene.traverse(()=>n++);return n},info=()=>[G.renderer.info.memory.geometries,G.renderer.info.memory.textures,cnt()];const one=c=>{if(c){F.rupture.A.last=-99;F.rupture.cast(F.hd)}for(let i=0;i<120;i++){G.H.inv=9;__M.update(1/10);if(i%6===0)G.composer.render()}};R.clear();one(1);one(1);/* pochodnie, skrzynie i postacie osady wchodzą w kadr po raz pierwszy przez ok. 100 s świata: to nie wyciek */for(let i=0;i<8;i++)one(0);const swiat=[];/* odcinek kontrolny: ten sam czas świata bez pęknięć */const a0=info();for(let i=0;i<4;i++)one(0);const a=info();for(let i=0;i<2;i++)swiat[i]=a[i]-a0[i];for(let i=0;i<8;i++)one(1);return {a0,a,b:info(),swiat,widoczne:F.rupture.root.visible}});
 ok('po ośmiu użyciach bez wycieku geometrii i tekstur, efekt posprzątany',leak.b[0]-leak.a[0]<=Math.max(0,leak.swiat[0])+2&&leak.b[1]-leak.a[1]<=Math.max(0,leak.swiat[1])+1&&!leak.widoczne,leak);
 ok('bez błędów strony',!g.errors.length,g.errors.slice(0,3));
}finally{await g.close()}console.log(bad?`FAILED ${bad}/${n}`:`ALL PASS ${n}`);process.exitCode=bad?1:0})().catch(e=>{console.error(e);process.exitCode=1});
