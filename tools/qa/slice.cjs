'use strict';
/* Nagranie vertical slice: scenariusze reżysera nagrane w prawdziwej pętli gry (tools/qa/run.cjs --video,
   krok 1/60 s, 30 kl./s w czasie gry), sklejone w jeden film z podpisem każdego ujęcia.
   node tools/qa/slice.cjs <url> --out <plik.mp4> [--work <katalog roboczy>] [--only id,id]
   Wymaga ffmpeg w PATH i zmiennych jak tools/qa/run.cjs. */
const path=require('node:path'),fs=require('node:fs'),{spawnSync}=require('node:child_process');
const argv=process.argv.slice(2),opt=k=>{const i=argv.indexOf('--'+k);return i>=0?argv[i+1]:null};
const url=argv.find(a=>/^https?:/.test(a))||'http://127.0.0.1:4173/';
const OUT=path.resolve(opt('out')||'vertical-slice.mp4'),WORK=path.resolve(opt('work')||path.join(path.dirname(OUT),'slice-work'));
// kolejność fabularna: kosmos -> podróż -> świat -> osada -> walka i destrukcja -> moc -> konsekwencja -> boss
const SHOTS=[
 ['05-flight-steer','Lot między planetami'],['06-ultra','Ultraprędkość'],['22-atmo-entry','Podróż na NEMEĘ'],
 ['11-jungle','Dżungla ZIELONEJ'],['14-wildlife','Fauna NEMEI'],['13b-npc-village','Wódz osady'],
 ['17-defense','Obrona osady'],['23-structural','Posterunek Dominium'],['24-water','Wybrzeże VELIN'],
 ['13-npc','Orion'],['07-charged','Naładowany cios'],['10-beam','Promień słoneczny'],['08-planet-cut','Cięcie planety'],
 ['21-creation','Stwórca'],['19-consequence','Konsekwencja: uchodźcy'],['15-leviathan-spawn','Lewiatan'],['16-leviathan-fight','Walka z Lewiatanem']];
const only=opt('only')?opt('only').split(','):null,shots=SHOTS.filter(s=>!only||only.includes(s[0]));
fs.mkdirSync(WORK,{recursive:true});
const r=spawnSync(process.execPath,[path.join(__dirname,'run.cjs'),url,'--video','--only',shots.map(s=>s[0]).join(','),'--out',WORK,'--sheet',path.join(WORK,'sheets')],{stdio:'inherit',cwd:WORK});
if(r.status!==0){console.error('run.cjs zakończony kodem',r.status);process.exit(1)}
const font='C\\:/Windows/Fonts/segoeuib.ttf',parts=[];
for(const [id,title] of shots){const src=path.join(WORK,id+'.mp4');if(!fs.existsSync(src)){console.error('brak nagrania',id);process.exit(1)}
 const dst=path.join(WORK,'t-'+id+'.mp4'),txt=title.replace(/:/g,'\\:').replace(/'/g,'');
 const f=spawnSync('ffmpeg',['-y','-loglevel','error','-i',src,'-vf',`drawtext=fontfile='${font}':text='${txt}':x=48:y=h-96:fontsize=34:fontcolor=white:borderw=3:bordercolor=black@0.8:alpha='if(lt(t,0.3),t/0.3,if(lt(t,2.6),1,max(0,(3.2-t)/0.6)))'`,'-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-r','30',dst],{stdio:'inherit'});
 if(f.status!==0){console.error('ffmpeg drawtext',id);process.exit(1)}parts.push(dst)}
const list=path.join(WORK,'list.txt');fs.writeFileSync(list,parts.map(p=>"file '"+p.replace(/\\/g,'/')+"'").join('\n'));
// końcowe kodowanie: CRF 26 / slow (ok. 3-4 Mb/s) – film trzymany poza gitem, dysk ograniczony
const c=spawnSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',list,'-c:v','libx264','-preset','slow','-crf','26','-pix_fmt','yuv420p','-movflags','+faststart',OUT],{stdio:'inherit'});
if(c.status!==0){console.error('ffmpeg concat');process.exit(1)}
const pr=spawnSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',OUT],{encoding:'utf8'});
console.log('vertical slice:',OUT,'długość',(+pr.stdout).toFixed(1),'s, ujęć',parts.length,'rozmiar',(fs.statSync(OUT).size/1048576).toFixed(1),'MB');
