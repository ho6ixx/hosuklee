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
  const back=el('a','back','← All projects');back.href=p.category==='music'?'#music':p.category==='additional'?'#additional':'#work';
  const head=el('div','detail-head');head.append(el('p','eyebrow',p.client+' / '+p.period),el('h1','',p.title));
  const content=el('div','detail-content');
  const label=el('h2','','My contribution');
  const list=el('ul','contributions');(p.contributions||[]).forEach(s=>list.append(el('li','',s)));
  const body=el('div');body.append(list);if(p.credits)body.append(el('p','credits',p.credits));content.append(label,body);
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
  const target=['#work','#additional','#music','#about'].includes(hash)?document.querySelector(hash):null;
  if(target)target.scrollIntoView();
}
function renderProfile(){
  if(!profileData)return;
  const p=profileData,root=document.querySelector('#profile-content');
  if(!root)return;
  const contact=document.querySelector('.masthead .contact');
  if(p.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email))contact.href='mailto:'+p.email;
  document.querySelector('#hero-title').textContent=p.title;
  document.querySelector('#hero-intro').textContent=p.intro;
  document.querySelector('#hero-location').textContent=p.location;
  root.replaceChildren(el('p','lead',p.name+' / '+p.korean_name),el('p','profile-subtitle',p.title),el('p','profile-intro',p.intro));
  const groups=el('div','profile-groups');
  for(const [key,title] of [['expertise','Expertise'],['tools','Tools & technology'],['languages','Languages']]){
    const box=el('section','profile-group');box.append(el('h3','',title));
    const list=el('ul','profile-list');(p[key]||[]).forEach(v=>list.append(el('li','',v)));box.append(list);groups.append(box);
  }
  root.append(groups);
  const exp=el('section','profile-section');exp.append(el('h3','','Professional experience'));
  for(const j of p.experience||[]){
    const item=el('article','career-row'),meta=el('div','career-meta');meta.append(el('strong','',j.name),el('span','muted',j.period));const roles=el('div','career-roles');
    for(const r of j.roles||[]){
      const section=el('div','career-role'),list=el('ul','profile-list');section.append(el('h4','',r.title));
      if(r.period)section.append(el('p','muted mini',r.period));(r.bullets||[]).forEach(b=>list.append(el('li','',b)));section.append(list);roles.append(section);
    }
    item.append(meta,roles);exp.append(item);
  }
  root.append(exp);
  const edu=el('section','profile-section');edu.append(el('h3','','Education'));
  for(const e of p.education||[]){const row=el('article','career-row'),meta=el('div','career-meta');meta.append(el('strong','',e.name),el('span','muted',e.period));row.append(meta,el('p','',e.detail));edu.append(row);}root.append(edu);
  if(p.email&&contact.href.startsWith('mailto:')){const a=el('a','profile-email',p.email+' ↗');a.href=contact.href;root.append(a);}
}
Promise.all([projects(),Portfolio.profile()]).then(([data,p])=>{records=data;profileData=p;route();window.addEventListener('hashchange',route);}).catch(()=>{document.querySelector('#work-list').append(el('p','muted','Unable to load projects. Please try again later.'));});
