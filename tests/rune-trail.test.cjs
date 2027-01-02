'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {runeTrack,paintRune}=require('../landscape.js').YunScenery;

test('灵纹沿手机、宽屏和详情框顺时针走完一周，跨过起点时焰尾连续',()=>{
  for(const [w,h] of [[65,82],[84,84],[235,73],[47,47]]){
    const {point,length,corners}=runeTrack(w,h);
    for(const d of [0,...corners,length]){
      const before=point(d-.01),after=point(d+.01);
      assert.ok(Math.hypot(before.x-after.x,before.y-after.y)<=.02001);
      assert.ok(Math.hypot(before.nx-after.nx,before.ny-after.ny)<.003);
    }
    for(let i=0;i<400;i++){
      const d=length*i/400,p=point(d),next=point(d+.1);
      assert.ok(p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h);
      assert.ok(Math.abs(Math.hypot(p.nx,p.ny)-1)<1e-8);
      assert.ok(p.nx*(next.y-p.y)-p.ny*(next.x-p.x)>.099);
      const tail=point(d-length);
      assert.ok(Math.hypot(tail.x-p.x,tail.y-p.y)<1e-8);
    }
  }
});

test('不同纹色的焰尾与星芒同步，换装后仍按同一时钟运行',()=>{
  function frame(now,ink,detail=false){
    const vertices=[],flares=[];
    const g={save(){},restore(){},beginPath(){},closePath(){},moveTo(){},arc(){},
      translate(){},rotate(){},scale(){},fill(){},fillRect(){},stroke(){},
      lineTo(x,y){vertices.push([x,y])},
      createRadialGradient(x,y){flares.push([x,y]);return {addColorStop(){}}}};
    paintRune(g,84,88,now,ink,'#ffe1a8',detail);
    assert.ok(vertices.length>100&&vertices.flat().every(Number.isFinite));
    assert.ok(flares.length>=2);
    return {vertices,star:flares.at(-1)};
  }
  const inks=['#119764','#1383ce','#8c4cde','#e39903'];
  const a=frame(900,inks[0]);
  for(const ink of inks.slice(1))assert.deepEqual(frame(900,ink),a);
  assert.deepEqual(frame(4500,inks[1]),a);
  assert.deepEqual(frame(700,inks[2],true).star,a.star);
  assert.notDeepEqual(frame(1800,inks[2]).star,a.star);
});
