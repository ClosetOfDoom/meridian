/* Stała siatka kierunków na sześcianie. Oczka ściany zagęszczają się od jej środka ku rogom (rzut środkowy), a zasięg zbioru ma być
   okrągły w metrach, nie w oczkach: okno liczone jest dokładnie dla czapy o promieniu dist, osobno na każdej ścianie, której czapa dotyka.
   Oczko należy do tej ściany, na którą naprawdę pada (owns), więc zbiór w danym miejscu nie zależy od tego, z której strony się doszło. */
const lim=(p,q,s)=>{ // zakres p/q w czapie o sinusie promienia s
 const r=Math.hypot(p,q);if(r<=s*1.0001)return [-1,1];
 const f=Math.atan2(p,q),a=Math.asin(s/r),lo=f-a,hi=f+a;
 return [lo<=-Math.PI/4?-1:Math.tan(Math.min(lo,Math.PI/4)),hi>=Math.PI/4?1:Math.tan(Math.max(hi,-Math.PI/4))]
};
// ściany w zasięgu dist (cięciwa) wokół kierunku n; N – liczba oczek na jednostkę ściany
export function faces(n,dist,R,N){
 const out=[],half=Math.min(1,dist/R/2),s=Math.sin(Math.min(Math.PI/2,2*Math.asin(half)));
 for(let ax=0;ax<3;ax++)for(const sign of [1,-1]){
  const q=n.getComponent(ax)*sign,i=(ax+1)%3,j=(ax+2)%3;if(q<=-s)continue;
  const u=lim(n.getComponent(i),q,s),v=lim(n.getComponent(j),q,s);
  if(u[0]>=1||u[1]<=-1||v[0]>=1||v[1]<=-1)continue;
  out.push({ax,sign,i,j,x0:Math.floor(u[0]*N)-1,x1:Math.floor(u[1]*N)+1,y0:Math.floor(v[0]*N)-1,y1:Math.floor(v[1]*N)+1})
 }
 return out
}
export const owns=(f,d)=>{const a=Math.abs(d.getComponent(f.ax));return a>=Math.abs(d.getComponent(f.i))&&a>=Math.abs(d.getComponent(f.j))&&d.getComponent(f.ax)*f.sign>0};
/* Wyrównanie gęstości: oczko (x,y) odpada ze stałą dla niego szansą tak, by gęstość nigdzie nie przekraczała DENS razy gęstości ze środka ściany
   (bez tego w rogach jest 5,2 raza gęściej i partie instancji się przepełniają). */
const DENS=1.6;
export function thinned(x,y,N,seed){
 const u=x/N,v=y/N,g=1+u*u+v*v,k=DENS/(g*Math.sqrt(g));
 if(k>=1)return false;let h=Math.imul(x,374761393)^Math.imul(y,668265263)^seed;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296>k
}
