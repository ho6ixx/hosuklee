const fs=require('node:fs');
const path=require('node:path');
const esbuild=require('esbuild');
const dist=path.join(__dirname,'..','dist');
fs.rmSync(dist,{recursive:true,force:true});fs.mkdirSync(dist,{recursive:true});
for(const name of ['index.html','style.css','main.js','shared.js','projects.json','profile.json','keywords.json','admin','about']){
 fs.cpSync(path.join(__dirname,'..',name),path.join(dist,name),{recursive:true});
}
esbuild.buildSync({entryPoints:[path.join(__dirname,'..','admin','blob-client.mjs')],bundle:true,platform:'browser',format:'esm',minify:true,outfile:path.join(dist,'admin','blob-client.js')});
fs.rmSync(path.join(dist,'admin','blob-client.mjs'),{force:true});
