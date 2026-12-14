'use strict';
// Run with node --expose-gc tests/soak.cjs. This is DOM retention, not phone RAM.
const {scene}=require('./render.cjs');
const assert=require('node:assert/strict');
if(!global.gc)throw new Error('请使用 node --expose-gc tests/soak.cjs');
const p=scene(),first=p.get('#liveArena');
for(let step=1;step<=8;step++){
  p.advance(5000);
  global.gc();
  console.log(JSON.stringify({minutes:15*step,heapMiB:+(process.memoryUsage().heapUsed/1048576).toFixed(2),
    nodes:p.document.querySelectorAll('*').length,...p.stats()}));
  assert.ok(first===p.get('#liveArena'));
}
assert.equal(p.stats().full,0);
