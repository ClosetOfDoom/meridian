const {open}=require('./lib.cjs');
(async()=>{const s=await open(process.argv[2]);const {p}=s;
 await p.evaluate(()=>step(120));
 const r=await p.evaluate(()=>{const c={};for(const e of F.ships.concat(F.derel)){F.fleet.ensure(e);c[e.type]=(c[e.type]||0)+1}
  return {types:c,total:F.ships.length+F.derel.length,eco:{built:F.eco.built,convoys:F.eco.convoys.length,raids:F.eco.raids.length},hp:F.ships.filter(e=>e.external).slice(0,6).map(e=>[e.type,e.max,e.rad|0])}});
 console.log(JSON.stringify(r));console.log('errors',s.errors.length);await s.close();process.exit(s.errors.length?1:0)})();
