'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {G,role,ui,key}=require('./game-ui.cjs');
const play=s=>ui({[key]:JSON.stringify(s)});
const label=(p,query)=>p.document.querySelector(query).textContent;
const pct=x=>Number((x*100).toFixed(1))+'%';

test('洞府、修速明细按分钟显示，保留原速率与药效结束时间',()=>{
  for(const lv of [0,9,38,78]){
    const s=role(lv);
    s.buffs[2]=s.clock+8500;
    const p=play(s),before=p.state(),speed=G.rate(before);
    const minute=Math.round(speed*60).toLocaleString('en-US')+'/分钟';
    assert.ok(label(p,'#rate').includes(minute));
    p.click('#rate');
    assert.ok(label(p,'#practiceBody .paceBox').includes(minute));
    assert.doesNotMatch(label(p,'#practiceBody'),/\/秒|NaN|undefined/);
    assert.deepEqual(p.state(),before);
    assert.equal(G.forecast(before).current,speed);
  }
});

test('五宗功法下一重预览与实际精进一致，查看期间不变更存档',()=>{
  for(const [school,arts] of G.schoolArts.entries()){
    const s=role(68);
    assert.equal(G.join(s,school),'');
    s.paths.rank[school]=5;
    for(const sp of arts)s.known[sp.id]=1;
    s.active=arts.slice(0,3).map(a=>a.id);
    const p=play(s),before=p.state();
    p.click('#nav-spells');
    const cards=p.document.querySelectorAll('.spellList .spdesc');
    assert.equal(cards.length,5);
    for(const [i,sp] of arts.entries()){
      const current=G.spellPreview(s,sp.id);
      const next=structuredClone(s);next.known[sp.id]++;
      const after=G.spellPreview(next,sp.id);
      const text=cards[i].querySelector('p').textContent;
      const preview=cards[i].querySelector('.artReq').textContent;
      assert.ok(text.includes('伤害为攻击的 '+pct(1+current.mul)));
      assert.ok(preview.includes('下一重伤害 '+pct(1+after.mul)));
      if(sp.heal)assert.ok(preview.includes('回复 '+pct(after.heal)));
      if(sp.burn)assert.ok(preview.includes('每回合灼烧 '+pct(after.burn)));
      assert.doesNotMatch(text+preview,/NaN|undefined|\d+\.(?!5%)\d+%/);
    }
    assert.deepEqual(p.state(),before);
  }
});
