import {readdirSync} from 'node:fs';import {spawnSync} from 'node:child_process';import path from 'node:path';
function walk(dir){for(const name of readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,name.name);if(name.isDirectory())walk(p);else if(p.endsWith('.js')){const r=spawnSync(process.execPath,['--check',p],{stdio:'inherit'});if(r.status!==0)process.exit(1)}}}
for(const dir of ['api','server','public','scripts','tests'])walk(dir);console.log('Syntax checks passed.');
