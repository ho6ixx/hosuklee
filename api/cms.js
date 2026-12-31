const crypto=require('node:crypto');
const SiteSettings=require('../site-settings.js');
const defaultKeywords=require('../keywords.json');
const mediaTypes=['auto','embed','image','video','link'];
const blobConfigured=()=>!!process.env.BLOB_READ_WRITE_TOKEN;
const schema={PROJECTS:['slug','title','client','period','category','sort_order','published','contributions','credits','keywords','cover_url','media_credits','project_note','show_lineup','show_project_note'],MEDIA:['slug','label','url','type','cover_url','display_mode','width','ratio','cover_mode','auto_cover_url','layout_mode','grid_start','grid_span','grid_break','grid_ratio'],PROFILE:['key','value'],EXPERIENCE:['company','company_period','role','role_period','contributions','location'],EDUCATION:['school','period','detail']};
const displayDefaults={work_heading:'PROJECTS',additional_heading:'INDEPENDENT',music_heading:'MUSIC',work_heading_url:'',additional_heading_url:'',music_heading_url:'',contact_label:'Contact ↗',contact_url:''};
const displayKeys=Object.keys(displayDefaults),linkKeys=['work_heading_url','additional_heading_url','music_heading_url','contact_url'];
const scalar=['name','korean_name','title','location','email','intro'], lists=['expertise','tools','languages'], flags=['show_experience','show_education','show_project_period'];
const str=(v='')=>String(v??'').trim(), lines=v=>str(v).split(/\r?\n/).map(str).filter(Boolean), join=a=>a.join('\n');
const isShown=value=>str(value).toUpperCase()!=='FALSE';
const version=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const error=(status,message)=>Object.assign(new Error(message),{status});
const configured=()=>!!(process.env.GOOGLE_SHEET_ID&&process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL&&process.env.GOOGLE_PRIVATE_KEY);
const adminConfigured=()=>configured()&&str(process.env.ADMIN_PASSWORD).length>=4&&str(process.env.ADMIN_SESSION_SECRET).length>=32;
let accessToken,expires=0;
async function token(){
 if(accessToken&&Date.now()<expires)return accessToken;
 const now=Math.floor(Date.now()/1000), b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
 const payload=b64({alg:'RS256',typ:'JWT'})+'.'+b64({iss:process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,scope:'https://www.googleapis.com/auth/spreadsheets',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3500});
 const signature=crypto.sign('RSA-SHA256',Buffer.from(payload),process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g,'\n')).toString('base64url');
 const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:payload+'.'+signature})});
 if(!r.ok)throw error(502,'Google 인증 설정을 확인해 주세요.'); const data=await r.json();accessToken=data.access_token;expires=Date.now()+(data.expires_in-90)*1000;return accessToken;
}
async function google(path,body){const r=await fetch('https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(process.env.GOOGLE_SHEET_ID)+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+await token(),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});if(!r.ok)throw error(502,'Google Sheets 연결 및 편집 권한을 확인해 주세요.');return r.json();}
const range=k=>k+'!A1:'+String.fromCharCode(64+schema[k].length)+'1000';
async function load(){const q=new URLSearchParams({valueRenderOption:'UNFORMATTED_VALUE'});Object.keys(schema).forEach(k=>q.append('ranges',range(k)));const result=await google('/values:batchGet?'+q);const tabs={};Object.keys(schema).forEach((k,i)=>{const rows=result.valueRanges?.[i]?.values||[];if(schema[k].some((h,j)=>rows[0]?.[j]!==h&&!(!rows[0]?.[j]&&((k==='PROJECTS'&&['keywords','cover_url','media_credits','project_note','show_lineup','show_project_note'].includes(h))||(k==='EXPERIENCE'&&h==='location')||(k==='MEDIA'&&['type','cover_url','display_mode','width','ratio','cover_mode','auto_cover_url','layout_mode','grid_start','grid_span','grid_break','grid_ratio'].includes(h))))))throw error(502,k+' 시트의 헤더가 변경되었습니다.');if(k==='EXPERIENCE')tabs.hasExperienceLocation=rows[0]?.[5]==='location';tabs[k]=rows.slice(1);});return tabs;}
const safeUrl=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}};
// Seed only the previously agreed location examples when reading an unmigrated sheet.
const initialCareerLocation=name=>new Map([['teleport','Seoul'],['makeus (dingo)','Seoul, Tokyo, Bangkok'],['worksout','Seoul'],['appro, inc.','Alabama']]).get(str(name).toLowerCase())||'';
function decode(t){
 const projects=t.PROJECTS.filter(r=>str(r[0])).map(r=>({slug:str(r[0]),title:str(r[1]),client:str(r[2]),period:str(r[3]),category:str(r[4]),sort_order:Number(r[5])||0,published:r[6]===true||str(r[6]).toUpperCase()==='TRUE',contributions:lines(r[7]),credits:str(r[8]),media_credits:str(r[11]),project_note:str(r[12]),show_lineup:isShown(r[13]),show_project_note:isShown(r[14]),cover_url:safeUrl(str(r[10]))?str(r[10]):'',keywords:lines(r[9]).length?lines(r[9]):defaultKeywords[str(r[0])]||[],links:t.MEDIA.filter(m=>str(m[0])===str(r[0])&&safeUrl(str(m[2]))).map(m=>({label:str(m[1]),url:str(m[2]),type:mediaTypes.includes(str(m[3]))?str(m[3]):'auto',cover_url:safeUrl(str(m[4]))?str(m[4]):'',...SiteSettings.mediaOptions({display_mode:str(m[5]),width:str(m[6]),ratio:str(m[7]),cover_mode:str(m[8]),cover_url:str(m[4]),layout_mode:str(m[10]),grid_start:m[11],grid_span:m[12],grid_break:m[13],grid_ratio:m[14]}),auto_cover_url:safeUrl(str(m[9]))?str(m[9]):''}))}));
 if(new Set(projects.map(p=>p.slug)).size!==projects.length)throw error(502,'PROJECTS 시트의 slug 중복을 수정해 주세요.');
 projects.sort((a,b)=>a.sort_order-b.sort_order||a.slug.localeCompare(b.slug));
 const fields=Object.fromEntries(t.PROFILE.map(r=>[str(r[0]),r[1]])),profile={};scalar.forEach(k=>profile[k]=str(fields[k]));displayKeys.forEach(k=>profile[k]=str(fields[k])||displayDefaults[k]);lists.forEach(k=>profile[k]=lines(fields[k]));flags.forEach(k=>profile[k]=fields[k]===true||str(fields[k]).toUpperCase()==='TRUE');Object.assign(profile,SiteSettings.normalize(fields));if(profile.additional_heading==='ADDITIONAL PROJECTS')profile.additional_heading='INDEPENDENT';profile.experience=[];
 for(const r of t.EXPERIENCE){if(!str(r[0]))continue;let job=profile.experience.find(j=>j.name===str(r[0])&&j.period===str(r[1]));if(!job){job={name:str(r[0]),period:str(r[1]),location:str(r[5])||(t.hasExperienceLocation?'':initialCareerLocation(r[0])),roles:[]};profile.experience.push(job);}else if(!job.location&&str(r[5]))job.location=str(r[5]);job.roles.push({title:str(r[2]),period:str(r[3]),bullets:lines(r[4])});}
 profile.education=t.EDUCATION.filter(r=>str(r[0])).map(r=>({name:str(r[0]),period:str(r[1]),detail:str(r[2])}));return {projects,profile};
}
function validText(v,max=500){if(typeof v!=='string'||v.length>max)throw error(400,'입력 길이 또는 형식을 확인해 주세요.');return str(v);}
function validList(v,max=100){if(!Array.isArray(v)||v.length>max)throw error(400,'목록 길이를 확인해 주세요.');return v.map(x=>validText(x,2000)).filter(Boolean);}
function validateProject(p,old=null){if(!p||!/^\w[\w-]{0,99}$/.test(p.slug)||! /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug)||!['work','additional','music'].includes(p.category)||!Number.isInteger(p.sort_order)||p.sort_order<0||p.sort_order>100000||typeof p.published!=='boolean'||['show_lineup','show_project_note'].some(k=>p[k]!==undefined&&typeof p[k]!=='boolean')||!Array.isArray(p.links)||p.links.length>100)throw error(400,'프로젝트 필드를 확인해 주세요.');const x={slug:p.slug,title:validText(p.title,180),client:validText(p.client,150),period:validText(p.period,100),category:p.category,sort_order:p.sort_order,published:p.published,contributions:validList(p.contributions),credits:validText(p.credits),media_credits:validText(p.media_credits??'',2000),project_note:validText(p.project_note??'',3000),show_lineup:p.show_lineup??old?.show_lineup??true,show_project_note:p.show_project_note??old?.show_project_note??true,cover_url:validText(p.cover_url??'',2000),keywords:validList(p.keywords||[],20).map(k=>validText(k,100)),links:p.links.map(l=>{const url=validText(l.url,2000);if(!safeUrl(url))throw error(400,'HTTPS 링크만 입력해 주세요.');const cover_url=validText(l.cover_url??'',2000);if(cover_url&&!safeUrl(cover_url))throw error(400,'대표 이미지에는 HTTPS URL만 입력해 주세요.');const auto_cover_url=validText(l.auto_cover_url??'',2000);if(auto_cover_url&&!safeUrl(auto_cover_url))throw error(400,'자동 대표 이미지 URL을 확인해 주세요.');return {label:validText(l.label),url,type:mediaTypes.includes(l.type)?l.type:'auto',cover_url,auto_cover_url,...SiteSettings.mediaOptions(l)};})};if(x.cover_url&&!safeUrl(x.cover_url))throw error(400,'프로젝트 대표 이미지 HTTPS URL을 확인해 주세요.');if(!x.title||!x.keywords.length)throw error(400,'제목과 키워드를 입력해 주세요.');return x;}
function validDisplayUrl(s){return !s||safeUrl(s)||/^mailto:[^\s@?]+@[^\s@?]+\.[^\s@?]+$/i.test(s);}
function validateProfile(p){if(!p||!Array.isArray(p.experience)||p.experience.length>50||!Array.isArray(p.education)||p.education.length>50)throw error(400,'프로필 형식을 확인해 주세요.');const x={};scalar.forEach(k=>x[k]=validText(p[k],k==='intro'?4000:500));lists.forEach(k=>x[k]=validList(p[k]));displayKeys.forEach(k=>x[k]=validText(p[k]??displayDefaults[k],linkKeys.includes(k)?2000:120)||displayDefaults[k]);if(linkKeys.some(k=>!validDisplayUrl(x[k])))throw error(400,'링크는 HTTPS 또는 mailto: 이메일 주소를 입력해 주세요.');flags.forEach(k=>{if(typeof p[k]!=='boolean')throw error(400,'공개 설정을 확인해 주세요.');x[k]=p[k];});Object.assign(x,SiteSettings.normalize(p));if(x.favicon_url&&!safeUrl(x.favicon_url))throw error(400,'파비콘 HTTPS URL을 확인해 주세요.');x.experience=p.experience.map(j=>{if(!Array.isArray(j.roles)||!j.roles.length||j.roles.length>20)throw error(400,'경력에 직함을 입력해 주세요.');return {name:validText(j.name),period:validText(j.period),location:validText(j.location??'',200).split(',').map(str).filter(Boolean).join(', '),roles:j.roles.map(r=>({title:validText(r.title),period:validText(r.period),bullets:validList(r.bullets)}))};});x.education=p.education.map(e=>({name:validText(e.name),period:validText(e.period),detail:validText(e.detail,2000)}));if(!x.name||!x.title||!x.intro||!/^\S+@\S+\.\S+$/.test(x.email)||x.experience.some(j=>!j.name||j.roles.some(r=>!r.title))||x.education.some(e=>!e.name))throw error(400,'필수 프로필 항목을 확인해 주세요.');return x;}
function writeRows(tab,old,rows){const width=schema[tab].length,n=Math.max(old.length,rows.length);if(n>999)throw error(400,'시트에 데이터가 너무 많습니다.');if(!n)return null;return {range:tab+'!A2:'+String.fromCharCode(64+width)+(n+1),values:Array.from({length:n},(_,i)=>Array.from({length:width},(_,j)=>rows[i]?.[j]??''))};}
function publicProject({contributions,period,credits,project_note,show_lineup,show_project_note,...p},showPeriod){return {...p,...(showPeriod?{period}:{}),...(show_lineup!==false?{credits}:{}),...(show_project_note!==false?{project_note}:{})};}
function projectRow(p){return [p.slug,p.title,p.client,p.period,p.category,p.sort_order,p.published,join(p.contributions),p.credits,join(p.keywords),p.cover_url,p.media_credits,p.project_note,p.show_lineup,p.show_project_note];}
async function save(t,updates){const data=Object.entries(updates).map(([k,v])=>writeRows(k,t[k],v)).filter(Boolean);if(Object.hasOwn(updates,'MEDIA'))data.unshift({range:'MEDIA!D1:O1',values:[schema.MEDIA.slice(3)]});if(Object.hasOwn(updates,'PROJECTS'))data.unshift({range:'PROJECTS!J1:O1',values:[schema.PROJECTS.slice(9)]});if(Object.hasOwn(updates,'EXPERIENCE'))data.unshift({range:'EXPERIENCE!F1',values:[['location']]});if(data.length)await google('/values:batchUpdate',{valueInputOption:'RAW',data});}
const hash=s=>crypto.createHash('sha256').update(String(s)).digest(),equal=(a,b)=>crypto.timingSafeEqual(hash(a),hash(b));
const sign=s=>crypto.createHmac('sha256',process.env.ADMIN_SESSION_SECRET).update(s).digest('base64url');
function cookie(res,value,age){res.setHeader('Set-Cookie',`portfolio_session=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${age}`);}
function session(req){if(!adminConfigured())return false;const c=(req.headers.cookie||'').split(/;\s*/).find(x=>x.startsWith('portfolio_session='))?.slice(18);if(!c)return false;const [stamp,nonce,sig]=c.split('.');return !!(stamp&&nonce&&sig&&Number(stamp)>Date.now()&&equal(sig,sign(stamp+'.'+nonce)));}
const attempts=new Map();
function loginLimit(req){const ip=(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0];const now=Date.now();for(const [k,v] of attempts)if(v.until<now)attempts.delete(k);const a=attempts.get(ip)||{n:0,until:now+600000};a.n++;attempts.set(ip,a);if(a.n>8)throw error(429,'잠시 후 다시 시도해 주세요.');return ip;}
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','no-store');const action=String(req.query?.action||'');const post=req.method==='POST';
 try{
  if(req.method==='GET'&&action==='status')return res.status(200).json({configured:configured(),adminConfigured:adminConfigured(),blobConfigured:blobConfigured()});
  if(!configured())throw error(503,'Google Sheets가 아직 연결되지 않았습니다.');
  if(post&&action==='upload'){
   if(!blobConfigured())throw error(503,'Vercel Blob 저장소가 연결되지 않았습니다.');
   const body=req.body;
   if(body?.type!=='blob.upload-completed'){
    if(req.headers.origin!==`https://${req.headers.host}`||!session(req))throw error(401,'로그인이 필요합니다.');
   }
   const {handleUpload}=await import('@vercel/blob/client');
   try{
    const output=await handleUpload({body,request:req,token:process.env.BLOB_READ_WRITE_TOKEN,
      onBeforeGenerateToken:async(pathname)=>{
        if(!session(req)||req.headers.origin!==`https://${req.headers.host}`)throw Error('Unauthorized');
        if(!/^portfolio\/[a-z0-9-]{1,100}\/[a-zA-Z0-9_.-]{1,180}$/.test(pathname))throw Error('Invalid path');
        return {allowedContentTypes:['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime'],maximumSizeInBytes:50*1024*1024,addRandomSuffix:true,validUntil:Date.now()+5*60*1000};
      },
      onUploadCompleted:async()=>{}
    });
    return res.status(200).json(output);
   }catch{throw error(400,'미디어 업로드를 승인할 수 없습니다.');}
  }
  if(post){if(!String(req.headers['content-type']||'').startsWith('application/json')||req.headers.origin!==`https://${req.headers.host}`)throw error(403,'요청 출처가 올바르지 않습니다.');}
  if(post&&action==='login'){if(!adminConfigured())throw error(503,'관리자 인증 설정이 필요합니다.');const ip=loginLimit(req);if(typeof req.body?.password!=='string'||!equal(req.body.password,process.env.ADMIN_PASSWORD))throw error(401,'비밀번호가 올바르지 않습니다.');attempts.delete(ip);const s=(Date.now()+7200000)+'.'+crypto.randomBytes(24).toString('base64url');cookie(res,s+'.'+sign(s),7200);return res.status(200).json({ok:true});}
  if(post&&action==='logout'){cookie(res,'',0);return res.status(200).json({ok:true});}
  const isPublic=req.method==='GET'&&action==='public';if(!isPublic&&!session(req))throw error(401,'로그인이 필요합니다.');
  if(post&&action==='thumbnail'){
   const url=validText(req.body?.url,2000);if(!safeUrl(url))throw error(400,'HTTPS URL을 확인해 주세요.');
   let cover='';try{cover=await require('../thumbnail.js').thumbnail(url);}catch{}
   return res.status(200).json({cover_url:cover});
  }
  const t=await load(),{projects,profile}=decode(t),adminData=()=>({projects:projects.map(p=>({...p,version:version(p)})),profile,profileVersion:version(profile)});
  if(isPublic){
   const current=SiteSettings.splitExperience(profile.experience).current.map(j=>({name:j.name,period:j.period,location:j.location,roles:j.roles.map(r=>({title:r.title,period:r.period}))}));
   const publicProfile={...Object.fromEntries([...scalar,...displayKeys,...flags,...Object.keys(SiteSettings.defaults)].map(k=>[k,profile[k]])),current,experience:profile.show_experience?profile.experience:[],education:profile.show_education?profile.education:[]};
   return res.status(200).json({projects:projects.filter(p=>p.published).map(p=>publicProject(p,profile.show_project_period)),profile:publicProfile});
  }
  if(req.method==='GET'&&action==='admin')return res.status(200).json(adminData());
  if(!post)throw error(405,'지원되지 않는 요청입니다.');const b=req.body||{};
  if(action==='reorder-projects'){
   const group=projects.filter(p=>p.category===b.category);
   if(!['work','additional','music'].includes(b.category)||!Array.isArray(b.order)||b.order.length!==group.length||new Set(b.order.map(x=>x?.slug)).size!==group.length)throw error(409,'프로젝트 목록이 변경되었습니다. 새로고침 후 다시 시도해 주세요.');
   const bySlug=new Map(group.map(p=>[p.slug,p]));
   const ordered=b.order.map(x=>{const p=bySlug.get(x?.slug);if(!p||version(p)!==x.version)throw error(409,'프로젝트 목록이 변경되었습니다. 새로고침 후 다시 시도해 주세요.');return p;});
   const data=[],changed=[];
   ordered.forEach((p,i)=>{
    const sort_order=(i+1)*10;
    if(p.sort_order===sort_order)return;
    const rowIndex=t.PROJECTS.findIndex(r=>str(r[0])===p.slug);
    if(rowIndex<0)throw error(409,'프로젝트를 찾을 수 없습니다.');
    data.push({range:'PROJECTS!F'+(rowIndex+2),values:[[sort_order]]});
    const next={...p,sort_order};changed.push({slug:p.slug,sort_order,version:version(next)});
   });
   if(data.length)await google('/values:batchUpdate',{valueInputOption:'RAW',data});
   return res.status(200).json({ok:true,changed});
  }
  if(action==='save-project'||action==='delete-project'){
   const slug=action==='delete-project'?b.slug:b.previousSlug;const old=projects.find(p=>p.slug===slug);
   if(slug&&(!old||version(old)!==b.expected))throw error(409,'시트에서 내용이 변경되었습니다. 새로고침 후 다시 편집해 주세요.');
   const p=action==='save-project'?validateProject(b.project,old):null;
   if(p&&p.slug!==slug&&(projects.some(x=>x.slug===p.slug)||t.MEDIA.some(r=>str(r[0])===p.slug)))throw error(409,'이미 사용 중인 URL slug입니다. 다른 이름을 입력해 주세요.');
   if(!p&&!old)throw error(404,'프로젝트를 찾을 수 없습니다.');
   const rows=t.PROJECTS.slice(),i=rows.findIndex(r=>str(r[0])===slug);if(p){if(i>=0)rows[i]=projectRow(p);else rows.push(projectRow(p));}else rows.splice(i,1);
   const media=t.MEDIA.filter(r=>str(r[0])!==(slug||p.slug));if(p)media.push(...p.links.map(l=>[p.slug,l.label,l.url,l.type,l.cover_url,l.display_mode,l.width,l.ratio,l.cover_mode,l.auto_cover_url,l.layout_mode,l.grid_start,l.grid_span,l.grid_break,l.grid_ratio]));await save(t,{PROJECTS:rows,MEDIA:media});
  }else if(action==='save-profile'){
   if(b.expected!==version(profile))throw error(409,'시트에서 프로필이 변경되었습니다. 새로고침 후 다시 편집해 주세요.');const p=validateProfile(b.content);await save(t,{PROFILE:[...scalar.map(k=>[k,p[k]]),...displayKeys.map(k=>[k,p[k]]),...lists.map(k=>[k,join(p[k])]),...flags.map(k=>[k,p[k]]),...Object.keys(SiteSettings.defaults).map(k=>[k,p[k]]),...t.PROFILE.filter(r=>![...scalar,...displayKeys,...lists,...flags,...Object.keys(SiteSettings.defaults)].includes(str(r[0])))],EXPERIENCE:p.experience.flatMap(j=>j.roles.map(r=>[j.name,j.period,r.title,r.period,join(r.bullets),j.location])),EDUCATION:p.education.map(e=>[e.name,e.period,e.detail])});
  }else throw error(404,'지원되지 않는 요청입니다.');return res.status(200).json({ok:true});
 }catch(e){return res.status(e.status||500).json({message:e.status?e.message:'CMS 요청을 처리할 수 없습니다.'});}
};
