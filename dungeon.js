/* Generated from src/dungeon.ts by npm run build. */
(function() {
  "use strict";
  function resetDivinity(d) {
    if (d) {
      d.actions = 0;
      d.casts = 0;
      d.rescued = false;
    }
  }
  function validDivinity(d, slots, turn) {
    if (d === void 0) return true;
    return !!d && Array.isArray(d.types) && d.types.length === 4 && d.types.every((k, i) => Number.isInteger(k) && k >= 0 && k <= 4 && !!k === slots[i]) && Number.isSafeInteger(d.actions) && d.actions >= 0 && d.actions <= turn && Number.isSafeInteger(d.casts) && d.casts >= 0 && d.casts <= d.actions && typeof d.rescued === "boolean" && (!d.rescued || d.types[2] === 3);
  }
  function relicAttack(d, skill, boss, hp, max, enemy, total, aid) {
    const [blade, , jade, ring] = d.types;
    let bonus = 0;
    if (blade === 1 && boss) bonus = 35;
    if (blade === 2 && enemy * 5 <= total * 3) bonus = 55;
    if (blade === 3) bonus = d.actions < 2 ? 55 : 25;
    if (blade === 4) bonus = Math.min(d.casts, 5) * 12;
    if (jade === 2 && skill) aid.healing += 0.04;
    if (jade === 4) {
      if (hp * 10 <= max * 7) bonus += 25;
      if (hp * 2 <= max) aid.healing += 0.05;
    }
    if (ring === 1) bonus += 8;
    if (ring === 2) aid.damage = Math.round(aid.damage * 1.4);
    if (ring === 3 && skill && d.casts % 4 === 0) {
      bonus += 35;
      aid.notes.push("南明");
    }
    return 1 + bonus / 100;
  }
  function finishAction(d, skill, active, cd, notes) {
    d.actions++;
    if (!skill) return;
    d.casts++;
    if (d.types[0] === 4 && d.casts <= 5) notes.push("龙吟 " + d.casts + " 层");
    if (d.types[3] === 4 && d.casts % 5 === 0) {
      for (const id of active) if (cd[id] > 0) cd[id]--;
      notes.push("回溯");
    }
  }
  function robeGuard(d, turn) {
    const robe = d.types[1];
    return robe === 1 ? 0.8 : robe === 4 ? turn < 6 ? 0.9 : 0.72 : 1;
  }
  function robeHit(d, amount, max) {
    const robe = d == null ? void 0 : d.types[1];
    if (robe !== 2 && robe !== 3) return amount;
    const first = Math.min(amount, max / 5);
    return robe === 2 ? amount - first * 0.3 : first * 0.9 + (amount - first) * 0.5;
  }
  function rescue(d, hp, max, lost, ban = false, reduced = false) {
    if (!d || d.types[2] !== 3 || d.rescued || !lost || hp <= 0 || hp * 5 > max * 2 || ban) return 0;
    d.rescued = true;
    return Math.min(max - hp, Math.round(max * (reduced ? 0.125 : 0.25)));
  }
  function outgoing(b, p, enemyDef, aid, art, aura, critical, bonus, divine, roll) {
    const criticalPower = b.vow === 8 ? Math.min(p.critDmg, 130) : p.critDmg;
    let damage = aid.damage + art.burn + Math.max(1, Math.round((p.atk * (1 + art.mul) * (critical ? criticalPower / 100 : 1) * (0.94 + 0.12 * roll) - enemyDef) * bonus));
    if (b.vow === 6 && b.turn <= 3) damage = Math.round(damage * 0.65);
    const recovery = art.heal + (divine ? 0.03 : 0) + aid.healing;
    const reduced = b.mutation === 4 || b.vow === 3 || b.vow === 9;
    const heal = aura === "ban" ? 0 : Math.min(Math.max(0, p.hp - b.hp), Math.round(recovery * p.hp * (reduced ? 0.5 : 1)));
    return { damage, heal };
  }
  function incoming(b, p, atk, rage, scale, pierce, burn, damage, aura, stun, guard, divine, d) {
    const attack = atk * (b.rage ? 1 + rage / 100 : 1) * (b.vow === 1 && b.turn % 3 === 0 ? 1.3 : 1);
    const armor = b.vow === 4 || b.tower && b.tower % 4 === 0 ? 0.7 : 1;
    const base = Math.max(1, Math.round(attack * scale - p.def * (1 - pierce) * armor)) + Math.round(p.hp * burn);
    const extra = aura === "summon" ? Math.round(attack * 0.25) : 0;
    const reflect = aura === "reflect" || b.mutation === 3 ? Math.round(Math.min(damage * 0.08, p.hp * 0.04)) : 0;
    const scorch = b.turn % 3 === 0 ? Math.round(p.hp * (b.vow === 2 ? 0.03 : b.vow === 9 ? 0.06 : 0)) : 0;
    const hit = (stun ? 0 : Math.max(1, Math.round(robeHit(d, (base + extra) * guard * (divine ? 0.8 : 1), p.hp)))) + reflect + scorch;
    return { hit, extra, reflect };
  }
  const Combat = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
    __proto__: null,
    finishAction,
    incoming,
    outgoing,
    relicAttack,
    rescue,
    resetDivinity,
    robeGuard,
    validDivinity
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
  const capacity = (s) => s.lv >= 9 ? 3 : 2;
  function valid(s) {
    if (s.plans === void 0) return true;
    return Array.isArray(s.plans) && s.plans.length === 3 && s.plans.every((p) => p === null || !!p && Number.isInteger(p.style) && p.style >= -1 && p.style < 5 && (p.style < 0 || s.sect >= 0) && Number.isInteger(p.pet) && (p.pet === -1 || !!s.paths.pets[p.pet]) && Array.isArray(p.skills) && p.skills.length <= capacity(s) && unique(p.skills) && p.skills.every((i) => Number.isInteger(i) && s.known[i]) && Array.isArray(p.ids) && p.ids.length === 4 && unique(p.ids.filter((x) => x !== null)) && p.ids.every((id) => id === null || Number.isSafeInteger(id) && id > 0 && id < s.uid));
  }
  function kept(s, g) {
    var _a;
    return !!((_a = s.plans) == null ? void 0 : _a.some((plan) => plan == null ? void 0 : plan.ids.includes(g.id)));
  }
  function save(s, i) {
    var _a;
    if (!index(i)) return false;
    const entries = (_a = s.plans) != null ? _a : s.plans = [null, null, null];
    entries[i] = { ids: s.equip.map((g) => {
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
    return { equip, bag, vault: rest.filter((g) => g.q === 5), active: p.skills.slice(), style: p.style, pet: p.pet };
  }
  function apply(s, i, limit) {
    const plan = preview(s, i, limit);
    if ("error" in plan) return plan.error;
    s.equip = plan.equip;
    s.bag = plan.bag;
    s.vault = plan.vault;
    s.active = plan.active;
    s.paths.style = plan.style;
    s.paths.companion = plan.pet;
    return "";
  }
  const Plans = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
    __proto__: null,
    apply,
    capacity,
    clear,
    kept,
    preview,
    save,
    valid
  }, Symbol.toStringTag, { value: "Module" }));
  Object.assign(globalThis, { YunCombat: Combat, YunRoutes: Routes, YunPlans: Plans });
})();
