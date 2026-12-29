const {el,safeUrl,projects,config,request,seed,mediaCard}=Portfolio;
const $=id=>document.getElementById(id),login=$('login'),editor=$('editor'),status=$('status'),workspace=$('workspace');
let rows=[],active=null,token=null,demo=false;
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
 active=p?.slug||null;editor.hidden=false;$('preview-area').hidden=true;$('editor-title').textContent=p?'프로젝트 편집':'새 프로젝트';
 const d=p||{title:'',slug:'',client:'',period:'',category:'work',sort_order:rows.length*10,contributions:[],links:[],published:false};
 for(const k of ['title','slug','client','period','category','sort_order'])editor.elements[k].value=d[k]??'';
 editor.elements.slug.readOnly=!!p;editor.elements.contributions.value=(d.contributions||[]).join('\n');editor.elements.published.checked=!!d.published;
 $('link-list').replaceChildren();(d.links||[]).forEach(linkRow);$('delete').hidden=!p;list();
}
function readForm(){
 const f=editor.elements, links=Array.from($('link-list').children).map(row=>({label:row.children[0].value.trim(),url:row.children[1].value.trim()}));
 if(links.some(l=>!safeUrl(l.url)))throw Error('링크에는 유효한 HTTPS URL을 입력해 주세요.');
 return {slug:f.slug.value.trim(),title:f.title.value.trim(),client:f.client.value.trim(),period:f.period.value.trim(),category:f.category.value,sort_order:Number(f.sort_order.value),contributions:f.contributions.value.split('\n').map(s=>s.trim()).filter(Boolean),links,published:f.published.checked};
}
async function refresh(){
 if(demo){try{rows=JSON.parse(localStorage.getItem('hosuk-portfolio-demo')||'null')||await seed();}catch{rows=await seed();}}
 else rows=await projects(token);
 list();workspace.hidden=false;
}
function handle(error){setStatus(error.message||'오류가 발생했습니다.');if(error.status===401&&!demo)signout();}
function signout(){token=null;rows=[];workspace.hidden=true;editor.hidden=true;$('logout').hidden=true;login.hidden=false;}
login.addEventListener('submit',async e=>{
 e.preventDefault();setStatus('로그인 중…');
 try{
  const result=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email:login.elements.email.value,password:login.elements.password.value}});
  token=result.access_token;
  const allowed=await request('/rest/v1/portfolio_admins?select=user_id',{token});
  if(!allowed?.length){token=null;throw Error('관리자 권한이 없는 계정입니다.');}
  login.reset();login.hidden=true;$('logout').hidden=false;await refresh();setStatus('');
 }catch(err){handle(err);}
});
$('logout').addEventListener('click',async()=>{try{if(token)await request('/auth/v1/logout',{method:'POST',token});}catch{}signout();});
$('add-project').addEventListener('click',()=>open());$('add-link').addEventListener('click',()=>linkRow());
editor.addEventListener('submit',async e=>{
 e.preventDefault();setStatus('저장 중…');
 try{
  const data=readForm();if(!data.title||!data.contributions.length)throw Error('제목과 프로젝트 내용을 입력해 주세요.');
  if(demo){if(!active&&rows.some(p=>p.slug===data.slug))throw Error('이미 존재하는 URL입니다.');rows=rows.filter(p=>p.slug!==active);rows.push(data);localStorage.setItem('hosuk-portfolio-demo',JSON.stringify(rows));}
  else if(active){const saved=await request('/rest/v1/portfolio_projects?slug=eq.'+encodeURIComponent(active),{method:'PATCH',token,body:data,prefer:'return=representation'});if(!saved?.length)throw Error('저장 권한이 없거나 프로젝트가 삭제되었습니다.');}
  else await request('/rest/v1/portfolio_projects',{method:'POST',token,body:data,prefer:'return=representation'});
  await refresh();open(rows.find(p=>p.slug===data.slug));setStatus(demo?'이 브라우저의 데모에만 저장되었습니다.':'저장되었습니다.');
 }catch(err){handle(err);}
});
$('delete').addEventListener('click',async()=>{
 if(!active||!confirm('이 프로젝트를 삭제할까요?'))return;
 try{
  if(demo){rows=rows.filter(p=>p.slug!==active);localStorage.setItem('hosuk-portfolio-demo',JSON.stringify(rows));}
  else {const deleted=await request('/rest/v1/portfolio_projects?slug=eq.'+encodeURIComponent(active),{method:'DELETE',token,prefer:'return=representation'});if(!deleted?.length)throw Error('삭제 권한이 없거나 프로젝트가 이미 삭제되었습니다.');}
  active=null;editor.hidden=true;await refresh();setStatus('삭제되었습니다.');
 }catch(err){handle(err);}
});
$('preview').addEventListener('click',()=>{
 try{const d=readForm(),root=$('preview-area'),details=el('ul','contributions'),media=el('div','media-grid');d.contributions.forEach(s=>details.append(el('li','',s)));d.links.forEach(l=>{const card=mediaCard(l);if(card)media.append(card);});root.replaceChildren(el('h2','',d.title),details,media);root.hidden=false;}catch(err){handle(err);}
});
(async()=>{const c=await config();if(c?.url&&c?.key){login.hidden=false;}else{demo=true;$('notice').hidden=false;$('notice').textContent='DEMO — Supabase 연결 전입니다. 편집은 현재 브라우저에만 저장되며 공개 사이트에 반영되지 않습니다.';await refresh();}})().catch(handle);
