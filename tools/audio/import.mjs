/* Import nagrania do gry: node tools/audio/import.mjs <plik wav|mp3|flac|ogg|m4a> <id utworu> --composer "…" --license "…" [--source "…"] [--bpm N] [--loop start,end] [--stem nazwa:od:pełna]
   Mierzy głośność (EBU R128), wylicza wyrównanie do celu z manifestu, proponuje pętlę (pomija ciszę na końcach), koduje do MP3 192 kb/s, gdy trzeba,
   i wpisuje plik do assets/music/soundtrack.json. Oryginał zostaje nietknięty. Bez --composer i --license odmawia. Wymaga ffmpeg.
   --stem: dodaje ścieżkę zamiast pełnego miksu, np. --stem bas:0.3:0.5 (napięcie, od którego wchodzi i przy którym gra w pełni). --dry: tylko pomiar. */
import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),dir=path.join(root,'assets/music'),mf=path.join(dir,'soundtrack.json');
const [src,id,...rest]=process.argv.slice(2),opt=k=>{const i=rest.indexOf('--'+k);return i<0?null:rest[i+1]||''},die=m=>{console.error(m);process.exit(1)};
const man=JSON.parse(fs.readFileSync(mf,'utf8')),t=man.tracks.find(x=>x.id===id);
if(!src||!fs.existsSync(src))die('Brak pliku źródłowego. Użycie: node tools/audio/import.mjs <plik> <id>');if(!t)die('Nieznany utwór „'+id+'”. Dostępne: '+man.tracks.map(x=>x.id).join(', '));
const run=(c,a)=>{const r=spawnSync(c,a,{maxBuffer:1<<28});if(r.error)die('Brak programu '+c);return r};
const pr=JSON.parse(run('ffprobe',['-v','error','-show_entries','format=duration:stream=codec_name,codec_type,channels','-of','json',src]).stdout||'{}'),au=pr.streams?.find(s=>s.codec_type==='audio');if(!au)die('W pliku nie ma dźwięku');
const dur=+pr.format.duration,m=run('ffmpeg',['-hide_banner','-nostats','-i',src,'-map','0:a:0','-af','ebur128=peak=true:framelog=quiet','-f','null','-']).stderr.toString(),lufs=+(/Integrated loudness:[\s\S]*?I:\s*(-?[\d.]+)/.exec(m)||[])[1],peak=+(/True peak:[\s\S]*?Peak:\s*(-?[\d.]+)/.exec(m)||[])[1];
if(!Number.isFinite(lufs))die('Nie udało się zmierzyć głośności');
const pcm=run('ffmpeg',['-v','error','-i',src,'-map','0:a:0','-ac','1','-ar','8000','-f','s16le','-']).stdout,E=[];for(let i=0;i+4000<=pcm.length;i+=4000){let s=0;for(let j=i;j<i+4000;j+=2){const v=pcm.readInt16LE(j);s+=v*v}E.push(20*Math.log10(Math.max(1e-5,Math.sqrt(s/2000)/32768)))}
const thr=lufs-14;let a=E.findIndex(v=>v>thr),b=E.length-1;while(b>0&&E[b]<thr)b--;const lp=opt('loop')?.split(',').map(Number),ls=lp?lp[0]:Math.max(0,a)*.25,le=lp?lp[1]:Math.min(dur,(b+1)*.25);if(!(le-ls>4)||le>dur+.01)die('Pętla '+ls+'–'+le+' s jest nieprawidłowa');
const gain=+Math.min(1.4,Math.pow(10,(man.targetLufs-lufs)/20)).toFixed(3),stem=opt('stem');
const info={plik:path.basename(src),kodek:au.codec_name,czas:+dur.toFixed(2),LUFS:lufs,szczyt_dBTP:peak,wzmocnienie:gain,pętla:[ls,le]};console.log(JSON.stringify(info,null,1));if(peak>-.1)console.warn('uwaga: szczyt '+peak+' dBTP, możliwe przesterowanie w nagraniu');
if(rest.includes('--dry'))process.exit(0);
const comp=opt('composer'),lic=opt('license');if(!comp||!lic)die('Podaj --composer i --license: do gry trafiają tylko nagrania o znanym autorze i prawach.');
const copy=au.codec_name==='mp3',name=id+(stem?'.'+stem.split(':')[0].replace(/[^\w-]/g,''):'')+'.mp3',out=path.join(dir,name);if(path.resolve(src)!==out){const r=run('ffmpeg',['-v','error','-y','-i',src,'-map','0:a:0','-map_metadata','-1',...(copy?['-c:a','copy']:['-c:a','libmp3lame','-b:a','192k','-ar','44100']),out]);if(r.status)die(r.stderr.toString())}
Object.assign(t,{composer:comp,license:lic});if(!stem||opt('source'))t.source=opt('source')||path.basename(src);if(opt('bpm'))t.bpm=+opt('bpm');
if(stem){const [n,f='0',u=f]=stem.split(':');t.stems=[...(t.stems||[]).filter(x=>x.name!==n),{name:n,file:name,from:+f,full:+u}];if(!t.file)console.log('Utwór wejdzie do gry, gdy dodasz też pełny miks (bez --stem).')}
else Object.assign(t,{file:name,duration:+dur.toFixed(2),loopStart:ls,loopEnd:le,lufs,gain});
fs.writeFileSync(mf,JSON.stringify(man,null,1));console.log('zapisano',name,'→',id,'· stany:',t.states.join(', '));
