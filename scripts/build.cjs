const fs=require('node:fs');
const path=require('node:path');
const esbuild=require('esbuild');
const SiteSettings=require('../site-settings.js');
const dist=path.join(__dirname,'..','dist');
fs.rmSync(dist,{recursive:true,force:true});fs.mkdirSync(dist,{recursive:true});
for(const name of ['index.html','style.css','main.js','shared.js','theme.js','site-settings.js','media-layout.js','projects.json','profile.json','keywords.json','admin','about']){
 fs.cpSync(path.join(__dirname,'..',name),path.join(dist,name),{recursive:true});
}
// Static fallback is public: exclude hidden CV detail from the served JSON.
const profile=JSON.parse(fs.readFileSync(path.join(dist,'profile.json'),'utf8'));
const current=SiteSettings.splitExperience(profile.experience||[]).current.map(j=>({name:j.name,period:j.period,location:j.location||'',roles:j.roles.map(({title,period})=>({title,period}))}));
const publicProfile=Object.fromEntries(['name','korean_name','title','location','email','intro'].map(k=>[k,profile[k]]));
fs.writeFileSync(path.join(dist,'profile.json'),JSON.stringify({...publicProfile,current,show_experience:false,show_education:false,show_project_period:false,experience:[],education:[]}));
// Static fallback must not expose CMS-controlled text independently of its visibility flags.
const publicProjects=JSON.parse(fs.readFileSync(path.join(dist,'projects.json'),'utf8')).filter(p=>p.published).map(({period,credits,project_note,show_lineup,show_project_note,...p})=>p);
fs.writeFileSync(path.join(dist,'projects.json'),JSON.stringify(publicProjects));
esbuild.buildSync({entryPoints:[path.join(__dirname,'..','admin','blob-client.mjs')],bundle:true,platform:'browser',format:'esm',minify:true,outfile:path.join(dist,'admin','blob-client.js')});
fs.rmSync(path.join(dist,'admin','blob-client.mjs'),{force:true});
