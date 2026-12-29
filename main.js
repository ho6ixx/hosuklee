const {el,projects,mediaCard}=Portfolio;
const main=document.querySelector('#main');
const home=main.innerHTML;
let records=[],profileData=null;
function row(p){
  const a=el('a','project-row');a.href='#project/'+encodeURIComponent(p.slug);
  const meta=el('div','project-meta');meta.append(el('span','',p.client),el('span','muted',p.period));
  const name=el('h3','',p.title);
  const icon=el('span','arrow','↗');icon.setAttribute('aria-hidden','true');
  a.append(meta,name,icon);return a;
}
function showHome(){
  if(!document.querySelector('#work-list'))main.innerHTML=home;
  for(const [id,type] of [['work-list','work'],['additional-list','additional'],['music-list','music']]){
    const list=document.getElementById(id);list.replaceChildren();
    records.filter(p=>p.category===type).forEach(p=>list.append(row(p)));
    if(!list.childElementCount)list.append(el('p','muted','No projects published yet.'));
  }
  renderProfile();
  const featured=document.querySelector('#featured-media');
  if(featured){
    featured.replaceChildren();
    const chosen=records.filter(p=>p.category==='work'&&p.links?.some(l=>Portfolio.isVisual(l))).slice(0,2);
    for(const p of chosen){
      const l=p.links.find(l=>Portfolio.isVisual(l));
      const wrapper=el('div','featured-item');
      const card=mediaCard(l);if(card)wrapper.append(card);
      const title=el('a','featured-title',p.title+' ↗');title.href='#project/'+encodeURIComponent(p.slug);wrapper.append(title);featured.append(wrapper);
    }
    featured.parentElement.hidden=!chosen.length;
  }
}
function showProject(p){
  const section=el('article','detail');
  const back=el('a','back','← All projects');back.href=p.category==='music'?'#music':p.category==='additional'?'#additional':'#work';
  const head=el('div','detail-head');head.append(el('p','eyebrow',p.client+' / '+p.period),el('h1','',p.title));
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
  main.replaceChildren(section);document.title=p.title+' — HOSUK LEE';window.scrollTo(0,0);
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
  const p=profileData,contact=document.querySelector('.masthead .contact');
  if(p.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email))contact.href='mailto:'+p.email;
  document.querySelector('#hero-title').textContent=p.title;
  document.querySelector('#hero-intro').textContent=p.intro;
  document.querySelector('#hero-location').textContent=p.location;
}
Promise.all([projects(),Portfolio.profile()]).then(([data,p])=>{records=data;profileData=p;route();window.addEventListener('hashchange',route);}).catch(()=>{document.querySelector('#work-list').append(el('p','muted','Unable to load projects. Please try again later.'));});
