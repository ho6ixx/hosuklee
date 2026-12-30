/* Shared, deterministic twelve-column placement for the public gallery and editor. */
(function(root){
 const S=typeof module==='object'&&module.exports?require('./site-settings.js'):root.SiteSettings;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function initial(item,kind){
  const o=S.mediaOptions(item);
  if(o.layout_mode!=='legacy')return S.gridOptions(o);
  if(o.width!=='auto')return {layout_mode:'custom',grid_span:{full:12,half:6,third:4}[o.width],grid_start:1,grid_break:false};
  return kind==='image'?{layout_mode:'auto',grid_span:12,grid_start:1,grid_break:false}:{layout_mode:'custom',grid_span:12,grid_start:1,grid_break:true};
 }
 function placements(entries){
  let row=1,cursor=1;const out=[];
  const advance=()=>{if(cursor!==1){row++;cursor=1;}};
  function put(start,span){out.push({row,start,span});cursor=start+span;if(cursor>12){row++;cursor=1;}}
  for(let i=0;i<entries.length;){
   const e=entries[i],o=initial(e.item,e.kind);
   if(o.layout_mode==='auto'){
    advance();const group=[];let total=0;
    while(i<entries.length&&group.length<4){
     const x=entries[i],g=initial(x.item,x.kind);if(g.layout_mode!=='auto')break;
     const ratio=clamp(Number(x.ratio)||1.5,.35,4);
     group.push(ratio);total+=ratio;i++;
     if(total>=2.6)break;
    }
    if(group.length===1){
     const span=group[0]<1?clamp(Math.round(group[0]*8),4,8):12;
     put(Math.floor((12-span)/2)+1,span);advance();continue;
    }
    let remaining=12,start=1,weight=total;
    group.forEach((ratio,j)=>{const span=j===group.length-1?remaining:clamp(Math.round(remaining*ratio/weight),1,remaining-(group.length-j-1));put(start,span);start+=span;remaining-=span;weight-=ratio;});
   }else{
    if(o.grid_break)advance();
    let start=o.grid_start;
    // Legacy width presets use sequential placement when they fit.
    if(e.item.layout_mode==='legacy'||!e.item.layout_mode)start=cursor+o.grid_span<=13?cursor:1;
    if(start<cursor||start+o.grid_span>13)advance();
    put(start,o.grid_span);i++;
   }
  }
  return out;
 }
 function apply(grid,entries){
  grid.classList.add('grid-twelve');
  const positions=placements(entries);
  entries.forEach((e,i)=>{const p=positions[i];e.node.style.setProperty('--grid-start',p.start);e.node.style.setProperty('--grid-span',p.span);e.node.style.setProperty('--grid-row',p.row);});
  return positions;
 }
 const api={initial,placements,apply};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.MediaLayout=api;
})(typeof globalThis!=='undefined'?globalThis:this);
