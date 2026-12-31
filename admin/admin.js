const {el,safeUrl,config,api,mediaCard}=Portfolio;
const $=id=>document.getElementById(id),login=$('login'),editor=$('editor'),status=$('status'),workspace=$('workspace');
let rows=[],active=null,authorized=false,activeVersion=null,profileData=null,profileVersion=null,blobAvailable=false;
const profileEditor=$('profile-editor');
let projectDirty=false,settingsDirty=false,currentView='projects',settingsTab='home',settingsPanels=null,settingsSaving=false;
function setView(view){
 currentView=view;$('project-nav').hidden=view!=='projects';
 const byView={projects:'open-projects',home:'edit-profile',about:'edit-about',site:'edit-site',media:'open-media-library'};
 for(const id of Object.values(byView)){$(id).classList.toggle('current',id===byView[view]);$(id).setAttribute('aria-current',id===byView[view]?'page':'false');}
}
function maySwitch(){
 if(uploading||writingProject||reordering||settingsSaving)return false;
 if((!editor.hidden&&projectDirty)||(!profileEditor.hidden&&settingsDirty))return confirm('저장하지 않은 변경 사항이 있습니다. 변경을 취소하고 이동할까요?');
 return true;
}
window.addEventListener('beforeunload',e=>{if(projectDirty||settingsDirty){e.preventDefault();e.returnValue='';}});
editor.addEventListener('input',()=>{projectDirty=true;});editor.addEventListener('change',()=>{projectDirty=true;});
profileEditor.addEventListener('input',()=>{settingsDirty=true;});profileEditor.addEventListener('change',()=>{settingsDirty=true;});

const setStatus=s=>{status.textContent=s;document.querySelectorAll('.toolbar-status').forEach(e=>e.textContent=s);};
// Generate a still from a user-supplied video file, without uploading audio or reading external social videos.
function videoPoster(source){
 return new Promise((resolve,reject)=>{
  const local=source instanceof File,video=el('video'),objectUrl=local?URL.createObjectURL(source):source;let done=false;
  const finish=(err,file)=>{if(done)return;done=true;clearTimeout(timer);video.removeAttribute('src');video.load();if(local)URL.revokeObjectURL(objectUrl);err?reject(err):resolve(file);};
  const timer=setTimeout(()=>finish(Error('썸네일 생성 시간 초과')),10000);
  if(!local)video.crossOrigin='anonymous';video.muted=true;video.preload='auto';video.playsInline=true;
  function capture(){try{const canvas=el('canvas'),scale=Math.min(1,1280/video.videoWidth);canvas.width=Math.max(1,Math.round(video.videoWidth*scale));canvas.height=Math.max(1,Math.round(video.videoHeight*scale));canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);canvas.toBlob(b=>b?finish(null,new File([b],'video-cover.jpg',{type:'image/jpeg'})):finish(Error('썸네일 생성 실패')),'image/jpeg',.88);}catch(e){finish(e);}}
  video.addEventListener('loadeddata',()=>{if(video.duration>1){video.currentTime=Math.min(1,video.duration/3);}else capture();},{once:true});
  video.addEventListener('seeked',capture,{once:true});video.addEventListener('error',()=>finish(Error('지원되지 않는 영상 형식')),{once:true});video.src=objectUrl;
 });
}
let thumbnailQueue=Promise.resolve();

