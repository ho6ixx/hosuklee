const {el,projects,mediaCard}=Portfolio;
const main=document.querySelector('#main');
const home=main.innerHTML;
let records=[],profileData=null;
let siteSettings=SiteSettings.defaults;
function coverFor(p){
  const explicit=Portfolio.safeUrl(p.cover_url);if(explicit)return [explicit.href];
  for(const l of p.links||[]){const sources=Portfolio.coverSources(l);if(sources.length)return sources;if(Portfolio.mediaType(l)==='image'&&SiteSettings.mediaOptions(l).cover_mode!=='none'&&Portfolio.safeUrl(l.url))return [l.url];}
  return [];
}
function row(p,index=0){
  const a=el('a','project-row');a.href='#project/'+encodeURIComponent(p.slug);
  const name=el('h3','',p.title);a.append(name);a.dataset.align=siteSettings.project_alignment==='alternate'?(index%2?'right':'left'):siteSettings.project_alignment;
  if(siteSettings.show_client||profileData?.show_project_period){
    const meta=el('div','project-meta');if(siteSettings.show_client&&p.client)meta.append(el('span','',p.client));
    if(profileData?.show_project_period&&p.period)meta.append(el('span','',p.period));if(meta.childElementCount)a.append(meta);
  }
  const cover=siteSettings.show_hover_cover&&coverFor(p);
  if(cover?.length){const image=el('img','project-hover-image');image.alt='';image.loading='lazy';image.referrerPolicy='no-referrer';a.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')Portfolio.loadCover(image,cover,()=>image.remove());},{once:true});a.append(image);}
  return a;
}
let homeTitleObserver,homeFitGeneration=0;
function showHome(){
  titleObserver?.disconnect();homeTitleObserver?.disconnect();
  if(!document.querySelector('#work-list'))main.innerHTML=home;
  const hero=document.querySelector('.hero');hero.hidden=!siteSettings.show_hero;hero.querySelector('h1').textContent=siteSettings.hero_text;
  for(const type of siteSettings.section_order.split(',')){
    const section=document.getElementById(type);main.append(section);section.hidden=!siteSettings['show_'+type];
    const list=document.getElementById(type+'-list');list.replaceChildren();records.filter(p=>p.category===type).forEach((p,i)=>list.append(row(p,i)));
  }
  renderProfile();fitHomeTitles();
}
function fitHomeTitles(){
 const generation=++homeFitGeneration,titles=Array.from(main.querySelectorAll('.project-row h3'));
 const widths=new WeakMap();
 const fit=(title,force=false)=>{
  if(!title.isConnected||generation!==homeFitGeneration)return;
  const width=title.clientWidth,mobile=window.matchMedia('(max-width:750px)').matches;
  if(!width||(!force&&widths.get(title)===width))return;
  widths.set(title,width);title.style.fontSize='';title.style.whiteSpace='';
  if(mobile)return;
  const base=parseFloat(getComputedStyle(title).fontSize),minimum=Math.min(28,base);
  title.style.whiteSpace='nowrap';
  const range=document.createRange();range.selectNodeContents(title);
  const fits=size=>{title.style.fontSize=size+'px';return range.getBoundingClientRect().width<=width-.5&&title.scrollWidth<=width+1;};
  if(fits(base)){title.style.fontSize='';title.style.whiteSpace='';return;}
  if(!fits(minimum)){title.style.fontSize=minimum+'px';title.style.whiteSpace='';return;}
  let lo=minimum,hi=base;for(let i=0;i<13;i++){const mid=(lo+hi)/2;if(fits(mid))lo=mid;else hi=mid;}
  title.style.fontSize=Math.floor(lo*10)/10+'px';title.style.whiteSpace='';
 };
 titles.forEach(t=>fit(t,true));
 if(typeof ResizeObserver!=='undefined'){homeTitleObserver=new ResizeObserver(entries=>entries.forEach(e=>fit(e.target)));titles.forEach(t=>homeTitleObserver.observe(t));}
 document.fonts?.ready.then(()=>titles.forEach(t=>fit(t,true)));
}

// Fit each title to its available width, with readable wrapping for long names.
let titleObserver;
function fitProjectTitle(title){
  titleObserver?.disconnect();
  let lastWidth=0;
  function fit(){
    if(!title.isConnected)return;
    const width=title.clientWidth;
    if(!width||width===lastWidth)return;
    lastWidth=width;
    const range=document.createRange();range.selectNodeContents(title);
    title.style.whiteSpace='nowrap';
    function largest(maxLines){
      let lo=1,hi=width;
      for(let i=0;i<18;i++){
        const size=(lo+hi)/2;title.style.fontSize=size+'px';
        const rect=range.getBoundingClientRect();
        const fits=rect.width<=width-1&&title.scrollWidth<=width+1&&title.offsetHeight<=size*1.02*maxLines+2;
        if(fits)lo=size;else hi=size;
      }
      return Math.floor(lo*10)/10;
    }
    const single=largest(1);
    if(single>=Math.max(28,width*.055)){
      title.style.fontSize=single+'px';
    }else{
      title.style.whiteSpace='normal';
      const double=largest(2);
      title.style.fontSize=Math.max(22,double)+'px';
    }
    title.style.whiteSpace='';
  }
  fit();
  if(typeof ResizeObserver!=='undefined'){
    titleObserver=new ResizeObserver(fit);titleObserver.observe(title);
  }
  document.fonts?.ready.then(()=>{lastWidth=0;fit();});
}
function showProject(p){
  homeTitleObserver?.disconnect();homeFitGeneration++;
  const section=el('article','detail');
  const back=el('a','back',siteSettings.back_label);back.href=p.category==='music'?'#music':p.category==='additional'?'#additional':'#work';
  const head=el('div','detail-head'),meta=[p.client,profileData?.show_project_period?p.period:''].filter(Boolean).join(' / ');
  if(meta)head.append(el('p','eyebrow',meta));head.append(el('h1','',p.title));
  const keywords=el('div','keyword-line');
  (p.keywords||[]).forEach(s=>keywords.append(el('span','keyword',s)));
  section.append(back,head);
  if(keywords.childElementCount)section.append(keywords);
  if(p.credits)section.append(el('p','detail-credits',p.credits));
  if(p.links?.length){
    const media=el('section','media-section visual-section'),grid=el('div','media-grid visual-grid');
    for(const l of p.links){
      const card=mediaCard(l);if(!card)continue;
      grid.append(card);
    }
    if(grid.childElementCount)media.append(grid);
    
    section.append(media);
  }
  main.replaceChildren(section);fitProjectTitle(head.querySelector('h1'));document.title=p.title+' — '+siteSettings.site_name;window.scrollTo(0,0);
}
function route(){
  const hash=location.hash;
  if(hash==='#about'){location.replace('/about/');return;}
  if(hash.startsWith('#project/')){
    let slug;try{slug=decodeURIComponent(hash.slice(9));}catch{slug='';}
    const p=records.find(p=>p.slug===slug);
    if(p){showProject(p);return;}
    showHome(); location.hash='work';return;
  }
  document.title=siteSettings.seo_title;showHome();
  const target=['#work','#additional','#music'].includes(hash)?document.querySelector(hash):null;
  if(target)target.scrollIntoView();
}
function renderProfile(){
  if(!profileData)return;
  const p=profileData;
  document.querySelector('#hero-title').textContent=p.title;
  for(const [id,key,defaultTitle] of [['work','work','PROJECTS'],['additional','additional','INDEPENDENT'],['music','music','MUSIC & CULTURE']]){
    const heading=document.querySelector('#'+id+' .section-head h2');
    const title=p[key+'_heading']||defaultTitle,href=Portfolio.displayUrl(p[key+'_heading_url']);
    if(href){const link=el('a','',title);link.href=href;heading.replaceChildren(link);}
    else heading.textContent=title;
  }
}
Promise.all([projects(),Portfolio.profile()]).then(([data,p])=>{records=data;profileData=p;siteSettings=Portfolio.renderSite(p);route();window.addEventListener('hashchange',route);}).catch(()=>{document.querySelector('#work-list').append(el('p','muted','Unable to load projects. Please try again later.'));});
