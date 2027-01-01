/* Generated from src/dungeon.ts by npm run build. */
(function() {
  "use strict";
  const currentBalance = 128;
  const usesGrowthTable = (v) => v === 121 || v === currentBalance;
  const roundedArtsVersion = (v) => v === 117 || usesGrowthTable(v);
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
    if (x.balance !== void 0 && !roundedArtsVersion(x.balance)) return false;
    if (x.skin !== void 0 && (x.skin !== true || i < 0)) return false;
    if (i === -1) return e === void 0 && a.form === void 0;
    if (a.form === void 0) {
      if (i > 4 || e !== void 0) return false;
      if (i === 4) return Number.isFinite(a.ward);
    } else {
      if (!valid$2(a.form, 2) || a.ward !== void 0) return false;
      const bladeCap = usesGrowthTable(x.balance) && i === 0 && a.form === 2 ? 4.32 : 4;
      const strikeCap = usesGrowthTable(x.balance) && i === 3 && a.form === 1 ? 5.29 : 3;
      if (a.guard > 1 || a.fire > 1 || a.heal > 1 || a.shelter > 1 || a.shield > 1 || a.ring > 1 || a.blade > bladeCap || a.strike > strikeCap || a.repeat > 1.2) return false;
      if (usesGrowthTable(x.balance) && i === 0 && a.form === 1) {
        if (a.later === void 0 || !Number.isFinite(a.later) || a.later < 0 || a.later > 0.84) return false;
      }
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
  function swordRate(a, first, balance) {
    if (usesGrowthTable(balance)) return a.form === 1 && !first ? a.later : a.blade;
    const value = a.blade * (a.form === 2 ? 3.6 : first ? 1.8 : 0.7);
    return balance === 117 ? wholeRate(value) : value;
  }
  function soulRate(a, balance) {
    if (usesGrowthTable(balance)) return a.strike;
    const value = a.strike * (a.form === 1 ? 2.3 : 0.85);
    return balance === 117 ? wholeRate(value) : value;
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
          hit("先声", swordRate(a, !e.count, x.balance));
          e.count = 1;
        } else if (f === 2) {
          if (cycle(e, 3)) hit("三雷归一", swordRate(a, false, x.balance));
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
          if (cycle(e, 2)) hit("群猎", soulRate(a, x.balance));
          else aid.notes.push("群猎潜伏");
        } else if (!cycle(e, 2)) {
          const rate = soulRate(a, x.balance);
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
          const rate = shadowRate(a, slot, duplicate, x.balance !== void 0);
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
  function repaid(x, hp2, max, won) {
    var _a;
    if (!((_a = x == null ? void 0 : x.echo) == null ? void 0 : _a.owed)) return true;
    delete x.echo.owed;
    return won || x.art.form === 2 && hp2 * 5 >= max;
  }
  function points([base, perRank, five = 0, ten = 0], n, rank) {
    return base + n * perRank + (rank >= 5 ? five : 0) + (rank >= 10 ? ten : 0);
  }
  const sword = [[17, 3], [20, 3], [22, 4], [31, 5], [44, 8], [55, 10]];
  const hp = [[4, 1], [4, 1], [5, 1], [6, 2], [10, 2, 2], [12, 3]];
  const thorns = [[1, 0], [1, 0.5], [1, 0.5], [1.5, 0.5], [2.5, 0.5], [3.5, 0.5]];
  const poison = [[3.5, 0.5], [4.5, 0.5], [5.5, 0.5], [7, 1], [10, 1.5], [12, 2]];
  const pet = [[17, 1], [19, 2], [23, 2], [31, 3], [43, 5], [55, 6]];
  const spellBase = [3, 4, 5, 7, 9, 12];
  function styleGrowth(id, realm, lv, k) {
    const r = Math.min(5, realm), mastered = Math.max(0, lv - 7);
    const value = (steps) => points(steps[r], lv, lv);
    switch (id) {
      case 0:
        return { crit: r === 4 ? 3 + lv : Math.round((4 + lv) * k), blade: value(sword) / 100 };
      case 1:
        return { arts: spellBase[r] + (r >= 4 ? 2 : 1) * lv };
      case 2:
        return { atk: mastered * 15, hp: value(hp), thorns: (value(thorns) + (mastered ? 1 : 0)) / 100 };
      case 3:
        return { poison: (value(poison) + 2 * mastered) / 100 };
      case 4:
        return {
          summon: (value(sword) + 70 * mastered) / 100,
          // Old saves may have more invested ranks than their current realm permits.
          pet: r < 5 && lv > r + 1 ? wholeRate((0.55 + 0.06 * lv) * k) : value(pet) / 100
        };
      default:
        return {};
    }
  }
  const swordQi = [
    [[11, 0], [13, 2], [15, 2], [20, 3], [28, 5], [36, 6]],
    [[14, 0], [17, 3], [18, 4], [25, 5], [39, 6, 1], [48, 8]]
  ];
  const opening = [
    [[19, 0], [23, 3], [25, 5], [36, 6], [51, 9], [66, 10, 4, 2]],
    [[26, 0], [30, 5], [34, 6], [47, 8], [70, 11, 1], [87, 14, 2, 1]]
  ];
  const follow = [
    [[8, 0], [9, 1], [11, 1], [14, 2], [21, 3, 1], [25, 4, 1, 1]],
    [[10, 0], [12, 2], [14, 2], [19, 3], [28, 4, 1], [35, 5, 2, 2]]
  ];
  const healing = [[1.5, 0], [2, 0], [2, 0.5], [3, 0.5], [4.5, 0.5, 0.5], [5, 1]];
  const towerBase = [1.5, 2, 2.5, 3.5, 4, 6];
  const cold = [
    [[4, 0], [4.5, 0.5], [6, 0.5], [9.5, 0.5, 0.5], [11, 1]],
    [[5, 0.5], [5.5, 0.5], [8, 0.5], [11, 1], [14.5, 1, 1, 0.5]]
  ];
  const banner = [[[39, 7, 1], [49, 9]], [[91, 16, 1], [114, 20, 3, 2]], [[43, 7, 3, 2]]];
  const chart = [
    [[[4, 0.5], [6, 0.5, 0.5], [8, 0.5, 1, 0.5]], [[5.5, 0.5], [8.5, 0.5, 0.5], [10.5, 0.5, 2, 1]]],
    [[[24, 2, 1], [32, 2, 3, 2]], [[30, 3], [40, 3, 2, 1]]],
    [[[13.5, 1, 1, 0.5]], [[16.5, 1.5]]]
  ];
  const shadows = [
    [
      [[[54, 4], [74, 6], [107, 9, 1], [132, 12]], [[3.5, 0.5], [4.5, 0.5], [7, 0.5, 0.5], [9.5, 0.5, 1, 1]], [[4, 1], [5, 1], [8, 1], [11, 1]]],
      [[[66, 6], [91, 8], [132, 12], [165, 15]], [[4.5, 0.5], [6, 0.5], [9.5, 0.5, 0.5], [11, 1]], [[5, 1], [7, 1], [11, 1], [14, 1, 1, 1]]]
    ],
    [
      [[[60, 6], [83, 8], [121, 11, 1], [153, 13, 4, 2]], [[4, 0.5], [5.5, 0.5], [8.5, 0.5, 0.5], [9.5, 1]], [[5, 1], [6, 1], [10, 1], [13, 1, 1]]],
      [[[76, 7], [103, 10], [151, 14], [190, 17, 1, 1]], [[5, 0.5], [7, 0.5], [10, 1], [13, 1, 0.5, 0.5]], [[6, 1], [8, 1], [13, 1], [17, 1, 1, 2]]]
    ],
    [
      [[[112, 10, 1, 1]], [[8, 0.5, 0.5, 0.5]], [[8, 1]]],
      [[[142, 12, 3, 2]], [[10, 0.5, 1.5, 1]], [[12, 1]]]
    ]
  ];
  const lamp = [[[24, 2, 1, 1], [32, 2, 3, 2]], [[13, 1, 1, 1], [18, 1, 2, 1]], [[35, 3, 1, 1], [44, 4]]];
  const coin = [[[54, 4, 4, 2], [66, 6]], [[27, 2, 2, 1], [33, 3]], [[65, 5, 4, 2], [80, 7, 1, 1]]];
  function treasureGrowth(id, form, realm, lv, awake, k, deeds, slots) {
    const r = Math.min(5, realm), spirit = Number(awake);
    const rate = k * (0.5 + 0.05 * lv) * (awake ? 1 : 0.8);
    const step = (s) => points(s, lv - 1, lv) / 100;
    function tier(steps, fallback) {
      const curve = steps[r + steps.length - 6];
      return !curve || r < 5 && lv > r + 1 ? fallback : step(curve);
    }
    switch (id) {
      case 0: {
        const crit = Math.round((3 + lv) * k), base = (awake ? 0.4 + 0.08 * lv : 0.3 + 0.06 * lv) * k;
        if (form === 1) return {
          form,
          crit,
          blade: tier(opening[spirit], wholeRate(base * 1.8)),
          later: tier(follow[spirit], wholeRate(base * 0.7))
        };
        if (form === 2) return { form, crit, blade: tier([awake ? [174, 28, 4, 2] : [131, 21, 2, 2]], wholeRate(base * 3.6)) };
        return { form, crit, blade: tier(swordQi[spirit], wholeRate(base)) };
      }
      case 1: {
        const heal = form === 2 ? tier([[6.5, 1, 0.5], [7.5, 1.5]], halfRate((0.06 + 0.015 * lv) * k)) : tier(healing, halfRate((0.04 + 0.01 * lv) * k));
        return { form, heal, craft: 8 + lv, period: form === 2 ? 6 : 4, shelter: awake ? halfRate(0.15 * k) : 0 };
      }
      case 2: {
        const base = towerBase[r] + (r >= 4 ? 1 : 0.5) * (lv - 1);
        const guard = form === 1 ? tier([[1, 0.5], [1, 0.5], [1.5, 0.5], [2, 0.5], [3, 0.5]], halfRate(base / 200)) : base / 100;
        return {
          form,
          guard,
          reflect: awake && form !== 2 ? wholeRate(0.22 * k) : 0,
          cold: form === 1 ? tier(cold[spirit], halfRate(0.25 * rate)) : 0,
          block: form === 2 ? tier([awake ? [22, 2] : [17.5, 1.5, 0.5, 0.5]], halfRate(0.4 * rate)) : 0,
          cap: 0.18
        };
      }
      case 3: {
        const souls = Math.floor(Math.min(1e3, deeds) / 10), base = 40 + lv * 9;
        const scaled = (n) => wholeRate(n * k * (form === 1 ? 2.3 : form === 2 ? 0.85 : 1) / 100);
        const zero = scaled(base);
        const strike = wholeRate(tier(banner[form], zero) + scaled(base + souls) - zero);
        return { form, strike, period: awake ? 2 : 3 };
      }
      case 4: {
        const raw = form === 2 ? awake ? 0.3 : 0.24 : form === 1 ? awake ? 0.7 : 0.55 : awake ? 0.18 : 0.14;
        const value = tier(chart[form][spirit], (form === 1 ? wholeRate : halfRate)(raw * k * (0.5 + 0.05 * lv)));
        return { form, guard: form === 1 ? 0 : value, fire: form === 1 ? value : 0 };
      }
      case 5: {
        let shadow = function(index2, raw, round = wholeRate) {
          const original = round(raw);
          return Math.round((raw + tier(lines[index2], original) - original) * 1e9) / 1e9;
        };
        const [a, b] = slots, effect = rate * (form === 1 ? 1.15 : form === 2 ? 0.85 : 1), lines = shadows[form][spirit];
        return { form, a, b, blade: shadow(0, 3 * effect), guard: shadow(1, 0.2 * effect, halfRate), heal: 0.07 * effect, ring: shadow(2, 0.25 * effect) };
      }
      case 6:
        return { form, cost: [0.04, 0.02, 0.08][form], fire: tier([lamp[form][spirit]], wholeRate([0.55, 0.3, 0.8][form] * rate)) };
      case 7: {
        const blade = tier([coin[form][spirit]], wholeRate([1.2, 0.6, 1.45][form] * rate));
        const raw = halfRate([0.08, 0.04, 0.1][form] * rate);
        const shield2 = form === 1 ? raw : tier([[form === 2 ? awake ? 5.5 : 3.5 : awake ? 3.5 : 2, 0.5]], raw);
        return { form, blade, shield: shield2, period: form === 1 ? 1 : 2 };
      }
      case 8:
        return { form, blade: tier([awake ? [51, 4, 2, 1] : [41, 3, 2, 2]], wholeRate(0.9 * rate)), period: [6, 4, 0][form] };
      case 9:
        return { form, fire: tier([lamp[1][spirit]], wholeRate(0.3 * rate)), repeat: tier([coin[0][spirit]], wholeRate(1.2 * rate)) };
      default:
        return {};
    }
  }
  const jadeHeal = 2;
  function resetDivinity(d) {
    if (d) {
      d.actions = 0;
      d.casts = 0;
      d.rescued = false;
    }
  }
  function validDivinity(d, slots, turn) {
    if (d === void 0) return true;
    return !!d && Array.isArray(d.types) && d.types.length === 4 && d.types.every((k, i) => Number.isInteger(k) && k >= 0 && (k <= 4 || k === 6 || i === 3 && k === 5) && !!k === slots[i]) && (d.jadeHeal === void 0 || d.jadeHeal === jadeHeal && d.types[2] === 1) && Number.isSafeInteger(d.actions) && d.actions >= 0 && d.actions <= turn && Number.isSafeInteger(d.casts) && d.casts >= 0 && d.casts <= d.actions && typeof d.rescued === "boolean" && (!d.rescued || d.types[2] === 3);
  }
  function relicAttack(d, skill, boss, hp2, max, enemy, total, aid, legacyStar = false, critical = false) {
    const [blade, , jade, ring] = d.types;
    let bonus = 0;
    if (blade === 1 && boss) bonus = 35;
    if (blade === 2 && enemy * 5 <= total * 3) bonus = 55;
    if (blade === 3) bonus = d.actions < 2 ? 55 : 25;
    if (blade === 4) bonus = Math.min(d.casts, 5) * 12;
    if (blade === 6) bonus = 25;
    if (jade === 2 && skill) aid.healing += 0.04;
    if (jade === 4) {
      if (hp2 * 10 <= max * 7) bonus += 25;
      if (hp2 * 2 <= max) aid.healing += 0.05;
    }
    if (jade === 6 && skill) aid.healing += 0.03;
    if (ring === 1) bonus += 8;
    if (ring === 2) aid.damage = Math.round(aid.damage * 1.4);
    if (ring === 3 && skill && d.casts % 4 === 0) {
      bonus += 35;
      aid.notes.push("南明");
    }
    if (ring === 5 && (d.actions + 1) % 3 === 0) {
      bonus += legacyStar ? 18 : 20;
      aid.healing += 0.02;
      aid.notes.push("星轨");
    }
    if (ring === 6 && critical) bonus += 12;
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
  function robeGuard(d, turn, openingHp, max) {
    const robe = d.types[1];
    if (robe === 6) return openingHp * 5 <= max * 2 ? 0.7 : 0.85;
    return robe === 1 ? 0.8 : robe === 4 ? turn < 6 ? 0.9 : 0.72 : 1;
  }
  function robeHit(d, amount, max) {
    const robe = d == null ? void 0 : d.types[1];
    if (robe !== 2 && robe !== 3) return amount;
    const first = Math.min(amount, max / 5);
    return robe === 2 ? amount - first * 0.3 : first * 0.9 + (amount - first) * 0.5;
  }
  function rescue(d, hp2, max, lost, ban = false, reduced = false) {
    if (!d || d.types[2] !== 3 || d.rescued || !lost || hp2 <= 0 || hp2 * 5 > max * 2 || ban) return 0;
    d.rescued = true;
    return Math.min(max - hp2, Math.round(max * (reduced ? 0.125 : 0.25)));
  }
  const inferno = [
    ["双狼夹击", "第一、三回合，狼影随狼王夹击。压低狼王气血，可逐只驱散狼影。"],
    ["冰鳞碎爆", "寒潭蟒入场和凝冰时覆鳞。两回合内未击破冰盾，下一回合碎冰将袭来。"],
    ["地火余烬", "焚爪点燃地面，余火持续两回合。打断焚爪可阻止点火。"],
    ["鬼灯借魂", "半血时魂灯暂存两次行动的部分伤害。定身可碎灯，追回暂存伤害。"],
    ["伏虎蓄势", "啸月前一爪若伤及气血，啸月更强。护盾挡尽前爪可阻止蓄势。"],
    ["踏云逐电", "每第三次出手附带雷霆追击。定身可推迟追击，蹄印不会消失。"],
    ["负碑镇泽", "护体后下一回合若仍有余盾，玄武将发动碑击。破盾或定身可化解。"],
    ["星海倒灌", "星潮逐浪增强。打断星海鲸吞可以削弱下一波潮水。"],
    ["双生狐影", "狐影护住本体。轮换两门不同的功法可照破双影，残影会扑向你。"],
    ["九天雷劫", "第八至十二回合，狂暴的雷龙引动天雷。压低龙血破印可抵雷，定身仍可打断本体招式。"]
  ];
  const openingIce = 0.3;
  const soulCap = 0.15;
  const bounds = [
    {},
    { ice: 1e12, frost: true },
    { embers: 2 },
    { lamp: 2, stored: 1e12 },
    { wind: true },
    { hoof: 2 },
    {},
    { calm: true },
    { shadows: 2, art: 24 },
    { broken: 3, shelter: 3 }
  ];
  function validInferno(b, boss, max) {
    var _a, _b, _c;
    const a = b.inferno;
    if (!a || Array.isArray(a) || typeof a !== "object") return false;
    const allowed = boss ? bounds[b.z] : void 0;
    for (const [key, v] of Object.entries(a)) {
      const cap = allowed == null ? void 0 : allowed[key];
      if (typeof cap === "boolean" ? typeof v !== "boolean" : typeof cap !== "number" || !Number.isSafeInteger(v) || v < 0 || v > cap) return false;
    }
    return (a.ice === void 0 || b.turn === 1 && a.ice <= Math.round(max * openingIce)) && ((_a = a.stored) != null ? _a : 0) <= Math.round(max * soulCap) && ((_b = a.shelter) != null ? _b : 0) <= ((_c = a.broken) != null ? _c : 0);
  }
  function openIce(b, max) {
    if (b.turn === 1) b.ward = Math.round(max * openingIce);
    else if (b.inferno.ice) b.ward = b.inferno.ice;
    delete b.inferno.ice;
  }
  function show(x, z, fx, label, n = 1) {
    x.inferno = { z, fx, n, label };
  }
  function infernoCast(b, max, cast) {
    var _a, _b;
    const { z, turn: t, inferno: a } = b;
    const x = { boost: 0, field: 0, higherOnly: false };
    if (z === 3 && b.rage) {
      if (a.lamp === void 0) {
        a.lamp = 2;
        a.stored = 0;
      }
      if (a.lamp) {
        if (cast.stun) {
          cast.damage += (_a = a.stored) != null ? _a : 0;
          a.lamp = 0;
          show(x, z, "break", "魂灯破碎", 0);
        } else {
          const held = (_b = a.stored) != null ? _b : 0;
          const lost = Math.min(Math.round(cast.damage * 0.4), Math.round(max * soulCap) - held);
          cast.damage -= lost;
          a.stored = held + lost;
          a.lamp--;
          show(x, z, "hit", "鬼灯借魂", a.lamp);
        }
        if (!a.lamp) delete a.stored;
      }
    }
    if (z === 8) {
      if (t === 1) a.shadows = 2;
      if (a.shadows) {
        if (cast.id != null && cast.id !== a.art) {
          a.art = cast.id;
          a.shadows--;
          show(x, z, "break", a.shadows ? "照破狐影" : "双影尽散", a.shadows);
        } else if (t === 1) show(x, z, "ready", "双生狐影", 2);
        cast.damage = Math.round(cast.damage * (100 - 5 * a.shadows) / 100);
      }
    }
    return x;
  }
  function infernoReply(x, b, max, hp2, atk, stun) {
    var _a, _b, _c, _d, _e;
    const { z, turn: t, inferno: a } = b;
    const heavy = t % 4 === 2, tactic = t % 4 === 0;
    switch (z) {
      case 0: {
        if (t > 3) break;
        const wolves = Number(b.enemy * 10 > max * 7) + Number(b.enemy * 10 > max * 4);
        if (t % 2 && wolves && !stun) {
          x.boost = 45 * wolves;
          show(x, z, "hit", "双狼夹击", wolves);
        } else if (t % 2 && wolves && stun) show(x, z, "break", "扑击落空", wolves);
        break;
      }
      case 1:
        if (t === 1) show(x, z, b.ward ? "ready" : "break", b.ward ? "冰鳞覆身" : "冰鳞已破");
        if (heavy) {
          a.frost = !!b.ward;
          if (a.frost) show(x, z, "ready", "碎冰将至");
          else if (b.ward === 0) show(x, z, "break", "冰鳞已破");
        } else if (t % 4 === 3 && a.frost) {
          delete a.frost;
          x.field = Math.round(hp2 * 0.1);
          show(x, z, "hit", "冰鳞碎爆");
        } else if (tactic && !stun) show(x, z, "ready", "凝冰覆鳞");
        break;
      case 2:
        if (heavy && !stun) {
          a.embers = 2;
          show(x, z, "ready", "地火燃起", 2);
        } else if (a.embers) {
          x.field = Math.round(hp2 * 0.03);
          show(x, z, "hit", "地火余烬", a.embers--);
        } else if (heavy) show(x, z, "break", "焚爪受阻", 0);
        break;
      case 3:
        if (b.rage && a.lamp === void 0) show(x, z, "ready", "魂灯点亮", 2);
        break;
      case 4:
        if (heavy && a.wind) {
          if (!stun) x.boost = 15;
          show(x, z, stun ? "break" : "hit", stun ? "啸月受阻" : "蓄势啸月");
          delete a.wind;
        }
        break;
      case 5:
        if (!stun) {
          a.hoof = (((_a = a.hoof) != null ? _a : 0) + 1) % 3;
          if (!a.hoof) {
            x.boost = 25;
            show(x, z, "hit", "踏云逐电", 3);
          } else if (a.hoof === 2) show(x, z, "ready", "双印已明", 2);
        }
        break;
      case 6:
        if (t % 4 === 1 && t < 32 && b.ward !== void 0) {
          if (b.ward && !stun) {
            x.boost = t < 20 ? 30 : 15;
            show(x, z, "hit", "负碑镇泽");
          } else show(x, z, "break", "碑击化解", 0);
        } else if (tactic && !stun && t < 32) show(x, z, "ready", "古碑升起");
        break;
      case 7:
        if (heavy) {
          a.calm = stun;
          show(x, z, stun ? "break" : "ready", stun ? "鲸吞受阻" : "星潮将至", Math.min(3, (t + 2) / 4));
        }
        if (t % 4 === 3) {
          const waves = Math.min(3, (t + 1) / 4) - Number(!!a.calm);
          delete a.calm;
          x.field = Math.round(hp2 * 0.04 * waves);
          show(x, z, waves ? "hit" : "break", waves ? "星海倒灌" : "潮平", waves);
        }
        break;
      case 8:
        if (t % 4 === 3 && a.shadows) {
          x.field = Math.round(atk * 0.25 * a.shadows);
          show(x, z, "hit", "残影扑袭", a.shadows);
          a.shadows = 0;
        }
        if (tactic && !stun) {
          a.shadows = 2;
          delete a.art;
          show(x, z, "ready", "双生狐影", 2);
        }
        break;
      case 9: {
        const count = Math.floor((max - b.enemy) * 4 / max);
        if (count > ((_b = a.broken) != null ? _b : 0)) {
          a.shelter = ((_c = a.shelter) != null ? _c : 0) + count - ((_d = a.broken) != null ? _d : 0);
          a.broken = count;
          show(x, z, "break", "雷印破碎", a.shelter);
        }
        if (t === 7 && !x.inferno) show(x, z, "ready", "劫云汇聚", (_e = a.shelter) != null ? _e : 0);
        if (b.rage && t >= 8 && t <= 12) {
          if (a.shelter) {
            a.shelter--;
            show(x, z, "break", "破印抵雷", a.shelter);
          } else {
            x.field = Math.round(hp2 * 0.65);
            x.higherOnly = true;
            show(x, z, "hit", "九天雷劫");
          }
        }
        break;
      }
    }
  }
  function infernoHit(x, normal, guard, hp2, d) {
    if (!x.field) return normal;
    const field = Math.max(1, Math.round(robeHit(d, x.field * guard, hp2)));
    return x.higherOnly ? Math.max(normal, field) : normal + field;
  }
  function infernoAfter(x, b, hit, stun) {
    if (b.z === 4 && b.turn % 4 === 1) {
      b.inferno.wind = !stun && hit > 0;
      if (b.inferno.wind) show(x, b.z, "ready", "伏虎蓄势");
      else show(x, b.z, "break", "蓄势受阻", 0);
    }
    return x.inferno;
  }
  function outgoing(b, p, enemyDef, aid, art, aura, critical, bonus, jadeRecovery, roll) {
    const criticalPower = b.vow === 8 ? Math.min(p.critDmg, 130) : p.critDmg;
    let direct = Math.max(1, Math.round((p.atk * (1 + art.mul) * (critical ? criticalPower / 100 : 1) * (0.94 + 0.12 * roll) - enemyDef) * bonus));
    let damage = aid.damage + art.burn + direct;
    if (b.vow === 6 && b.turn <= 3) {
      damage = Math.round(damage * 0.65);
      direct = Math.round(direct * 0.65);
    }
    const recovery = art.heal + jadeRecovery + aid.healing;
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
    currentBalance,
    deflect,
    finishAction,
    halfRate,
    incoming,
    inferno,
    infernoAfter,
    infernoCast,
    infernoHit,
    infernoReply,
    jadeHeal,
    openIce,
    outgoing,
    relicAttack,
    repaid,
    rescue,
    resetDivinity,
    robeGuard,
    roundedArtsVersion,
    shadowRate,
    styleGrowth,
    treasureGrowth,
    treasureHit,
    treasureSupport,
    usesGrowthTable,
    validDivinity,
    validInferno,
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
