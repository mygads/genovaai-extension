import {spawnSync} from 'node:child_process';
import {readFileSync,readdirSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
const pkg=JSON.parse(readFileSync('package.json','utf8'));
const env={...process.env,VITE_GENOVA_STORE_BUILD:'1'};
const result=process.platform==='win32'?spawnSync('cmd.exe',['/d','/s','/c','npm.cmd run build'],{env,stdio:'inherit'}):spawnSync('npm',['run','build'],{env,stdio:'inherit'});
if(result.status!==0)process.exit(result.status||1);
const manifest=JSON.parse(readFileSync('dist/manifest.json','utf8'));
const equal=(a,b)=>JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
if(manifest.manifest_version!==3||manifest.version!==pkg.version||!equal(manifest.host_permissions||[],['https://genova.genfity.my.id/*'])||!equal(manifest.permissions||[],['contextMenus','storage','activeTab','scripting','sidePanel']))throw Error('Unexpected release permission or version');
if(manifest.key||manifest.externally_connectable||manifest.update_url)throw Error('Unexpected public release manifest field');
function walk(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
for(const p of walk('dist'))if(/(?:\.pem|\.key|\.map|\.env(?:\.|$)|\.tsbuildinfo)$/i.test(p))throw Error('Private/development file in release');
const archive='release/crx-'+pkg.name+'-'+pkg.version+'-store.zip';
if(!existsSync(archive))throw Error('Store ZIP missing');
const bytes=readFileSync(archive),checksum=createHash('sha256').update(bytes).digest('hex');
writeFileSync('release/SHA256SUMS-store.txt',checksum+'  '+path.basename(archive)+'\n');
console.log('STORE_PACKAGE_VERIFIED '+path.basename(archive)+' bytes='+bytes.length+' sha256='+checksum);
