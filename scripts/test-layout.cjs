const assert=require('node:assert/strict');
const S=require('../site-settings.js'),L=require('../media-layout.js');
assert.equal(S.gridOptions({}).layout_mode,'legacy');
assert.deepEqual(S.gridOptions({layout_mode:'custom',grid_span:9,grid_start:9,grid_break:'TRUE',grid_ratio:1.78}),{layout_mode:'custom',grid_span:9,grid_start:4,grid_break:true,grid_ratio:1.78});
assert.equal(L.initial({width:'auto'},'video').grid_span,12);
const pair=L.placements([{item:{layout_mode:'auto'},kind:'image',ratio:.8},{item:{layout_mode:'auto'},kind:'image',ratio:1.8}]);
assert.deepEqual(pair,[{row:1,start:1,span:4},{row:1,start:5,span:8}]);
let seed=42;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
for(let t=0;t<2000;t++){
 const entries=Array.from({length:1+Math.floor(random()*30)},()=>({item:{layout_mode:['legacy','auto','custom'][Math.floor(random()*3)],grid_span:1+Math.floor(random()*12),grid_start:1+Math.floor(random()*12),grid_break:random()<.2},kind:random()<.7?'image':'video',ratio:.3+random()*4}));
 const positions=L.placements(entries),used=new Set();assert.equal(positions.length,entries.length);
 for(const p of positions){assert.ok(p.start>=1&&p.span>=1&&p.start+p.span<=13);for(let i=p.start;i<p.start+p.span;i++){const k=p.row+':'+i;assert.ok(!used.has(k));used.add(k);}}
}
console.log('12-column grid: 2000 deterministic layouts passed');
