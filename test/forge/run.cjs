'use strict';
// Regresja FORGE: kazdy model z assets/forge/* przechodzi asset-validate w three r160 wzgledem oryginalu i sciezki ladowania gry.
// node test/forge/run.cjs      (NODE_PATH z playwright, MERIDIAN_CHROME, test/compat/node_modules jak w tools/assets/README.md)
const {spawnSync}=require('child_process'),path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..','..');
const cases=[
 {n:'animal_grazer',ref:'assets/meshy/animal_grazer.glb',args:['--game','cast','--clips','walk,run,idle']},
 {n:'tree_broad',ref:'assets/meshy/tree_broad.glb',args:['--game','tree']},
 {n:'b_orion',ref:'assets/living/b_orion.glb',args:['--game','being','--clips','Rest,Greet,Speak']},
 // FORGE2: nowe drzewa proceduralne i luk - bez --ref (nowe modele; proporcje celowo inne niz drzewa Meshy)
 {n:'tree_ancient',args:['--game','tree']},
 {n:'tree_canopy',args:['--game','tree']},
 {n:'tree_desert',args:['--game','tree']},
 {n:'stellar_bow',args:['--clips','Rest,Draw,Release']},
 // FORGE3: warianty sylwetki na wspolnym szkielecie oryginalu, statki, Duch Slonca
 ...['nemea','sarga','velin'].map(k=>({n:'npc_'+k,ref:'assets/meshy/npc_'+k+'.glb',args:['--game','cast','--clips','walk,run','--base','body0']})),
 {n:'animal_herd',ref:'assets/forge/animal_grazer/animal_grazer.glb',args:['--game','cast','--clips','walk,run,idle','--base','body0']},
 {n:'freighter',args:[]},{n:'satellite',args:[]},{n:'miner',args:[]},{n:'sun_spirit',args:['--view','gora']},
];
let fail=0;
for(const c of cases){
 const dir=path.join(root,'assets','forge',c.n),meta=JSON.parse(fs.readFileSync(path.join(dir,'meta.json'),'utf8'));
 const files=meta.poziomyLOD.map(l=>path.join(dir,l.plik));
 if(!files.length||files.some(f=>!fs.existsSync(f))){console.log('FAIL '+c.n+': brak plikow z meta.json');fail++;continue}
 const r=spawnSync(process.execPath,[path.join(root,'tools','assets','asset-validate.cjs'),...files,...(c.ref?['--ref',path.join(root,c.ref)]:[]),...c.args,'--json'],{encoding:'utf8',maxBuffer:64<<20});
 let res;try{res=JSON.parse(r.stdout)}catch{console.log('FAIL '+c.n+': '+(r.stderr||r.stdout).slice(0,400));fail++;continue}
 for(const v of res){
  const bad=v.checks.filter(x=>!x.ok);
  console.log(`${v.ok?'PASS':'FAIL'} ${c.n}/${v.info.plik.split('/').pop()}: ${v.info.trojkaty} tri, ${v.checks.length} sprawdzen${bad.length?' | '+bad.map(x=>x.name+' '+JSON.stringify(x.info)).join('; '):''}`);
  if(!v.ok)fail++;
 }
 // meta.json musi zgadzac sie z plikami (trojkaty LOD0 i obecnosc klipow z kontraktu gry)
 const lod0=res[0];
 if(lod0&&lod0.info.trojkaty!==meta.poziomyLOD[0].trojkaty){console.log(`FAIL ${c.n}: meta.json ${meta.poziomyLOD[0].trojkaty} tri, plik ${lod0.info.trojkaty}`);fail++}
}
console.log(fail?`FAIL (${fail})`:'PASS');process.exitCode=fail?1:0;
