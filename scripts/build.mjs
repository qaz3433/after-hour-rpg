import {mkdir,copyFile,cp,rm} from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});
await mkdir('dist',{recursive:true});
for(const name of ['index.html','config.js','styles.css','world.css','game.js','world.js','world-core.js','multiplayer.js'])await copyFile(name,'dist/'+name);
await cp('assets','dist/assets',{recursive:true});
console.log('Built static RPG in dist/');
