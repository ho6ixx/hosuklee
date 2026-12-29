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
  async function api(action,{method='GET',body}={}){
    const response=await fetch('/api/cms?action='+encodeURIComponent(action),{method,credentials:'same-origin',cache:'no-store',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
    const data=await response.json();if(!response.ok){const err=Error(data?.message||'Request failed');err.status=response.status;throw err;}return data;
  }
  let configPromise,publicPromise;
  const config=()=>configPromise ||= api('status');
  async function publicData(){
    return publicPromise ||= (async()=>{const c=await config();if(c?.configured)return api('public');
    const [r,p]=await Promise.all([fetch('/projects.json'),fetch('/profile.json')]);if(!r.ok||!p.ok)throw Error('Could not load portfolio.');return {projects:(await r.json()).filter(p=>p.published),profile:await p.json()};})();
  }
  const projects=async()=> (await publicData()).projects;
  const profile=async()=> (await publicData()).profile;
  return {el,safeUrl,provider,mediaCard,config,api,projects,profile};
})();
