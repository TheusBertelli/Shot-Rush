import {existsSync,mkdirSync,copyFileSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url)), dest=join(root,'public','vendor');mkdirSync(dest,{recursive:true});
for(const [source,target] of [['build/three.module.js','three.module.js'],['LICENSE','THREE-LICENSE.txt']]){
 const file=join(dest,target);if(!existsSync(file)){copyFileSync(join(root,'node_modules','three',source),file);}
}
if(statSync(join(dest,'three.module.js')).size<400000||statSync(join(dest,'THREE-LICENSE.txt')).size<100)throw Error('Three.js local incompleto.');
console.log('Three.js e licença disponíveis.');
