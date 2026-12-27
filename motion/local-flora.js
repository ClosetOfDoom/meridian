// Runo planet fabularnych: LODOWA dostaje oszronione kępy, śnieżne poduszki i lodowe kwiaty zamiast zielonej trawy i fioletowych kulek na patyku,
// PIASKOWA suche baldachy i sukulenty zamiast żółtych kulek. Wspólny katalog (grove.js) zostaje bez zmian, bo z tych samych modeli
// korzystają światy osad (SARGA, VELIN). Wierzchołków jest nie więcej niż w dawnych kępach: partie liczą po kilka tysięcy sztuk.
import * as T from 'three';
import {random,tau} from './grove.js';
function tuft(seed,fn){
 const pos=[],rgb=[],r=random(seed*7717+3),c=new T.Color(),q=new T.Color();r();r();
 const vert=(p,h)=>{q.setHex(h);pos.push(...p);rgb.push(q.r,q.g,q.b)},tri=(A,B,C,a,b,d)=>{vert(A,a);vert(B,b);vert(C,d)};
 const mix=(a,b,k)=>c.setHex(a).lerp(q.setHex(b),k).getHex();
 // źdźbło: łuk z dwóch odcinków, zwężany; lean = wychylenie czubka
 function blade(x,z,an,h,lean,w,lo,mid,hi){const ca=Math.cos(an),sa=Math.sin(an),X=-sa*w,Z=ca*w,mx=x+ca*lean*.34,mz=z+sa*lean*.34,my=h*.62,tx=x+ca*lean,tz=z+sa*lean;
  tri([x-X,-.1,z-Z],[x+X,-.1,z+Z],[mx+X*.8,my,mz+Z*.8],lo,lo,mid);tri([x-X,-.1,z-Z],[mx+X*.8,my,mz+Z*.8],[mx-X*.8,my,mz-Z*.8],lo,mid,mid);tri([mx-X*.8,my,mz-Z*.8],[mx+X*.8,my,mz+Z*.8],[tx,h,tz],mid,mid,hi);return [tx,h,tz]}
 // zaspa: niska poduszka śniegu
 function mound(x,z,R,h,n=6){for(let i=0;i<n;i++){const a=i*tau/n,b=(i+1)*tau/n,ra=R*(.8+.4*((i*37%11)/11)),rb=R*(.8+.4*(((i+1)%n*37%11)/11));tri([x+Math.cos(b)*rb,-.12,z+Math.sin(b)*rb],[x+Math.cos(a)*ra,-.12,z+Math.sin(a)*ra],[x,h,z],0xb9cbdc,0xb9cbdc,0xf0f6fb)}}
 // odłamek lodu: trójkątna iglica
 function ice(x,z,an,h,lean,w){const top=[x+Math.cos(an)*lean,h,z+Math.sin(an)*lean],p=i=>[x+Math.cos(an+i*tau/3)*w,-.1,z+Math.sin(an+i*tau/3)*w];for(let i=0;i<3;i++)tri(p(i+1),p(i),top,0x6fb3c8,0x86c3d4,[0xf2fbff,0xcdebf3,0xe2f5fa][i])}
 fn({r,tri,blade,mound,ice,mix});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));return g}
