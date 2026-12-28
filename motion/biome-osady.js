// Światy Pogranicza z osadami: wspólne dla opisów biomu SARGI i VELINA. Las zostawia wolny plac, trakt, domy, targ, rzekę, lądowisko i miejsca (motion/miejsca.js).
// Układ osady ten sam co w habitat.js i settlement.js (x wschód, z południe, te same ziarna domów); NEMEA ma własny opis z polaną „Matki”.
//   opt: sucho (bez rzeki, domy szerzej), rama [[x,z,odmiana,skala]...] drzewa przy wejściu do osady, runo(x,z,c) dodatkowe przerzedzenie
import * as T from 'three';
import {random} from './grove.js';
const V=(...a)=>new T.Vector3(...a),S=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
//        olbrzym środkowe młode kłoda/głaz podszyt drobne
const M={rx:[52,45,33,33,17.5,15],ring:[116,106,100,100,64,64],home:[18,11,7,8,3,2],river:[33,26,20,22,15.6,15],token:[17,10,8,8,5,3]};
export function przyOsadach(b,{sucho=false,rama=[],zapas=0}={}){
 const Q=b.R*1.013,F=()=>globalThis.F,sites=b.sites.map(s=>{const rand=random(s.seed),homes=[];
  for(let j=0;j<10;j++){const a=1.02+j*.462+rand()*.07,r=(j%2&&sucho?92:68)+rand()*25,z=Math.cos(a)*r,px=Math.sin(a)*r,x=!sucho&&px<-24?-88-(j%2)*18:px,sc=.75+rand()*.52;homes.push([x,z,11.86*sc])}
  return {s,axis:s.axis,e:s.east,S:s.east.clone().cross(s.axis),homes,anchors:null}});
 const lc={x:0,z:0,s:null},OBCE={miejsce:true};
 // osada albo miejsce, przy którym leży kierunek d; null = dzicz bez ograniczeń
 const local=d=>{lc.s=null;for(const s of sites){const c=d.dot(s.axis);if(c>.9998){lc.s=s;lc.x=Q*d.dot(s.e)/c;lc.z=Q*d.dot(s.S)/c;return s}}return F().miejsca?.blocked(b,d,70)?OBCE:null};
 function free(s,x,z,c){const h=Math.hypot(x,z);
  if(Math.abs(x)<M.rx[c]&&z>-6&&z<(c<2?224:214))return false;
  if(c>1&&x>24&&x<45&&z>86&&z<134||Math.abs(Math.abs(x)-23.6)<9&&z>36&&z<80)return false;
  if(h<M.ring[c]||Math.abs(h-39)<8)return false;
  if(Math.hypot(x,z+121)<[42,30,22,22,15,13][c])return false;
  if(!sucho&&(z<-100&&z>-166&&Math.abs(x+49)<[52,47,43,43,38,37][c]||Math.abs(x+49)<M.river[c]&&z>-158&&z<278))return false;
  for(const [u,v] of [[-117,48],[76,133],[39,-136]])if(Math.hypot(x-u,z-v)<M.token[c])return false;
  for(const [u,v,r] of s.homes)if(Math.hypot(x-u,z-v)<r+M.home[c])return false;
  return true}
 const at=(s,x,z)=>V().addScaledVector(s.e,x).addScaledVector(s.axis,Q).addScaledVector(s.S,z).normalize();
 function anchors(s){if(!s.s)return [];if(s.anchors)return s.anchors;s.anchors=[];
  for(const [x,z,k,sc] of rama)for(const [u,v] of [[0,0],[10,6],[-8,12],[14,-10],[-14,-8],[0,20],[20,14],[-20,16]]){const X=x+u,Z=z+v;if(!free(s,X,Z,1)||s.homes.some(h=>Math.hypot(X-h[0],Z-h[1])<h[2]+13))continue;s.anchors.push({d:at(s,X,Z),k,sc,x:X,z:Z});break}
  return s.anchors}
 return {lc,local,free,anchors,sites,ok:(s,d,c)=>s===OBCE?!F().miejsca.blocked(b,d,c>3?-6:c<2?14:zapas):free(s,lc.x,lc.z,c),reczne:d=>sites.filter(s=>d.dot(s.axis)>=.9997).flatMap(anchors),at:(i,x,z)=>at(sites[i],x,z),
  runo(d,c){if(!lc.s)return true;const h=Math.hypot(lc.x,lc.z);return !(h<112&&c.t>.30+.5*S(h,80,112))}}}
