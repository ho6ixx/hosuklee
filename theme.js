/* A visitor's palette lives only in that browser. */
(function(){
 const defaults={bg:'#ffffff',ink:'#222222'},key='hosuklee.palette.v1',root=document.documentElement;
 const hex=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s);
 const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);
 const valid=p=>p&&hex(p.bg)&&hex(p.ink);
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
 // Curated pairs from the spectrum; random orientation adds variety.
 const pairs=[
  ['#ffc0e5','#352b99'],['#ffe0eb','#b51e54'],['#bdeeff','#781c9e'],
  ['#c2f5dc','#4f1f2d'],['#e6f7bb','#27682a'],['#fff2b8','#352b99'],
  ['#ffd2a8','#781c9e'],['#ff9eae','#4f1f2d'],['#e3c8ff','#235695'],
  ['#c8d7ff','#4f1f2d'],['#ff3c9b','#222222'],['#00c58b','#352b99'],
  ['#dbd600','#352b99'],['#ffa11c','#235695'],['#ff4736','#ffffff'],
  ['#2480ff','#fff2b8'],['#c2f5dc','#006c65'],['#e3c8ff','#6e371c'],
  ['#ffffff','#781c9e'],['#bdeeff','#222222'],['#ffc0e5','#27682a']
 ];
 let palette={...defaults},enabled=true,control,dot,closePanel,refresh;
 try{const saved=JSON.parse(localStorage.getItem(key));if(valid(saved))palette=saved;}catch{}
 function paint(p){root.style.setProperty('--bg',p.bg);root.style.setProperty('--ink',p.ink);root.toggleAttribute('data-identical-colors',p.bg.toLowerCase()===p.ink.toLowerCase());}
 function shuffle(){
  if(!enabled)return;
  const candidates=pairs.flatMap(([a,b])=>[{bg:a,ink:b},{bg:b,ink:a}]).filter(p=>p.bg!==palette.bg||p.ink!==palette.ink);
  palette=candidates[Math.floor(Math.random()*candidates.length)];paint(palette);save();refresh?.();
 }
 function save(){try{localStorage.setItem(key,JSON.stringify(palette));}catch{}}
 paint(palette);
 window.PortfolioTheme={setEnabled(flag){enabled=!!flag;if(control)control.hidden=!enabled;if(dot)dot.disabled=!enabled;if(!enabled){closePanel?.();paint(defaults);}else paint(palette);}};
 document.addEventListener('DOMContentLoaded',()=>{
  const footer=document.querySelector('.public-page .footer');if(!footer)return;
  dot=document.querySelector('.masthead .wordmark-dot');if(dot){dot.disabled=!enabled;dot.addEventListener('click',shuffle);}
  const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
  const button=(cls,txt)=>{const b=make('button',cls,txt);b.type='button';return b;};
  control=make('div','theme-control');control.hidden=!enabled;
  const toggle=button('theme-toggle','COLOR'),panel=make('section','theme-panel');panel.id='visitor-palette';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Page colors');toggle.setAttribute('aria-controls',panel.id);toggle.setAttribute('aria-expanded','false');
  const heading=make('div','theme-heading'),close=button('','×');close.setAttribute('aria-label','Close color settings');heading.append(make('span','','PAGE COLORS'),close);panel.append(heading);
  const groups={};
  for(const [part,label] of [['bg','Background'],['ink','Text']]){
   const group=make('fieldset','theme-group'),legend=make('legend','theme-color-title',label),code=make('span','theme-hex',palette[part].toUpperCase());
   legend.append(code);group.append(legend);
   const wrap=make('label','theme-slider'),input=make('input');input.type='range';input.min='0';input.max=String(steps);input.step='1';input.value=String(positionOf(palette[part]));input.setAttribute('aria-label',label+' color');input.setAttribute('aria-valuetext',palette[part].toUpperCase());input.style.setProperty('--spectrum',gradient);
   input.style.setProperty('--swatch',palette[part]);
   input.addEventListener('input',()=>{palette={...palette,[part]:colorAt(input.value)};code.textContent=palette[part].toUpperCase();input.setAttribute('aria-valuetext',palette[part].toUpperCase());input.style.setProperty('--swatch',palette[part]);paint(palette);save();});
   wrap.append(input);group.append(wrap);groups[part]={code,input};panel.append(group);
  }
  refresh=()=>{for(const part of ['bg','ink']){const {code,input}=groups[part];code.textContent=palette[part].toUpperCase();input.value=String(positionOf(palette[part]));input.style.setProperty('--swatch',palette[part]);input.setAttribute('aria-valuetext',palette[part].toUpperCase());}};
  const actions=make('div','theme-actions'),shuffleButton=button('theme-shuffle','SHUFFLE'),swap=button('','SWAP'),reset=button('','RESET');
  shuffleButton.addEventListener('click',shuffle);
  swap.addEventListener('click',()=>{palette={bg:palette.ink,ink:palette.bg};paint(palette);save();refresh();});
  reset.addEventListener('click',()=>{palette={...defaults};paint(palette);save();refresh();});
  actions.append(shuffleButton,swap,reset);panel.append(actions);control.append(toggle,panel);footer.append(control);
  closePanel=()=>{panel.hidden=true;toggle.setAttribute('aria-expanded','false');};
  toggle.addEventListener('click',()=>{if(!panel.hidden){closePanel();return;}refresh();panel.hidden=false;toggle.setAttribute('aria-expanded','true');});
  close.addEventListener('click',()=>{closePanel();toggle.focus();});
  document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!control.contains(e.target))closePanel();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();closePanel();toggle.focus();}});
 });
})();
