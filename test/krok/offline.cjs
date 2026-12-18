const fs=require('node:fs'),path=require('node:path');
module.exports=async(p,address)=>{
 const url=new URL(address);
 if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw Error('Local only');
 const root=path.resolve(process.env.MERIDIAN_THREE||path.join(__dirname,'three'));
 const prefix='https://cdn.jsdelivr.net/npm/three@0.160.0/';
 await p.route('**/*',route=>{
  const u=new URL(route.request().url());
  if(u.origin===url.origin||['data:','blob:'].includes(u.protocol))return route.continue();
  if(!u.href.startsWith(prefix))return route.abort();
  const file=path.resolve(root,u.href.substring(prefix.length).split('?')[0]);
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
  return route.fulfill({path:file,headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})
 });
}
