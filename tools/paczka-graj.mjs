// Paczka do grania na komputerze: pliki builda + serwer + GRAJ.cmd. node tools/paczka-graj.mjs   (po node tools/build-local.mjs)
// Wynik: _archiwum/MERIDIAN-graj-<commit>.zip; rozpakuj, uruchom GRAJ.cmd (potrzebny Node.js).
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {execFileSync as run} from 'node:child_process';
const root=path.resolve(import.meta.dirname,'..'),sha=run('git',['rev-parse','--short','HEAD'],{cwd:root,encoding:'utf8'}).trim(),dir=path.join(root,'_archiwum'),zip=path.join(dir,`MERIDIAN-build-${sha}.zip`),out=path.join(dir,`MERIDIAN-graj-${sha}.zip`);
if(!fs.existsSync(zip)){console.error('najpierw node tools/build-local.mjs: brak '+zip);process.exit(1)}
if(fs.existsSync(out)){console.error('już istnieje: '+out);process.exit(1)}
const tar=process.platform==='win32'?path.join(process.env.SystemRoot||'C:\\Windows','System32','tar.exe'):'tar',tmp=fs.mkdtempSync(path.join(os.tmpdir(),'meridian-graj-')),gra=path.join(tmp,'MERIDIAN');fs.mkdirSync(gra);
try{
 run(tar,['-xf',zip,'-C',gra]);fs.copyFileSync(path.join(root,'test/serve.mjs'),path.join(gra,'serwer.mjs'));
 fs.writeFileSync(path.join(gra,'GRAJ.cmd'),['@echo off','cd /d "%~dp0"','where node >nul 2>nul || (echo Potrzebny Node.js: https://nodejs.org & pause & exit /b 1)','start "" http://localhost:4300/','echo Gra dziala, dopoki to okno jest otwarte. Zamknij okno, aby skonczyc.','node serwer.mjs "%cd%" 4300','pause',''].join('\r\n'));
 run(tar,['-a','-c','-f',out,'-C',tmp,'MERIDIAN'])
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
console.log(out,(fs.statSync(out).size/1048576).toFixed(1)+' MB')
