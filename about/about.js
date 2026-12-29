const {el,profile}=Portfolio;
profile().then(p=>{
 const root=document.querySelector('#about-content'),identity=el('div','about-identity');
 identity.append(el('h2','',p.name),el('p','muted',p.korean_name));
 const role=el('div','about-role');role.append(el('p','',p.title),el('p','muted',p.location));
 const intro=el('p','about-intro',p.intro);
 root.replaceChildren(identity,role,intro);
 const current=(p.experience||[]).filter(j=>/\bPresent\b/i.test(j.period));
 if(current.length){
  const block=el('section','about-current');block.append(el('h3','','Currently'));
  for(const j of current) for(const r of j.roles||[])if(!r.period||/\bPresent\b/i.test(r.period))block.append(el('p','',j.name+' — '+r.title));
  root.append(block);
 }
 if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)){
  const contact=el('a','about-email',p.email);contact.href='mailto:'+p.email;document.querySelector('.masthead .contact').href=contact.href;
  root.append(contact);
 }
}).catch(()=>document.querySelector('#about-content').append(el('p','muted','Unable to load profile.')));
