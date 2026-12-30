/* A staged, keyboard-accessible grid editor. No CMS writes until project Save. */
const LayoutEditor=(()=>{
 const {el,mediaType,provider,coverSources,loadCover}=Portfolio;
 const button=(label,fn,cls='btn secondary')=>{const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;};
 const snapshot=entries=>entries.map(e=>({index:e.index,item:{...e.item}}));
 const defaults=e=>MediaLayout.initial({...e.item,layout_mode:'legacy',width:'auto'},e.kind);
 function open(items,gap,onApply){
  const dialog=el('dialog','layout-dialog'),shell=el('div','layout-shell'),header=el('header','layout-toolbar'),controls=el('div','layout-controls'),viewport=el('div','layout-viewport'),grid=el('div','layout-canvas grid-twelve'),status=el('p','mini layout-status');
  const entries=items.map((item,index)=>({index,item:{...item},kind:mediaType(item),ratio:SiteSettings.gridOptions(item).grid_ratio||1.5,node:null}));
  // The first edit proposes an automatic arrangement, without changing the stored legacy layout until Apply.
  const initialPositions=MediaLayout.placements(entries);
  entries.forEach((e,i)=>{const opts=MediaLayout.initial(e.item,e.kind);if(SiteSettings.gridOptions(e.item).layout_mode==='legacy'&&opts.layout_mode==='custom'&&e.item.width!=='auto'&&e.item.width){opts.grid_start=initialPositions[i].start;}Object.assign(e.item,opts);});
  let chosen=entries[0].index,mobile=false,history=[],future=[],positions=[],gesture=null,lastFocus=document.activeElement;
  const announce=s=>status.textContent=s;
  const record=()=>{history.push(snapshot(entries));if(history.length>50)history.shift();future=[];};
  function restore(state){
   const byId=new Map(entries.map(e=>[e.index,e]));entries.splice(0,entries.length,...state.map(x=>{const e=byId.get(x.index);e.item={...x.item};return e;}));
   if(!entries.some(e=>e.index===chosen))chosen=entries[0].index;render();
  }
  const undo=button('실행 취소',()=>{if(history.length){future.push(snapshot(entries));restore(history.pop());}});
  const redo=button('다시 실행',()=>{if(future.length){history.push(snapshot(entries));restore(future.pop());}});
  const desktop=button('Desktop',()=>{mobile=false;render();});
  const phone=button('Mobile',()=>{mobile=true;render();});
  const reset=button('자동 배열',()=>{record();entries.forEach(e=>Object.assign(e.item,defaults(e)));render();announce('이미지 자동 배열 · 영상 및 임베드 전체 너비');});
  const cancel=button('취소',()=>dialog.close());
  const apply=button('적용',()=>{onApply(snapshot(entries).map(x=>({...x,item:{...x.item,grid_ratio:entries.find(e=>e.index===x.index).ratio}})));dialog.close();},'btn');
  const actions=el('div','actions');actions.append(undo,redo,desktop,phone,reset,cancel,apply);
  header.append(el('h2','','미디어 레이아웃'),actions);
  const help=el('p','mini','↕ 핸들을 드래그해 순서와 위치를 변경하고, 우측 하단 핸들로 너비를 조정하세요. 모바일은 한 열로 표시됩니다. 적용 후 프로젝트 저장이 필요합니다.');
  status.setAttribute('role','status');viewport.append(grid);shell.append(header,help,controls,viewport,status);dialog.append(shell);document.body.append(dialog);
  function selectField(label,choices,value,fn){
   const wrapper=el('label','layout-field',label),select=el('select');for(const [v,n] of choices){const o=el('option','',n);o.value=v;select.append(o);}select.value=String(value);select.addEventListener('change',()=>fn(select.value));wrapper.append(select);return wrapper;
  }
  const sequence=n=>Array.from({length:n},(_,i)=>[i+1,String(i+1)]);
  const selected=()=>entries.find(e=>e.index===chosen);
  function manual(e,p,patch={}){
   Object.assign(e.item,{layout_mode:'custom',grid_span:p.span,grid_start:p.start,grid_break:false,...patch});
   Object.assign(e.item,SiteSettings.gridOptions(e.item));
  }
  function change(fn){record();fn();render();}
  function updatePositions(){
   positions=MediaLayout.apply(grid,entries);
   for(const [i,e] of entries.entries()){
    e.node.classList.toggle('layout-selected',e.index===chosen);
    e.node.querySelector('.layout-cell-info').textContent=e.item.layout_mode==='auto'?'AUTO · '+positions[i].span+'/12':positions[i].span+'/12 · '+positions[i].start+'열';
   }
  }
  function toolbar(){
   const e=selected(),i=entries.indexOf(e),p=positions[i],opts=SiteSettings.gridOptions(e.item);
   undo.disabled=!history.length;redo.disabled=!future.length;desktop.setAttribute('aria-pressed',String(!mobile));phone.setAttribute('aria-pressed',String(mobile));
   controls.replaceChildren(el('strong','layout-selection',e.item.label||'미디어 '+(i+1)));
   controls.append(selectField('배치',[['auto','자동'],['custom','직접']],opts.layout_mode,v=>change(()=>{if(v==='custom')manual(e,p);else Object.assign(e.item,{layout_mode:'auto',grid_break:false});})));
   if(opts.layout_mode==='custom'){
    controls.append(selectField('너비 (열)',sequence(12),opts.grid_span,v=>change(()=>manual(e,p,{grid_span:+v,grid_start:Math.min(opts.grid_start,13-+v),grid_break:opts.grid_break}))),
      selectField('시작 열',sequence(13-opts.grid_span),opts.grid_start,v=>change(()=>manual(e,p,{grid_start:+v,grid_break:opts.grid_break}))));
    const label=el('label','layout-check','새 행'),check=el('input');check.type='checkbox';check.checked=opts.grid_break;check.addEventListener('change',()=>change(()=>{e.item.grid_break=check.checked;}));label.prepend(check);controls.append(label);
   }
   const earlier=button('← 이전',()=>moveBy(-1)),later=button('다음 →',()=>moveBy(1));earlier.disabled=i===0;later.disabled=i===entries.length-1;controls.append(earlier,later);
   function moveBy(delta){change(()=>{entries.splice(i,1);entries.splice(i+delta,0,e);});}
  }
  function measure(e,img){const w=img.naturalWidth,h=img.naturalHeight;if(w&&h){e.ratio=w/h;if(dialog.open){updatePositions();}}}
  function makeCell(e){
   const card=el('article','layout-cell'),surface=el('div','layout-cell-content'),caption=el('div','layout-caption'),info=el('span','layout-cell-info'),drag=button('↕',()=>{} ,'layout-drag'),resize=button('↘',()=>{},'layout-resize');
   const kind=e.kind,providerInfo=provider(e.item.url),source=kind==='image'?e.item.url:null,covers=source?[source]:coverSources(e.item);
   const choose=()=>{chosen=e.index;updatePositions();toolbar();};
   if(covers.length){
    const img=el('img','layout-visual');img.alt='';img.draggable=false;img.referrerPolicy='no-referrer';img.addEventListener('load',()=>measure(e,img));surface.append(img);
    if(source){img.src=source;img.addEventListener('error',()=>{img.remove();surface.append(el('div','layout-placeholder','이미지 미리보기 없음'));});}
    else {const ratio=SiteSettings.mediaOptions(e.item).ratio;if(ratio!=='original'){surface.style.aspectRatio=ratio.replace(':',' / ');img.style.height='100%';}loadCover(img,covers,()=>{img.remove();surface.append(el('div','layout-placeholder',providerInfo?.name||kind));});}
   }else{
    const placeholder=el('div','layout-placeholder',providerInfo?.name||kind);
    if(providerInfo?.shape==='spotify'){placeholder.style.minHeight=providerInfo.height+'px';placeholder.style.aspectRatio='auto';}
    else if(providerInfo?.shape==='portrait'||providerInfo?.shape==='social')placeholder.style.aspectRatio='9/16';
    surface.append(placeholder);
   }
   caption.append(el('span','',e.item.label||providerInfo?.name||'미디어'),info);
   drag.setAttribute('aria-label','미디어 이동: '+(e.item.label||e.index+1));resize.setAttribute('aria-label','미디어 너비 조정: '+(e.item.label||e.index+1));
   card.dataset.index=String(e.index);card.tabIndex=0;card.addEventListener('click',choose);card.addEventListener('keydown',ev=>{if(ev.target===card&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();choose();}});
   drag.addEventListener('pointerdown',ev=>start(ev,e,'move'));resize.addEventListener('pointerdown',ev=>start(ev,e,'resize'));
   drag.addEventListener('click',choose);resize.addEventListener('click',choose);card.append(surface,caption,drag,resize);return card;
  }
  function render(){
   viewport.classList.toggle('layout-mobile',mobile);grid.classList.toggle('grid-mobile',mobile);grid.style.setProperty('--media-gap',gap+'px');
   // Reuse images and avoid reloading remote thumbnails on every manipulation.
   const frag=document.createDocumentFragment();for(const e of entries){if(!e.node)e.node=makeCell(e);frag.append(e.node);}grid.append(frag);updatePositions();toolbar();
  }
  function start(ev,e,type){
   if(mobile||ev.button!==0||gesture)return;ev.preventDefault();ev.stopPropagation();chosen=e.index;updatePositions();toolbar();
   const p=positions[entries.indexOf(e)],rect=grid.getBoundingClientRect(),step=(rect.width+parseFloat(getComputedStyle(grid).columnGap)||rect.width)/12;
   gesture={e,type,origin:ev.clientX,originY:ev.clientY,start:p.start,span:p.span,step,before:snapshot(entries),moved:false,handle:ev.currentTarget,id:ev.pointerId,offset:ev.clientX-e.node.getBoundingClientRect().left};
   ev.currentTarget.setPointerCapture(ev.pointerId);ev.currentTarget.addEventListener('pointermove',move);ev.currentTarget.addEventListener('pointerup',end);ev.currentTarget.addEventListener('pointercancel',abort);grid.classList.add('layout-gesturing');
  }
  function move(ev){
   if(!gesture||gesture.id!==ev.pointerId)return;
   const g=gesture;if(Math.abs(ev.clientX-g.origin)+Math.abs(ev.clientY-g.originY)<5&&!g.moved)return;g.moved=true;
   if(g.type==='resize'){
    const span=Math.max(1,Math.min(13-g.start,g.span+Math.round((ev.clientX-g.origin)/g.step)));
    manual(g.e,{start:g.start,span},{grid_break:g.before.find(x=>x.index===g.e.index).item.grid_break});updatePositions();
   }else{
    grid.querySelectorAll('.layout-drop-target').forEach(n=>n.classList.remove('layout-drop-target'));
    const target=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.layout-cell');
    if(target&&target!==g.e.node)target.classList.add('layout-drop-target');
    announce('놓을 위치의 카드 또는 빈 공간으로 이동하세요.');
   }
  }
  function finish(){
   const g=gesture;if(!g)return null;gesture=null;
   g.handle.removeEventListener('pointermove',move);g.handle.removeEventListener('pointerup',end);g.handle.removeEventListener('pointercancel',abort);
   grid.classList.remove('layout-gesturing');grid.querySelectorAll('.layout-drop-target').forEach(n=>n.classList.remove('layout-drop-target'));return g;
  }
  function abort(){const g=finish();if(g)restore(g.before);}
  function end(ev){
   const g=finish();if(!g||!g.moved)return;
   if(g.type==='move'){
    const rect=grid.getBoundingClientRect();
    if(ev.clientX<rect.left-15||ev.clientX>rect.right+15||ev.clientY<rect.top-15||ev.clientY>rect.bottom+15){restore(g.before);return;}
    const start=Math.max(1,Math.min(13-g.span,1+Math.round((ev.clientX-g.offset-rect.left)/g.step)));
    const candidates=entries.filter(e=>e!==g.e);
    // Locate the target row and insertion position by the actual rendered bounds.
    const hit=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.layout-cell');
    let target=candidates.find(e=>e.node===hit);
    if(!target){target=candidates.find(e=>{const r=e.node.getBoundingClientRect();return ev.clientY>=r.top&&ev.clientY<=r.bottom;});}
    let at=entries.indexOf(g.e);
    if(target){const pos=positions[entries.indexOf(target)],r=target.node.getBoundingClientRect();const after=start>=pos.start+Math.ceil(pos.span/2)||ev.clientY>r.bottom-12;at=candidates.indexOf(target)+(after?1:0);}
    else if(ev.clientY>g.e.node.getBoundingClientRect().bottom)at=candidates.length;
    entries.splice(entries.indexOf(g.e),1);entries.splice(Math.min(at,entries.length),0,g.e);
    manual(g.e,{start,span:g.span},{grid_break:false});
   }
   history.push(g.before);if(history.length>50)history.shift();future=[];render();announce('레이아웃 변경됨');
  }
  dialog.addEventListener('close',()=>{if(gesture)finish();dialog.remove();lastFocus?.focus();},{once:true});
  dialog.addEventListener('keydown',ev=>{if((ev.metaKey||ev.ctrlKey)&&ev.key.toLowerCase()==='z'){ev.preventDefault();(ev.shiftKey?redo:undo).click();}});
  dialog.showModal();render();
 }
 return {open};
})();
