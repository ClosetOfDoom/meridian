import * as T from 'three';
export const V=(...a)=>new T.Vector3(...a),tau=2*Math.PI;
export function random(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
const shapes=new Map();
function shape(id){
 if(!shapes.has(id)){
  let g=id==='rock'?new T.DodecahedronGeometry(1):id==='bud'?new T.IcosahedronGeometry(1):id==='box'?new T.BoxGeometry(2,2,2):new T.CylinderGeometry(...id.split(',').map(Number));
  if(g.index)g=g.toNonIndexed();shapes.set(id,g.attributes.position)
 }
 return shapes.get(id)
}
// Bake an articulated part once, including directional colour variation.
export function model(fn){
 const pts=[],col=[],m=new T.Matrix4(),v=V(),a=V(),b=V(),light=V(-.5,1,.42).normalize();
 function part(id,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const pos=shape(id),color=new T.Color(c);
  m.compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),V(w,h,d));
  for(let i=0;i<pos.count;i+=3){
   v.fromBufferAttribute(pos,i).applyMatrix4(m);a.fromBufferAttribute(pos,i+1).applyMatrix4(m);b.fromBufferAttribute(pos,i+2).applyMatrix4(m);
   pts.push(...v.toArray(),...a.toArray(),...b.toArray());
   const f=.7+.39*a.sub(v).cross(b.sub(v)).normalize().dot(light);
   for(let j=0;j<3;j++)col.push(color.r*f,color.g*f,color.b*f)
  }
 }
 fn(part);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));return g
}
export function catalog(b){
 const kind=b.eco,J=kind===1,D=kind===2,wood=D?0x863e2c:0x50342e,
  roof=[0,0x148b83,0x984338,0x334766][kind],edge=[0,0xf2ba5d,0xfad199,0x86ccd0][kind],
  plaster=[0,0xffdb94,0xec975a,0xd4cbbc][kind],leaf=J?[0x226749,0x358e45,0x79b535]:D?[0x697851,0x9c9949,0xd4a240]:[0x10444d,0x247070,0x60a690],
  stone=D?0xad5b3e:J?0x627162:0x59607c;
 const models={};
 for(let k=0;k<4;k++){
  const rand=random(b.seed+k);
  models['tree'+k]=model(p=>{
   const h=12+rand()*12;
   p('.5,1,1,7',wood,0,h*.45,0,1.7,h*1.1,1.62,0,0,.06);
   if(kind===3){
    for(let i=0;i<6;i++){
     const w=7.6-i*.91;
     p('.06,1,1,8',leaf[i>>1],0,h*(.45+i*.151),0,w,10,w,0,i);
     if(i>2)p('.04,1,1,8',0xd1e4db,0,h*(.45+i*.151)+1.55,0,w*.72,7.4,w*.72,0,i)
    }
   }else for(let i=0;i<7;i++){
    const t=i*2.4,r=i===6?0:3+rand()*5,y=h+rand()*4+(i===6?4:0);
    const x=r*Math.cos(t),z=r*Math.sin(t);
    p('0.4,1,1,5',wood,x/2,y-4,z/2,.83,Math.hypot(8,r),.85,0,-t,-Math.atan2(r,8));
    p('rock',leaf[i%3],x,y,z,5+rand()*3,J?3+rand()*3:1.75,5,0,t,.09);
    if(J&&i%2===0)for(let f=0;f<3;f++)p('box',0x33704b,x+f,y-4,z,.096,3+rand()*4,.13,0,0,.1)
   }
  });
  models['grass'+k]=model(p=>{
   for(let i=0;i<9;i++){
    const x=rand()*3-1.5,z=rand()*3-1.5,h=1+rand()*1.8;
    p('0,1,1,3',leaf[(i+k)%3],x,h*.41,z,.23,h,.19,.3-rand()*.6,i,x*.28);
    if(k===3&&i%3===0)p('bud',J?0xff7736:D?0xffd865:0xcfa6ef,x,h*.91,z,.29,.45,.29)
   }
  });
  models['stone'+k]=model(p=>{for(let i=0;i<4;i++)p('rock',stone,rand()*8-4,0,rand()*8-4,2+rand()*3,1+rand()*5,3,i,i,i)});
 }
 for(let style=0;style<3;style++)models[style?'villa'+style:'house']=model(p=>{
  if(D){
   p('box',0xb4532e,0,.4,0,12,1.8,11);p('box',plaster,0,7,0,10,7,9);
   p('box',wood,0,13,0,10.6,.45,9.5);p('box',edge,0,14,0,11,.68,10);
   p('box',plaster,-3,17,-2,6,3,6);p('box',roof,-3,20,-2,6.6,.44,6.6);
   if(style===1){
    for(let i=0;i<5;i++)p('1,1,1,12',i%2?edge:wood,-3,20+i*.52,-2,7-i*.78,.58,7-i*.78)
    for(const x of [-7,6])p('.73,1,1,4',plaster,x,21,4,3.8,15,3.8,0,.785)
   }else if(style===2){
    for(let i=0;i<6;i++)p('1,1.14,1,16',i===0?edge:0x148687,-3,20+i*1.14,-2,6.1-i*i*.21,1.25,6.1-i*i*.21)
    p('0,1,1,8',edge,-3,28,-2,.68,5,.68)
   }else p('rock',0x2d98a2,-3,20,-2,5,4.7,5);p('0,1,1,7',edge,-3,25,-2,.54,4,.54);
   p('box',wood,0,4.32,9,2.4,4.32,.37);
   for(const s of [-1,1])for(const x of [-5,5]){p('box',wood,s*10,6,x,.28,2.4,1.3);p('box',wood,x,6,s*9,1.4,2.4,.28)}
   for(let i=-4;i<=4;i++)p('box',i%2?0xb34328:0xf8c275,i*1.12,9.7,12,.57,.26,3.8,.26);
   for(const t of [-1,1]){p('box',wood,t*5,4,15,.29,5,.29);p('box',wood,t*7,7,9,1.45,2.5,.15)}
   return
  }
  const roofSide=D?4:J?9:6;
  p('1,1,1,8',wood,0,.1,0,13,3,13);
  p('1,1,1,8',plaster,0,7,0,11,13,11);
  for(let i=0;i<8;i++){
   const a=(i+.5)*tau/8;
   p('box',wood,10.7*Math.sin(a),6,10.7*Math.cos(a),.58,7,.54,0,a);
   if(i!==0)p('box',0x412e35,10.5*Math.sin(a),7,10.5*Math.cos(a),1.85,2.4,.28,0,a)
  }
  p('box',wood,0,5,10.48,3.8,5,.9);p('box',0x2a2029,0,4.35,11.38,2.85,4.3,.24);
  for(let i=0;i<3;i++)p('box',wood,0,i*.53,15-i*1.32,4,.37,1.54);
  if(style){
   const height=J?(style===1?10:17):(style===1?15:23);
   for(let j=0;j<6;j++){
    const u=j/6,r=15*(1-u)+1.2;
    const c=j===0?edge:j%2?roof:J?0x12706b:0x456182;
    p(((r-2.6)/r)+',1,1,12',c,0,13+(j+.5)*height/6,0,r,height/6+.08,r)
   }
   for(let i=0;i<12;i++){
    const a=i*tau/12,x=Math.sin(a),z=Math.cos(a);
    p('box',edge,8.65*x,13+height*.5,8.65*z,.13,Math.hypot(14.9,height)/2,.14,-Math.atan2(14.9,height),a);
    if(i%2)p('box',wood,12*x,7,12*z,.29,6.4,.29,0,a)
   }
   p('rock',edge,0,height+13,0,1.45,1.65,1.45);
   p('0,1,1,8',wood,0,height+15,0,.52,6,.52);
   if(style===1)for(const x of [-6,6])p('box',edge,x,7,10,.39,6,.38);
   return
  }
  for(let i=0;i<(D?1:2);i++){
   const r=16-i*6,h=D?3:J?8:12,base=13+i*(h-.66);
   p('1,1,1,'+roofSide,edge,0,base,0,r,.96,r,0,.39);
   p('.34,1,1,'+roofSide,roof,0,base+h/2+.5,0,r,h,r,0,.39)
  }
  p('0,1,1,6',edge,0,D?18:J?30:38,0,1.15,8,1.15);
  for(const s of [-1,1])p('box',roof,s*5,10,11,1.1,4,.19)
 });
 models.lights=model(p=>{if(D){for(const t of [-1,1])p('box',0xffaf3c,t*7,7,9.18,1.13,2.11,.14);return}for(let i=1;i<8;i++){
  const a=(i+.5)*tau/8;
  for(const dx of [-.7,.7])p('box',0xffb64a,10.94*Math.sin(a)+dx*Math.cos(a),7,10.94*Math.cos(a)-dx*Math.sin(a),.52,1.93,.12,0,a)
 }});
 models.lamp=model(p=>{p('1,1,1,6',wood,0,4,0,.29,9,.29);p('0,1,1,6',roof,0,11,0,1.92,1.7,1.92)});
 models.flame=model(p=>p('1,1,1,6',0xffc054,0,9,0,1.09,2.4,1.09));
 models.shadow=model(p=>p('1,1,1,12',0x11151c,0,.04,0,1,.07,1));
 models.gem=model(p=>{p('0,1,1,5',0x70ffe4,0,1,0,1.43,2.7,1.43);p('1,0,1,5',0x23dbed,0,-1.34,0,1.43,2,1.43)});
 for(let i=0;i<3;i++){
  models['body'+i]=model(p=>{
   const cloth=[roof,0xd75c2f,0x49638c][i];
   p('.7,1,1,7',cloth,0,1.65,0,1.87,4,1.42);p('rock',0x9f583d,0,4.64,.15,1.32,1.43,1.26);
   p('1,1,1,7',edge,0,2.66,0,1.55,.61,1.27);
   p('.43,1,1,8',i===0?0xffc556:wood,0,6,0,i?1.87:2.86,1.44,2);
   for(const s of [-1,1])p('bud',0x221b2c,s*.5,4.68,1.32,.19,.24,.14)
  })
 }
 models.arm=model(p=>{p('rock',edge,0,-1.13,0,.54,1.64,.56);p('rock',0xb26945,0,-2.62,0,.5,.56,.47)});
 models.leg=model(p=>{p('box',wood,0,-1.45,0,.45,1.53,.56);p('rock',0x302336,0,-2.79,.32,.6,.48,1)});
 for(let i=0;i<2;i++)models['beast'+i]=model(p=>{
  const fur=i?0x613141:J?0xd28343:D?0xf0cd91:0xaac6cd;
  p('rock',fur,0,.57,0,2.23,2,4.5);p('rock',fur,0,1.48,3.87,1.99,1.76,2);
  for(const s of [-1,1]){
   p('0,1,1,5',edge,1.51*s,3.45,3.15,.85,3.74,.72,0,0,-s*.45);
   p('bud',i?0xff4821:0x181228,1.06*s,1.88,5.25,.4,.32,.43);
   for(let j=0;j<4;j++)p('bud',i?0xd6372e:edge,s*1.79,1.7,2-j*1.35,.47,i?1.64:.49,.57)
  }
  p('0,1,1,5',fur,0,1.46,-5.24,.66,4,.65,-1.12)
 });
 models.cliff=model(p=>{
  const r=random(b.seed);
  for(let j=0;j<20;j++){
   const x=r()*48-24,z=r()*21-15,h=(17+r()*27)*(1-.33*Math.abs(x)/24);
   p('.76,1,1,7',j%3===0?0x3c5056:stone,x,h*.45,z,7,h*1.14,9,0,r()*.3,.12-r()*.24);
   p('rock',leaf[j%2],x,h,z,7,2.4,8)
  }
  for(const x of [-14,14]){p('.57,1,1,6',stone,x,15,7,8,35,9);p('rock',leaf[1],x,32.4,7,6,2,7)}
  p('1,1,1,8',stone,0,15,1,12,35,12);
  p('rock',0x328c92,0,33,3,11,1.3,11)
 });
 models.paver=model(p=>p('rock',D?0xc58552:J?0xc1a36e:0x727d84,0,0,0,3.3,.24,2.7));
 models.tower=model(p=>{
  const c=D?0xe29258:J?0xb76531:0xe9ddd5;
  p('.62,1,1,8',c,0,22,0,10,46,10);
  for(const h of [6,21,39,45])p('1,1,1,8',wood,0,h,0,11-h*.068,1.46,11-h*.068);
  if(J){
   for(let j=0;j<4;j++){const r=21-j*3.4;p('.32,1,1,8',roof,0,25+j*10,0,r,8,r);p('1,1,1,8',edge,0,21+j*10,0,r,.96,r)}
   p('0,1,1,8',edge,0,63,0,1.5,15,1.5)
  }else{
   p('1,1,1,12',roof,0,45,0,10,3,10);
   for(let j=0;j<8;j++){const a=j*Math.PI/4;p('box',wood,6*Math.cos(a),50,6*Math.sin(a),.49,5,.46)}
   p('0,1,1,8',roof,0,59,0,10,10,10)
  }
 });
 models.sails=model(p=>{
  p('rock',edge,0,0,0,3,3,3);
  for(let j=0;j<4;j++){
   const a=j*Math.PI/2,x=Math.sin(a),y=Math.cos(a);
   p('box',wood,x*14,y*14,0,.62,14,.62,0,0,-a);
   for(let i=0;i<5;i++)p('box',i===4?roof:0xffe6aa,x*(10+i*4)+y*3,y*(10+i*4)-x*3,0,3,1.86,.24,0,0,-a)
  }
 });
 models.beacon=model(p=>p('1,1,1,9',0xff9926,0,0,0,5.3,7,5.3));
 models.wing=model(p=>p('bud',J?0xe56731:0xd9e8ef,2,0,0,2.8,.23,1.33));
 models.palm=model(p=>{
  for(let j=0;j<11;j++)p('.81,1,1,8',j%2?0x674832:0x705038,.77*Math.sin(j*.33),j*1.9,0,1.08-j*.037,2.24,1.09-j*.038,0,0,-.12*Math.cos(j*.33));
  for(let j=0;j<9;j++){
   const a=j*2.4,x=Math.cos(a),z=Math.sin(a);
   p('bud',j%3===0?0xc85518:0x84a83c,x*1.18,19.2,z*1.18,.48,.85,.48);
   for(let k=0;k<4;k++)p('.13,1,1,4',0x563526,x*(k*.73+.55),1.88-k*.48,z*(k*.73+.55),.45,1.53,.39,0,-a,.94)
  }
 });
 return models
}
