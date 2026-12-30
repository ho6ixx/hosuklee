/* A visitor's palette lives only in that browser. */
(function(){
 const defaults={bg:'#ffffff',ink:'#222222'},key='hosuklee.palette.v1',root=document.documentElement;
 const hex=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s);
 const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);
 const luminance=s=>rgb(s).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
 const contrast=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
 const valid=p=>p&&hex(p.bg)&&hex(p.ink)&&contrast(p.bg,p.ink)>=4.5;
 // One continuous spectrum: neutrals, pastels, vivid colors and deep shades.
 const stops=['#ffffff','#ffe0eb','#ffc0e5','#e3c8ff','#c8d7ff','#bdeeff','#c2f5dc','#e6f7bb','#fff2b8','#ffd2a8','#ff9eae','#ff3c9b','#d538ff','#7452ff','#2480ff','#00b9d2','#00c58b','#61b900','#dbd600','#ffa11c','#ff4736','#b51e54','#781c9e','#352b99','#235695','#006c65','#27682a','#695915','#6e371c','#4f1f2d','#222222','#000000'];
 const steps=(stops.length-1)*20;
 const gradient='linear-gradient(to right, '+stops.map((c,i)=>c+' '+(100*i/(stops.length-1))+'%').join(', ')+')';
 function colorAt(value){
  const t=Math.max(0,Math.min(steps,Number(value)))/20,index=Math.min(stops.length-2,Math.floor(t)),f=t-index;
  const a=rgb(stops[index]),b=rgb(stops[index+1]);
  return '#'+a.map((v,i)=>Math.round(255*(v+(b[i]-v)*f)).toString(16).padStart(2,'0')).join('');
 }
 function positionOf(color){
  const target=rgb(color);let best=Infinity,position=0;
  for(let i=0;i<=steps;i++){const distance=rgb(colorAt(i)).reduce((sum,v,j)=>sum+(v-target[j])**2,0);if(distance<best){best=distance;position=i;}}
  return position;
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
  let draftHex={...palette};
  const groups={};const status=make('p','theme-status');status.setAttribute('role','status');
  function apply(){
   const candidate={...draftHex};
   if(valid(candidate)){palette=candidate;paint(palette);save();status.textContent='';}
   else status.textContent='Increase contrast to apply these colors.';
  }
  for(const [part,label] of [['bg','Background'],['ink','Text']]){
   const group=make('fieldset','theme-group'),legend=make('legend','theme-color-title',label),code=make('span','theme-hex',palette[part].toUpperCase());
   legend.append(code);group.append(legend);
   const wrap=make('label','theme-slider'),input=make('input');input.type='range';input.min='0';input.max=String(steps);input.step='1';input.value=String(positionOf(palette[part]));input.setAttribute('aria-label',label+' color');input.setAttribute('aria-valuetext',palette[part].toUpperCase());input.style.setProperty('--spectrum',gradient);
   input.style.setProperty('--swatch',palette[part]);
   input.addEventListener('input',()=>{draftHex[part]=colorAt(input.value);code.textContent=draftHex[part].toUpperCase();input.setAttribute('aria-valuetext',draftHex[part].toUpperCase());input.style.setProperty('--swatch',draftHex[part]);apply();});
   wrap.append(input);group.append(wrap);groups[part]={code,input};panel.append(group);
  }
  refresh=()=>{draftHex={...palette};for(const part of ['bg','ink']){const {code,input}=groups[part];code.textContent=palette[part].toUpperCase();input.value=String(positionOf(palette[part]));input.style.setProperty('--swatch',palette[part]);input.setAttribute('aria-valuetext',palette[part].toUpperCase());}status.textContent='';};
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
