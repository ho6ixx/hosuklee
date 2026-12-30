/* Authenticated metadata lookup only; no video downloads, no private-network access. */
const https=require('node:https');
const dns=require('node:dns').promises;
const {spotifyResource}=require('./site-settings.js');
function publicV4(ip){
 const parts=ip.split('.').map(Number);if(parts.length!==4||parts.some(x=>!Number.isInteger(x)||x<0||x>255))return false;
 const [a,b,c]=parts;
 return !(a===0||a===10||a===127||a>=224||a===169&&b===254||a===172&&b>=16&&b<=31||a===192&&(b===168||b===0||b===88&&c===99)||a===100&&b>=64&&b<=127||a===198&&(b===18||b===19||b===51&&c===100)||a===203&&b===0&&c===113);
}
function parseUrl(raw,base){
 try{const u=new URL(raw,base);if(u.protocol!=='https:'||u.username||u.password||u.port&&u.port!=='443'||!u.hostname.includes('.')||u.hostname.endsWith('.')||u.hostname.length>253||!u.hostname.match(/^[a-z0-9.-]+$/i)||/^\d+\.\d+\.\d+\.\d+$/.test(u.hostname)&&!publicV4(u.hostname))return null;return u;}catch{return null;}
}
async function readPublic(raw,redirects=0){
 const u=parseUrl(raw);if(!u||redirects>2)throw Error('Unsupported URL');
 const addresses=await dns.lookup(u.hostname,{family:4,all:true});
 if(!addresses.length||addresses.some(a=>!publicV4(a.address)))throw Error('Non-public destination');
 const address=addresses[0].address;
 const result=await new Promise((resolve,reject)=>{
  let timer;const req=https.get(u,{family:4,agent:false,lookup:(host,opts,cb)=>opts.all?cb(null,[{address,family:4}]):cb(null,address,4),headers:{Accept:'text/html, application/json','Accept-Encoding':'identity','User-Agent':'PortfolioThumbnail/1.0'}},res=>{
   if(res.statusCode>=300&&res.statusCode<400&&res.headers.location){res.destroy();resolve({redirect:res.headers.location});return;}
   const type=String(res.headers['content-type']||'');
   if(res.statusCode!==200||!/(text\/html|application\/json|application\/xhtml\+xml)/i.test(type)){res.destroy();reject(Error('No metadata'));return;}
   let size=0;const chunks=[];res.on('data',b=>{size+=b.length;if(size>256*1024){res.destroy();resolve({body:Buffer.concat(chunks).toString('utf8'),url:u.href});return;}chunks.push(b);});
   res.on('end',()=>resolve({body:Buffer.concat(chunks).toString('utf8'),url:u.href}));res.on('error',reject);
  });
  timer=setTimeout(()=>req.destroy(Error('Metadata timeout')),4000);req.on('error',reject);req.on('close',()=>clearTimeout(timer));
 });
 if(result.redirect){const next=parseUrl(result.redirect,u);if(!next)throw Error('Unsupported redirect');return readPublic(next.href,redirects+1);}return result;
}
function ogImage(html,base){
 let fallback='';
 for(const tag of html.match(/<meta\b[^>]*>/gi)||[]){
  const attrs={};for(const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+))/g))attrs[m[1].toLowerCase()]=m[2]??m[3]??m[4];
  const key=(attrs.property||attrs.name||'').toLowerCase(),url=parseUrl((attrs.content||'').replace(/&amp;/gi,'&'),base);
  if(!url)continue;if(key==='og:image:secure_url'||key==='og:image')return url.href;if(key==='twitter:image'||key==='twitter:image:src')fallback=url.href;
 }
 return fallback;
}
async function thumbnail(raw){
 const u=parseUrl(raw);if(!u)return '';
 const host=u.hostname.toLowerCase();
 const spotify=spotifyResource(u.href);
 if(spotify){
  // Metadata only; no music file or stream is downloaded.
  const {body}=await readPublic('https://open.spotify.com/oembed?url='+encodeURIComponent(spotify.url));
  const image=parseUrl(JSON.parse(body).thumbnail_url);
  return image&&(/(^|\.)scdn\.co$/.test(image.hostname)||image.hostname==='image-cdn-ak.spotifycdn.com')?image.href:'';
 }
 if(/(^|\.)instagram\.com$|(^|\.)facebook\.com$|(^|\.)tiktok\.com$/.test(host))return '';
 if(['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(host)){
  const {body}=await readPublic('https://vimeo.com/api/oembed.json?url='+encodeURIComponent(u.href));
  return parseUrl(JSON.parse(body).thumbnail_url)?.href||'';
 }
 const {body,url}=await readPublic(u.href);return ogImage(body,url);
}
module.exports={thumbnail,ogImage,publicV4,parseUrl};
