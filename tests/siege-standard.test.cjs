'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,ui,key}=require('./game-ui.cjs');
const {team,fight}=require('./siege-balance.cjs');
const B=G.Bonds;

test('七关推荐配置至少守成一半，神装斩帅多于本地仙品，升至九重仍有收益',()=>{
  // Rotate all six teams and both events. Avoid tuning to a single lucky seed.
  const score=(gate,kind)=>{
    let held=0,slain=0;
    for(let seed=31;seed<=36;seed++){
      const s=team(gate,seed,kind);
      for(const w of [0,1]){
        const r=fight(s,gate,w);
        assert.equal(r.gate,gate);
        assert.equal(r.w,w);
        assert.equal(r.blade,-1);
        assert.equal(r.team.length,4);
        held+=Number(r.rank>=2);slain+=Number(r.rank===3);
      }
    }
    return {held,slain};
  };
  let heldAdvantage=0,lateAdvantage=0;
  for(let i=0;i<7;i++){
    const ordinary=score(i,'仙品'),relic=score(i,'神装'),late=score(i,'九重');
    // Local 仙品 can have higher defence. Compare total holds across the
    // campaign, and require a majority of holds plus more kills per gate.
    heldAdvantage+=relic.held-ordinary.held;
    lateAdvantage+=late.held-relic.held;
    assert.ok(relic.held>=6,B.wallGates[i]);
    assert.ok(relic.slain>ordinary.slain&&relic.slain<12,B.wallGates[i]);
    assert.ok(late.slain>=relic.slain&&late.held>=relic.held,B.wallGates[i]);
  }
  assert.ok(heldAdvantage>0&&lateAdvantage>0);
});
test('布阵页逐关展示参考境界和建议强化与淬炼，不限制未装备神装的队伍',()=>{
  const s=team(6,1,'九重');
  for(let gate=0;gate<6;gate++){
    assert.ok(B.wallRoute(s,gate,0,gate?0:-1,1));
    assert.ok(B.wallStart(G,s,1,[0,1],true));
    assert.equal(s.bonds.wall.cleared,gate+1);
    assert.ok(B.wallFinish(s));
  }
  s.equip.fill(null);
  G.clampLife(s);
  assert.equal(G.restore(JSON.stringify(s)).bonds.wall.cleared,6);
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-party');p.click('page',10);
  for(let i=0;i<7;i++){
    p.click('wall-gate',i);
    const lv=B.wallLevels[i];
    const text=p.document.querySelector('.wcSetup .wcBanner small').textContent;
    assert.ok(text.includes('建议'+G.rank(lv)+' · 四件神装 +'+B.wallForge[i]));
    assert.equal(text.includes('锋锐'),i===6);
    assert.doesNotMatch(text,/地纹/);
    assert.equal(G.realm(lv),i+2);
    assert.match(p.document.querySelector('.wcSetup').textContent,/神装来源不限/);
  }
  p.click('wall-start');
  assert.equal(p.state().bonds.wall.report.gate,6);
});
