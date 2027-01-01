// Deploy MERIDIAN na Netlify — Node 18+ i tar.exe (Windows 10+), bez zip/python.
// Token: zmienna NETLIFY_TOKEN albo plik %USERPROFILE%\nl\.ntoken (NIGDY w repo). ID strony: .siteid
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process';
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
const zip = path.join(os.tmpdir(), 'mer-deploy.zip'); if (fs.existsSync(zip)) fs.unlinkSync(zip);
execFileSync('tar', ['-a', '-c', '--exclude', '*.rej', '--exclude', '*.orig', '--exclude', '*.tmp', '-f', zip, ...list], { stdio: 'inherit' });
console.log('zip:', (fs.statSync(zip).size / 1048576).toFixed(1), 'MB,', list.length, 'pozycji');
const r = await fetch(`https://api.netlify.com/api/v1/sites/${S}/deploys`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/zip' }, body: fs.readFileSync(zip) });
const d = await r.json();
console.log('deploy', d.id, d.state, d.ssl_url || d.message || '');
