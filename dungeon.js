/* Generated from src/dungeon.ts by npm run build. */
(function() {
  "use strict";
  const wholeRate = (value) => Math.round(value * 100 + 1e-8) / 100;
  const halfRate = (value) => Math.round(value * 200 + 1e-8) / 200;
  const cycle = (e, n) => {
    var _a;
    return !(e.count = (((_a = e.count) != null ? _a : 0) + 1) % n);
  };
  const valid$2 = (n, hi) => Number.isSafeInteger(n) && n >= 0 && n <= hi;
  const limits = {
    count: 2,
    next: 1e12 + 6,
    until: 1e12 + 2,
    shell: 1e12,
    ring: 1,
    robe: 1,
    face: 1,
    last: 1e14
  };
  const flags = ["first", "charged", "spent", "owed"];
  const fields = [
    ["blade"],
    ["period", "heal", "shelter"],
    ["guard", "reflect"],
    ["period", "strike"],
    ["guard", "fire"],
    ["blade", "guard", "heal", "ring", "a", "b"],
    ["cost", "fire"],
    ["period", "blade", "shield"],
    ["period", "blade"],
    ["fire", "repeat"]
  ];
  const permitted = [
    ["count"],
    ["next", "until", "shell"],
    ["next", "first"],
    ["count"],
    ["count", "next", "charged"],
    ["ring", "robe"],
    ["count", "next"],
    ["count", "face", "until", "shell"],
    ["count", "next", "charged"],
    ["spent", "owed", "last"]
  ];
  function validTreasure(x, round) {
    var _a, _b;
    const a = x.art, i = x.artifact, e = x.echo;
    if (x.balance !== void 0 && x.balance !== 117) return false;
    if (x.skin !== void 0 && (x.skin !== true || i < 0)) return false;
    if (i === -1) return e === void 0 && a.form === void 0;
    if (a.form === void 0) {
      if (i > 4 || e !== void 0) return false;
      if (i === 4) return Number.isFinite(a.ward);
    } else {
      if (!valid$2(a.form, 2) || a.ward !== void 0) return false;
      if (a.guard > 1 || a.fire > 1 || a.heal > 1 || a.shelter > 1 || a.shield > 1 || a.ring > 1 || a.blade > 4 || a.strike > 3 || a.repeat > 1.2) return false;
      if (i === 1 && a.period !== (a.form === 2 ? 6 : 4)) return false;
      if (i === 2 && ![a.cold, a.block, a.cap].every((n) => n >= 0 && n <= 1)) return false;
      if (i === 3 && a.period !== 2 && a.period !== 3) return false;
      if (i === 5 && (!valid$2(a.a, 3) || !valid$2(a.b, 3))) return false;
      if (i === 6 && a.cost !== [0.04, 0.02, 0.08][a.form]) return false;
      if (i === 7 && a.period !== (a.form === 1 ? 1 : 2)) return false;
      if (i === 8 && a.period !== [6, 4, 0][a.form]) return false;
      if (e !== void 0) {
        if (!e || typeof e !== "object" || Array.isArray(e)) return false;
        for (const [k, v] of Object.entries(e)) {
          if (!permitted[i].includes(k)) return false;
          if (flags.includes(k) ? v !== true : !Object.prototype.hasOwnProperty.call(limits, k) || (k === "ring" || k === "robe" ? !Number.isFinite(v) || v < 0 || v > 1 : !valid$2(v, limits[k]))) return false;
        }
        if (e.owed && (!e.spent || i !== 9 || a.form === 1)) return false;
        if (e.shell === void 0 !== (e.until === void 0)) return false;
        if (((_a = e.next) != null ? _a : 0) > round + 6 || ((_b = e.until) != null ? _b : 0) > round + 2) return false;
      }
    }
    return fields[i].every((k) => Number.isFinite(a[k]));
  }
  function reduce(active, cd, excluded) {
    var _a;
    let best = -1;
    for (const i of active) if (i !== excluded && cd[i] > ((_a = cd[best]) != null ? _a : 0)) best = i;
    if (best < 0) return false;
    cd[best]--;
    return true;
  }
  function shield(e, t, duration, n) {
    e.shell = Math.round(n);
    e.until = t + duration;
  }
  function deflect(x, r, kind) {
    var _a, _b;
    if (x.artifact !== 8) return false;
    const a = x.art, e = (_a = x.echo) != null ? _a : x.echo = {};
    if (a.form === 2) {
      e.charged = true;
      return false;
    }
    if (a.form === 1 && kind !== "freeze" || r < ((_b = e.next) != null ? _b : 0)) return false;
    e.next = r + a.period;
    return true;
  }
  function swordRate(a, first, rounded = true) {
    const value = a.blade * (a.form === 2 ? 3.6 : first ? 1.8 : 0.7);
    return rounded ? wholeRate(value) : value;
  }
  function soulRate(a, rounded = true) {
    const value = a.strike * (a.form === 1 ? 2.3 : 0.85);
    return rounded ? wholeRate(value) : value;
  }
  function shadowRate(a, slot, duplicate, rounded = true) {
    const value = (slot === 0 ? a.blade : slot === 1 ? a.guard : slot === 2 ? a.heal : a.ring) * (duplicate ? 0.75 : 1);
    return !rounded ? value : slot === 1 || slot === 2 ? halfRate(value) : wholeRate(value);
  }
  function treasureSupport(x, b, p, critical, target, active, aid) {
    var _a, _b, _c, _d, _e, _f;
    const i = x.artifact, a = x.art, f = (_a = a.form) != null ? _a : 0, t = b.turn, r = b.round;
    const hit = (name, k) => {
      aid.damage += Math.round(p.atk * k);
      aid.notes.push(name);
    };
    const e = a.form === void 0 ? {} : (_b = x.echo) != null ? _b : x.echo = {};
    if (t === 1) {
      if (i === 0 || i === 3) delete e.count;
      if (i === 2 && !target.afterBoss) delete e.first;
      if (i === 5) {
        delete e.ring;
        delete e.robe;
      }
    }
    const cast = target.spell !== void 0;
    if (!target.afterBoss) {
      if (i === 1 && a.shelter && b.hp < p.hp * 0.5) {
        aid.guard *= 1 - a.shelter;
        aid.notes.push("丹灵护心");
      }
      if (i === 2) aid.guard *= 1 - a.guard;
      if (i === 3 && x.soul && r % a.period === 0) {
        aid.guard *= 0.82;
        aid.notes.push("魂衣");
      }
    }
    if (i === 5 && e.robe) {
      aid.guard *= 1 - e.robe;
      delete e.robe;
      aid.notes.push("袍影延护");
    }
    if (target.frozen) return;
    switch (i) {
      case 0: {
        if (!critical) break;
        if (f === 1) {
          hit("先声", swordRate(a, !e.count, x.balance === 117));
          e.count = 1;
        } else if (f === 2) {
          if (cycle(e, 3)) hit("三雷归一", swordRate(a, false, x.balance === 117));
        } else hit("诛仙", a.blade);
        break;
      }
      case 1: {
        if (f === 2) {
          if (b.hp < p.hp * 0.4 && r >= ((_c = e.next) != null ? _c : 0)) {
            aid.healing += a.heal;
            e.next = r + a.period;
            aid.notes.push("余烬");
          }
        } else if (r % a.period === 0) {
          if (f === 1) {
            shield(e, r, 2, a.heal * p.hp);
            aid.notes.push("凝露护盾");
          } else {
            aid.healing += a.heal;
            aid.notes.push("鼎息");
          }
        }
        break;
      }
      case 3: {
        if (r % a.period) break;
        if (!f) hit("摄魂", a.strike);
        else if (f === 1) {
          if (cycle(e, 2)) hit("群猎", soulRate(a, x.balance === 117));
          else aid.notes.push("群猎潜伏");
        } else if (!cycle(e, 2)) {
          const rate = soulRate(a, x.balance === 117);
          hit("借明日", rate);
          hit("双魂", rate);
        }
        break;
      }
      case 4: {
        if (a.form === void 0) {
          if (t % 2 === 0) {
            aid.guard *= 1 - a.ward;
            aid.notes.push("旧图护体");
          }
          break;
        }
        if (f === 2) {
          if (cast && cycle(e, 3)) {
            aid.guard *= 1 - a.guard;
            reduce(active, b.cd, target.spell);
            aid.notes.push("逆刻");
          }
        } else if (f === 1 && cast && e.charged) {
          aid.direct = 1 + a.fire;
          delete e.charged;
          aid.notes.push("焚星");
        } else if (!cast && !target.sealed && active.length && active.every((j) => b.cd[j] > 0)) {
          if (f === 1) {
            if (!e.charged) aid.notes.push("蓄星");
            e.charged = true;
          } else {
            aid.guard *= 1 - a.guard;
            const reduced = r >= ((_d = e.next) != null ? _d : 0) && reduce(active, b.cd);
            if (reduced) e.next = r + 4;
            aid.notes.push(reduced ? "周天回转" : "周天护身");
          }
        }
        break;
      }
      case 5: {
        let shadow = function(slot, duplicate) {
          var _a2;
          const rate = shadowRate(a, slot, duplicate, x.balance === 117);
          switch (slot) {
            case 0:
              hit("剑影", rate);
              break;
            case 1:
              aid.guard *= 1 - rate;
              if (duplicate) e.robe = rate;
              aid.notes.push("袍影");
              break;
            case 2:
              aid.healing += rate;
              aid.notes.push("佩影");
              break;
            case 3:
              e.ring = ((_a2 = e.ring) != null ? _a2 : 0) + rate;
              aid.notes.push("凝戒影");
              break;
          }
        };
        if (e.ring) {
          aid.direct = 1 + e.ring;
          delete e.ring;
          aid.notes.push("戒影破敌");
        }
        const turn = (t + (f === 2 ? 1 : 0)) % 4;
        if (turn === 0 && f === 1 || turn === 2 && f !== 1) shadow(a.a, false);
        if (turn === 0) shadow(a.b, a.b === a.a);
        break;
      }
      case 6: {
        if (!cast || b.hp <= p.hp * 0.4 || r < ((_e = e.next) != null ? _e : 0)) break;
        const fee = Math.min(b.hp - 1, Math.max(1, Math.round(p.hp * a.cost)));
        if (fee <= 0) break;
        b.hp -= fee;
        aid.cost = fee;
        aid.direct = 1 + a.fire;
        e.next = r + 3;
        aid.notes.push((f === 2 ? "夺魄" : f === 1 ? "焚爪引火" : "焚心") + " −" + fee);
        if (cycle(e, 3)) {
          aid.healing += fee * 0.5 / p.hp;
          aid.notes.push("还焰");
        }
        break;
      }
      case 7: {
        if ((r - 1) % a.period) break;
        const face = f === 2 && e.face !== void 0 ? e.face : Number(((_f = target.flip) != null ? _f : 0) < 0.5);
        if (f !== 2 && e.face !== face) e.count = 0;
        e.face = face;
        const extra = cycle(e, 3) ? f === 2 ? 0.5 : 1 : 0;
        if (face || extra) hit("阳钱", a.blade * (face ? 1 : extra));
        if (!face || extra) {
          shield(e, r, a.period, p.hp * a.shield * (face ? extra : 1));
          aid.notes.push("阴钱护盾");
        }
        break;
      }
      case 8: {
        if (cycle(e, 3)) hit("镜光", a.blade);
        if (target.mirrored) hit("照妖破障", a.blade);
        if (e.charged) {
          hit("幻心", a.blade * 2);
          delete e.charged;
        }
        break;
      }
      case 9:
        if (e.owed) {
          aid.direct = f === 2 ? 0.5 : 1 + a.fire;
          aid.notes.push("借命还击");
        }
        break;
    }
  }
  function treasureHit(x, r, n, max, direct, beforeHero = false) {
    var _a, _b;
    if (!x || n <= 0) return n;
    const a = x.art;
    if (x.artifact === 2 && a.form) {
      const e2 = (_a = x.echo) != null ? _a : x.echo = {};
      if (a.form === 1 && direct && !e2.first) {
        e2.first = true;
        n -= Math.round(n * a.cold);
      } else if (a.form === 2 && n >= max * 0.3 && r >= ((_b = e2.next) != null ? _b : 0)) {
        n -= Math.round(Math.min(n * a.block, max * a.cap));
        e2.next = r + 4;
      }
    }
    const e = x.echo;
    if ((e == null ? void 0 : e.shell) && r - (beforeHero ? 1 : 0) < e.until) {
      const blocked = Math.min(e.shell, n);
      e.shell -= blocked;
      n -= blocked;
    }
    return n;
  }
  function borrow(x) {
    var _a, _b, _c;
    if (!x || x.artifact !== 9 || ((_a = x.echo) == null ? void 0 : _a.spent)) return;
    const e = (_b = x.echo) != null ? _b : x.echo = {};
    e.spent = true;
    if (x.art.form === 1) return Math.round(((_c = e.last) != null ? _c : 0) * x.art.repeat);
    e.owed = true;
    return 0;
  }
  function repaid(x, hp, max, won) {
    var _a;
    if (!((_a = x == null ? void 0 : x.echo) == null ? void 0 : _a.owed)) return true;
    delete x.echo.owed;
    return won || x.art.form === 2 && hp * 5 >= max;
  }
  function resetDivinity(d) {
    if (d) {
      d.actions = 0;
      d.casts = 0;
      d.rescued = false;
    }
  }
  function validDivinity(d, slots, turn) {
    if (d === void 0) return true;
    return !!d && Array.isArray(d.types) && d.types.length === 4 && d.types.every((k, i) => Number.isInteger(k) && k >= 0 && (k <= 4 || i === 3 && k === 5) && !!k === slots[i]) && Number.isSafeInteger(d.actions) && d.actions >= 0 && d.actions <= turn && Number.isSafeInteger(d.casts) && d.casts >= 0 && d.casts <= d.actions && typeof d.rescued === "boolean" && (!d.rescued || d.types[2] === 3);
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
    if (ring === 5 && (d.actions + 1) % 3 === 0) {
      bonus += 18;
      aid.healing += 0.02;
      aid.notes.push("星轨");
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
    let direct = Math.max(1, Math.round((p.atk * (1 + art.mul) * (critical ? criticalPower / 100 : 1) * (0.94 + 0.12 * roll) - enemyDef) * bonus));
    let damage = aid.damage + art.burn + direct;
    if (b.vow === 6 && b.turn <= 3) {
      damage = Math.round(damage * 0.65);
      direct = Math.round(direct * 0.65);
    }
    const recovery = art.heal + (divine ? 0.03 : 0) + aid.healing;
    const reduced = b.mutation === 4 || b.vow === 3 || b.vow === 9;
    const heal = aura === "ban" ? 0 : Math.min(Math.max(0, p.hp - b.hp), Math.round(recovery * p.hp * (reduced ? 0.5 : 1)));
    return { damage, heal, direct };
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
    borrow,
    deflect,
    finishAction,
    halfRate,
    incoming,
    outgoing,
    relicAttack,
    repaid,
    rescue,
    resetDivinity,
    robeGuard,
    shadowRate,
    soulRate,
    swordRate,
    treasureHit,
    treasureSupport,
    validDivinity,
    validTreasure,
    wholeRate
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
