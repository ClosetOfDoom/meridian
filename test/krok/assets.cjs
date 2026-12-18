const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [src,out]=process.argv.slice(2);
assert(src&&out,'node assets.cjs SOURCE EXTRACTED_BUILD');
assert.notEqual(fs.realpathSync(src),fs.realpathSync(out),'Select the actual unpacked build');
for(const [dir,min] of [['assets/cosmos',8],['assets/living',11],['motion',1]]){
 const names=fs.readdirSync(path.join(src,dir),{recursive:true}).filter(x=>/\.(glb|gltf|bin|ktx2|webp|png|jpe?g|js|mjs)$/i.test(x));
 if(dir!=='motion')assert(names.filter(x=>/\.gl(b|tf)$/i.test(x)).length>=min,'incomplete source '+dir);
 else for(const file of ['forge.js','gravity.mjs','corona.js','grove.js','habitat.js','frontier.js','terra.js'])assert(names.includes(file),'missing source '+file);
 for(const name of names){
 const rel=path.join(dir,name),a=fs.readFileSync(path.join(src,rel)),b=fs.readFileSync(path.join(out,rel));
 assert(a.length&&a.equals(b),'missing or modified '+rel);
 if(/\.glb$/i.test(name))assert(b.toString('ascii',0,4)==='glTF'&&b.readUInt32LE(8)===b.length,'invalid GLB '+rel)
 }
 console.log('PASS',dir,names.length)
}
