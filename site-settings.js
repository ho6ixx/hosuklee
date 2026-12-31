/* Shared settings schema for the browser and the CMS API. */
(function(root){
 const fields=[
 ['site_name','사이트 이름','HOSUK LEE.'],['footer_text','카피라이트','© HOSUK LEE'],['seo_title','브라우저 / 검색 제목','HOSUK LEE — Portfolio'],['seo_description','검색 설명','Creative marketing, live production and music content by Hosuk Lee.'],['favicon_url','파비콘 HTTPS URL',''],
 ['nav_weight','헤더 메뉴 글자 굵기',500,'weight'],['keyword_weight','키워드 글자 굵기',500,'weight'],['nav_work','메뉴: Projects','PROJECTS'],['nav_additional','메뉴: Independent','INDEPENDENT'],['nav_music','메뉴: Music','MUSIC'],['nav_about','메뉴: About','ABOUT'],['about_heading','About 제목','About'],['current_heading','Currently 제목','Currently'],['experience_heading','Previously 제목','Previously'],['education_heading','Education 제목','Education'],['about_contact_heading','Contact 제목 (About)','Contact'],['about_email_font','이메일 폰트 크기 (px)',16,'number',12,32],['back_label','상세 이전 링크','← All projects'],
 ['hero_text','메인 헤드라인 (줄바꿈 가능)','Music.\nCulture.\nBrand experiences.','textarea'],['show_hero','메인 헤드라인 노출',false,'bool'],['show_client','메인 클라이언트 노출',false,'bool'],['show_archive_client','클라이언트 / 소속 노출',true,'bool'],['show_color_control','방문자 컬러 설정 노출',true,'bool'],['show_hover_cover','마우스 호버 대표 이미지',true,'bool'],['show_clock','KST 시계 표시',true,'bool'],['show_work','Projects 노출',true,'bool'],['show_additional','Independent 노출',true,'bool'],['show_music','Music 노출',true,'bool'],
 ['section_order','메인 섹션 순서','work,additional,music','order'],
 ['page_gutter','좌우 여백 (%)',2,'number',1.5,8],['section_column','클라이언트 열 너비 (%)',23,'number',15,35],['project_font','프로젝트 제목 최대 크기 (px)',54,'number',28,80],['archive_font','프로젝트 제목 최대 크기 (px)',32,'number',20,80],['project_gap','프로젝트 제목 사이 간격 (px)',8,'number',0,36],['section_gap','섹션 간격 (px)',110,'number',40,180],['project_line_height','프로젝트 제목 행간 (%)',112,'number',100,150],['media_gap','상세 미디어 간격 (px)',20,'number',8,60],['project_alignment','프로젝트명 정렬','left','alignment']
 ];
 const defaults=Object.fromEntries(fields.map(([k,l,v])=>[k,v]));
 const orders=['work,additional,music','work,music,additional','additional,work,music','additional,music,work','music,work,additional','music,additional,work'];
 function normalize(input={}){
  const out={};for(const [k,l,v,type,min,max] of fields){
   const x=input[k];
   if(type==='bool')out[k]=x===undefined||x===null||x===''?v:x===true||String(x).toUpperCase()==='TRUE';
   else if(type==='number'){const n=x===''||x==null?NaN:Number(x);out[k]=Number.isFinite(n)?Math.min(max,Math.max(min,n)):v;}
   else if(type==='weight'){const n=Number(x);out[k]=[400,500,600,700].includes(n)?n:v;}
   else if(type==='order')out[k]=orders.includes(x)?x:v;
   else if(type==='alignment')out[k]=['left','center','right','alternate'].includes(x)?x:v;
   else if(k==='experience_heading'&&typeof x==='string'&&x.trim().toLowerCase()==='experience')out[k]=v;
   else out[k]=typeof x==='string'&&x.trim()?x.trim().slice(0,k.endsWith('_url')?2000:k==='hero_text'||k==='seo_description'?1000:180):v;
  }return out;
 }
 const mediaModes=['auto','embed','inline','overlay','link'],mediaWidths=['auto','full','half','third'],mediaRatios=['original','16:9','4:5','1:1','9:16'];
 function gridOptions(item={}){
  const mode=["legacy","auto","custom"].includes(item.layout_mode)?item.layout_mode:"legacy";
  const integer=(v,f,min,max)=>v!==""&&v!=null&&Number.isInteger(Number(v))?Math.max(min,Math.min(max,Number(v))):f;
  const span=integer(item.grid_span,12,1,12);
  return {layout_mode:mode,grid_span:span,grid_start:integer(item.grid_start,1,1,13-span),grid_break:item.grid_break===true||String(item.grid_break).toUpperCase()==="TRUE",grid_ratio:Number.isFinite(Number(item.grid_ratio))&&Number(item.grid_ratio)>0?Math.min(20,Number(item.grid_ratio)):0};
 }
 function mediaOptions(item={}){return {...gridOptions(item),display_mode:mediaModes.includes(item.display_mode)?item.display_mode:'auto',width:mediaWidths.includes(item.width)?item.width:'auto',ratio:mediaRatios.includes(item.ratio)?item.ratio:'original',cover_mode:['auto','manual','none'].includes(item.cover_mode)?item.cover_mode:item.cover_url?'manual':'auto'};}
 // Parse only canonical, authorized Spotify links, never arbitrary iframe HTML.
 function spotifyResource(value){
  try{
   const u=new URL(value);
   if(u.protocol!=='https:'||u.hostname!=='open.spotify.com'||u.port||u.username||u.password)return null;
   const match=u.pathname.match(/^\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:embed\/)?(track|album|playlist)\/([A-Za-z0-9]{22})\/?$/i);
   if(!match)return null;
   const type=match[1].toLowerCase(),id=match[2];
   return {type,id,url:'https://open.spotify.com/'+type+'/'+id,src:'https://open.spotify.com/embed/'+type+'/'+id};
  }catch{return null;}
 }
 function isCurrentPeriod(value){return /\b(?:present|current|ongoing|now)\b|현재|재직\s*중/i.test(String(value||''));}
 function splitExperience(jobs=[]){
  const current=[],previous=[];
  for(const job of jobs){
   const isCurrent=isCurrentPeriod(job.period);
   const active=[],past=[];
   for(const role of job.roles||[]){if(isCurrentPeriod(role.period)||(!String(role.period||'').trim()&&isCurrent))active.push(role);else past.push(role);}
   if(active.length)current.push({...job,roles:active});
   if(past.length)previous.push({...job,roles:past});
  }
  return {current,previous};
 }
 const settings={fields,defaults,orders,normalize,splitExperience,isCurrentPeriod,mediaModes,mediaWidths,mediaRatios,mediaOptions,gridOptions,spotifyResource};
 if(typeof module==='object'&&module.exports)module.exports=settings;else root.SiteSettings=settings;
})(typeof globalThis!=='undefined'?globalThis:this);
