// Deploy MERIDIAN na Netlify — Node 18+ bez zip/tar/python.
// Token: zmienna NETLIFY_TOKEN albo plik %USERPROFILE%\nl\.ntoken (NIGDY w repo). ID strony: .siteid
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import crypto from 'node:crypto';
process.chdir(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')));
let T = process.env.NETLIFY_TOKEN;
if (!T) { const f = path.join(os.homedir(), 'nl', '.ntoken'); if (!fs.existsSync(f)) { console.error('Brak tokena: ustaw NETLIFY_TOKEN albo wrzuć plik ' + f); process.exit(1); } T = fs.readFileSync(f, 'utf8').trim(); }
const H = { Authorization: 'Bearer ' + T };
if (!fs.existsSync('.siteid')) { console.error('Brak .siteid'); process.exit(1); }
const S = fs.readFileSync('.siteid', 'utf8').trim();
const list = ['index.html','mus.js','game.js','free.js','atlas.js','sectors.js','intro.js','dialogues.js','touch.js','motion','assets/music','assets/intro','assets/voice','assets/cosmos','assets/living','assets/meshy','assets/skyjunk.glb','assets/leviathan.glb','assets/p_crystal.glb','assets/p_orb.glb','assets/p_mushroom.glb','assets/p_pillar.glb','assets/p_tree.glb','assets/p_boulder.glb','assets/meridian.glb','assets/apep_head.glb','assets/fenrir_head.glb','assets/meridian_hero.glb',
  ...fs.readdirSync('assets').filter(n => /^b_.*\.glb$/.test(n)).map(n => 'assets/' + n),
  // FORGE/FORGE2: modele .glb (bez .blend, podglądów i meta), a z katalogów lasów, osad i sanktuariów (nemea_atlas, las_<planeta>, osady, sanct_<nazwa>) także atlasy .webp i opisy .json
  ...(fs.existsSync('assets/forge') ? fs.readdirSync('assets/forge').filter(d => fs.statSync('assets/forge/' + d).isDirectory()).flatMap(d => fs.readdirSync('assets/forge/' + d).filter(f => f.endsWith('.glb') || /^(nemea_atlas|las_|osady$|sanct_)/.test(d) && /\.(webp|json)$/.test(f)).map(f => 'assets/forge/' + d + '/' + f)) : [])].filter(p => fs.existsSync(p));
// Wysyłka plik po pliku (skróty SHA-1): Netlify prosi tylko o brakujące i publikuje całość dopiero po ostatnim.
// Jedna paczka zip (174 MB) przekraczała 5-minutowy limit odpowiedzi fetch.
const pliki = []; const dodaj = p => { if (fs.statSync(p).isDirectory()) fs.readdirSync(p).forEach(n => dodaj(p + '/' + n)); else if (!/\.(rej|orig|tmp)$/.test(p)) pliki.push(p); }; list.forEach(dodaj);
const files = {}, wg = new Map(); let bajty = 0;
for (const p of pliki) { const b = fs.readFileSync(p), h = crypto.createHash('sha1').update(b).digest('hex'); files['/' + p] = h; if (!wg.has(h)) wg.set(h, p); bajty += b.length; }
console.log('plików:', pliki.length, (bajty / 1048576).toFixed(1), 'MB');
if (process.argv.includes('--sprawdz')) process.exit(0);
const API = 'https://api.netlify.com/api/v1';
const r = await fetch(`${API}/sites/${S}/deploys`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ files }) });
const d = await r.json(); if (!r.ok) { console.error('deploy odrzucony', r.status, d.message || ''); process.exit(1); }
const kolejka = [...new Set(d.required || [])]; console.log('deploy', d.id, 'do wysłania:', kolejka.length);
const wyslij = async h => { const p = wg.get(h); for (let n = 1; ; n++) { try {
  const u = await fetch(`${API}/deploys/${d.id}/files/${p.split('/').map(encodeURIComponent).join('/')}`, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/octet-stream' }, body: fs.readFileSync(p) });
  if (u.ok) { await u.arrayBuffer(); return; } throw Error('HTTP ' + u.status); } catch (e) { if (n >= 5) throw Error(p + ': ' + e.message); await new Promise(k => setTimeout(k, 1500 * n)); } } };
let gotowe = 0; await Promise.all(Array.from({ length: 6 }, async () => { for (let h; h = kolejka.shift();) { await wyslij(h); if (++gotowe % 50 === 0) console.log('wysłano', gotowe); } }));
let stan; for (let i = 0; i < 90; i++) { stan = await (await fetch(`${API}/deploys/${d.id}`, { headers: H })).json(); if (stan.state === 'ready' || stan.state === 'error') break; await new Promise(k => setTimeout(k, 2000)); }
console.log('deploy', d.id, stan.state, stan.ssl_url || '', stan.error_message || ''); process.exitCode = stan.state === 'ready' ? 0 : 1;
