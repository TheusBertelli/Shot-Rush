import {existsSync,statSync,readFileSync} from 'node:fs';
import {pythonCommand} from '../../desktop/server-process.mjs';
const [major,minor]=process.versions.node.split('.').map(Number);
if(major<22||(major===22&&minor<12))throw Error('Node.js 22.12 ou superior necessario.');
pythonCommand(false);
if(process.argv.includes('--prepared')){
 for(const p of ['node_modules/electron/dist/electron.exe','public/vendor/three.module.js','public/vendor/THREE-LICENSE.txt'])if(!existsSync(p))throw Error(`Recurso ausente: ${p}. Execute preparar_desktop.bat.`);
 const pkg=JSON.parse(readFileSync('package.json','utf8'));
 for(const [name,version] of Object.entries(pkg.devDependencies)){const meta=`node_modules/${name}/package.json`;if(!existsSync(meta)||JSON.parse(readFileSync(meta,'utf8')).version!==version)throw Error(`Dependencia ${name} ${version} ausente ou desatualizada. Execute npm install em ambiente autorizado.`);}
 if(statSync('public/vendor/three.module.js').size<400000||statSync('public/vendor/THREE-LICENSE.txt').size<100)throw Error('Three.js local incompleto.');
}
console.log('Pre-requisitos desktop OK.');
