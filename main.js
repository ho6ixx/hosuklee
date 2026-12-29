const {el,projects,mediaCard}=Portfolio;
const main=document.querySelector('#main');
const home=main.innerHTML;
let records=[];
function row(p){
  const a=el('a','project-row');a.href='#project/'+encodeURIComponent(p.slug);
  const meta=el('div','project-meta');meta.append(el('span','',p.client),el('span','muted',p.period));
  const name=el('h3','',p.title);
  const icon=el('span','arrow','↗');icon.setAttribute('aria-hidden','true');
  a.append(meta,name,icon);return a;
}
function showHome(){
  if(!document.querySelector('#work-list'))main.innerHTML=home;
  for(const [id,type] of [['work-list','work'],['music-list','music']]){
    const list=document.getElementById(id);list.replaceChildren();
    records.filter(p=>p.category===type).forEach(p=>list.append(row(p)));
    if(!list.childElementCount)list.append(el('p','muted','No projects published yet.'));
  }
  const featured=document.querySelector('#featured-media');
  if(featured){
    featured.replaceChildren();
    const chosen=records.filter(p=>p.category==='work'&&p.links?.some(l=>Portfolio.provider(l.url)?.src)).slice(0,2);
    for(const p of chosen){
      const l=p.links.find(l=>Portfolio.provider(l.url)?.src);
      const wrapper=el('div','featured-item');
      const card=mediaCard(l);if(card)wrapper.append(card);
      const title=el('a','featured-title',p.title+' ↗');title.href='#project/'+encodeURIComponent(p.slug);wrapper.append(title);featured.append(wrapper);
    }
    featured.parentElement.hidden=!chosen.length;
  }
}
function showProject(p){
  const section=el('article','detail');
  const back=el('a','back','← All projects');back.href=p.category==='music'?'#music':'#work';
  const head=el('div','detail-head');head.append(el('p','eyebrow',p.client+' / '+p.period),el('h1','',p.title));
  const content=el('div','detail-content');
  const label=el('h2','','My contribution');
  const list=el('ul','contributions');(p.contributions||[]).forEach(s=>list.append(el('li','',s)));
  content.append(label,list);
  section.append(back,head,content);
  if(p.links?.length){
    const media=el('section','media-section'),grid=el('div','media-grid');
    media.append(el('h2','','Selected media'));
    p.links.forEach(l=>{const card=mediaCard(l);if(card)grid.append(card);});
    media.append(grid);section.append(media);
  }
  main.replaceChildren(section);document.title=p.title+' — HOSUK LEE';window.scrollTo(0,0);
}
function route(){
  const hash=location.hash;
  if(hash.startsWith('#project/')){
    let slug;try{slug=decodeURIComponent(hash.slice(9));}catch{slug='';}
    const p=records.find(p=>p.slug===slug);
    if(p){showProject(p);return;}
    showHome(); location.hash='work';return;
  }
  document.title='HOSUK LEE — Portfolio';showHome();
  const target=['#work','#music','#about'].includes(hash)?document.querySelector(hash):null;
  if(target)target.scrollIntoView();
}
projects().then(data=>{records=data;route();window.addEventListener('hashchange',route);}).catch(()=>{document.querySelector('#work-list').append(el('p','muted','Unable to load projects. Please try again later.'));});
