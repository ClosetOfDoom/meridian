import {model} from './grove.js';
const brass=0xeeb15a,ink=0x232433,linen=0xffe6bb;
export const joints=['shank','thigh','sleeve','cuff','mask0','mask1','mask2'];
export function court(bank,b){
 const cloth=[0,[0x167675,0xd35838,0x353969],[0x924127,0x196779,0xc17a36],[0x344c75,0x7d4257,0x478f98]][b.eco];
 for(let i=0;i<3;i++){
  const dye=cloth[i],eco=b.eco;
  bank['body'+i].dispose();
  bank['body'+i]=model(p=>{
   p('.64,1,1,10',dye,0,.32,0,1.51,1.75,1.15);
   p('1,.71,1,10',dye,0,1.81,0,1.35,1.92,.94);
   p('1,1,1,10',ink,0,1,0,1.13,.45,1);
   p('box',brass,0,1,1,.28,.2,.08);
   p('box',linen,0,1.96,.89,.16,1.18,.09,0,0,-.7);
   p('.76,1,1,10',i?linen:brass,0,2.77,0,1.62,.65,1.22);
   for(const side of [-1,1]){
    p('box',brass,side*.89,1.04,.62,.17,.19,.15,0,side*.28);
    if(eco===1)for(let k=0;k<4;k++)p('0,1,1,6',k%2?0x247562:0x5ca449,side*(1.12+.15*k),2.85+.08*k,-.23,.25,1.26,.24,0,0,-side*(.42+.18*k));
    if(eco===2)p('box',i===1?0x84c2b6:0xdb8140,side*.64,.28,1,.28,.8,.075,0,0,side*.14);
    if(eco===3)for(let k=0;k<6;k++)p('rock',k%2?0xc2ccdb:linen,side*(.17+.24*k),2.58+.1*k,.96-.105*k,.37,.31,.32);
   }
   p('bud',0x69eee2,0,2.66,1.2,.22,.33,.15)
  });
  bank['mask'+i]=model(p=>{
   p('rock',ink,0,.95,0,1.08,1.33,1.04);
   for(const s of [-1,1]){
    p('box',0x9ffff6,s*.38,1,.94,.226,.083,.086,0,0,s*.14);
    p('box',brass,s*.88,.76,.53,.095,.64,.18,0,0,-s*.2);
    p('bud',brass,s*1.03,.4,.06,.17,.34,.17)
   }
   p('bud',brass,0,1.42,.96,.16,.28,.12);
   if(i===0){
    p('.21,1,1,14',brass,0,2,0,2.04,.91,1.71);
    p('1,1,1,14',ink,0,1.58,0,2.08,.12,1.77);
    p('0,1,1,7',brass,0,2.68,0,.27,.87,.27)
   }else{
    p('rock',i===1?linen:dye,0,1.84,-.14,1.29,.82,1.23);
    p('1,1,1,10',brass,0,1.62,0,1.19,.15,1.19);
    if(i===2)p('rock',dye,0,2.64,-.25,.62,.65,.63)
   }
  })
 }
 bank.thigh=model(p=>p('1,.79,1,8',ink,0,-.76,0,.53,1.59,.55));
 bank.shank=model(p=>{
  p('1,.69,1,8',0x47313b,0,-.67,0,.43,1.54,.48);
  p('1,1,1,8',brass,0,-.42,0,.45,.16,.51);
  p('rock',ink,0,-1.34,.23,.49,.39,.79)
 });
 bank.sleeve=model(p=>{p('1,.62,1,8',cloth[0],0,-.64,0,.56,1.69,.55);p('rock',linen,0,0,0,.63,.53,.65)});
 bank.cuff=model(p=>{
  p('1,.82,1,8',ink,0,-.63,0,.395,1.43,.42);
  p('1,1,1,8',brass,0,-.94,0,.42,.39,.45);
  p('rock',0x7f4739,0,-1.53,.08,.37,.48,.42)
 })
}
// Two-link stride in the local sagittal plane, stance foot moves at ground speed.
export function pose(o,put,t,dt,moving,greet){
 const run=o.activity==='shelter',cycle=o.walk,beat=Math.sin(cycle);
 const blend=o.blend=(o.blend||0)+((moving?1:0)-(o.blend||0))*(1-Math.exp(-13*dt));
 // Obwiednie wygladzane do stalych celow, oscylacja mnozona po wygladzeniu: poza nie zalezy od czestotliwosci klatek.
 const alarm=o.activity==='alarm',busy=!moving&&(o.activity==='work'||o.activity==='trade');
 const raise=o.wave=(o.wave||0)+(+(alarm||!!greet)-(o.wave||0))*(1-Math.exp(-6*dt));
 const effort=o.work=(o.work||0)+(+busy-(o.work||0))*(1-Math.exp(-7*dt));
 const wave=raise*(alarm?1:.56+.44*Math.sin(t*2.7));
 const work=effort*(o.activity==='work'?.51+.45*Math.sin(t*3.7+o.phase):.66);
 const hip=3.12+blend*(.115*beat*beat-.06),lean=blend*(run?.21:.07);
 const breath=.045*Math.sin(t*2+o.phase);
 put('body'+o.id%3,0,hip+breath,0,lean,.042*beat*blend);
 put('mask'+o.id%3,0,hip+3.03+breath,3*lean,.075*Math.sin(1.7*t+o.phase)-.09*wave,.05*Math.cos(t+o.phase),o.gaze||0);
 for(const side of [-1,1]){
  const u=(cycle/(Math.PI*2)+(side===1?0:.5))%1;
  const swing=u>.5, f=swing?2*u-1:u*2;
  const z=blend*(swing?2*f-1-.25*Math.sin(6.283*f):1-2*f)*1.21;
  const h=hip-.36-(swing?blend*(run?.95:.63)*Math.sin(Math.PI*f):0);
  const a=-Math.atan2(z,h),k=Math.acos(Math.min(1,Math.hypot(z,h)/2.92));
  put('thigh',side*.6,hip,0,a-k);
  put('shank',side*.6,hip-1.46*Math.cos(a-k),-1.46*Math.sin(a-k),a+k);
  const w=side===1?Math.max(wave,work):work*.68;
  const r=(.16+side*blend*(run?.83:.49)*Math.cos(cycle))*(1-w)-w*1.12;
  const x=side*1.47,y=hip+2.55+breath;
  put('sleeve',x,y,lean*2.5,r);
  put('cuff',x,y-1.43*Math.cos(r),lean*2.5-1.43*Math.sin(r),r-.34-(run?.65:0)-w*1.44,.32*w*Math.sin(t*5))
 }
}
