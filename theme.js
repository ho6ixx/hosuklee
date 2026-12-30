/* A visitor's palette lives only in that browser. */
(function(){
 const defaults={bg:'#ffffff',ink:'#222222'},key='hosuklee.palette.v1',root=document.documentElement;
 const hex=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s);
 const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);
 const luminance=s=>rgb(s).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
 const contrast=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
 const valid=p=>p&&hex(p.bg)&&hex(p.ink)&&contrast(p.bg,p.ink)>=4.5;
 function toHsl(s){
  const [r,g,b]=rgb(s),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
  let h=0;if(d)h=max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4;
  return [Math.round(h*60)%360,Math.round((d?d/(1-Math.abs(2*l-1)):0)*100),Math.round(l*100)];
 }
 function toHex([h,s,l]){
  s/=100;l/=100;const a=s*Math.min(l,1-l);
  const f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0');};
  return '#'+f(0)+f(8)+f(4);
 }
 let palette={...defaults},enabled=true,control,closePanel,refresh;
 try{const saved=JSON.parse(localStorage.getItem(key));if(valid(saved))palette=saved;}catch{}
 function paint(p){root.style.setProperty('--bg',p.bg);root.style.setProperty('--ink',p.ink);}
 function save(){try{localStorage.setItem(key,JSON.stringify(palette));}catch{}}
 paint(palette);
 window.PortfolioTheme={setEnabled(flag){enabled=!!flag;if(control)control.hidden=!enabled;if(!enabled){closePanel?.();paint(defaults);}else paint(palette);}};
 document.addEventListener('DOMContentLoaded',()=>{
  const footer=document.querySelector('.public-page .footer');if(!footer)return;
  const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
  const button=(cls,txt)=>{const b=make('button',cls,txt);b.type='button';return b;};
  control=make('div','theme-control');control.hidden=!enabled;
  const toggle=button('theme-toggle','COLOR'),panel=make('section','theme-panel');panel.id='visitor-palette';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Page colors');toggle.setAttribute('aria-controls',panel.id);toggle.setAttribute('aria-expanded','false');
  const heading=make('div','theme-heading'),close=button('','×');close.setAttribute('aria-label','Close color settings');heading.append(make('span','','PAGE COLORS'),close);panel.append(heading);
  let draft={bg:toHsl(palette.bg),ink:toHsl(palette.ink)},draftHex={...palette};
  const groups={};const status=make('p','theme-status');status.setAttribute('role','status');
  function apply(){
   const candidate={...draftHex};
   if(valid(candidate)){palette=candidate;paint(palette);save();status.textContent='';}
   else status.textContent='Increase contrast to apply these colors.';
  }
  for(const [part,label] of [['bg','Background'],['ink','Text']]){
   const group=make('fieldset','theme-group'),legend=make('legend','theme-color-title',label),code=make('span','theme-hex',palette[part].toUpperCase());
   legend.append(code);group.append(legend);const sliders=[];
   for(const [i,name,max] of [[0,'Hue',359],[1,'Saturation',100],[2,'Lightness',100]]){
    const wrap=make('label','theme-slider'),input=make('input'),output=make('output','',String(draft[part][i]));input.type='range';input.min='0';input.max=String(max);input.step='1';input.value=String(draft[part][i]);input.setAttribute('aria-label',label+' '+name);
    input.addEventListener('input',()=>{draft[part][i]=Number(input.value);output.textContent=input.value;draftHex[part]=toHex(draft[part]);code.textContent=draftHex[part].toUpperCase();apply();});
    wrap.append(make('span','',name),input,output);group.append(wrap);sliders.push({input,output});
   }
   groups[part]={code,sliders};panel.append(group);
  }
  refresh=()=>{draft={bg:toHsl(palette.bg),ink:toHsl(palette.ink)};draftHex={...palette};for(const part of ['bg','ink']){groups[part].code.textContent=palette[part].toUpperCase();groups[part].sliders.forEach(({input,output},i)=>{input.value=String(draft[part][i]);output.textContent=input.value;});}status.textContent='';};
  const actions=make('div','theme-actions'),swap=button('','SWAP'),reset=button('','RESET');
  swap.addEventListener('click',()=>{palette={bg:palette.ink,ink:palette.bg};paint(palette);save();refresh();});
  reset.addEventListener('click',()=>{palette={...defaults};paint(palette);save();refresh();});
  actions.append(swap,reset);panel.append(status,actions);control.append(toggle,panel);footer.append(control);
  closePanel=()=>{panel.hidden=true;toggle.setAttribute('aria-expanded','false');};
  toggle.addEventListener('click',()=>{if(!panel.hidden){closePanel();return;}refresh();panel.hidden=false;toggle.setAttribute('aria-expanded','true');});
  close.addEventListener('click',()=>{closePanel();toggle.focus();});
  document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!control.contains(e.target))closePanel();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();closePanel();toggle.focus();}});
 });
})();
