// Test broni w paczce Rozlam duplikuje test/biosfera/weapons.cjs. Zamiast drugiej kopii uruchamiamy wlasciwy test z tymi samymi argumentami.
'use strict';
const {spawnSync}=require('node:child_process'),path=require('node:path');
const r=spawnSync(process.execPath,[path.join(__dirname,'..','biosfera','weapons.cjs'),...process.argv.slice(2)],{stdio:'inherit'});
process.exit(r.status===null?1:r.status);
