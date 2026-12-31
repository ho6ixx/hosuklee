const {el,profile}=Portfolio;
const careerLine=(job,titles)=>{const location=String(job.location||'').split(',').map(s=>s.trim()).filter(Boolean).join(', ');return job.name+(titles?' — '+titles:'')+(location?' / '+location:'');};
profile().then(p=>{
 const settings=Portfolio.renderSite(p);document.title=settings.about_heading+' — '+settings.site_name;document.querySelector('.about-heading').textContent=settings.about_heading;
 const root=document.querySelector('#about-content'),identity=el('div','about-identity');
 identity.append(el('h2','',p.name),el('p','muted',p.korean_name));
 const role=el('div','about-role');role.append(el('p','',p.title),el('p','muted',p.location));
 const intro=el('p','about-intro',p.intro);
 root.replaceChildren(identity,role,intro);
 const {current:derivedCurrent,previous}=SiteSettings.splitExperience(p.experience||[]);
 const current=p.current||derivedCurrent;
 if(current.length){
  const block=el('section','about-current');block.append(el('h3','',settings.current_heading));
  for(const j of current) for(const r of j.roles||[])block.append(el('p','',careerLine(j,r.title)));
  root.append(block);
 }
 if(p.show_experience&&previous.length){
  const block=el('section','about-current about-previous');block.append(el('h3','',settings.experience_heading));
  for(const job of previous){
   const entry=el('div','previous-entry'),roles=job.roles||[];
   const titles=roles.map(r=>r.title).filter(Boolean).join(' → ');
   entry.append(el('p','previous-line',careerLine(job,titles)));
   if(!SiteSettings.isCurrentPeriod(job.period)&&job.period)entry.append(el('p','previous-detail',job.period));
   for(const r of roles){
    if(!r.period&&!r.bullets?.length)continue;
    const detail=el('div','previous-detail');
    if(roles.length>1)detail.append(el('p','',r.title));
    if(r.period)detail.append(el('p','',r.period));
    if(r.bullets?.length){const ul=el('ul','profile-list');for(const b of r.bullets)ul.append(el('li','',b));detail.append(ul);}
    entry.append(detail);
   }
   block.append(entry);
  }
  root.append(block);
 }
 if(p.show_education&&(p.education||[]).length){
  const block=el('section','about-resume');block.append(el('h3','',settings.education_heading));
  for(const school of p.education){
   const row=el('div','career-row'),meta=el('div','career-meta');
   meta.append(el('strong','',school.name),el('span','muted',school.period));row.append(meta,el('p','',school.detail));block.append(row);
  }
  root.append(block);
 }
 if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)){
  const block=el('section','about-resume about-contact');block.id='contact';block.append(el('h3','',settings.about_contact_heading));
  const contact=el('a','about-email',p.email);contact.href='mailto:'+p.email;
  block.append(contact);root.append(block);
  if(location.hash==='#contact')requestAnimationFrame(()=>block.scrollIntoView({block:'start'}));
 }
}).catch(()=>document.querySelector('#about-content').append(el('p','muted','Unable to load profile.')));
