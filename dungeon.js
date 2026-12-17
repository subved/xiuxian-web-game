/* Generated from src/dungeon.ts by npm run build. */
(function() {
  "use strict";
  function outgoing(b, p, enemyDef, aid, art, aura, critical, bonus, divine, roll) {
    const criticalPower = b.vow === 8 ? Math.min(p.critDmg, 130) : p.critDmg;
    let damage = aid.damage + art.burn + Math.max(1, Math.round((p.atk * (1 + art.mul) * (critical ? criticalPower / 100 : 1) * (0.94 + 0.12 * roll) - enemyDef) * bonus));
    if (b.vow === 6 && b.turn <= 3) damage = Math.round(damage * 0.65);
    const recovery = art.heal + (divine ? 0.03 : 0) + aid.healing;
    const reduced = b.mutation === 4 || b.vow === 3 || b.vow === 9;
    const heal = aura === "ban" ? 0 : Math.min(Math.max(0, p.hp - b.hp), Math.round(recovery * p.hp * (reduced ? 0.5 : 1)));
    return { damage, heal };
  }
  function incoming(b, p, atk, rage, scale, pierce, burn, damage, aura, stun, guard, divine) {
    const attack = atk * (b.rage ? 1 + rage / 100 : 1) * (b.vow === 1 && b.turn % 3 === 0 ? 1.3 : 1);
    const armor = b.vow === 4 || b.tower && b.tower % 4 === 0 ? 0.7 : 1;
    const base = Math.max(1, Math.round(attack * scale - p.def * (1 - pierce) * armor)) + Math.round(p.hp * burn);
    const extra = aura === "summon" ? Math.round(attack * 0.25) : 0;
    const reflect = aura === "reflect" || b.mutation === 3 ? Math.round(Math.min(damage * 0.08, p.hp * 0.04)) : 0;
    const scorch = b.turn % 3 === 0 ? Math.round(p.hp * (b.vow === 2 ? 0.03 : b.vow === 9 ? 0.06 : 0)) : 0;
    const hit = (stun ? 0 : Math.max(1, Math.round((base + extra) * guard * (divine ? 0.8 : 1)))) + reflect + scorch;
    return { hit, extra, reflect };
  }
  const Combat = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
    __proto__: null,
    incoming,
    outgoing
  }, Symbol.toStringTag, { value: "Module" }));
  function record(s, b, win) {
    var _a, _b;
    const history = (_a = s.tracks) != null ? _a : s.tracks = {}, id = b.z * 4 + b.tier;
    const recent = (_b = history[id]) != null ? _b : history[id] = [];
    recent.push([win ? 0 : b.w + 1, b.round + b.w + 3]);
    if (recent.length > 10) recent.shift();
  }
  function valid$1(s, zones) {
    if (s.tracks === void 0) return true;
    const log = s.tracks;
    return !!log && !Array.isArray(log) && typeof log === "object" && Object.entries(log).every(([key, rows]) => {
      const id = Number(key), zone = zones[Math.floor(id / 4)];
      return !!zone && String(id) === key && Number.isInteger(id) && id >= 0 && Array.isArray(rows) && rows.length <= 10 && rows.every((v) => Array.isArray(v) && v.length === 2 && Number.isSafeInteger(v[0]) && v[0] >= 0 && v[0] <= zone.mobs.length && Number.isSafeInteger(v[1]) && v[1] >= 3 && v[1] <= 1e12 + 30);
    });
  }
  function summary(s, z, tier) {
    var _a;
    const records = ((_a = s.tracks) == null ? void 0 : _a[z * 4 + tier]) || [], losses = /* @__PURE__ */ new Map();
    let wins = 0, turns = 0, stuck = 0, top = 0;
    for (const [node, length] of records) {
      turns += length;
      if (!node) {
        wins++;
        continue;
      }
      const count = 1 + (losses.get(node) || 0);
      losses.set(node, count);
      if (count >= top) {
        top = count;
        stuck = node;
      }
    }
    return { total: records.length, wins, turns, stuck, top };
  }
  const Routes = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
    __proto__: null,
    record,
    summary,
    valid: valid$1
  }, Symbol.toStringTag, { value: "Module" }));
  const index = (n) => Number.isInteger(n) && n >= 0 && n < 3;
  const unique = (values) => new Set(values).size === values.length;
  function validTrigger(s, ids, t) {
    return t === void 0 || !!t && s.lv >= 9 && Number.isInteger(t.id) && !!s.known[t.id] && !ids.includes(t.id) && Number.isInteger(t.when) && t.when >= 0 && t.when <= 3;
  }
  function valid(s) {
    if (!validTrigger(s, s.active, s.reaction)) return false;
    if (s.plans === void 0) return true;
    return Array.isArray(s.plans) && s.plans.length === 3 && s.plans.every((p) => p === null || !!p && Number.isInteger(p.style) && p.style >= -1 && p.style < 5 && (p.style < 0 || s.sect >= 0) && Number.isInteger(p.pet) && (p.pet === -1 || !!s.paths.pets[p.pet]) && Array.isArray(p.skills) && p.skills.length <= 2 && unique(p.skills) && p.skills.every((i) => Number.isInteger(i) && s.known[i]) && validTrigger(s, p.skills, p.reaction) && Array.isArray(p.ids) && p.ids.length === 4 && unique(p.ids.filter((x) => x !== null)) && p.ids.every((id) => id === null || Number.isSafeInteger(id) && id > 0 && id < s.uid));
  }
  function kept(s, g) {
    var _a;
    return !!((_a = s.plans) == null ? void 0 : _a.some((plan) => plan == null ? void 0 : plan.ids.includes(g.id)));
  }
  function save(s, i) {
    var _a;
    if (!index(i)) return false;
    const entries = (_a = s.plans) != null ? _a : s.plans = [null, null, null];
    entries[i] = { ...s.reaction ? { reaction: { ...s.reaction } } : {}, ids: s.equip.map((g) => {
      var _a2;
      return (_a2 = g == null ? void 0 : g.id) != null ? _a2 : null;
    }), style: s.paths.style, pet: s.paths.companion, skills: s.active.slice() };
    return true;
  }
  function clear(s, i) {
    if (!s.plans || !index(i)) return false;
    s.plans[i] = null;
    return true;
  }
  function preview(s, i, limit) {
    var _a;
    const p = (_a = s.plans) == null ? void 0 : _a[i];
    if (!index(i) || !p) return { error: "未保存该方案" };
    const inventory = [...s.bag, ...s.vault, ...s.equip.filter((g) => !!g)];
    const pool = new Map(inventory.map((g) => [g.id, g]));
    const equip = p.ids.map((id, slot) => {
      const g = id === null ? null : pool.get(id);
      return (g == null ? void 0 : g.slot) === slot ? g : null;
    });
    if (p.ids.some((id, j) => id !== null && !equip[j])) return { error: "方案中的装备已失效，请重新保存" };
    const rest = inventory.filter((g) => !p.ids.includes(g.id)), bag = rest.filter((g) => g.q !== 5);
    if (bag.length > limit) return { error: "请先为换下的装备腾出行囊空间" };
    return { equip, bag, vault: rest.filter((g) => g.q === 5), reaction: p.reaction && { ...p.reaction }, active: p.skills.slice(), style: p.style, pet: p.pet };
  }
  function apply(s, i, limit) {
    const plan = preview(s, i, limit);
    if ("error" in plan) return plan.error;
    s.equip = plan.equip;
    s.bag = plan.bag;
    s.vault = plan.vault;
    s.active = plan.active;
    if (plan.reaction) s.reaction = plan.reaction;
    else delete s.reaction;
    s.paths.style = plan.style;
    s.paths.companion = plan.pet;
    return "";
  }
  const Plans = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
    __proto__: null,
    apply,
    clear,
    kept,
    preview,
    save,
    valid,
    validTrigger
  }, Symbol.toStringTag, { value: "Module" }));
  Object.assign(globalThis, { YunCombat: Combat, YunRoutes: Routes, YunPlans: Plans });
})();
