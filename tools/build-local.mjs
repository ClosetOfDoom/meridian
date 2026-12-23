// Lokalny build MERIDIAN: ta sama lista plików co deploy.mjs (czytana z niego – jedno źródło prawdy), paczka zip bez wysyłki.
// node tools/build-local.mjs [plik.zip]   (domyślnie _archiwum/MERIDIAN-build-<commit>.zip)
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..'); process.chdir(root);
const src = fs.readFileSync('deploy.mjs', 'utf8');
const m = src.match(/const list = (\[[\s\S]*?\]\.filter\(p => fs\.existsSync\(p\)\));/); if (!m) { console.error('nie znaleziono listy plików w deploy.mjs'); process.exit(1); }
const list = new Function('fs', 'return ' + m[1])(fs);
const sha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
const dirty = execFileSync('git', ['status', '--porcelain', '--', ...list], { encoding: 'utf8' }).trim();
if (dirty) { console.error('niezatwierdzone zmiany w plikach builda:\n' + dirty); process.exit(1); }
const out = path.resolve(process.argv[2] || path.join('_archiwum', `MERIDIAN-build-${sha}.zip`));
if (fs.existsSync(out)) fs.unlinkSync(out);
execFileSync(process.platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : 'tar', ['-a', '-c', '--exclude', '*.rej', '--exclude', '*.orig', '--exclude', '*.tmp', '-f', out, ...list], { stdio: 'inherit' });
console.log('build', sha, out, (fs.statSync(out).size / 1048576).toFixed(1) + ' MB,', list.length, 'pozycji');
