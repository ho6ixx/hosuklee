/* Shared content and safe provider URL handling. No uploaded media or arbitrary HTML. */
const Portfolio = (() => {
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  function safeUrl(value) {
    try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password ? u : null; } catch { return null; }
  }
  function provider(value) {
    const u = safeUrl(value);
    if (!u) return null;
    const h = u.hostname.toLowerCase(), p = u.pathname.split('/').filter(Boolean);
    if (['youtube.com','www.youtube.com','m.youtube.com','youtu.be','www.youtube-nocookie.com'].includes(h)) {
      const id = h === 'youtu.be' ? p[0] : (p[0] === 'watch' ? u.searchParams.get('v') : ['embed','shorts','live'].includes(p[0]) ? p[1] : null);
      if (p[0]==='playlist' && /^[A-Za-z0-9_-]{10,100}$/.test(u.searchParams.get('list')||'')) return {name:'YouTube playlist',src:'https://www.youtube-nocookie.com/embed/videoseries?list='+encodeURIComponent(u.searchParams.get('list')),shape:'landscape'};
      if (/^[A-Za-z0-9_-]{11}$/.test(id || '')) return {name:'YouTube',src:'https://www.youtube-nocookie.com/embed/'+id,shape:p[0]==='shorts'?'portrait':'landscape'};
    }
    if (['instagram.com','www.instagram.com'].includes(h) && ['p','reel','tv'].includes(p[0]) && /^[A-Za-z0-9_-]+$/.test(p[1]||'')) return {name:'Instagram',src:'https://www.instagram.com/'+p[0]+'/'+p[1]+'/embed/',shape:'social'};
    if (['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(h)) {
      const id = p[0]==='video'?p[1]:p[0];
      if (/^\d+$/.test(id||'')) return {name:'Vimeo',src:'https://player.vimeo.com/video/'+id,shape:'landscape'};
    }
    if (['tiktok.com','www.tiktok.com'].includes(h) && p[0]?.startsWith('@') && p[1]==='video' && /^\d+$/.test(p[2]||'')) return {name:'TikTok',src:'https://www.tiktok.com/player/v1/'+p[2],shape:'portrait'};
    return {name:u.hostname.replace(/^www\./,''),src:null};
  }
  function mediaCard(item) {
    const u = safeUrl(item.url), info = provider(item.url);
    if (!u || !info) return null;
    const card=el('article','media-card');
    if(info.src){
      const body=el('div','embed '+info.shape);
      const frame=el('iframe'); frame.title=item.label||info.name; frame.src=info.src;
      frame.loading='lazy'; frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.allow='fullscreen; encrypted-media; picture-in-picture'; frame.allowFullscreen=true;
      body.append(frame); card.append(body);
    }
    const link=el('a','media-link'); link.href=u.href; link.target='_blank'; link.rel='noopener noreferrer';
    link.append(el('span','',item.label||info.name),el('span','muted',info.name+' ↗')); card.append(link);
    return card;
  }
  let configPromise;
  async function config(){return configPromise ||= fetch('/api/config',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);}
  async function request(path,{token,method='GET',body,prefer}={}){
    const c=await config(); if(!c?.url || !c?.key) throw Error('Database is not configured.');
    const headers={apikey:c.key,'Content-Type':'application/json'};
    if(token) headers.Authorization='Bearer '+token;
    if(prefer) headers.Prefer=prefer;
    const response=await fetch(c.url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
    const raw=await response.text(); let data=null;
    try{data=raw?JSON.parse(raw):null;}catch{data=raw;}
    if(!response.ok) { const err=Error(data?.message||data?.msg||data?.error_description||'Request failed ('+response.status+')');err.status=response.status;throw err; }
    return data;
  }
  async function seed(){const r=await fetch('/projects.json');if(!r.ok)throw Error('Could not load projects.');return r.json();}
  async function projects(token) {
    const c=await config();
    if(!c?.url||!c?.key) return (await seed()).filter(p=>p.published);
    return request('/rest/v1/portfolio_projects?select=*&order=sort_order.asc,slug.asc'+(token?'':'&published=eq.true'),{token});
  }
  async function profile(token){
    const c=await config();
    if(c?.url&&c?.key){
      const rows=await request('/rest/v1/portfolio_profile?id=eq.main&select=content',{token});
      if(rows?.[0]?.content)return rows[0].content;
      throw Error('Profile not configured.');
    }
    const r=await fetch('/profile.json');if(!r.ok)throw Error('Could not load profile.');return r.json();
  }
  return {el,safeUrl,provider,mediaCard,config,request,seed,projects,profile};
})();
