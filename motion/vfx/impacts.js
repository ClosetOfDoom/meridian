import * as T from 'three';
// NOVA: uderzenia zależne od materiału. Wspólna warstwa „słonecznego" kontaktu (złoty błysk ostrza) + materiał.
// p: punkt kontaktu, dir: kierunek cięcia, up: lokalna „góra" (normalna planety albo góra kamery), power: 1 zwykłe, >1 mocne.
const tmpV=new T.Vector3(),tA=new T.Vector3(),tB=new T.Vector3(),col=new T.Color();
const R=(a,b)=>a+Math.random()*(b-a);
function basis(n){const a=Math.abs(n.y)<.9?tA.set(0,1,0):tA.set(1,0,0);tA.crossVectors(n,a).normalize();tB.crossVectors(n,tA).normalize();return [tA,tB]}
// losowy kierunek w półsferze wokół osi (rozrzut 0..1)
function cone(o,axis,spread){const [a,b]=basis(axis);const r=spread*Math.sqrt(Math.random()),t=Math.random()*6.2832;
 return o.copy(axis).multiplyScalar(Math.sqrt(Math.max(0,1-r*r))).addScaledVector(a,r*Math.cos(t)).addScaledVector(b,r*Math.sin(t)).normalize()}
function hex(h){col.set(h);return col}
export const MATERIALS=['metal','armor','hull','rock','sand','snow','ice','water','foliage','wood','shield','flesh','plasma'];
export function impacts(vfx){
 const add=(...a)=>vfx.add.emit(...a),dust=(...a)=>vfx.dust.emit(...a);
 // iskry: liczba, prędkość, kolory, grawitacja (wzdłuż -up), opór, życie
 function sparks(p,axis,up,n,{speed=[60,160],life=[.2,.55],size=[.25,.5],colors=[0xfff2c0],spread=.9,grav=140,drag=2,stretch=2.6,shape=1,layer=add,alpha=1,end=.4}){
  for(let i=0;i<n;i++){cone(tmpV,axis,spread);const s=R(...speed);const c=hex(colors[i%colors.length]);
   layer(p.x,p.y,p.z,tmpV.x*s,tmpV.y*s,tmpV.z*s,R(...life),R(...size),end,c.r,c.g,c.b,alpha,shape,stretch,-up.x*grav,-up.y*grav,-up.z*grav,drag)}
 }
 function puffs(p,axis,up,n,{speed=[8,30],life=[.6,1.2],size=[1.5,3],end=2.6,colors=[0xb0a090],spread=1,rise=6,drag=3,alpha=.5}){
  if(vfx.vacuum)return; // kłąb pyłu potrzebuje powietrza: w próżni zostają same odłamki i iskry
  size=[size[0]*.6,size[1]*.6];alpha*=.75;
  for(let i=0;i<n;i++){cone(tmpV,axis,spread);const s=R(...speed);const c=hex(colors[i%colors.length]);
   dust(p.x,p.y,p.z,tmpV.x*s,tmpV.y*s,tmpV.z*s,R(...life),R(...size),end,c.r,c.g,c.b,alpha,0,1,up.x*rise,up.y*rise,up.z*rise,drag)}
 }
 const out=new T.Vector3(),back=new T.Vector3();
 // wspólna tożsamość: złoty błysk i krótkie iskry ostrza słońca
 function solar(p,dir,up,power,k){
  // szczelina światła wzdłuż cięcia, snop drobnych iskier plazmy tam, dokąd poszło ostrze, i kilka wolniejszych żarzących się kropel
  vfx.flash(p,{size:(4.2+2.6*power)*k,life:.07+.03*power,color:0xffb850,prio:2,dir});
  sparks(p,dir,up,vfx.count(22*power,p,4),{speed:[36,130],life:[.1,.3],size:[.07,.15],colors:[0xfff6d8,0xffd070,0xff9a28],spread:.34,grav:50,drag:4,stretch:.9});
  sparks(p,dir,up,vfx.count(9*power,p,2),{speed:[14,52],life:[.35,.85],size:[.1,.18],colors:[0xffb040,0xff7a18],spread:.8,grav:46,drag:1.4,stretch:1.2});
  vfx.pulse(p,{intensity:4+3*power,distance:90*k,color:0xffb050,life:.16})
 }
 const P={
  metal(p,dir,up,power,k){
   out.copy(dir).negate().lerp(up,.35).normalize();
   vfx.flash(p,{size:7*k,life:.08,color:0xd8ecff,prio:2});
   sparks(p,out,up,vfx.count(34*power,p,6),{speed:[70,220],life:[.25,.7],size:[.18,.34],colors:[0xffffff,0xfff1b0,0xffc060,0xbfe4ff],grav:160,drag:1.2,stretch:3.2});
   sparks(p,out,up,vfx.count(8*power,p,2),{speed:[20,60],life:[.6,1.1],size:[.35,.55],colors:[0xff7a1c,0xffa030],grav:90,drag:1,stretch:1.2,shape:0});
   vfx.ring(p,out,{size:10*k,life:.18,color:0x9fd6ff,prio:1});
   vfx.pulse(p,{intensity:9*power,distance:110*k,color:0xcfe6ff,life:.12})
  },
  rock(p,dir,up,power,k){
   out.copy(up).lerp(back.copy(dir).negate(),.4).normalize();
   sparks(p,out,up,vfx.count(16*power,p,4),{speed:[30,90],life:[.7,1.2],size:[.45,.9],colors:[0x3d3530,0x5a4c40,0x6e6255,0x2a2420],grav:120,drag:.8,stretch:1.1,shape:3,layer:dust,alpha:1,end:.8});
   puffs(p,out,up,vfx.count(10*power,p,3),{speed:[8,26],life:[.9,1.6],size:[2,3.5],end:2.8,colors:[0x8a7f74,0x9f9488,0x6f675f],rise:4,alpha:.55});
   sparks(p,out,up,vfx.count(6*power,p,1),{speed:[60,130],life:[.15,.35],size:[.2,.3],colors:[0xffd090,0xff9a40],grav:120,drag:2});
  },
  sand(p,dir,up,power,k){
   out.copy(up).lerp(dir,.3).normalize();
   puffs(p,out,up,vfx.count(24*power,p,5),{speed:[10,45],life:[1.1,2],size:[2.2,4.2],end:3.4,colors:[0xd9a866,0xe8c088,0xc48c4c,0xf0d2a0],spread:.85,rise:3,drag:2.2,alpha:.6});
   sparks(p,out,up,vfx.count(26*power,p,6),{speed:[40,110],life:[.5,.9],size:[.18,.3],colors:[0xe8b878,0xc99050,0xf5d8a8],grav:140,drag:.6,stretch:1.6,shape:0,layer:dust,alpha:.95,end:.8});
  },
  ice(p,dir,up,power,k){
   out.copy(dir).negate().lerp(up,.5).normalize();
   vfx.flash(p,{size:6*k,life:.1,color:0xbff4ff,prio:2});
   sparks(p,out,up,vfx.count(20*power,p,5),{speed:[50,150],life:[.4,.9],size:[.35,.7],colors:[0xe8fcff,0x9fe6ff,0xffffff,0x6fcff5],grav:130,drag:.9,stretch:2.2,shape:3});
   sparks(p,out,up,vfx.count(14*power,p,3),{speed:[10,40],life:[.6,1.3],size:[.12,.22],colors:[0xffffff,0xdff8ff],grav:10,drag:2,stretch:1,shape:1});
   puffs(p,out,up,vfx.count(8*power,p,2),{speed:[6,20],life:[1,1.8],size:[2,3.2],end:2.4,colors:[0xdff4ff,0xc4e6f8],rise:2,alpha:.45});
   vfx.pulse(p,{intensity:6*power,distance:100*k,color:0xa8e8ff,life:.15})
  },
  water(p,dir,up,power,k){
   out.copy(up);
   sparks(p,out,up,vfx.count(36*power,p,8),{speed:[40,130],life:[.6,1.1],size:[.25,.5],colors:[0xd8f2ff,0x8fd0f0,0xffffff],spread:.55,grav:220,drag:.4,stretch:2,shape:1,layer:dust,alpha:.85,end:.6});
   puffs(p,out,up,vfx.count(10*power,p,3),{speed:[8,24],life:[.8,1.4],size:[2,3.6],end:2.6,colors:[0xf0fbff,0xd0ecf8],spread:.8,rise:1,alpha:.5});
   vfx.ring(p,up,{size:16*k,life:.5,color:0x9fdcff,prio:1});
  },
  foliage(p,dir,up,power,k){
   out.copy(up).lerp(dir,.5).normalize();
   sparks(p,out,up,vfx.count(22*power,p,5),{speed:[18,60],life:[1.2,2.2],size:[.5,.9],colors:[0x4f9a2e,0x7cc040,0x3a7a22,0xb8d860],spread:1,grav:22,drag:2.6,stretch:1,shape:2,layer:dust,alpha:1,end:.9});
   puffs(p,out,up,vfx.count(6*power,p,2),{speed:[6,18],life:[.7,1.2],size:[1.4,2.4],end:2,colors:[0xb8c890,0x9fb070],rise:3,alpha:.35});
   sparks(p,out,up,vfx.count(6*power,p,1),{speed:[30,70],life:[.4,.7],size:[.15,.25],colors:[0xd8f0a0],grav:120,drag:1,shape:0,layer:dust,alpha:.9});
  },
  // gruby pancerz: ostrze ślizga się, snop iskier idzie po stycznej w kierunku cięcia, zostaje rozżarzony ślad
  armor(p,dir,up,power,k){
   out.copy(dir).lerp(up,.45).normalize();
   vfx.flash(p,{size:5.5*k,life:.06,color:0xfff0d8,prio:2});
   sparks(p,out,up,vfx.count(42*power,p,8),{speed:[110,300],life:[.18,.5],size:[.16,.3],colors:[0xffffff,0xffe6a8,0xffb050],spread:.42,grav:120,drag:1.6,stretch:4.4});
   back.copy(dir).negate();sparks(p,back,up,vfx.count(10*power,p,2),{speed:[30,90],life:[.3,.6],size:[.22,.36],colors:[0xff9a40,0xff6a1c],spread:.7,grav:170,drag:1,stretch:1.6});
   vfx.pulse(p,{intensity:7*power,distance:90*k,color:0xffe0b0,life:.1})
  },
  // poszycie statku: iskry, oderwane blachy i para z rozciętej instalacji
  hull(p,dir,up,power,k){
   out.copy(dir).negate().lerp(up,.3).normalize();
   vfx.flash(p,{size:7*k,life:.08,color:0xd8ecff,prio:2});
   sparks(p,out,up,vfx.count(26*power,p,5),{speed:[70,220],life:[.25,.7],size:[.18,.34],colors:[0xffffff,0xfff1b0,0xffc060,0xbfe4ff],grav:0,drag:1.2,stretch:3.2});
   sparks(p,out,up,vfx.count(7*power,p,2),{speed:[24,80],life:[.8,1.6],size:[.7,1.5],colors:[0x8c96a4,0x5c6470,0xb4bcc6],spread:.8,grav:0,drag:.4,stretch:1.1,shape:3,layer:dust,alpha:1,end:.9});
   puffs(p,out,up,vfx.count(7*power,p,2),{speed:[26,70],life:[.35,.8],size:[1.4,2.6],end:3.2,colors:[0xe4eef8,0xc8d8e8],spread:.35,rise:0,drag:2.4,alpha:.4});
   vfx.ring(p,out,{size:10*k,life:.18,color:0x9fd6ff,prio:1});vfx.pulse(p,{intensity:9*power,distance:110*k,color:0xcfe6ff,life:.12})
  },
  // drewno: jasne drzazgi wzdłuż włókien, kora i trochę pyłu; bez iskier
  wood(p,dir,up,power,k){
   out.copy(dir).lerp(up,.4).normalize();
   sparks(p,out,up,vfx.count(24*power,p,6),{speed:[34,120],life:[.6,1.2],size:[.3,.8],colors:[0xe0b070,0xc08a4c,0xf0cc90,0x9a6a38],spread:.75,grav:130,drag:.9,stretch:3.4,shape:3,layer:dust,alpha:1,end:.85});
   sparks(p,out,up,vfx.count(12*power,p,3),{speed:[20,60],life:[.8,1.4],size:[.5,1.1],colors:[0x3e2c1e,0x54402c,0x2e2016],spread:1,grav:110,drag:1,stretch:1.3,shape:3,layer:dust,alpha:1,end:.9});
   puffs(p,out,up,vfx.count(5*power,p,2),{speed:[6,20],life:[.6,1.1],size:[1.4,2.6],end:2.4,colors:[0xb89a70,0x9c8460],rise:3,alpha:.38});
  },
  snow(p,dir,up,power,k){
   out.copy(up).lerp(dir,.35).normalize();
   puffs(p,out,up,vfx.count(20*power,p,5),{speed:[10,42],life:[.9,1.8],size:[1.8,3.6],end:3,colors:[0xf2f8ff,0xdce8f4,0xffffff],spread:.8,rise:2,drag:2.4,alpha:.6});
   sparks(p,out,up,vfx.count(20*power,p,4),{speed:[24,80],life:[.6,1.3],size:[.12,.24],colors:[0xffffff,0xe4f2ff],grav:60,drag:1.4,stretch:1,shape:0,layer:dust,alpha:.95,end:.7});
  },
  shield(p,dir,up,power,k){
   out.copy(dir).negate();
   vfx.ring(p,out,{size:18*k,life:.32,color:0x66e0ff,prio:2});
   vfx.ring(p,out,{size:9*k,life:.2,color:0xbff6ff,prio:1});
   vfx.flash(p,{size:8*k,life:.1,color:0x7fe6ff,prio:2});
   // iskry ślizgają się po powierzchni tarczy (składowa styczna)
   const [a,b]=basis(out);
   for(let i=0,n=vfx.count(22*power,p,5);i<n;i++){const t=Math.random()*6.2832,s=R(60,150);tmpV.copy(a).multiplyScalar(Math.cos(t)).addScaledVector(b,Math.sin(t)).addScaledVector(out,.15);
    add(p.x,p.y,p.z,tmpV.x*s,tmpV.y*s,tmpV.z*s,R(.2,.45),R(.18,.3),.3,.5,.9,1,1,1,3,0,0,0,3)}
   vfx.pulse(p,{intensity:8*power,distance:120*k,color:0x7fe0ff,life:.18})
  },
  flesh(p,dir,up,power,k){
   out.copy(dir).lerp(up,.3).normalize();
   sparks(p,out,up,vfx.count(18*power,p,4),{speed:[30,90],life:[.5,.9],size:[.18,.42],colors:[0x7a0f3a,0xa8104a,0x5a0828],spread:.8,grav:150,drag:1,stretch:1.4,shape:0,layer:dust,alpha:.95,end:.7});
   sparks(p,out,up,vfx.count(10*power,p,2),{speed:[50,120],life:[.2,.4],size:[.1,.18],colors:[0xff3aa0,0xff80c0],spread:.5,grav:60,drag:3});
  },
  plasma(p,dir,up,power,k){
   sparks(p,dir,up,vfx.count(18*power,p,4),{speed:[40,140],life:[.3,.7],size:[.3,.6],colors:[0xffe0a0,0xffa030,0xff6010],grav:20,drag:2.2});
   vfx.ring(p,dir,{size:14*k,life:.28,color:0xffa040,prio:1});
  }
 };
 const counts={};
 function impact(material,p,dir,up,{power=1,scale=1,solarLayer=true}={}){
  const fn=P[material]||P.plasma;counts[material]=(counts[material]||0)+1;
  const d=tmpD.copy(dir).normalize(),u=tmpU.copy(up).normalize();
  if(solarLayer)solar(p,d,u,power,scale);
  fn(p,d,u,power,scale);
 }
 const tmpU=new T.Vector3(),tmpD=new T.Vector3();
 return {impact,counts,materials:Object.keys(P)}
}
