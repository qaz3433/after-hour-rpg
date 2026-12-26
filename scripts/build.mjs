import {mkdir,copyFile,cp,rm,readFile,writeFile} from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});
await mkdir('dist',{recursive:true});
for(const name of ['index.html','config.js','styles.css','world.css','game.js','world.js','world-core.js','multiplayer.js','learning-core.js','learning.js','manifest.webmanifest','sw.js'])await copyFile(name,'dist/'+name);
await cp('assets','dist/assets',{recursive:true});
await cp('icons','dist/icons',{recursive:true});
const data=JSON.parse(await readFile('content/english-cases.json','utf8'));
await writeFile('dist/learning-data.js','window.AfterHoursEnglishData='+JSON.stringify(data).replaceAll('<','\\u003c')+';\n');
console.log('Built static RPG in dist/');
