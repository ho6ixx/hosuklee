const {el,safeUrl,projects,config,request,mediaCard}=Portfolio;
const ADMIN_EMAIL="ho6ixx@gmail.com";
const $=id=>document.getElementById(id),login=$('login'),editor=$('editor'),status=$('status'),workspace=$('workspace');
let rows=[],active=null,token=null;
const profileEditor=$('profile-editor');
const setStatus=s=>{status.textContent=s;};
function linkRow(link={label:'',url:''}){
 const row=el('div','link-row'),label=el('input'),url=el('input'),remove=el('button','btn secondary','삭제');
 label.placeholder='표시 이름';label.value=link.label;label.setAttribute('aria-label','링크 표시 이름');
 url.type='url';url.placeholder='https://…';url.value=link.url;url.required=true;url.setAttribute('aria-label','링크 URL');
 remove.type='button';remove.addEventListener('click',()=>row.remove()); row.append(label,url,remove);$('link-list').append(row);
}
function list(){
 const root=$('project-list');root.replaceChildren();
 rows.sort((a,b)=>a.sort_order-b.sort_order||a.slug.localeCompare(b.slug)).forEach(p=>{const b=el('button',active===p.slug?'current':'',p.title+(p.published?'':' · Draft'));b.type='button';b.addEventListener('click',()=>open(p));root.append(b);});
}
function open(p=null){
 if(!token)return;
 active=p?.slug||null;profileEditor.hidden=true;editor.hidden=false;$('preview-area').hidden=true;$('editor-title').textContent=p?'프로젝트 편집':'새 프로젝트';
 const d=p||{title:'',slug:'',client:'',period:'',category:'work',sort_order:rows.length*10,contributions:[],links:[],credits:'',published:false};
 for(const k of ['title','slug','client','period','category','sort_order','credits'])editor.elements[k].value=d[k]??'';
 editor.elements.slug.readOnly=!!p;editor.elements.contributions.value=(d.contributions||[]).join('\n');editor.elements.published.checked=!!d.published;
 $('link-list').replaceChildren();(d.links||[]).forEach(linkRow);$('delete').hidden=!p;list();
}
function readForm(){
 const f=editor.elements, links=Array.from($('link-list').children).map(row=>({label:row.children[0].value.trim(),url:row.children[1].value.trim()}));
 if(links.some(l=>!safeUrl(l.url)))throw Error('링크에는 유효한 HTTPS URL을 입력해 주세요.');
 return {slug:f.slug.value.trim(),title:f.title.value.trim(),client:f.client.value.trim(),period:f.period.value.trim(),category:f.category.value,sort_order:Number(f.sort_order.value),contributions:f.contributions.value.split('\n').map(s=>s.trim()).filter(Boolean),links,credits:f.credits.value.trim(),published:f.published.checked};
}
async function refresh(){
 if(!token)throw Error('로그인이 필요합니다.');
 rows=await projects(token);
 list();workspace.hidden=false;
}
function handle(error){setStatus(error.message||'오류가 발생했습니다.');if(error.status===401)signout();}
function signout(){token=null;rows=[];active=null;workspace.hidden=true;editor.hidden=true;profileEditor.hidden=true;editor.reset();$('link-list').replaceChildren();$('preview-area').replaceChildren();$('project-list').replaceChildren();$('profile-fields').replaceChildren();$('logout').hidden=true;login.hidden=false;login.reset();}
login.addEventListener('submit',async e=>{
 e.preventDefault();setStatus('로그인 중…');
 try{
  const result=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email:ADMIN_EMAIL,password:login.elements.password.value}});
  token=result.access_token;
  if(!token)throw Error('인증이 실패했습니다.');
  const allowed=await request('/rest/v1/portfolio_admins?select=user_id',{token});
  if(!allowed?.length){token=null;throw Error('관리자 권한이 없는 계정입니다.');}
  await refresh();login.reset();login.hidden=true;$('logout').hidden=false;setStatus('');
 }catch(err){signout();setStatus('로그인 실패: 비밀번호 또는 관리자 설정을 확인해 주세요.');}
});
$('logout').addEventListener('click',async()=>{try{if(token)await request('/auth/v1/logout',{method:'POST',token});}catch{}signout();});
$('add-project').addEventListener('click',()=>open());$('add-link').addEventListener('click',()=>linkRow());
editor.addEventListener('submit',async e=>{
 e.preventDefault();setStatus('저장 중…');
 try{
  const data=readForm();if(!data.title||!data.contributions.length)throw Error('제목과 프로젝트 내용을 입력해 주세요.');
  if(!token)throw Error('로그인이 필요합니다.');
  if(active){const saved=await request('/rest/v1/portfolio_projects?slug=eq.'+encodeURIComponent(active),{method:'PATCH',token,body:data,prefer:'return=representation'});if(!saved?.length)throw Error('저장 권한이 없거나 프로젝트가 삭제되었습니다.');}
  else await request('/rest/v1/portfolio_projects',{method:'POST',token,body:data,prefer:'return=representation'});
  await refresh();open(rows.find(p=>p.slug===data.slug));setStatus('저장되었습니다.');
 }catch(err){handle(err);}
});
$('delete').addEventListener('click',async()=>{
 if(!active||!confirm('이 프로젝트를 삭제할까요?'))return;
 try{
  if(!token)throw Error('로그인이 필요합니다.');
  {const deleted=await request('/rest/v1/portfolio_projects?slug=eq.'+encodeURIComponent(active),{method:'DELETE',token,prefer:'return=representation'});if(!deleted?.length)throw Error('삭제 권한이 없거나 프로젝트가 이미 삭제되었습니다.');}
  active=null;editor.hidden=true;await refresh();setStatus('삭제되었습니다.');
 }catch(err){handle(err);}
});
$('preview').addEventListener('click',()=>{
 try{const d=readForm(),root=$('preview-area'),details=el('ul','contributions'),media=el('div','media-grid');d.contributions.forEach(s=>details.append(el('li','',s)));d.links.forEach(l=>{const card=mediaCard(l);if(card)media.append(card);});root.replaceChildren(el('h2','',d.title),details);if(d.credits)root.append(el('p','credits',d.credits));root.append(media);root.hidden=false;}catch(err){handle(err);}
});
// Fail closed: without a configured auth backend this page cannot display editing controls.
(async()=>{const c=await config();if(c?.url&&c?.key){$('login-submit').disabled=false;}else{$('notice').hidden=false;$('notice').textContent='관리자 인증은 아직 활성화되지 않았습니다. Supabase 연결 후 비밀번호로 로그인할 수 있습니다.';}})().catch(handle);
const lines=v=>String(v||'').split('\n').map(x=>x.trim()).filter(Boolean);
function field(label,value='',multiline=false){
 const wrap=el('label','profile-field',label),input=el(multiline?'textarea':'input');
 input.value=value;wrap.append(input);return {wrap,input};
}
function action(label,fn){const b=el('button','btn secondary',label);b.type='button';b.addEventListener('click',fn);return b;}
let profileRead=null;
function renderProfileEditor(p){
 const root=$('profile-fields');root.replaceChildren();
 const inputs={},sections={};
 for(const [k,label] of [['name','영문 이름'],['korean_name','한글 이름'],['title','직함'],['location','지역'],['email','이메일'],['intro','소개문']]){
   const f=field(label,p[k]||'',k==='intro');inputs[k]=f.input;root.append(f.wrap);
 }
 for(const [k,label] of [['expertise','전문 분야 (줄마다 하나)'],['tools','툴 및 기술 (줄마다 하나)'],['languages','언어 (줄마다 하나)']]){
   const f=field(label,(p[k]||[]).join('\n'),true);sections[k]=f.input;root.append(f.wrap);
 }
 const experience=el('fieldset'),jobs=el('div');experience.append(el('legend','','경력'),jobs);
 function jobRow(job={}){
   const row=el('div','profile-edit-row');const name=field('회사',job.name||''),period=field('재직 기간',job.period||''),roles=el('div');
   row.append(name.wrap,period.wrap,roles);
   function roleRow(role={}){
     const box=el('div','profile-role-edit'),title=field('직함',role.title||''),rp=field('기간 (선택)',role.period||''),bullets=field('업무 (줄마다 하나)',(role.bullets||[]).join('\n'),true);
     box.append(title.wrap,rp.wrap,bullets.wrap,action('직함 삭제',()=>box.remove()));
     box.read=()=>({title:title.input.value.trim(),period:rp.input.value.trim(),bullets:lines(bullets.input.value)});roles.append(box);
   }
   (job.roles||[]).forEach(roleRow);row.append(action('+ 직함 추가',()=>roleRow()),action('회사 삭제',()=>row.remove()));
   row.read=()=>({name:name.input.value.trim(),period:period.input.value.trim(),roles:Array.from(roles.children).map(r=>r.read())});jobs.append(row);
 }
 (p.experience||[]).forEach(jobRow);experience.append(action('+ 경력 추가',()=>jobRow()));root.append(experience);
 const education=el('fieldset'),schools=el('div');education.append(el('legend','','학력'),schools);
 function schoolRow(s={}){
   const row=el('div','profile-edit-row'),name=field('학교명',s.name||''),period=field('기간',s.period||''),detail=field('전공 및 내용',s.detail||'');
   row.append(name.wrap,period.wrap,detail.wrap,action('학력 삭제',()=>row.remove()));
   row.read=()=>({name:name.input.value.trim(),period:period.input.value.trim(),detail:detail.input.value.trim()});schools.append(row);
 }
 (p.education||[]).forEach(schoolRow);education.append(action('+ 학력 추가',()=>schoolRow()));root.append(education);
 profileRead=()=>({...Object.fromEntries(Object.entries(inputs).map(([k,input])=>[k,input.value.trim()])),...Object.fromEntries(Object.entries(sections).map(([k,input])=>[k,lines(input.value)])),experience:Array.from(jobs.children).map(j=>j.read()),education:Array.from(schools.children).map(j=>j.read())});
}
$('edit-profile').addEventListener('click',async()=>{
 if(!token)return;
 try{const p=await Portfolio.profile(token);active=null;editor.hidden=true;list();renderProfileEditor(p);profileEditor.hidden=false;setStatus('');}catch(err){handle(err);}
});
profileEditor.addEventListener('submit',async e=>{
 e.preventDefault();
 try{
   if(!token||!profileRead)throw Error('로그인이 필요합니다.');
   const content=profileRead();
   if(!content.name||!content.title||!content.intro||!/^\S+@\S+\.\S+$/.test(content.email))throw Error('이름, 직함, 소개문 및 이메일을 확인해 주세요.');
   const saved=await request('/rest/v1/portfolio_profile?id=eq.main',{method:'PATCH',token,body:{content},prefer:'return=representation'});
   if(!saved?.length)throw Error('프로필 저장 권한이 없습니다.');
   setStatus('프로필이 저장되었습니다.');
 }catch(err){handle(err);}
});