function linkRow(link={label:'',url:'',type:'auto'}){
 const row=el('div','media-editor-row'),label=el('input'),url=el('input'),type=el('select'),actions=el('div','actions');
 label.placeholder='표시 이름';label.value=link.label;label.setAttribute('aria-label','미디어 이름');
 url.type='url';url.placeholder='https://… (Google Maps 퍼가기 HTML도 가능)';url.value=link.url;url.required=true;url.setAttribute('aria-label','미디어 URL');
 for(const [v,n] of [['auto','자동'],['embed','임베드'],['image','이미지'],['video','영상'],['link','외부 링크']]){const option=el('option','',n);option.value=v;type.append(option);}
 type.value=link.type||'auto';type.setAttribute('aria-label','미디어 종류');
 for(const [name,fn] of [['↑',()=>{if(row.previousElementSibling)row.parentNode.insertBefore(row,row.previousElementSibling)}],['↓',()=>{if(row.nextElementSibling)row.parentNode.insertBefore(row.nextElementSibling,row)}],['삭제',()=>row.remove()]]){const b=el('button','btn secondary',name);b.type='button';b.addEventListener('click',()=>{projectDirty=true;fn();});actions.append(b);}
 const details=el('details','cover-editor'),summary=el('summary','mini','대표 이미지 / 표시 방식 / 크기'),cover=el('input'),file=el('input'),uploadButton=el('button','btn secondary','대표 이미지 업로드'),uploadRow=el('div','cover-upload-row');
 cover.type='url';cover.placeholder='https://… 대표 이미지 URL';cover.value=link.cover_url||'';cover.maxLength=2000;cover.setAttribute('aria-label','대표 이미지 URL');
 const coverMode=el('select'),autoButton=el('button','btn secondary','자동 썸네일 가져오기'),removeButton=el('button','btn secondary','대표 이미지 제거'),previewRoot=el('div'),note=el('p','mini');
 for(const [v,n] of [['auto','자동 썸네일'],['manual','직접 등록 / URL'],['none','대표 이미지 없음']]){const option=el('option','',n);option.value=v;coverMode.append(option);}
 coverMode.value=SiteSettings.mediaOptions(link).cover_mode;coverMode.setAttribute('aria-label','대표 이미지 방식');
 row.autoCover=link.auto_cover_url||'';row.coverMode=coverMode;let lastUrl=url.value;
 const item=()=>({url:url.value,type:type.value,cover_url:cover.value,auto_cover_url:row.autoCover,cover_mode:coverMode.value});
 const updatePreview=()=>{const sources=Portfolio.coverSources(item());previewRoot.replaceChildren();if(sources.length){const img=el('img','cover-preview');img.alt='대표 이미지 미리보기';img.referrerPolicy='no-referrer';previewRoot.append(img);Portfolio.loadCover(img,sources,()=>img.remove());}summary.textContent='대표 이미지 / 표시 방식 · '+({auto:'자동',manual:'직접 등록',none:'없음'}[coverMode.value]);note.textContent=coverMode.value==='none'?'대표 이미지 없이 표시됩니다.':coverMode.value==='manual'?'선택한 이미지를 우선 사용합니다.':'자동 이미지가 없으면 텍스트 커버가 표시됩니다.';};
 function autoLookup(force=false){
   const target=url.value.trim(),u=safeUrl(target);if(!u||coverMode.value!=='auto'||!authorized)return;
   const provider=Portfolio.provider(target),kind=Portfolio.mediaType(item());
   if(Portfolio.coverSources({...item(),auto_cover_url:''}).length||row.autoCover&&!force){updatePreview();if(force)setStatus('자동 썸네일을 적용했습니다. 저장해 주세요.');return;}
   if(['Instagram','TikTok','Google Maps'].includes(provider?.name)||kind==='image'){if(force)setStatus('이 미디어는 자동 썸네일이 제공되지 않습니다.');return;}
   if(kind==='video'){
    if(!force)return;
    if(!blobAvailable||!u.hostname.endsWith('.public.blob.vercel-storage.com')){setStatus('직접 업로드한 영상만 자동 프레임 추출을 지원합니다.');return;}
    const slug=editor.elements.slug.value.trim();if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))return;
    if(uploading||writingProject||reordering)return;
    uploading=true;autoButton.disabled=true;setStatus('영상 썸네일 생성 중…');
    row.pending=(async()=>{try{const asset=await videoPoster(target),{uploadMedia}=await import('/admin/blob-client.js');const result=await uploadMedia(asset,slug,()=>{});if(row.isConnected&&url.value.trim()===target){row.autoCover=result.url;updatePreview();setStatus('자동 썸네일 생성 완료. 저장해 주세요.');}}catch(e){setStatus(e.message||'썸네일 생성 실패');}finally{uploading=false;autoButton.disabled=false;}})();return;
   }
   if(kind!=='link'&&!['Vimeo','Spotify'].includes(provider?.name))return;
   autoButton.disabled=true;note.textContent='자동 이미지 확인 중…';
   const request=thumbnailQueue.then(async()=>{try{if(!row.isConnected||!authorized||url.value.trim()!==target||coverMode.value!=='auto')return;const result=await api('thumbnail',{method:'POST',body:{url:target}});if(row.isConnected&&url.value.trim()===target&&coverMode.value==='auto'){row.autoCover=result.cover_url||'';updatePreview();if(force)setStatus(row.autoCover?'자동 썸네일 등록 완료. 저장해 주세요.':'원본에서 썸네일을 제공하지 않습니다.');}}catch(e){if(force)setStatus('자동 썸네일을 불러올 수 없습니다.');}finally{autoButton.disabled=false;}});
   row.pending=request;thumbnailQueue=request.catch(()=>{});
 }
 cover.addEventListener('input',()=>{coverMode.value='manual';updatePreview();});
 coverMode.addEventListener('change',()=>{updatePreview();if(coverMode.value==='auto')autoLookup();});
 // Google Maps Share > Embed a map > Copy HTML: extract only its validated src.
 url.addEventListener('paste',event=>{
   const pasted=event.clipboardData?.getData('text/plain')?.trim()||'';
   if(!/^<iframe\b/i.test(pasted))return;
   const src=pasted.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1]?.replace(/&amp;/g,'&');
   if(Portfolio.provider(src)?.name!=='Google Maps')return;
   event.preventDefault();url.value=src;url.dispatchEvent(new Event('change',{bubbles:true}));projectDirty=true;
 });
 url.addEventListener('change',()=>{if(lastUrl!==url.value){lastUrl=url.value;row.autoCover='';if(row.layout)row.layout.grid_ratio=0;}updatePreview();autoLookup();});
 type.addEventListener('change',()=>{updatePreview();autoLookup();});
 autoButton.type=removeButton.type='button';autoButton.addEventListener('click',()=>{projectDirty=true;coverMode.value='auto';row.autoCover='';updatePreview();autoLookup(true);});removeButton.addEventListener('click',()=>{projectDirty=true;coverMode.value='none';cover.value='';row.autoCover='';updatePreview();setStatus('대표 이미지 제거 설정 완료. 저장해 주세요.');});
 updatePreview();
 file.type='file';file.accept='image/jpeg,image/png,image/webp,image/gif,image/avif';file.setAttribute('aria-label','대표 이미지 파일');file.disabled=!blobAvailable;
 uploadButton.type='button';uploadButton.disabled=!blobAvailable;uploadButton.addEventListener('click',async()=>{
   if(!authorized||uploading||writingProject||reordering)return;
   const slug=editor.elements.slug.value.trim(),asset=file.files?.[0];
   if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>100){setStatus('먼저 프로젝트 slug를 입력해 주세요.');return;}
   if(!asset||!['image/jpeg','image/png','image/webp','image/gif','image/avif'].includes(asset.type)||asset.size>50*1024*1024){setStatus('지원되는 이미지 파일(50MB 이하)을 선택해 주세요.');return;}
   if(!confirm('공개할 권한이 있는 이미지인가요? 파일은 공개 URL로 저장됩니다.'))return;
   uploading=true;uploadButton.disabled=true;
   try{
    const {uploadMedia}=await import('/admin/blob-client.js');
    const blob=await uploadMedia(asset,slug,p=>setStatus('대표 이미지 · '+Math.round(p.percentage||0)+'%'));
    if(!authorized||!row.isConnected||editor.elements.slug.value.trim()!==slug)throw Error('편집 중인 프로젝트가 바뀌었습니다. 업로드 파일은 Storage에서 확인해 주세요.');
    projectDirty=true;cover.value=blob.url;coverMode.value='manual';updatePreview();file.value='';setStatus('대표 이미지 업로드 완료. 프로젝트 저장 버튼을 눌러 반영해 주세요.');
   }catch(err){handle(err);}finally{uploading=false;uploadButton.disabled=!blobAvailable;}
 });
 uploadRow.append(file,uploadButton);details.append(summary,coverMode,cover,note,previewRoot,uploadRow,autoButton,removeButton);details.open=!!cover.value;
 const opts=SiteSettings.mediaOptions(link),optionRow=el('div','media-options');
 function selectOption(title,values,current){const wrap=el('label','profile-field',title),select=el('select');for(const [value,name] of values){const o=el('option','',name);o.value=value;select.append(o);}select.value=current;wrap.append(select);optionRow.append(wrap);return select;}
 row.modeField=selectOption('노출 방식',[['auto','자동 (Spotify / Google Maps 바로 노출)'],['embed','바로 노출'],['inline','커버 + 인라인 임베드'],['overlay','커버 + 오버레이 임베드'],['link','커버 + 외부 링크']],opts.display_mode);
 row.widthField=selectOption('가로폭',[['auto','자동'],['full','100%'],['half','50%'],['third','33.3%']],opts.width);
 row.ratioField=selectOption('커버 비율',[['original','원본'],['16:9','16:9'],['4:5','4:5'],['1:1','1:1'],['9:16','9:16']],opts.ratio);
 row.widthField.addEventListener('change',()=>{if(row.layout.layout_mode!=='legacy'){const span={full:12,half:6,third:4}[row.widthField.value];row.layout={...row.layout,...(span?{layout_mode:'custom',grid_span:span,grid_start:1,grid_break:true}:{layout_mode:'auto',grid_span:12,grid_start:1,grid_break:false})};}});
 details.prepend(optionRow);details.open=false;
 row.layout=SiteSettings.gridOptions(link);row.coverField=cover;row.append(label,url,type,actions,details);$('link-list').append(row);autoLookup();
}
let uploading=false;
$('upload-start').addEventListener('click',async()=>{
 if(uploading||!authorized)return;
 const slug=editor.elements.slug.value.trim(),files=Array.from($('upload-file').files||[]);
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>100){setStatus('먼저 프로젝트 slug를 입력해 주세요.');return;}
 if(!files.length){setStatus('파일을 선택해 주세요.');return;}
 if(files.some(f=>f.size>50*1024*1024)){setStatus('파일당 최대 50MB까지 업로드할 수 있습니다.');return;}
 if(!confirm('이 파일들은 공개 URL로 저장됩니다. 공개할 권한이 있는 파일인가요?'))return;
 uploading=true;$('upload-start').disabled=true;
 try{
  const {uploadMedia}=await import('/admin/blob-client.js');
  for(const file of files){
   const blob=await uploadMedia(file,slug,p=>setStatus(file.name+' · '+Math.round(p.percentage||0)+'%'));
   if(!authorized||editor.elements.slug.value.trim()!==slug)throw Error('편집 중인 프로젝트가 바뀌었습니다. 업로드 파일은 Storage에서 확인해 주세요.');
   let auto_cover_url='';if(file.type.startsWith('video/')){try{const still=await videoPoster(file);const poster=await uploadMedia(still,slug,p=>setStatus('영상 썸네일 · '+Math.round(p.percentage||0)+'%'));auto_cover_url=poster.url;}catch{}}
   projectDirty=true;linkRow({label:file.name,url:blob.url,type:file.type.startsWith('video/')?'video':'image',auto_cover_url,cover_mode:'auto'});
  }
  $('upload-file').value='';setStatus('업로드 완료. 저장 버튼을 눌러 프로젝트에 반영해 주세요.');
 }catch(e){setStatus('업로드 실패: '+(e.message||'저장소 연결을 확인해 주세요.'));}
 finally{uploading=false;$('upload-start').disabled=false;}
});
let reordering=false,writingProject=false,dragged=null;
const projectCategories=[['work','PROJECTS'],['additional','INDEPENDENT'],['music','MUSIC']];
const groupRows=category=>rows.filter(p=>p.category===category).sort((a,b)=>a.sort_order-b.sort_order||a.slug.localeCompare(b.slug));
function clearDropMarkers(){document.querySelectorAll('.drop-before,.drop-after,.dragging').forEach(x=>x.classList.remove('drop-before','drop-after','dragging'));}
async function reorder(category,ordered){
 if(!authorized||uploading||reordering||writingProject)return;
 const original=groupRows(category);
 if(ordered.map(p=>p.slug).join('|')===original.map(p=>p.slug).join('|'))return;
 reordering=true;setStatus('노출 순서 저장 중…');
 try{
  const result=await api('reorder-projects',{method:'POST',body:{category,order:ordered.map(p=>({slug:p.slug,version:p.version}))}});
  const changes=new Map(result.changed.map(p=>[p.slug,p]));
  if(!authorized)return;
  rows=rows.map(p=>{
   const change=changes.get(p.slug);if(!change)return p;
   if(active===p.slug&&activeVersion===p.version){
    activeVersion=change.version;
    if(!editor.hidden)editor.elements.sort_order.value=change.sort_order;
   }
   return {...p,...change};
  });
  setStatus('노출 순서가 저장되었습니다.');
 }catch(err){handle(err);}
 finally{reordering=false;list();}
}
function list(){
 const root=$('project-list');root.replaceChildren();const filter=$('project-search').value.trim().toLowerCase();
 for(const [category,label] of projectCategories){
  const items=groupRows(category),group=el('section','project-sort-group');
  group.append(el('h3','sort-group-heading',profileData?.[category+'_heading']||label));
  for(const [index,p] of items.entries()){if(filter&&!(p.title+' '+p.client).toLowerCase().includes(filter))continue;
   const wrap=el('div','project-sort-row'),b=el('button','project-select '+(active===p.slug?'current':''),p.title+(p.published?'':' · Draft'));
   b.type='button';b.addEventListener('click',()=>open(p));
   const handle=el('button','drag-handle','↕');handle.type='button';handle.draggable=!filter;handle.disabled=!!filter;handle.title='드래그하여 순서 변경 / ↑↓ 키로 이동';handle.setAttribute('aria-label',p.title+' 순서 이동 (위/아래 방향키)');
   handle.addEventListener('dragstart',e=>{
    if(reordering||uploading||writingProject){e.preventDefault();return;}
    dragged={slug:p.slug,category};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',p.slug);wrap.classList.add('dragging');
   });
   handle.addEventListener('dragend',()=>{dragged=null;clearDropMarkers();});
   wrap.addEventListener('dragover',e=>{
    if(!dragged||dragged.category!==category||dragged.slug===p.slug||reordering)return;
    e.preventDefault();e.dataTransfer.dropEffect='move';document.querySelectorAll('.drop-before,.drop-after').forEach(x=>x.classList.remove('drop-before','drop-after'));
    const rect=wrap.getBoundingClientRect();wrap.classList.add(e.clientY<rect.top+rect.height/2?'drop-before':'drop-after');
   });
   wrap.addEventListener('dragleave',e=>{if(!wrap.contains(e.relatedTarget))wrap.classList.remove('drop-before','drop-after');});
   wrap.addEventListener('drop',e=>{
    if(!dragged||dragged.category!==category||dragged.slug===p.slug)return;
    e.preventDefault();const rect=wrap.getBoundingClientRect(),after=e.clientY>=rect.top+rect.height/2;
    const moving=items.find(x=>x.slug===dragged.slug),ordered=items.filter(x=>x.slug!==dragged.slug);
    const at=ordered.findIndex(x=>x.slug===p.slug);if(!moving||at<0)return;
    ordered.splice(at+(after?1:0),0,moving);dragged=null;clearDropMarkers();reorder(category,ordered);
   });
   handle.addEventListener('keydown',e=>{
    if(!['ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();const target=index+(e.key==='ArrowUp'?-1:1);if(target<0||target>=items.length)return;
    const ordered=items.slice();[ordered[index],ordered[target]]=[ordered[target],ordered[index]];reorder(category,ordered);
   });
   wrap.append(b,handle);group.append(wrap);
  }
  if(!filter||group.querySelector('.project-sort-row'))root.append(group);
 }
 if(filter&&!root.children.length)root.append(el('p','mini','검색 결과 없음'));
}
function open(p=null){
 if(!authorized||!maySwitch())return;
 projectDirty=false;settingsDirty=false;setView('projects');
 active=p?.slug||null;activeVersion=p?.version||null;profileEditor.hidden=true;$('media-library').hidden=true;editor.hidden=false;$('preview-area').hidden=true;$('editor-title').textContent=p?'프로젝트 편집':'새 프로젝트';
 const d=p||{title:'',slug:'',client:'',period:'',category:'work',sort_order:rows.length*10,contributions:[],keywords:[],links:[],credits:'',published:false};
 for(const k of ['title','slug','client','period','category','sort_order','credits','cover_url','media_credits','project_note'])editor.elements[k].value=d[k]??'';
 editor.elements.credits.value=Portfolio.lineupText(d.credits);
 editor.querySelectorAll('details.admin-advanced').forEach(d=>d.open=false);editor.elements.slug.dataset.manual=active?'true':'false';editor.elements.slug.readOnly=false;editor.elements.contributions.value=(d.contributions||[]).join('\n');editor.elements.keywords.value=(d.keywords||[]).join('\n');editor.elements.published.checked=!!d.published;editor.elements.show_lineup.checked=d.show_lineup!==false;editor.elements.show_project_note.checked=d.show_project_note!==false;
 $('link-list').replaceChildren();(d.links||[]).forEach(linkRow);$('delete').hidden=!p;list();setStatus('');
}
function readForm(){
 const f=editor.elements, links=Array.from($('link-list').children).map(row=>({label:row.children[0].value.trim(),url:row.children[1].value.trim(),type:row.children[2].value,cover_url:row.coverField.value.trim(),display_mode:row.modeField.value,width:row.widthField.value,ratio:row.ratioField.value,cover_mode:row.coverMode.value,auto_cover_url:row.autoCover,...row.layout}));
 if(f.cover_url.value.trim()&&!safeUrl(f.cover_url.value.trim()))throw Error('프로젝트 대표 이미지 URL을 확인해 주세요.');
 if(links.some(l=>!safeUrl(l.url)||l.cover_url&&!safeUrl(l.cover_url)))throw Error('링크와 대표 이미지에는 유효한 HTTPS URL을 입력해 주세요.');
 return {slug:f.slug.value.trim(),title:f.title.value.trim(),client:f.client.value.trim(),period:f.period.value.trim(),category:f.category.value,sort_order:Number(f.sort_order.value),contributions:f.contributions.value.split('\n').map(s=>s.trim()).filter(Boolean),keywords:f.keywords.value.split('\n').map(s=>s.trim()).filter(Boolean),links,credits:f.credits.value.trim(),media_credits:f.media_credits.value.trim(),project_note:f.project_note.value.trim(),show_lineup:f.show_lineup.checked,show_project_note:f.show_project_note.checked,cover_url:f.cover_url.value.trim(),published:f.published.checked};
}
async function refresh(){
 if(!authorized)throw Error('로그인이 필요합니다.');
 const data=await api("admin");rows=data.projects;profileData=data.profile;profileVersion=data.profileVersion;
 list();setView(currentView);workspace.hidden=false;
}
function handle(error){setStatus(error.message||'오류가 발생했습니다.');if(error.status===401)signout();}
function signout(){projectDirty=false;settingsDirty=false;settingsPanels=null;setView('projects');authorized=false;activeVersion=null;profileData=null;profileVersion=null;rows=[];active=null;workspace.hidden=true;editor.hidden=true;profileEditor.hidden=true;$('media-library').hidden=true;editor.reset();$('link-list').replaceChildren();$('preview-area').replaceChildren();$('project-list').replaceChildren();$('profile-fields').replaceChildren();$('logout').hidden=true;login.hidden=false;login.reset();}
login.addEventListener('submit',async e=>{
 e.preventDefault();setStatus('로그인 중…');
 try{
  await api('login',{method:'POST',body:{password:login.elements.password.value}});
  authorized=true;
  await refresh();login.reset();login.hidden=true;$('logout').hidden=false;setStatus('');
 }catch(err){signout();setStatus('로그인 실패: 비밀번호 또는 관리자 설정을 확인해 주세요.');}
});
$('logout').addEventListener('click',async()=>{if(!maySwitch())return;try{if(authorized)await api('logout',{method:'POST',body:{}});}catch{}signout();});
$('add-project').addEventListener('click',()=>open());$('add-link').addEventListener('click',()=>{projectDirty=true;linkRow();});
$('project-search').addEventListener('input',list);
$('open-projects').addEventListener('click',()=>{if(currentView==='projects'){setView('projects');return;}if(!maySwitch())return;settingsDirty=false;projectDirty=false;open(rows[0]||null);});
editor.elements.title.addEventListener('input',()=>{if(active)return;const f=editor.elements.slug;if(f.dataset.manual==='true')return;f.value=editor.elements.title.value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,90).replace(/-$/,'')||'project-'+Date.now();});
editor.elements.slug.addEventListener('input',()=>{editor.elements.slug.dataset.manual='true';});

editor.addEventListener('invalid',e=>{const d=e.target.closest('details');if(d)d.open=true;},true);
editor.addEventListener('submit',async e=>{
 e.preventDefault();if(reordering||writingProject)return;writingProject=true;setStatus('저장 중…');
 try{
  if(uploading)throw Error('업로드가 완료된 후 저장해 주세요.');await Promise.all(Array.from($('link-list').children).map(row=>row.pending).filter(Boolean));const data=readForm();if(!data.title||!data.keywords.length)throw Error('제목과 키워드를 입력해 주세요.');
  if(!authorized)throw Error('로그인이 필요합니다.');
  if(active&&data.slug!==active&&!confirm('URL slug를 변경할까요? 기존 프로젝트 주소는 더 이상 연결되지 않으며 연결된 미디어는 유지됩니다.')){setStatus('저장을 취소했습니다.');return;}
  await api('save-project',{method:'POST',body:{project:data,previousSlug:active,expected:activeVersion}});
  await refresh();projectDirty=false;writingProject=false;open(rows.find(p=>p.slug===data.slug));setStatus('저장되었습니다.');
 }catch(err){handle(err);}finally{writingProject=false;}
});
$('delete').addEventListener('click',async()=>{
 if(reordering||writingProject||!active||!confirm('이 프로젝트를 삭제할까요?'))return;
 writingProject=true;try{
  if(!authorized)throw Error('로그인이 필요합니다.');
  await api('delete-project',{method:'POST',body:{slug:active,expected:activeVersion}});
  active=null;projectDirty=false;editor.hidden=true;await refresh();setStatus('삭제되었습니다.');
 }catch(err){handle(err);}finally{writingProject=false;}
});
$('edit-media-layout').addEventListener('click',()=>{
 if(uploading||writingProject||reordering)return;
 try{const d=readForm(),nodes=Array.from($('link-list').children);if(!nodes.length)throw Error('미디어를 먼저 추가해 주세요.');
  LayoutEditor.open(d.links,SiteSettings.normalize(profileData||{}).media_gap,(entries)=>{for(const entry of entries){const row=nodes[entry.index];row.layout=SiteSettings.gridOptions(entry.item);$('link-list').append(row);}projectDirty=true;$('preview-area').hidden=true;setStatus('레이아웃을 적용했습니다. 프로젝트 저장 버튼을 눌러 반영해 주세요.');});
 }catch(err){handle(err);}
});
$('preview').addEventListener('click',()=>{
 try{const d=readForm(),root=$('preview-area'),details=el('div','keyword-line'),media=el('div','media-grid');details.style.setProperty('--keyword-weight',SiteSettings.normalize(profileData||{}).keyword_weight);d.keywords.forEach(s=>details.append(el('span','keyword',s)));Portfolio.mediaGallery(media,d.links);root.replaceChildren(el('h2','',d.title),details);const lineup=d.show_lineup?Portfolio.projectLineup(d.credits):null;if(lineup)root.append(lineup);const note=d.show_project_note?Portfolio.projectNote(d.project_note):null;if(note)root.append(note);if(media.childElementCount)root.append(media);const credit=Portfolio.projectCredits(d.media_credits);if(credit)root.append(credit);root.hidden=false;root.scrollIntoView({behavior:'smooth',block:'start'});}catch(err){handle(err);}
});
// Fail closed: without a configured auth backend this page cannot display editing controls.
(async()=>{const c=await config();blobAvailable=!!c?.blobConfigured;$('upload-file').disabled=$('upload-start').disabled=!c?.blobConfigured;$('upload-note').textContent=c?.blobConfigured?'파일은 공개 URL로 저장되며, 프로젝트 저장 시 반영됩니다.':'직접 업로드는 Vercel Blob 저장소 연결 후 사용할 수 있습니다. URL 추가는 지금도 가능합니다.';if(c?.adminConfigured){$('login-submit').disabled=false;try{await api('admin');authorized=true;await refresh();login.hidden=true;$('logout').hidden=false;}catch{authorized=false;}}else{$('notice').hidden=false;$('notice').textContent='관리자 인증은 아직 활성화되지 않았습니다. Google Sheets API 및 Vercel 관리자 설정 후 비밀번호로 로그인할 수 있습니다.';}})().catch(handle);
const lines=v=>String(v||'').split('\n').map(x=>x.trim()).filter(Boolean);
function field(label,value='',multiline=false){
 const wrap=el('label','profile-field',label),input=el(multiline?'textarea':'input');
 input.value=value;wrap.append(input);return {wrap,input};
}
function action(label,fn){const b=el('button','btn secondary',label);b.type='button';b.addEventListener('click',()=>{if(b.closest('#profile-editor')&&/(추가|삭제)/.test(label))settingsDirty=true;fn();});return b;}
let profileRead=null;
function selectSettingsTab(tab){
 settingsTab=tab;setView(tab);$('settings-title').textContent={home:'메인 / 디자인',about:'About / 경력',site:'사이트 설정'}[tab];
 for(const [key,panel] of Object.entries(settingsPanels||{}))panel.hidden=key!==tab;
}
function renderProfileEditor(p){
 const root=$('profile-fields');root.replaceChildren();
 const homePanel=el('section','settings-panel'),aboutPanel=el('section','settings-panel'),sitePanel=el('section','settings-panel');
 settingsPanels={home:homePanel,about:aboutPanel,site:sitePanel};root.append(homePanel,aboutPanel,sitePanel);
 const inputs={},sections={},visibility={},siteInputs={},normalized=SiteSettings.normalize(p);
 const fieldMap=new Map(SiteSettings.fields.map(f=>[f[0],f]));
 const groups=[
  [homePanel,'프로젝트 목록',['project_alignment','archive_font','page_gutter','show_archive_client','section_order','show_work','show_additional','show_music'],false],
  [homePanel,'프로젝트 상세 디자인',['keyword_weight'],false],
  [homePanel,'고급 디자인 설정',['section_column','project_gap','section_gap','project_line_height','media_gap'],true],
  [sitePanel,'기본 설정',['site_name','footer_text','show_clock','show_color_control','nav_weight','nav_work','nav_additional','nav_music','nav_about'],false],
  [sitePanel,'검색 / 브라우저 설정',['seo_title','seo_description','favicon_url'],true],
  [sitePanel,'고급 페이지 문구',['back_label'],true],
  [aboutPanel,'섹션 제목',['about_heading','current_heading','experience_heading','education_heading','about_contact_heading'],true],
  [aboutPanel,'디자인 설정',['about_email_font'],false]
 ];
 function addGroup(parent,title,box,advanced){if(advanced){const details=el('details','admin-advanced');details.append(el('summary','',title),box);parent.append(details);}else{box.prepend(el('legend','',title));parent.append(box);}}
 function toggle(parent,key,label,checked,collection){const wrap=el('label','inline'),input=el('input');input.type='checkbox';input.checked=checked;input.setAttribute('role','switch');collection[key]=input;wrap.append(input,el('span','',label));parent.append(wrap);}
 for(const [parent,title,keys,advanced] of groups){
  const box=el('fieldset','site-settings-group');
  for(const key of keys){
   const [k,label,def,type,min,max]=fieldMap.get(key);
   if(type==='bool')toggle(box,k,label,normalized[k],siteInputs);
   else if(type==='order'||type==='alignment'||type==='weight'){
    const wrap=el('label','profile-field',label),select=el('select'),names={work:'Projects',additional:'Independent',music:'Music'};
    const choices=type==='order'?SiteSettings.orders.map(v=>[v,v.split(',').map(key=>names[key]).join(' → ')]):type==='weight'?[[400,'Regular — 400'],[500,'Medium — 500'],[600,'Semibold — 600'],[700,'Bold — 700']]:[['left','좌측 정렬'],['center','가운데 정렬'],['right','우측 정렬'],['alternate','좌우 교차 정렬']];
    for(const [v,n] of choices){const option=el('option','',n);option.value=v;select.append(option);}select.value=normalized[k];siteInputs[k]=select;wrap.append(select);box.append(wrap);
   }else{const f=field(label,normalized[k],type==='textarea');if(type==='number'){f.input.type='number';f.input.min=min;f.input.max=max;f.input.step=k==='page_gutter'?'.5':'1';}siteInputs[k]=f.input;box.append(f.wrap);}
  }
  if(keys.includes('keyword_weight')){
   const sample=el('div','keyword-line'),tags=rows.find(p=>p.published&&p.keywords?.length)?.keywords.slice(0,3)||['Creative Concept Development','Live Production'];
   tags.forEach(tag=>sample.append(el('span','keyword',tag)));const update=()=>sample.style.setProperty('--keyword-weight',SiteSettings.normalize({keyword_weight:siteInputs.keyword_weight.value}).keyword_weight);siteInputs.keyword_weight.addEventListener('change',update);update();box.append(sample);
  }
  if(title==='프로젝트 목록')toggle(box,'show_project_period','프로젝트 기간 공개 (전체)',p.show_project_period===true,visibility);
  addGroup(parent,title,box,advanced);
 }
 const display=el('fieldset','site-settings-group'),contact=el('fieldset','site-settings-group');
 for(const [k,label,def] of [['work_heading','Projects 제목','PROJECTS'],['work_heading_url','Projects 제목 링크 (선택)',''],['additional_heading','Independent 제목','INDEPENDENT'],['additional_heading_url','Independent 제목 링크 (선택)',''],['music_heading','Music 제목','MUSIC'],['music_heading_url','Music 제목 링크 (선택)',''],['contact_label','Contact 표시 문구','Contact ↗'],['contact_url','Contact 연결 주소 (선택)','']]){
  const f=field(label,p[k]??def);f.input.maxLength=k.endsWith('_url')?2000:120;inputs[k]=f.input;(k.startsWith('contact_')?contact:display).append(f.wrap);
 }
 addGroup(homePanel,'섹션 제목 및 링크',display,true);addGroup(sitePanel,'Contact',contact,false);
 const sample=el('div','settings-preview');sample.hidden=true;
 homePanel.append(action('메인 레이아웃 미리보기',()=>{
  const values=Object.fromEntries(Object.entries(siteInputs).map(([k,input])=>[k,input.type==='checkbox'?input.checked:input.value])),cfg=SiteSettings.normalize(values);
  sample.replaceChildren();sample.style.setProperty('--sample-font',Math.round(cfg.archive_font*.58)+'px');sample.style.setProperty('--sample-gap',Math.round(cfg.section_gap*.4)+'px');sample.style.setProperty('--sample-column',cfg.section_column+'%');
  for(const key of cfg.section_order.split(',')){if(!cfg['show_'+key])continue;const section=el('div','sample-section'),list=el('div','sample-list');section.append(el('strong','',inputs[key+'_heading']?.value||key.toUpperCase()),list);rows.filter(p=>p.category===key&&p.published).slice(0,4).forEach((p,i)=>{const row=el('div','sample-row'),name=el('span','sample-name',p.title);name.style.textAlign=cfg.project_alignment==='alternate'?(i%2?'right':'left'):cfg.project_alignment;row.append(el('span','sample-client',cfg.show_archive_client?p.client||'':''),name,el('span','sample-arrow','↗'));list.append(row);});sample.append(section);}
  sample.hidden=false;
 }));homePanel.append(sample);
 const identity=el('fieldset','site-settings-group');
 for(const [k,label] of [['name','영문 이름'],['korean_name','한글 이름'],['title','직함'],['location','지역'],['email','이메일'],['intro','소개문']]){
  const f=field(label,p[k]||'',k==='intro');inputs[k]=f.input;identity.append(f.wrap);
 }
 identity.prepend(el('legend','','기본 프로필'));aboutPanel.prepend(identity);
 const settings=el('fieldset','site-settings-group');
 for(const [k,label] of [['show_experience','이전 경력 공개 (Previously)'],['show_education','학력 공개']])toggle(settings,k,label,p[k]===true,visibility);
 addGroup(aboutPanel,'About 공개 설정',settings,false);
 const extra=el('fieldset','site-settings-group');
 for(const [k,label] of [['expertise','전문 분야 (줄마다 하나)'],['tools','툴 및 기술 (줄마다 하나)'],['languages','언어 (줄마다 하나)']]){
  const f=field(label,(p[k]||[]).join('\n'),true);sections[k]=f.input;extra.append(f.wrap);
 }
 addGroup(aboutPanel,'전문 분야 / 툴 / 언어',extra,true);
 const experience=el('fieldset'),jobs=el('div');experience.append(el('legend','','경력'),jobs);
 function jobRow(job={}){
   const row=el('div','profile-edit-row');const name=field('회사',job.name||''),period=field('재직 기간 (현재 재직 중이면 Present)',job.period||''),location=field('지역 (선택, 쉼표로 구분)',job.location||''),roles=el('div');
   location.input.placeholder='Seoul, Tokyo, Bangkok';location.input.maxLength=200;
   row.append(name.wrap,period.wrap,location.wrap,roles);
   function roleRow(role={}){
     const box=el('div','profile-role-edit'),title=field('직함',role.title||''),rp=field('기간 (선택)',role.period||''),bullets=field('업무 (줄마다 하나)',(role.bullets||[]).join('\n'),true);
     box.append(title.wrap,rp.wrap,bullets.wrap,action('직함 삭제',()=>box.remove()));
     box.read=()=>({title:title.input.value.trim(),period:rp.input.value.trim(),bullets:lines(bullets.input.value)});roles.append(box);
   }
   (job.roles||[]).forEach(roleRow);row.append(action('+ 직함 추가',()=>roleRow()),action('회사 삭제',()=>row.remove()));
   row.read=()=>({name:name.input.value.trim(),period:period.input.value.trim(),location:location.input.value.trim(),roles:Array.from(roles.children).map(r=>r.read())});jobs.append(row);
 }
 (p.experience||[]).forEach(jobRow);experience.append(action('+ 경력 추가',()=>jobRow()));addGroup(aboutPanel,'경력 편집 ('+(p.experience||[]).length+')',experience,true);
 const education=el('fieldset'),schools=el('div');education.append(el('legend','','학력'),schools);
 function schoolRow(s={}){
   const row=el('div','profile-edit-row'),name=field('학교명',s.name||''),period=field('기간',s.period||''),detail=field('전공 및 내용',s.detail||'');
   row.append(name.wrap,period.wrap,detail.wrap,action('학력 삭제',()=>row.remove()));
   row.read=()=>({name:name.input.value.trim(),period:period.input.value.trim(),detail:detail.input.value.trim()});schools.append(row);
 }
 (p.education||[]).forEach(schoolRow);education.append(action('+ 학력 추가',()=>schoolRow()));addGroup(aboutPanel,'학력 편집 ('+(p.education||[]).length+')',education,true);
 profileRead=()=>({...normalized,...Object.fromEntries(Object.entries(siteInputs).map(([k,input])=>[k,input.type==='checkbox'?input.checked:input.value])),...Object.fromEntries(Object.entries(visibility).map(([k,input])=>[k,input.checked])),...Object.fromEntries(Object.entries(inputs).map(([k,input])=>[k,input.value.trim()])),...Object.fromEntries(Object.entries(sections).map(([k,input])=>[k,lines(input.value)])),experience:Array.from(jobs.children).map(j=>j.read()),education:Array.from(schools.children).map(j=>j.read())});
 selectSettingsTab(settingsTab);
}
for(const [id,tab] of [['edit-profile','home'],['edit-about','about'],['edit-site','site']])$(id).addEventListener('click',()=>{
 if(!authorized||settingsSaving)return;
 if(!profileEditor.hidden&&settingsPanels){selectSettingsTab(tab);return;}
 if(!maySwitch())return;projectDirty=false;settingsDirty=false;active=null;editor.hidden=true;$('media-library').hidden=true;settingsTab=tab;
 try{renderProfileEditor(profileData);profileEditor.hidden=false;setStatus('');}catch(err){handle(err);}
});
profileEditor.addEventListener('submit',async e=>{
 e.preventDefault();if(settingsSaving)return;settingsSaving=true;const saveButton=profileEditor.querySelector('[type=submit]');saveButton.disabled=true;setStatus('저장 중…');
 try{
   if(!authorized||!profileRead)throw Error('로그인이 필요합니다.');
   const content=profileRead();
   if(!content.name||!content.title||!content.intro||!/^\S+@\S+\.\S+$/.test(content.email))throw Error('이름, 직함, 소개문 및 이메일을 확인해 주세요.');
   await api('save-profile',{method:'POST',body:{content,expected:profileVersion}});await refresh();settingsDirty=false;renderProfileEditor(profileData);
   setStatus('설정이 저장되었습니다.');
 }catch(err){handle(err);}finally{settingsSaving=false;saveButton.disabled=false;}
});

$('open-media-library').addEventListener('click',()=>{
 if(!authorized||!maySwitch())return;
 projectDirty=false;settingsDirty=false;setView('media');active=null;editor.hidden=true;profileEditor.hidden=true;const root=$('media-library');root.replaceChildren(el('h2','','Media Library'));root.hidden=false;list();
 for(const p of rows){const assets=(p.links||[]).filter(l=>Portfolio.safeUrl(l.url));if(!assets.length&&!p.cover_url)continue;
 const group=el('section','library-group');group.append(action(p.title+' → 프로젝트 편집',()=>open(p)));
 for(const l of assets){const row=el('div','library-media-row'),thumb=Portfolio.coverSources(l)[0]||(Portfolio.mediaType(l)==='image'?l.url:null);if(thumb){const img=el('img');img.src=thumb;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';row.append(img);}const item=el('a','',l.label||l.url);item.href=l.url;item.target='_blank';item.rel='noopener noreferrer';row.append(item);if(l.cover_url)row.append(action('커버 URL 복사',()=>navigator.clipboard.writeText(l.cover_url).then(()=>setStatus('복사되었습니다.')).catch(()=>setStatus('복사할 수 없습니다.'))));group.append(row);}
 root.append(group);
 }
});
