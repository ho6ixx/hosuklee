/* Shared content and safe provider URL handling. Only supported media and safe HTTPS URLs; no arbitrary HTML. */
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
  function displayUrl(value){
    if(typeof value!=='string')return null;
    if(/^mailto:[^\s@?]+@[^\s@?]+\.[^\s@?]+$/i.test(value))return value;
    return safeUrl(value)?.href||null;
  }
  function renderContact(p){
    const a=document.querySelector('.masthead .contact');if(!a)return;
    a.textContent=p.contact_label||'Contact ↗';
    const href=displayUrl(p.contact_url)||displayUrl('mailto:'+p.email);
    if(href)a.href=href;
  }
  function provider(value) {
    const u = safeUrl(value);
    if (!u) return null;
    const h = u.hostname.toLowerCase(), p = u.pathname.split('/').filter(Boolean);
    // Only Google-generated map embed URLs, not arbitrary iframes or redirects.
    if(['www.google.com','google.com'].includes(h)&&!u.port&&u.pathname==='/maps/embed'&&u.searchParams.get('pb')?.startsWith('!')){
      return {name:'Google Maps',src:u.href,shape:'map'};
    }
    const spotify=SiteSettings.spotifyResource(value);
    if(spotify)return {name:'Spotify',src:spotify.src,shape:'spotify',format:spotify.type,height:spotify.type==='track'?152:352};
    if (['youtube.com','www.youtube.com','m.youtube.com','youtu.be','www.youtube-nocookie.com'].includes(h)) {
      const id = h === 'youtu.be' ? p[0] : (p[0] === 'watch' ? u.searchParams.get('v') : ['embed','shorts','live'].includes(p[0]) ? p[1] : null);
      if (p[0]==='playlist' && /^[A-Za-z0-9_-]{10,100}$/.test(u.searchParams.get('list')||'')) return {name:'YouTube playlist',src:'https://www.youtube-nocookie.com/embed/videoseries?list='+encodeURIComponent(u.searchParams.get('list')),shape:'landscape'};
      if (/^[A-Za-z0-9_-]{11}$/.test(id || '')) return {name:'YouTube',src:'https://www.youtube-nocookie.com/embed/'+id,shape:p[0]==='shorts'?'portrait':'landscape'};
    }
    if (['instagram.com','www.instagram.com'].includes(h) && ['p','reel','tv'].includes(p[0]) && /^[A-Za-z0-9_-]+$/.test(p[1]||'')) return {name:'Instagram',src:'https://www.instagram.com/'+p[0]+'/'+p[1]+'/embed/',shape:'social',format:p[0]==='p'?'post':'reel'};
    if (['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(h)) {
      const id = p[0]==='video'?p[1]:p[0];
      if (/^\d+$/.test(id||'')) return {name:'Vimeo',src:'https://player.vimeo.com/video/'+id,shape:'landscape'};
    }
    if (['tiktok.com','www.tiktok.com'].includes(h) && p[0]?.startsWith('@') && p[1]==='video' && /^\d+$/.test(p[2]||'')) return {name:'TikTok',src:'https://www.tiktok.com/player/v1/'+p[2],shape:'portrait'};
    return {name:u.hostname.replace(/^www\./,''),src:null};
  }
  function mediaType(item){
    const u=safeUrl(item.url);if(!u)return 'invalid';
    if(['image','video','link','embed'].includes(item.type))return item.type==='embed'?(provider(item.url)?.src?'embed':'link'):item.type;
    if(/\.(jpe?g|png|webp|gif|avif)$/i.test(u.pathname))return 'image';
    if(/\.(mp4|webm|mov|m4v)$/i.test(u.pathname))return 'video';
    return provider(item.url)?.src?'embed':'link';
  }
  // Only use official YouTube thumbnail CDN URLs for a validated video ID.
  // A user-selected image always wins; "none" deliberately suppresses auto images.
  function coverSources(item){
    const mode=SiteSettings.mediaOptions(item).cover_mode;
    if(mode==='none')return [];
    const manual=safeUrl(item.cover_url);
    if(mode==='manual')return manual?[manual.href]:[];
    const cached=safeUrl(item.auto_cover_url);
    const info=provider(item.url),match=info?.src?.match(/^https:\/\/www\.youtube-nocookie\.com\/embed\/([A-Za-z0-9_-]{11})$/);
    if(match)return ['https://i.ytimg.com/vi/'+match[1]+'/maxresdefault.jpg','https://i.ytimg.com/vi/'+match[1]+'/hqdefault.jpg'];
    return cached?[cached.href]:[];
  }
  function loadCover(img,sources,onFailure=()=>{}){
    let index=0;
    function next(){if(index>=sources.length){img.removeAttribute('src');onFailure();return;}img.src=sources[index++];}
    img.addEventListener('error',next);
    img.addEventListener('load',()=>{if(index<sources.length&&img.naturalWidth<=120)next();});
    next();
  }
  const isVisual=item=>['image','video','embed'].includes(mediaType(item))||(mediaType(item)==='link'&&!!safeUrl(item.cover_url));
  // Instagram embeds are cross-origin. Use a responsive fallback and accept
  // height measurements only from the actual Instagram frame that sent them.
  window.addEventListener('message',event=>{
    if(!['https://www.instagram.com','https://instagram.com'].includes(event.origin))return;
    let data=event.data;
    if(typeof data==='string'){try{data=JSON.parse(data);}catch{return;}}
    if(!data||data.type!=='MEASURE')return;
    const height=Number(data.details?.height??data.height);
    if(!Number.isFinite(height)||height<150||height>4000)return;
    for(const frame of document.querySelectorAll('.embed.social iframe')){
      if(frame.contentWindow===event.source){frame.style.height=Math.ceil(height+4)+'px';break;}
    }
  });
  function mediaMode(item,type){
    const mode=SiteSettings.mediaOptions(item).display_mode;
    if(type==='link')return 'link';
    if(type==='image')return mode==='link'?'link':'embed';
    if(mode!=='auto')return mode;
    if(type==='embed'&&['Spotify','Google Maps'].includes(provider(item.url)?.name))return 'embed';
    return type==='embed'?'overlay':type==='video'&&coverSources(item).length?'inline':'embed';
  }
  function mediaBody(item,info,type,card=null){
    if(type==='embed'&&info.src){
      const body=el('div','embed '+info.shape+(info.format?' '+info.shape+'-'+info.format:'')),frame=el('iframe');
      frame.title=item.label||info.name;frame.src=info.src;frame.loading='lazy';frame.referrerPolicy='strict-origin-when-cross-origin';
      if(info.name==='Spotify'){body.style.setProperty('--spotify-height',info.height+'px');frame.height=String(info.height);frame.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';}
      else if(info.name==='Google Maps'){frame.allow='fullscreen';}
      else frame.allow='fullscreen; encrypted-media; picture-in-picture';frame.allowFullscreen=true;body.append(frame);return body;
    }
    const asset=el(type==='image'?'img':'video','media-asset');asset.src=item.url;asset.referrerPolicy='no-referrer';
    if(type==='image'){asset.alt=item.label||'';asset.loading='lazy';asset.decoding='async';const measure=()=>{if(asset.naturalWidth&&asset.naturalHeight){const ratio=String(asset.naturalWidth/asset.naturalHeight);asset.style.setProperty('--image-ratio',ratio);if(card)card.style.setProperty('--image-ratio',ratio);}};asset.addEventListener('load',measure);measure();}
    else{asset.controls=true;asset.playsInline=true;asset.preload='metadata';}
    asset.addEventListener('error',()=>asset.classList.add('media-unavailable'));return asset;
  }
  function openMedia(item,info,type,trigger){
    const dialog=el('dialog','media-dialog'),inner=el('div','media-dialog-inner'),bar=el('div','media-dialog-bar');
    const close=el('button','media-dialog-close','×');close.type='button';close.setAttribute('aria-label','Close media');
    const external=el('a','',info.name+' ↗');external.href=item.url;external.target='_blank';external.rel='noopener noreferrer';
    dialog.setAttribute('aria-label',item.label||info.name);bar.append(external,close);inner.append(bar,mediaBody(item,info,type));dialog.append(inner);document.body.append(dialog);
    const cleanup=()=>{dialog.remove();document.body.classList.remove('media-dialog-open');if(trigger.isConnected)trigger.focus();};
    dialog.addEventListener('close',cleanup,{once:true});close.addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
    document.body.classList.add('media-dialog-open');dialog.showModal();close.focus();
  }
  function mediaCard(item) {
    const u=safeUrl(item.url),info=provider(item.url),type=mediaType(item);
    if(!u||!info||type==='invalid')return null;
    const opts=SiteSettings.mediaOptions(item),mode=mediaMode(item,type);
    const card=el('article','media-card '+(type==='embed'?info.shape+'-card':type+'-card')+' media-width-'+opts.width);
    const cover=coverSources(item),ratio=opts.ratio==='original'?(cover.length?'original':info.shape==='spotify'?'1:1':info.shape==='portrait'||info.shape==='social'&&info.format==='reel'?'9:16':'16:9'):opts.ratio;
    if(mode==='embed'&&type!=='link')card.append(mediaBody(item,info,type,card));
    else if(mode!=='link'||cover.length){
      const trigger=el(mode==='link'?'a':'button','media-cover cover-trigger');
      if(mode==='link'){trigger.href=u.href;trigger.target='_blank';trigger.rel='noopener noreferrer';}else trigger.type='button';
      trigger.setAttribute('aria-label',(item.label||info.name)+(mode==='link'?' (open link)':' (open media)'));
      if(ratio!=='original')trigger.style.aspectRatio=ratio.replace(':',' / ');
      const placeholder=el('span','cover-placeholder',item.label||info.name);
      if(cover.length){const image=el('img','link-cover-image');image.alt='';image.loading='lazy';image.decoding='async';image.referrerPolicy='no-referrer';trigger.append(image);loadCover(image,cover,()=>{image.remove();trigger.prepend(placeholder);trigger.classList.add('cover-no-image');});}
      else{trigger.classList.add('cover-no-image');trigger.append(placeholder);}
      trigger.append(el('span','cover-action',mode==='link'?'↗':'▶'));card.append(trigger);
      if(mode==='overlay')trigger.addEventListener('click',()=>openMedia(item,info,type,trigger));
      if(mode==='inline')trigger.addEventListener('click',()=>{
        const panel=el('div','inline-media'),close=el('button','inline-close','Close ×');close.type='button';panel.append(close,mediaBody(item,info,type));trigger.hidden=true;card.insertBefore(panel,trigger.nextSibling);
        close.addEventListener('click',()=>{panel.remove();trigger.hidden=false;trigger.focus();});close.focus();
      });
    }
    const link=el('a','media-link');link.href=u.href;link.target='_blank';link.rel='noopener noreferrer';
    link.append(el('span','',item.label||info.name),el('span','muted',(type==='image'?'Image':type==='video'?'Video':info.name)+' ↗'));card.append(link);return card;
  }
  function mediaGallery(grid,items){
    const entries=[];
    for(const item of items){
      const node=mediaCard(item);if(!node)continue;
      grid.append(node);entries.push({item,node,kind:mediaType(item),ratio:SiteSettings.gridOptions(item).grid_ratio||1.5});
    }
    if(!entries.some(e=>SiteSettings.gridOptions(e.item).layout_mode!=='legacy'))return grid;
    const update=()=>MediaLayout.apply(grid,entries);
    for(const e of entries){
      const asset=e.node.querySelector('img.media-asset, video.media-asset, .link-cover-image');
      if(!asset)continue;
      const measure=()=>{const w=asset.naturalWidth||asset.videoWidth,h=asset.naturalHeight||asset.videoHeight;if(w&&h){e.ratio=w/h;update();}};
      asset.addEventListener('load',measure);asset.addEventListener('loadedmetadata',measure);measure();
    }
    update();return grid;
  }
  function lineupText(value){
    return typeof value==='string'?value.trim().replace(/^(?:Live (?:Show )?Production|Show Production)\s+for\s+/i,'').trim():'';
  }
  function projectLineup(value){
    const text=lineupText(value);if(!text)return null;
    const block=el('div','project-lineup');block.append(el('span','lineup-label','LINEUP'),el('span','lineup-names',text));return block;
  }
  function projectNote(value){
    if(typeof value!=='string'||!value.trim())return null;
    return el('p','project-note',value.trim());
  }
  function projectCredits(value){
    if(typeof value!=='string'||!value.trim())return null;
    const block=el('section','project-credits');block.append(el('h2','','CREDITS'),el('p','',value.trim()));return block;
  }
  function renderSite(p){
    const s=SiteSettings.normalize(p),doc=document.documentElement;
    for(const [k,v] of Object.entries({gutter:s.page_gutter+'vw','section-column':s.section_column+'%','project-font':s.archive_font+'px','project-gap':s.project_gap+'px','section-gap':s.section_gap+'px','project-leading':s.project_line_height/100,'media-gap':s.media_gap+'px','nav-weight':s.nav_weight,'keyword-weight':s.keyword_weight,'about-email-font':s.about_email_font+'px'}))doc.style.setProperty('--'+k,v);
    const wordmark=document.querySelector('.masthead .wordmark-name'),dot=document.querySelector('.masthead .wordmark-dot');if(wordmark){const name=s.site_name,hasDot=name.endsWith('.');wordmark.textContent=hasDot?name.slice(0,-1):name;if(dot)dot.hidden=!hasDot;}
    const foot=document.querySelector('.footer>span');if(foot)foot.textContent=s.footer_text;
    const clock=document.querySelector('#kst-clock');if(clock)clock.hidden=!s.show_clock;
    window.PortfolioTheme?.setEnabled(s.show_color_control);
    for(const [key,hash] of [['work','#work'],['additional','#additional'],['music','#music'],['about','/about/']]){
      const anchor=Array.from(document.querySelectorAll('.masthead nav a')).find(a=>a.getAttribute('href')===hash||a.getAttribute('href')==='/'+hash);
      if(anchor){anchor.textContent=s['nav_'+key];if(key!=='about')anchor.hidden=!s['show_'+key];}
    }
    const nav=document.querySelector('.masthead nav');if(nav){for(const key of [...s.section_order.split(','),'about']){const anchor=Array.from(nav.querySelectorAll('a')).find(a=>key==='about'?a.getAttribute('href')==='/about/':a.getAttribute('href')==='#'+key||a.getAttribute('href')==='/#'+key);if(anchor)nav.append(anchor);}}
    const desc=document.querySelector('meta[name="description"]');if(desc)desc.content=s.seo_description;
    const fav=safeUrl(s.favicon_url);if(fav){let link=document.querySelector('link[rel="icon"]');if(!link){link=el('link');link.rel='icon';document.head.append(link);}link.href=fav.href;}
    renderContact(p);return s;
  }
  async function api(action,{method='GET',body}={}){
    const response=await fetch('/api/cms?action='+encodeURIComponent(action),{method,credentials:'same-origin',cache:'no-store',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
    const data=await response.json();if(!response.ok){const err=Error(data?.message||'Request failed');err.status=response.status;throw err;}return data;
  }
  let configPromise,publicPromise;
  const config=()=>configPromise ||= api('status');
  async function publicData(){
    return publicPromise ||= (async()=>{const c=await config();if(c?.configured)return api('public');
    const [r,p,k]=await Promise.all([fetch('/projects.json'),fetch('/profile.json'),fetch('/keywords.json')]);if(!r.ok||!p.ok||!k.ok)throw Error('Could not load portfolio.');const tags=await k.json();return {projects:(await r.json()).filter(p=>p.published).map(p=>({...p,keywords:p.keywords||tags[p.slug]||[]})),profile:await p.json()};})();
  }
  const projects=async()=> (await publicData()).projects;
  const profile=async()=> (await publicData()).profile;
  return {el,safeUrl,displayUrl,renderContact,renderSite,projectCredits,projectLineup,lineupText,projectNote,provider,mediaCard,mediaGallery,mediaType,isVisual,coverSources,loadCover,config,api,projects,profile};
})();


// The public footer always uses Seoul time, regardless of visitor timezone.
(function startKstClock(){
 const clock=document.getElementById('kst-clock');if(!clock)return;
 const formatter=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true});
 function tick(){
  const now=new Date(),p=Object.fromEntries(formatter.formatToParts(now).map(x=>[x.type,x.value]));
  clock.textContent=p.year+'-'+p.month+'-'+p.day+' '+p.hour+':'+p.minute+':'+p.second+' '+p.dayPeriod+' KST';
  clock.dateTime=now.toISOString();
  setTimeout(tick,1000-Date.now()%1000);
 }
 tick();
})();


// Match scroll offsets to the sticky header on each screen size.
(function trackPublicHeader(){
 const header=document.querySelector('.public-page .masthead');if(!header)return;
 const update=()=>document.documentElement.style.setProperty('--header-height',header.offsetHeight+'px');
 update();
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(update).observe(header);
 else window.addEventListener('resize',update);
})();
