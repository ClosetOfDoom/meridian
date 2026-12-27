#!/usr/bin/env node
// meta.json lasu NEMEI: rozmiary, trójkąty i wierzchołki siatek z plików GLB w assets/forge/nemea_* (node tools/assets/nemea/meta.mjs)
import fs from 'node:fs';import path from 'node:path';
const ROOT='assets/forge',OPIS={
 nemea_olbrzym:'nadkoronowe olbrzymy z korzeniami skarpowymi, 3 odmiany, LOD 0-2; dalej impostory z nemea_atlas/nemea_dal.webp',
 nemea_srodkowe:'drzewa środkowej warstwy, 3 odmiany, LOD 0-2; dalej impostory',
 nemea_podszyt:'młode drzewa (sadzonki, paproć drzewiasta, bananowiec), przewrócone kłody z mchem, paprocie, taro, runo, grzyby świecące, głazy, korzenie, ściółka'};
for(const [n,opis] of Object.entries(OPIS)){
 const f=path.join(ROOT,n,n+'.glb'),b=fs.readFileSync(f),j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString('utf8')),siatki={};let tri=0,wierz=0;
 for(const m of j.meshes){let t=0,w=0;for(const p of m.primitives){t+=j.accessors[p.indices].count/3;w+=j.accessors[p.attributes.POSITION].count}siatki[m.name]=[t,w];tri+=t;wierz+=w}
 fs.writeFileSync(path.join(ROOT,n,'meta.json'),JSON.stringify({nazwa:n,opis,skrypt:'tools/assets/nemea/build.sh (Blender -b: siatka.py, drzewa.py; ziarno w tabeli ROD); własne siatki i tekstury, bez płatnych usług',zrodloBlend:'%LOCALAPPDATA%/meridian-forge3/las-nemei/las-nemei.blend',atlas:'../nemea_atlas/nemea_kolor.webp, nemea_nm.webp (R,G normalna, B prześwit)',poziomyLOD:[{plik:n+'.glb',KB:+(b.length/1024).toFixed(1),trojkaty:tri,wierzcholki:wierz,rozszerzenia:j.extensionsUsed||[]}],siatki:{'// nazwa':['trójkąty','wierzchołki'],...siatki}},null,1).replace(/\[\s+([^[\]{}]*?)\s+\]/g,(_,x)=>'['+x.replace(/\s*\n\s*/g,' ')+']')+'\n');
 console.log(n,Math.round(b.length/1024)+' KB',tri+' tri',Object.keys(siatki).length+' siatek')}