const FROST=[
 // oszronione źdźbła w zaspie
 s=>{s.mound(0,0,1.25,.34);for(let i=0;i<13;i++){const a=i*2.4+s.r(),q=.25+.95*s.r(),h=1.1+1.5*s.r();s.blade(Math.cos(a)*q,Math.sin(a)*q,a+s.r()-.5,h,.35+.55*s.r(),.10,0x566a75,0x93a9b3,0xf3f9fc)}},
 // blade turzyce z oszronionym kłosem
 s=>{for(let i=0;i<11;i++){const a=i*2.4+s.r(),q=.2+1.1*s.r(),h=1.3+1.5*s.r(),t=s.blade(Math.cos(a)*q,Math.sin(a)*q,a,h,.5+.7*s.r(),.085,0x6f6c5c,0xaeab9a,0xf4f5f1);if(i%2===0)s.tri([t[0]-.09,t[1]-.42,t[2]],[t[0]+.09,t[1]-.42,t[2]+.05],[t[0]+Math.cos(a)*.16,t[1]+.16,t[2]+Math.sin(a)*.16],0xd6dcda,0xe6ebea,0xffffff)}},
 // śnieżna poduszka z odłamkami lodu
 s=>{s.mound(.2,-.1,1.7,.55,7);s.mound(-1.1,.8,.8,.3,5);for(let i=0;i<4;i++){const a=i*2.1+s.r();s.ice(Math.cos(a)*(.5+.5*s.r()),Math.sin(a)*(.5+.5*s.r()),a,.8+1.0*s.r(),.3+.2*s.r(),.16+.08*s.r())}for(let i=0;i<5;i++){const a=i*1.3+.7;s.blade(Math.cos(a)*1.1,Math.sin(a)*1.1,a,.9+.7*s.r(),.4,.06,0x7e919a,0xb4c5cc,0xf5fafc)}},
 // lodowe kwiaty: sześć płatków z lodu na niskiej łodydze
 s=>{s.mound(0,0,1.0,.28);for(let f=0;f<3;f++){const a=f*2.2+.4,q=.35+.75*s.r(),x=Math.cos(a)*q,z=Math.sin(a)*q,h=.75+.85*s.r(),R=.46+.2*s.r(),t=s.blade(x,z,a,h,.2,.05,0x7d95a0,0x9fb9c4,0xd7eaf1);
   for(let i=0;i<6;i++){const b=i*tau/6+f,c=Math.cos(b),d=Math.sin(b),w=.17;s.tri([t[0],h-.03,t[2]],[t[0]+c*R*.55-d*w,h+.12,t[2]+d*R*.55+c*w],[t[0]+c*R,h+.30,t[2]+d*R],0x7cc0d6,0xbfe4ef,0xffffff);s.tri([t[0],h-.03,t[2]],[t[0]+c*R,h+.30,t[2]+d*R],[t[0]+c*R*.55+d*w,h+.12,t[2]+d*R*.55-c*w],0x69b0ca,0xffffff,0xa7d5e5)}}
  for(let i=0;i<6;i++){const a=i*1.05;s.blade(Math.cos(a)*.9,Math.sin(a)*.9,a,.8+.8*s.r(),.45,.06,0x7e919a,0xb0c2ca,0xf5fafc)}}
];
// PIASKOWA: rozeta sukulenta i dwa zeschnięte baldachy
const DRY=s=>{
 for(let i=0;i<11;i++){const a=i*2.39996,t=i/11,L=1.25-.55*t,u=.12+.75*t,c=Math.cos(a),d=Math.sin(a),w=.26-.08*t,m=L*.52,A=[0,.05,0],B=[c*m-d*w,u*.55+.05,d*m+c*w],C=[c*m+d*w,u*.55+.05,d*m-c*w],E=[c*L,u+.18,d*L];s.tri(A,B,E,0x55694a,0x7f9468,0xc07a5a);s.tri(A,E,C,0x4d6044,0xc98a66,0x71865c)}
 for(let f=0;f<3;f++){const a=f*2.3+.8,x=Math.cos(a)*(.7+.5*s.r()),z=Math.sin(a)*(.7+.5*s.r()),h=1.7+1.2*s.r(),t=s.blade(x,z,a,h,.3,.045,0x7a5f38,0x9c7b48,0xb8965a);
  for(let i=0;i<9;i++){const b=i*2.39996,e=.15+.8*(i/9),c=Math.cos(b)*Math.sqrt(1-e*e*.8),d=Math.sin(b)*Math.sqrt(1-e*e*.8),l=.5,T1=[t[0]+c*l,h+e*l*.8,t[2]+d*l];s.tri(t,[T1[0]-d*.07,T1[1]-.02,T1[2]+c*.07],[T1[0]+d*.07,T1[1]+.05,T1[2]-c*.07],0x8f6d3c,0xd9b878,0xb06a3c)}}
 for(let i=0;i<4;i++){const a=i*1.7;s.blade(Math.cos(a)*1.3,Math.sin(a)*1.3,a,.9+.8*s.r(),.6,.06,0x8a6d3e,0xb8975a,0xdcc48c)}
};
export function localFlora(bank,b){
 const put=(k,g)=>{bank[k]?.dispose();bank[k]=g};
 if(b.n==='LODOWA'){FROST.forEach((f,k)=>put('grass'+k,tuft(k+1,f)));
  // dalekie kępki: ten sam blady ton co bliskie
  put('tuft',tuft(9,s=>{s.mound(0,0,1.5,.4,5);for(let i=0;i<7;i++){const a=i*2.4;s.blade(Math.cos(a)*1.1,Math.sin(a)*1.1,a,1.5+1.2*s.r(),.6,.17,0x8d9fa7,0xb7c7ce,0xeef5f8)}}))}
 if(b.n==='PIASKOWA'){put('grass3',tuft(21,DRY));
  // dalekie kępki były pojedynczymi żółtymi ostrosłupami; pęk zeschłych źdźbeł w barwie bliskiej trawy
  put('tuft',tuft(23,s=>{for(let i=0;i<9;i++){const a=i*2.4;s.blade(Math.cos(a)*.7,Math.sin(a)*.7,a,1.3+1.3*s.r(),.8,.15,0x8a6a34,0xb08c48,0xd0b36c)}}))}
}
