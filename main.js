const {el,projects,mediaCard}=Portfolio;
const main=document.querySelector('#main');
const home=main.innerHTML;
let records=[],profileData=null;
function row(p){
  const a=el('a','project-row');a.href='#project/'+encodeURIComponent(p.slug);
  const meta=el('div','project-meta');if(p.client)meta.append(el('span','',p.client));
  if(profileData?.show_project_period&&p.period)meta.append(el('span','muted',p.period));
  const name=el('h3','',p.title);
  const icon=el('span','arrow','↗');icon.setAttribute('aria-hidden','true');
  a.append(meta,name,icon);return a;
}
function showHome(){
  titleObserver?.disconnect();
  if(!document.querySelector('#work-list'))main.innerHTML=home;
  for(const [id,type] of [['work-list','work'],['additional-list','additional'],['music-list','music']]){
    const list=document.getElementById(id);list.replaceChildren();
    records.filter(p=>p.category===type).forEach(p=>list.append(row(p)));
    if(!list.childElementCount)list.append(el('p','muted','No projects published yet.'));
  }
  renderProfile();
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
  const section=el('article','detail');
  const back=el('a','back','← All projects');back.href=p.category==='music'?'#music':p.category==='additional'?'#additional':'#work';
  const head=el('div','detail-head'),meta=[p.client,profileData?.show_project_period?p.period:''].filter(Boolean).join(' / ');
  if(meta)head.append(el('p','eyebrow',meta));head.append(el('h1','',p.title));
  const keywords=el('div','keyword-line');
  (p.keywords||[]).forEach(s=>keywords.append(el('span','keyword',s)));
  section.append(back,head);
  if(keywords.childElementCount)section.append(keywords);
  if(p.credits)section.append(el('p','detail-credits',p.credits));
  if(p.links?.length){
    const media=el('section','media-section visual-section'),grid=el('div','media-grid visual-grid'),links=el('div','external-links');
    for(const l of p.links){
      const card=mediaCard(l);if(!card)continue;
      if(Portfolio.isVisual(l))grid.append(card);else links.append(card);
    }
    if(grid.childElementCount)media.append(grid);
    if(links.childElementCount)media.append(links);
    section.append(media);
  }
  main.replaceChildren(section);fitProjectTitle(head.querySelector('h1'));document.title=p.title+' — HOSUK LEE';window.scrollTo(0,0);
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
  document.title='HOSUK LEE — Portfolio';showHome();
  const target=['#work','#additional','#music'].includes(hash)?document.querySelector(hash):null;
  if(target)target.scrollIntoView();
}
function renderProfile(){
  if(!profileData)return;
  const p=profileData;
  document.querySelector('#hero-title').textContent=p.title;
  document.querySelector('#work-year-range').hidden=!p.show_project_period;
  for(const [id,key,defaultTitle] of [['work','work','PROJECTS'],['additional','additional','ADDITIONAL PROJECTS'],['music','music','MUSIC & CULTURE']]){
    const heading=document.querySelector('#'+id+' .section-head h2');
    const title=p[key+'_heading']||defaultTitle,href=Portfolio.displayUrl(p[key+'_heading_url']);
    if(href){const link=el('a','',title);link.href=href;heading.replaceChildren(link);}
    else heading.textContent=title;
  }
}
Promise.all([projects(),Portfolio.profile()]).then(([data,p])=>{records=data;profileData=p;Portfolio.renderContact(p);route();window.addEventListener('hashchange',route);}).catch(()=>{document.querySelector('#work-list').append(el('p','muted','Unable to load projects. Please try again later.'));});
