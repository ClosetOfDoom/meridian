import {model,random,V} from './grove.js';
import {gfx} from './gfx.js';
import {faces,owns,thinned} from './grid.js';
export function horizon(bank,b){
 const D=b.eco===2,J=b.eco===1;
 bank.skyline=model(p=>{
  p('.44,1,1,4',0x60423b,0,9,0,1.8,24,1.8);
  for(let i=0;i<3;i++){
   const a=i*2.094;
   p('bud',D?0x848249:J?0x306451:0x36616b,4*Math.cos(a),20+i*1.6,4*Math.sin(a),7,D?2.8:J?6:9,7)
  }
 });
 bank.scree=model(p=>p('bud',D?0x985139:J?0x516253:0x788d99,0,1,0,6,5,7));
 bank.tuft=model(p=>{for(let i=0;i<4;i++)p('0,1,1,3',D?0xd4a948:J?0x548937:0x85aaa8,Math.cos(i*2)*2,.66,Math.sin(i*2)*2,.88,2.25,.78,.26,i)});
}
// kroki co 32 oczka: rozstawianie rozkładane na klatki (habitat.js scatter); distanceBand = to samo naraz
export const distanceBand=q=>{for(const _ of bandSteps(q));};
export function* bandSteps({n,b,inv,origin,ground,tide,add,J,D,heightAtCell=(g,a,s,x,y,d)=>ground(b,d),only,las,taken}){
 const dir=V(),pos=V();
 for(const grass of only?[only==='tuft']:[false,true]){
  const spacing=grass?11:D?83:J?71:78,R=(grass?600:4500)*gfx.far,N=b.R/spacing;
  let k=0;for(const f of faces(n,R,b.R,N))for(let x=f.x0;x<=f.x1;x++)for(let y=f.y0;y<=f.y1;y++){
   if(!(++k&31))yield;
   if(thinned(x,y,N,b.seed))continue;const {ax,i,j,sign}=f;
   const r=random(Math.imul(x,131071)^Math.imul(y,184231)^b.seed);
   if(r()<(grass?(D?.78:.47):D?.46:.31))continue;
   dir.setComponent(ax,sign).setComponent(i,(x+r())/N).setComponent(j,(y+r())/N).normalize();
   const dist=dir.distanceTo(n)*b.R,min=las&&!grass?-1:grass?46:D?505:J?305:386;
   if(dist>R||dist<min||!owns(f,dir)||taken&&taken(b,dir,grass)||b.pits?.some(p=>dir.distanceTo(p.n)*b.R<p.r*1.05)||!grass&&b.meadow&&dir.distanceTo(b.meadow.n)*b.R<b.meadow.r)continue;
   // dalekie gaje przerzedzane z odlegloscia (sylwetki, Wilderness II), zasieg 4500 j. zostaje
   if(!grass&&dist>1950&&r()<Math.min(.8,(dist-1950)*.00031))continue;
   if(las&&!grass&&las.plan.glade(dir)>.62)continue;
   const h=heightAtCell(grass,ax,sign,x,y,dir);if(h<tide+.7&&!(b.bagno?.waga(dir)>.4))continue; // zalany las stoi w wodzie: korony widać z daleka
   pos.copy(dir).multiplyScalar(h).add(b.ctr).applyMatrix4(inv);
   const s=Math.min(1,min<0?1:(dist-min)/(grass?30:90),(R-dist)/(grass?120:900));
   const tree=!grass&&(r()<(D?.51:J?.91:.75)||!!las); // NEMEA: głazy stawia forest-plan.js
   add(grass?'tuft':tree?'skyline':'scree',pos.x,pos.y-.3,pos.z,s*(.72+r()*.94)*(tree&&J?1.44:1),r()*6.283)
  }
 }
}
