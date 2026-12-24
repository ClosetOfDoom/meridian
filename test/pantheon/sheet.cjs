'use strict';
// PANTHEON: arkusz klatek prawdziwej walki z Lewiatanem (kamera gry + kamera boczna) bez zapisu surowych klatek.
// node test/pantheon/sheet.cjs <url> <wyjście.jpg> [json opcji]
// opcje: spawn (true = od ZAPAŚCI, inaczej qaFight(phase)), phase 1..3, skip (s przed pierwszą klatką),
//        until (stan, od którego zaczyna się arkusz, np. "nova"), every (s gry między klatkami; 1x: .25, 0,25x: 1/30),
//        n (liczba klatek), cols, view: game|side|both|top, kill (true = śmierć), hud (true = podpis stanu)
const {open,save}=require('./lib.cjs');
const [url,out='sheet.jpg',json='{}']=process.argv.slice(2);
const o=Object.assign({phase:1,skip:0,every:.25,n:24,cols:4,view:'both',w:480,h:270},JSON.parse(json));
(async()=>{
 const g=await open(url,{w:o.w,h:o.h,gpu:!process.env.SWIFT});
 try{
  const r=await g.p.evaluate(async o=>{
   const {H,S,THREE:T}=G,V=(...a)=>new T.Vector3(...a);
   H.inv=1e9;S.hp=100;
   const e=o.spawn?F.leviathan.qaSpawn():F.leviathan.qaFight(o.phase);if(!e)throw Error('brak bossa');
   const b=F.boss,O=e.source.ctr.clone(),out=H.pos.clone().sub(O).normalize(),side=V().crossVectors(V(0,1,0),out).normalize();
   const aim=()=>{const v=b.pos.clone().sub(H.pos).normalize(),q=new T.Quaternion().setFromUnitVectors(V(0,0,1),v);H.q.slerp(q,.06)};
   const step=()=>{H.inv=1e9;S.hp=100;aim();if(o.force&&b.state==='circle'&&e.force)e.force(o.force);tick(1,60)};
   for(let i=0;i<Math.round(o.skip*60);i++)step();
   if(o.until)for(let i=0;i<3600&&F.boss&&b.state!==o.until;i++)step();
   if(o.after)for(let i=0;i<Math.round(o.after*60);i++)step();
   if(o.kill){for(let i=0;i<60&&b.hp>0;i++)F.shotHit(b.pos.clone(),2)}
   const views=o.view==='both'?['game','side']:[o.view],c=document.createElement('canvas'),rows=Math.ceil(o.n*views.length/o.cols);
   c.width=o.cols*o.w;c.height=rows*o.h;const x=c.getContext('2d');x.font='bold 15px sans-serif';
   const load=u=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=u});
   let k=0,debt=0;const log=[];
   for(let i=0;i<o.n;i++){
    for(const v of views){
     const mid=e.rig&&b.g.visible?e.rig.joint(9).clone():O.clone().addScaledVector(out,1100);
     const u=v==='game'?snap(.9):v==='top'?sideSnap(H.pos.clone().addScaledVector(out,900).add(V(0,5200,0)),H.pos.clone().addScaledVector(out,-300),.9,48)
      :sideSnap(mid.clone().addScaledVector(side,-(o.dist||3000)).add(V(0,900,0)),mid,.9,36);
     const im=await load(u),X=(k%o.cols)*o.w,Y=Math.floor(k/o.cols)*o.h;x.drawImage(im,X,Y,o.w,o.h);
     x.fillStyle='#000a';x.fillRect(X,Y,o.w,20);x.fillStyle='#fff';x.fillText(v+' +'+(i*o.every).toFixed(2)+' s  '+(F.boss?b.state+' '+b.t.toFixed(2)+' f'+e.phase+' hp'+b.hp:'koniec'),X+5,Y+15);k++;
    }
    log.push(b.state+'@'+b.t.toFixed(2));
    debt+=o.every*60;while(debt>=1){debt--;step()}
   }
   return {url:c.toDataURL('image/jpeg',.88),log};
  },o);
  save(out,r.url);console.log(out,r.log.join(' '),'błędy',g.errors.length);if(g.errors.length)process.exitCode=1;
 }catch(e){console.error('FAIL',e);process.exitCode=1}finally{await g.close()}
})();
