import * as T from 'three';
/* Trafienie promienia w siatkę planety. Raycaster z three sprawdza każdy trójkąt globu (250–330 tys.): 32–46 ms na planetę w każdej klatce strzału.
   Tu kolejne trójkąty tworzą paczki z kulą otaczającą; liczone są tylko paczki, przez które promień przechodzi. Wynik ten sam (test godlike/stopy/strzal). */
const N=32,cache=new WeakMap(),inv=new T.Matrix4(),ray=new T.Ray(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),p=new T.Vector3(),slow=new T.Raycaster();
function packs(g){
 const pos=g.attributes.position,had=cache.get(g);if(had&&had.ver===pos.version&&had.I===g.index.array)return had;
 const I=g.index.array;let P=pos.array;
 if(pos.isInterleavedBufferAttribute||pos.normalized||pos.itemSize!==3){P=new Float32Array(pos.count*3);for(let i=0;i<pos.count;i++){P[3*i]=pos.getX(i);P[3*i+1]=pos.getY(i);P[3*i+2]=pos.getZ(i)}} // modele statków mają pozycje przeplecione albo skwantowane
 const n=Math.ceil(I.length/(3*N)),S=new Float32Array(n*4);
 for(let k=0;k<n;k++){const s=k*3*N,e=Math.min(I.length,s+3*N);let x0=1e30,y0=1e30,z0=1e30,x1=-1e30,y1=-1e30,z1=-1e30;
  for(let i=s;i<e;i++){const o=3*I[i],x=P[o],y=P[o+1],z=P[o+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z}
  const o=k*4;S[o]=(x0+x1)/2;S[o+1]=(y0+y1)/2;S[o+2]=(z0+z1)/2;S[o+3]=Math.hypot(x1-x0,y1-y0,z1-z0)/2*1.0001+.02}
 const r={ver:pos.version,I,P,S,n};cache.set(g,r);return r}
/* odległość pierwszego trafienia w świecie (trójkąty od strony zewnętrznej, od near do far) albo Infinity; matrixWorld ma być aktualne */
export function strike(mesh,origin,dir,near,far,both=false){ // both: także tylne ściany (kadłuby z materiałem dwustronnym)
 if(!mesh.geometry.index){slow.set(origin,dir);slow.near=near;slow.far=far;return slow.intersectObject(mesh,false)[0]?.distance??Infinity}
 const {I,P,S,n}=packs(mesh.geometry);inv.copy(mesh.matrixWorld).invert();ray.origin.copy(origin).applyMatrix4(inv);ray.direction.copy(dir).transformDirection(inv);
 const ox=ray.origin.x,oy=ray.origin.y,oz=ray.origin.z,dx=ray.direction.x,dy=ray.direction.y,dz=ray.direction.z;let best=Infinity;
 for(let k=0,o=0;k<n;k++,o+=4){const x=S[o]-ox,y=S[o+1]-oy,z=S[o+2]-oz,r2=S[o+3]*S[o+3],t=x*dx+y*dy+z*dz,l2=x*x+y*y+z*z;
  if(l2-t*t>r2+l2*1e-9||t<0&&l2>r2)continue;
  for(let i=k*3*N,e=Math.min(I.length,i+3*N);i<e;i+=3){a.fromArray(P,3*I[i]);b.fromArray(P,3*I[i+1]);c.fromArray(P,3*I[i+2]);
   if(!ray.intersectTriangle(a,b,c,!both,p))continue;const d=p.applyMatrix4(mesh.matrixWorld).distanceTo(origin);if(d>=near&&d<=far&&d<best)best=d}}
 return best}
