import http from 'http';import fs from 'fs';import path from 'path';
const root=process.argv[2],port=+process.argv[3]||4173;
const mt={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.ogg':'audio/ogg','.opus':'audio/ogg','.m4a':'audio/mp4','.wav':'audio/wav','.mp4':'video/mp4','.css':'text/css'};
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(root,p);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
const h={'content-type':mt[path.extname(f)]||'application/octet-stream','cache-control':'no-store','accept-ranges':'bytes'},z=fs.statSync(f).size,m=/^bytes=(\d+)-(\d*)$/.exec(q.headers.range||'');
// zakresy jak na Netlify: bez nich <audio> nie umie zacząć od środka utworu
if(m&&+m[1]<z){const a=+m[1],b=m[2]?Math.min(+m[2],z-1):z-1;r.writeHead(206,{...h,'content-range':`bytes ${a}-${b}/${z}`,'content-length':b-a+1});return fs.createReadStream(f,{start:a,end:b}).pipe(r)}
r.writeHead(200,{...h,'content-length':z});fs.createReadStream(f).pipe(r)}).listen(port,'127.0.0.1',()=>console.log('serving',port));
