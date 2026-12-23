#!/usr/bin/env node
// forge-meta: meta.json dla poprawionego modelu w assets/forge/<nazwa>/ (zrodlo, zmiany, LOD-y, rozmiary, skala, orientacja,
// kosci i klipy w porownaniu z oryginalem, wynik asset-validate).
// node tools/assets/forge-meta.mjs --name n --orig assets/x.glb --dir assets/forge/n --notes notatki.json --validate wynik.json --opt raport.json
import fs from 'fs';
import path from 'path';
import {inspect} from './asset-inspect.mjs';
const a=process.argv.slice(2),opt=k=>{const i=a.indexOf(k);return i>=0?a[i+1]:null};
const name=opt('--name'),dir=opt('--dir'),orig=opt('--orig');
const notes=JSON.parse(fs.readFileSync(opt('--notes'),'utf8'));
const val=opt('--validate')?JSON.parse(fs.readFileSync(opt('--validate'),'utf8')):null;
const optRep=opt('--opt')?JSON.parse(fs.readFileSync(opt('--opt'),'utf8')):null;
const o=inspect(orig);
// tylko pliki z raportu optymalizacji (w katalogu moga lezec stare, nieuzywane LOD-y)
const glbs=optRep?optRep.poziomy.map(p=>p.plik):fs.readdirSync(dir).filter(f=>f.endsWith('.glb')).sort();
const lv=glbs.map(f=>{const r=inspect(path.join(dir,f));return {plik:f,KB:r.KB,trojkaty:r.trojkaty,wierzcholki:r.wierzcholki,tekstury:r.tekstury.map(t=>`${t.fmt} ${t.w}x${t.h} ${t.KB} KB`),rozszerzenia:r.rozszerzenia.uzyte,bbox:r.bbox.rozmiar}});
const main=inspect(path.join(dir,name+'.glb'));
const names=r=>r.skory.flatMap(s=>s.nazwyKosci);
const blend=path.join(dir,name+'.blend');
const meta={
 nazwa:name,
 zrodlo:{plik:orig.replace(/\\/g,'/'),KB:o.KB,trojkaty:o.trojkaty,wierzcholki:o.wierzcholki,materialy:o.materialy.length,tekstury:o.tekstury.map(t=>`${t.fmt} ${t.w}x${t.h} ${t.KB} KB`),kosci:o.kosci,klipy:o.klipy.map(k=>k.nazwa)},
 zrodloBlend:fs.existsSync(blend)?{plik:path.basename(blend),KB:+(fs.statSync(blend).size/1024).toFixed(1),kompresja:true}:null,
 zmiany:notes.zmiany,
 skrypt:notes.skrypt,
 poziomyLOD:lv,
 skala:{obwiedniaOryginal:o.bbox.rozmiar,obwiedniaNowa:main.bbox.rozmiar,jednostki:'metry modelu (jak oryginal); gra normalizuje wysokosc w kodzie'},
 orientacja:notes.orientacja||'+Y w gore, przod modelu +Z (jak oryginal)',
 kosci:{oryginal:names(o),nowe:names(main),zgodne:JSON.stringify([...names(o)].sort())===JSON.stringify([...names(main)].sort()),uwaga:notes.uwagaKosci||null},
 klipy:{oryginal:o.klipy.map(k=>({nazwa:k.nazwa,s:k.s})),nowe:main.klipy.map(k=>({nazwa:k.nazwa,s:k.s})),uwaga:notes.uwagaKlipy||null},
 material:main.materialy,
 rozmiar:{oryginalKB:o.KB,nowyKB:main.KB,zmianaProc:+(100*(main.KB/o.KB-1)).toFixed(1),wszystkieGlbKB:+lv.reduce((s,x)=>s+x.KB,0).toFixed(1)},
 optymalizacja:optRep,
 walidacja:val?val.map(v=>({plik:v.info.plik.split('/').pop(),ok:v.ok,gpu:v.info.gpu,three:v.info.three,trojkaty:v.info.trojkaty,msWczytania:v.info.msWczytania,testy:v.checks.map(c=>(c.ok?'ok ':'FAIL ')+c.name)})):null,
 integracja:notes.integracja||null
};
fs.writeFileSync(path.join(dir,'meta.json'),JSON.stringify(meta,null,1)+'\n');
console.log('meta.json', name, 'LOD:', lv.map(l=>l.plik+' '+l.trojkaty+' tri '+l.KB+' KB').join('; '));
