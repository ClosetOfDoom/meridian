import * as T from 'three';
const V=(...a)=>new T.Vector3(...a),tau=2*Math.PI,sm=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
export const unfinished=b=>b.made&&b.birth<1;
const density=b=>b.density??(b.n==='ZIELONA'?1:b.n==='LODOWA'?.84:.19);
export function air(b,h){
 const u=Math.max(0,h/b.R);
 return density(b)*Math.exp(-u/.051)*(1-sm(.16,.29,u))
}
export function gravity(b,d){
 const mass=b.mass??1,r=b.R*(b.size??1);
 return b.g*mass*(b.R/Math.max(r,d,1))**2*Math.min(1,d/Math.max(.001,r))*(1-sm(2.4,3.3,d/b.R))
}
export function skyLayer(G,F){
 const u={eco:{value:0},axis:{value:V()},sun:{value:G.sunDir},opacity:{value:0},color:{value:new T.Color()},horizon:{value:new T.Color()},time:{value:0},low:{value:0},day:{value:1},far:{value:[new T.Vector4(),new T.Vector4(),new T.Vector4()]},farC:{value:[new T.Vector4(),new T.Vector4(),new T.Vector4()]}};
 const sky=new T.Mesh(new T.SphereGeometry(1,48,32),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.BackSide,uniforms:u,
  vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 d;uniform vec3 axis,sun,color,horizon;uniform float time,opacity,day,low,eco;uniform vec4 far[3],farC[3];
   float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
   float noise(vec3 p){vec3 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec3 i=vec3(1,0,0);
    return mix(mix(mix(hash(a),hash(a+i),f.x),mix(hash(a+i.yxz),hash(a+i+i.yxz),f.x),f.y),
    mix(mix(hash(a+i.zyx),hash(a+i.zyx+i),f.x),mix(hash(a+i.zyx+i.yxz),hash(a+1.),f.x),f.y),f.z);}
   void main(){
    vec3 v=normalize(d);float h=dot(axis,v),s=max(dot(v,sun),0.);
    float horizonK=exp(-max(0.,h)*4.3);
    vec3 air=mix(color,horizon,horizonK);
    air=mix(vec3(.006,.013,.046)+.029*horizonK,air,day);
    air+=vec3(1.,.51,.18)*pow(s,9.)*horizonK*(1.-abs(2.*day-1.));
    air+=vec3(1.,.87,.57)*(pow(s,5000.)*4.+pow(s,49.)*.29)*day;
    // odległe planety na dziennym niebie jak dzienny księżyc: dokładają tylko światło swojej oświetlonej strony, nigdy nie są ciemniejsze od nieba
    for(int i=0;i<3;i++){float c=dot(v,far[i].xyz);if(farC[i].w<=0.||c<=0.)continue;
     vec3 p=(v-far[i].xyz*c)/far[i].w;float r=length(p);if(r>=1.)continue;
     vec3 N=p-far[i].xyz*sqrt(1.-r*r);float lit=smoothstep(-.06,.62,dot(N,sun));
     float m=noise(N*3.2+farC[i].w*7.)*.6+noise(N*7.3)*.28+noise(N*17.)*.12;
     vec3 body=mix(farC[i].rgb*.62,vec3(.96,.97,1.),smoothstep(.42,.66,m));
     air+=body*lit*(.10+.19*sqrt(1.-r*r))*smoothstep(1.,.965,r)*smoothstep(-.02,.30,h)*(1.-.45*horizonK)*day*smoothstep(.55,.9,opacity)*min(1.,farC[i].w);}
    vec3 q=v*3.1/(.37+max(h,0.))+vec3(time*.015,0.,0.);
    float n=noise(q)*.55+noise(q*2.15)*.27+noise(q*5.)*.13+noise(q*11.)*.05;
    float clouds=smoothstep(.53,.72,n)*smoothstep(.0,.17,h)*low;
    air=mix(air,mix(vec3(.045,.065,.14),vec3(.52,.63,.74)+.08*n,day),clouds*.85);
    if(eco>.5){
     float e=dot(axis,sun),tw=1.-smoothstep(.012,.39,abs(e));
     float haze=exp(-max(0.,h)*3.3);
     vec3 rose=mix(vec3(.81,.196,.084),vec3(1.,.47,.135),s);
     vec3 sunset=mix(vec3(.062,.061,.17),rose,pow(haze,.72));
     sunset+=pow(s,14.)*vec3(1.,.41,.115)*.92;
     air=mix(air,sunset,tw*(.68+.21*s));
     air+=clouds*tw*(.25+.75*s)*vec3(.39,.11,.06);
     air+=vec3(1.,.78,.42)*smoothstep(.99951,.99969,s)*smoothstep(-.04,.02,e)*2.8;
     air+=vec3(.022,.048,.077)*(1.-day)*haze;
    }
    gl_FragColor=vec4(air,clamp(opacity*(1.+.45*horizonK),0.,1.));}`
 }));
 sky.frustumCulled=false;sky.renderOrder=18;G.scene.add(sky);
 const far=[],tmp=V(),tint=new T.Color();
 return function(){
  const cam=G.camera;let planet=null,best=1;
  for(const b of F.planets){
   if(b.absT>0||b.cutT>0||unfinished(b))continue;
   const h=cam.position.distanceTo(b.ctr)/b.R-1;
   if(h<best){best=h;planet=b}
  }
  sky.visible=false;F.air=null;
  // chmury własnej planety rysują się po niebie, cudzych pod nim: inaczej nocna strona odległej planety stoi na dziennym niebie jako ciemna, łaciata kula
  for(const b of F.planets)if(b.bands){const o=b===planet&&best<=.32?19:2.2;for(let j=0;j<b.bands.length;j++)b.bands[j].renderOrder=o+j*(o>18?1:.1)}
  if(!planet||best>.32)return;
  const b=planet,n=u.axis.value.subVectors(cam.position,b.ctr).normalize();
  u.eco.value=b.eco||+(b.n==='ZIELONA');u.sun.value=b.sun||G.sunDir;const day=sm(-.21,.23,n.dot(u.sun.value)),a=1-sm(.055,.32,best);
  const thick=b.n!=='PIASKOWA';
  u.opacity.value=a*(b.eco?.68+.32*day:thick?(.78+.22*day):.19+.23*day);
  u.day.value=day;u.time.value=G.S.t;u.low.value=(1-sm(.045,.12,best))*(thick?1:.27);
  u.color.value.setHex(b.eco?b.atm:!thick?0xbb6044:b.n==='ZIELONA'?0x2376d5:0x5b8abd);
  u.horizon.value.setHex(b.eco?b.horizon:!thick?0xffca8b:b.n==='ZIELONA'?0xb8deef:0xdaecff);
  // trzy największe na niebie
  const L=far;L.length=0;for(const o of F.planets)if(o!==b&&!(o.absT>0||o.cutT>0)&&!unfinished(o)&&o.mesh?.visible!==false){const d=tmp.subVectors(o.ctr,cam.position).length(),s=o.R*(o.size??1)/d;if(s>.05&&s<.95)L.push([s,o])}
  L.sort((x,y)=>y[0]-x[0]);for(let i=0;i<3;i++){const e=L[i],w=u.farC.value[i];if(!e){w.w=0;continue}tmp.subVectors(e[1].ctr,cam.position).normalize();u.far.value[i].set(tmp.x,tmp.y,tmp.z,e[0]);tint.set(e[1].atm||0xaabbcc);w.set(tint.r,tint.g,tint.b,1)}
  sky.position.copy(cam.position);sky.scale.setScalar(Math.max(320,b.R*.32));sky.visible=true;
  F.air={world:b.n,opacity:u.opacity.value,layer:b.eco?(best<.14?'TROPOSFERA':best<.195?'STRATOSFERA':best<.24?'MEZOSFERA':best<.29?'TERMOSFERA':'EGZOSFERA'):best<.055?'TROPOSFERA':best<.12?'STRATOSFERA':best<.17?'MEZOSFERA':best<.255?'TERMOSFERA':'EGZOSFERA'};
 }
}
// Lookup on the rendered Three SphereGeometry grid, including polar triangles.
const ray=new T.Ray(),aa=V(),bb=V(),cc=V(),point=V();
export function ground(b,n,fallback){
 if(!b.mesh||unfinished(b))return fallback(b,n);
 const g=b.reference||b.mesh.geometry,p=g.attributes.position;
 const {widthSegments:w,heightSegments:h}=g.parameters;
 const col=Math.min(w-1,Math.floor(((Math.atan2(n.z,-n.x)/tau+1)%1)*w));
 const row=Math.min(h-1,Math.floor(Math.acos(T.MathUtils.clamp(n.y,-1,1))/Math.PI*h));
 const a=row*(w+1)+col;
 ray.direction.copy(n);
 function test(i,j,k){
  return ray.intersectTriangle(aa.fromBufferAttribute(p,i),bb.fromBufferAttribute(p,j),cc.fromBufferAttribute(p,k),false,point)
 }
 // krawędź trójkąta jest łukiem wielkim, a granica wiersza równoleżnikiem: tuż przy niej punkt leży już w sąsiedniej komórce.
 // Bez sprawdzenia sąsiadów wchodziła tu wysokość z funkcji (do 2,7 j. nad siatką): niewidzialny próg pod stopami
 const cell=a=>test(a+1,a,a+w+2)||test(a,a+w+1,a+w+2);
 let hit=cell(a)||row>0&&cell(a-w-1)||row<h-1&&cell(a+w+1);
 if(!hit)for(let i=-1;i<2&&!hit;i++){const y=row+i;if(y<0||y>=h)continue;hit=cell(y*(w+1)+(col+1)%w)||cell(y*(w+1)+(col+w-1)%w)}
 let r=hit?point.length():fallback(b,n);
 if(b.bagno)r=b.bagno.wys(n,r);
 for(const c of b.pits||[])r+=offset(c,n,b.R);
 return b.sea===undefined?r:Math.max(r,b.R*(1+b.sea))
}
/* przesunięcie gruntu przez jeden krater (j.); osady osiadają o tę samą wartość (habitat.js sink) */
export const pitOffset=(c,n,R)=>offset(c,n,R);
function offset(c,n,R){
 let q=n.distanceTo(c.n)*R/c.r;
 if(q>1.3)return 0;
 const a=Math.atan2(c.v.dot(n),c.u.dot(n)),rough=.019*Math.sin(a*7)+.024*Math.sin(13*a)+.031*Math.cos(a*4);
 q*=1+rough*1.52+.049*Math.sin(5*a+q*4)+.021*Math.cos(a*27+q*7);
 if(q>1.3)return 0;
 return c.r*((.113+rough*1.6)*Math.exp(-((q-.88-rough)**2)/.018)-.235*(1-sm(.13,.85,q))+.032*Math.sin(7*a+q*13+2*Math.cos(a*9))*sm(.17,.61,q)*(1-sm(.75,1.22,q)))*(1-sm(1.16,1.3,q))
}
export function excavate(b,normal,power,G,water){
 if(!b||b.sanct||unfinished(b)||b.cutT>0)return;
 const r=33+power*78,base=G.H.pos.clone(),n=normal.clone();window.F?.react?.shock(base,r*1.7,.4+.6*power,null,.6); // rośliny i pył wokół startu (motion/ground-react.js)
 if(!water&&!b.dolina?.over?.(n)){ // skała i lód doliny (motion/valleys.js) zostają całe: sam pył
  b.reference??=b.mesh.geometry;b.pits??=[];
  if(!b.pits.some(c=>n.distanceTo(c.n)*b.R<c.r*.55)){
   if(b.pits.length===8)b.pits.shift();
   const ax=V().crossVectors(n,Math.abs(n.y)<.9?V(0,1,0):V(1,0,0)).normalize();b.pits.push({n,r,u:ax,v:V().crossVectors(n,ax)});b.pitRev=(b.pitRev||0)+1;retessellate(b)
  }
 }
 const u=V().crossVectors(n,Math.abs(n.y)<.94?V(0,1,0):V(1,0,0)).normalize(),v=V().crossVectors(n,u);
 for(let i=0;i<96;i++){
  const a=i/96*tau,d=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
  const pos=base.clone().addScaledVector(d,r*(.2+.65*Math.random()));
  const vel=d.multiplyScalar(24+power*74+Math.random()*39).addScaledVector(n,10+Math.random()*48);
  G.emit(...pos.toArray(),...vel.toArray(),.38+Math.random()*.54,1+Math.random()*3,water?0x9bdcff:i%6?0x98704d:0xffbc56,.85)
 }
}
/* Siatka globu z kraterami. Drobna siatka powstaje tylko w trójkątach przy kraterach; reszta globu to kopia pierwowzoru
   razem z jego normalnymi. Liczenie normalnych całego globu i wpływu kraterów poza ich zasięgiem dawało 200–370 ms
   w klatce startu z planety. */
export function retessellate(b){
 const src=b.reference,P=src.attributes.position.array,K=src.attributes.color.array,I=src.index.array,R=b.R,pits=b.pits||[],bag=b.bagno;
 if(!src.attributes.normal)src.computeVertexNormals();
 const N0=src.attributes.normal.array,d=V(),N=V(),step=Math.min(60,Math.max(22,Math.ceil(R*6/src.parameters.widthSegments/9)));
 const margin=R*8/src.parameters.widthSegments,keep=new Uint32Array(I.length),fine=[],mokre=bag?bag.trojkaty??=niecka(b,I,P):null;let kn=0;
 for(let j=0;j<I.length;j+=3){
  if(mokre?.has(j))continue;
  const o=3*I[j];N.set(P[o],P[o+1],P[o+2]).normalize();let hit=false;
  for(const h of pits)if(N.distanceTo(h.n)*R<h.r*1.35+margin){hit=true;break}
  if(hit)fine.push(j);else{keep[kn++]=I[j];keep[kn++]=I[j+1];keep[kn++]=I[j+2]}
 }
 // trójkąty z listy podzielone na st*st części: wierzchołki pierwowzoru, w niecce bagna już z jej kształtem i barwą mułu
 function podziel(list,st){
  const per=(st+1)*(st+2)/2,n=list.length*per,o={pos:new Float32Array(n*3),col:new Float32Array(n*3),gl:new Float32Array(n*3),w:new Float32Array(n),idx:new Uint32Array(list.length*st*st*3)};let vi=0,ii=0;
  for(const j of list){const a0=3*I[j],b0=3*I[j+1],c0=3*I[j+2];let prev=0;
   for(let a=0;a<=st;a++){const row=vi;
    for(let z=0;z<=st-a;z++){const u=a/st,v=z/st,w=1-u-v,q=3*vi;for(let k=0;k<3;k++){o.pos[q+k]=P[a0+k]*w+P[b0+k]*u+P[c0+k]*v;o.col[q+k]=K[a0+k]*w+K[b0+k]*u+K[c0+k]*v;o.gl[q+k]=N0[a0+k]*w+N0[b0+k]*u+N0[c0+k]*v}
     if(bag){d.set(o.pos[q],o.pos[q+1],o.pos[q+2]);const r=d.length(),f=o.w[vi]=bag.waga(d.divideScalar(r));if(f>0){const s=bag.wys(d,r)/r;o.pos[q]*=s;o.pos[q+1]*=s;o.pos[q+2]*=s;const m=bag.barwa(d,r*s);for(let k=0;k<3;k++)o.col[q+k]+=(m[k]-o.col[q+k])*Math.min(1,f*1.6)}}
     vi++;if(a){o.idx[ii++]=prev+z;o.idx[ii++]=row+z;o.idx[ii++]=prev+z+1;if(z){o.idx[ii++]=prev+z;o.idx[ii++]=row+z-1;o.idx[ii++]=row+z}}}prev=row}}
  return o}
 const bloki=[];if(fine.length)bloki.push(podziel(fine,step));if(mokre)bloki.push(bag.siatka??=podziel([...mokre],72)); // niecka liczona raz: kolejny krater tylko ją kopiuje
 const base=P.length/3;let total=base,ik=kn;for(const o of bloki){total+=o.pos.length/3;ik+=o.idx.length}
 const pos=new Float32Array(total*3),col=new Float32Array(total*3),nor=new Float32Array(total*3),idx=new Uint32Array(ik);
 pos.set(P);col.set(K);nor.set(N0);idx.set(keep.subarray(0,kn));let vb=base,ii=kn;
 for(const B of bloki){const n=B.pos.length/3;pos.set(B.pos,vb*3);col.set(B.col,vb*3);for(let k=0;k<B.idx.length;k++)idx[ii++]=B.idx[k]+vb;
  if(pits.length)for(let i=0;i<n;i++){const o=3*(vb+i);let x=pos[o],y=pos[o+1],q=pos[o+2];d.set(x,y,q).normalize();let shade=1,rock=0,light=0,tkn=false;
   for(const pit of pits){
    const radius=d.distanceTo(pit.n)*R/pit.r;if(radius>1.4)continue; // dalej krater nie zmienia ani wysokości, ani barwy
    tkn=true;const h=offset(pit,d,R);x+=d.x*h;y+=d.y*h;q+=d.z*h;
    const du=pit.u.dot(d),dv=pit.v.dot(d),ang=Math.atan2(dv,du),X=du*R/pit.r,Z=dv*R/pit.r;
    const grit=.45+.23*Math.cos(17*X+12*Z+Math.sin(Z*12))+.25*Math.sin(34*Z-6*Math.cos(X*9));
    const vein=Math.abs(Math.sin(5.5*ang+2.6*radius+Math.sin(7*ang-5*radius)+.32*Math.sin(24*radius+9*ang)));
    const rim=Math.exp(-((radius-.89-.074*Math.sin(ang*5)-.08*grit)**2)/.02);
    light=Math.max(light,.16*rim*(.37+grit)+.065*grit*sm(.22,.62,radius)*(1-sm(.66,.93,radius))+.69*(1-sm(.01,.17,vein))*(1-sm(.45,.88,radius))+.22*(1-sm(.02,.2,radius)));
    rock=Math.max(rock,1-sm(.86,1.09+.18*grit,radius));shade*=1-.7*(1-sm(.45,1.17,radius))}
   if(!tkn)continue;pos[o]=x;pos[o+1]=y;pos[o+2]=q;for(let k=0;k<3;k++){const own=col[o+k]*shade;col[o+k]=own+((light+.028)*LAVA[k]-own)*rock}}
  B.v0=vb;vb+=n}
 for(let t=kn;t<ii;t+=3){
  const a=3*idx[t],e=3*idx[t+1],f=3*idx[t+2],x=pos[f]-pos[e],y=pos[f+1]-pos[e+1],z=pos[f+2]-pos[e+2],X=pos[a]-pos[e],Y=pos[a+1]-pos[e+1],Z=pos[a+2]-pos[e+2];
  const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;
  nor[a]+=nx;nor[a+1]+=ny;nor[a+2]+=nz;nor[e]+=nx;nor[e+1]+=ny;nor[e+2]+=nz;nor[f]+=nx;nor[f+1]+=ny;nor[f+2]+=nz;
 }
 for(let o=3*base;o<nor.length;o+=3){const l=Math.hypot(nor[o],nor[o+1],nor[o+2])||1;nor[o]/=l;nor[o+1]/=l;nor[o+2]/=l}
 // brzeg niecki: gładkie normalne globu, żeby granica drobnych trójkątów nie odcinała się od sąsiadów
 if(mokre){const B=bag.siatka;for(let i=0;i<B.w.length;i++){const f=Math.min(1,B.w[i]*5),o=3*(B.v0+i);if(f<1)for(let k=0;k<3;k++)nor[o+k]=B.gl[3*i+k]*(1-f)+nor[o+k]*f}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));
 g.setIndex(new T.BufferAttribute(idx,1));// kula pierwowzoru z zapasem na wał krateru: liczenie jej od nowa po wszystkich wierzchołkach kosztowało kilka ms w klatce startu
 if(!src.boundingSphere)src.computeBoundingSphere();g.boundingSphere=src.boundingSphere.clone();g.boundingSphere.radius+=.25*Math.max(0,...pits.map(p=>p.r));
 if(b.mesh.geometry!==b.reference)b.mesh.geometry.dispose();
 b.mesh.geometry=g
}
// numery (w indeksie) trójkątów globu, które koło niecki bagna naprawdę przecina
function niecka(b,I,P){const bag=b.bagno,out=new Set(),Q=[V(),V(),V()],e=V(),q=V(),c0=bag.cos-(.05*bag.zas+900)/b.R*bag.zas/b.R*2;
 for(let j=0;j<I.length;j+=3){let blisko=false;for(let k=0;k<3;k++){const o=3*I[j+k];Q[k].set(P[o],P[o+1],P[o+2]).normalize();if(Q[k].dot(bag.n)>c0)blisko=true}if(!blisko)continue;
  for(const v of Q)v.sub(bag.n).multiplyScalar(b.R);let w=true,hit=false;
  for(let k=0;k<3;k++){const a=Q[k];e.subVectors(Q[(k+1)%3],a);const t=T.MathUtils.clamp(-a.dot(e)/(e.lengthSq()||1),0,1);if(q.copy(a).addScaledVector(e,t).length()<bag.zas)hit=true;if(q.crossVectors(a,Q[(k+1)%3]).dot(bag.n)<0)w=false}
  if(hit||w)out.add(j)}
 return out}
const LAVA=[1.65,.55,.19];
