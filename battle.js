/* Generated from src/battle.ts by npm run build. */
(function() {
  "use strict";
  function createDirector(disconnect) {
    let room;
    function clear() {
      const old = room;
      room = void 0;
      disconnect();
      old == null ? void 0 : old.destroy();
    }
    function mount(next) {
      clear();
      room = next;
      return () => {
        if (room === next) clear();
      };
    }
    function suspend(on) {
      room == null ? void 0 : room.suspend(on);
    }
    function publish(event, quick) {
      room == null ? void 0 : room.dispatch(event, quick);
    }
    return { mount, current: () => room, suspend, publish, clear };
  }
  const mib = (bytes2) => +(bytes2 / 1048576).toFixed(2);
  const heap = () => {
    var _a;
    return (_a = performance.memory) == null ? void 0 : _a.usedJSHeapSize;
  };
  const keys = ["秘境", "首领", "游历", "大比", "切磋", "试阵"];
  function monitor() {
    let active = false, prev = -1, previous = "", began = 0, ended = 0, generation = 0;
    let battery, level, charging = false;
    const stats = /* @__PURE__ */ new Map();
    function pause() {
      prev = -1;
    }
    function start() {
      var _a;
      const session = ++generation;
      active = true;
      pause();
      stats.clear();
      began = performance.now();
      ended = 0;
      level = void 0;
      battery = void 0;
      charging = false;
      if (typeof navigator === "undefined") return;
      try {
        (_a = navigator.getBattery) == null ? void 0 : _a.call(navigator).then((b) => {
          if (session !== generation || !active) return;
          battery = b;
          level = b.level;
          charging = b.charging;
        }).catch(() => {
        });
      } catch {
      }
    }
    function stop() {
      if (!active) return;
      active = false;
      ended = performance.now();
      pause();
      if (battery) battery = { level: battery.level, charging: battery.charging };
    }
    function tick(f, mode2, speed, bytes2) {
      if (!active) return;
      const now = f.now, dt = now - prev;
      const scene = f.scene || "秘境";
      if (!keys.includes(scene)) {
        pause();
        return;
      }
      const name = scene + " · " + (mode2 === "pixi" ? "PixiJS" : "Canvas") + " · " + (f.party ? speed > 1 ? "快进" : "常速" : speed + " 倍") + " · " + f.settings.name + " " + f.settings.fps;
      if (prev < 0 || dt > 1500 || dt <= 0 || previous !== name) {
        prev = now;
        previous = name;
        return;
      }
      prev = now;
      let r = stats.get(name);
      if (!r) {
        r = { name, count: 0, slow: 0, sum: 0, bins: new Uint32Array(1501), tex: 0, heap: 0, lastHeap: 0, firstHeap: 0 };
        stats.set(name, r);
      }
      if (r.count % 30 === 0) {
        if (battery == null ? void 0 : battery.charging) charging = true;
        r.tex = Math.max(r.tex, bytes2());
        r.lastHeap = heap() || 0;
        r.heap = Math.max(r.heap, r.lastHeap);
        if (!r.firstHeap) r.firstHeap = r.lastHeap;
      }
      r.count++;
      r.sum += dt;
      if (dt > 50) r.slow++;
      const bin = Math.round(dt);
      r.bins[bin] = r.bins[bin] + 1;
    }
    function read() {
      const rows = Array.from(stats.values(), (r) => {
        let target = Math.ceil(0.95 * r.count), p95 = 0;
        while (p95 < 1500 && (target -= r.bins[p95]) > 0) p95++;
        return {
          name: r.name,
          seconds: Math.round(r.sum / 1e3),
          fps: +(1e3 * r.count / r.sum).toFixed(1),
          p95,
          slow: +(100 * r.slow / r.count).toFixed(1),
          textures: mib(r.tex),
          heap: mib(r.heap),
          initial: mib(r.firstHeap),
          latest: mib(r.lastHeap)
        };
      });
      const power = level === void 0 || !battery ? "浏览器未提供电量" : charging || battery.charging ? "充电期间不计电量差" : Math.round(level * 100) + "% → " + Math.round(battery.level * 100) + "%";
      return { active, rows, power, seconds: active || ended ? Math.round(((active ? performance.now() : ended) - began) / 1e3) : 0 };
    }
    return { start, stop, read, pause, tick };
  }
  const enginePath = () => {
    var _a;
    return ((_a = document.documentElement) == null ? void 0 : _a.dataset.engine) || "pixi/engine.js?v=v20.38";
  };
  function loadEngine(base) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = base + enginePath();
      const timer = setTimeout(() => finish(false), 12e3);
      const finish = (ok) => {
        clearTimeout(timer);
        script.remove();
        script.onload = script.onerror = null;
        if (ok) resolve();
        else reject(Error("Asset unavailable"));
      };
      script.onload = () => finish(true);
      script.onerror = () => finish(false);
      document.head.append(script);
    });
  }
  function empty() {
    return { tag: "", intervals: [] };
  }
  class BattleMeter {
    constructor() {
      this.data = { pixi: empty(), native: empty() };
      this.prev = -1;
      this.warm = 0;
    }
    pause() {
      this.prev = -1;
    }
    reset() {
      this.data = { pixi: empty(), native: empty() };
      this.pause();
    }
    tick(mode2, ms, tag) {
      const record = this.data[mode2];
      const change = record.tag !== tag;
      if (change) {
        record.tag = tag;
        record.intervals.length = 0;
      }
      const dt = ms - this.prev;
      if (this.prev < 0 || this.mode !== mode2 || change || dt > 1e3 || dt <= 0) {
        this.warm = ms + 550;
        this.mode = mode2;
      } else if (ms >= this.warm) {
        if (record.intervals.length >= 1800) record.intervals.splice(0, 60);
        record.intervals.push(dt);
      }
      this.prev = ms;
    }
    read(mode2) {
      const { tag, intervals } = this.data[mode2];
      const n = intervals.length;
      if (!n) return null;
      const sorted = intervals.slice().sort((a, b) => a - b);
      const span = intervals.reduce((a, b) => a + b, 0);
      return {
        tag,
        n,
        span: span / 1e3,
        fps: 1e3 * n / span,
        p95: sorted[Math.ceil(0.95 * n) - 1],
        slow: 100 * intervals.filter((dt) => dt > 50).length / n
      };
    }
  }
  const host = window;
  const $ = (id) => document.getElementById(id);
  const meter = new BattleMeter(), profile = monitor();
  const scenes = createDirector(leave);
  let releaseTimer;
  const bytes = () => {
    var _a;
    return ((_a = renderer == null ? void 0 : renderer.bytes) == null ? void 0 : _a.call(renderer)) || 0;
  };
  function cancelRelease() {
    if (releaseTimer !== void 0) {
      clearTimeout(releaseTimer);
      releaseTimer = void 0;
    }
  }
  function idleRelease() {
    if (releaseTimer !== void 0 || typeof window.setTimeout !== "function") return;
    releaseTimer = window.setTimeout(() => {
      releaseTimer = void 0;
      if (!playing || document.hidden) {
        ++attempt;
        loading = false;
        detach();
        renderer == null ? void 0 : renderer.destroy();
        renderer = void 0;
        if (scenes.current()) scenes.current().dirty = true;
        visible();
      }
    }, 6e4);
  }
  const chooseGL = $("chooseGL"), choose2D = $("choose2D");
  const testing = !!$("trialBar");
  let selected = "pixi", renderer, error = "", loading = false, attempt = 0;
  let bound, lastTick = -1, lastFrame = -1, mode;
  let playing = false, reduced = false, roleSource = "独立存档";
  const show = (id, text) => {
    const n = $(id);
    if (n.textContent !== text) n.textContent = text;
  };
  function status() {
    return error ? "Canvas · 自动回退 · " + error : selected === "native" ? "Canvas 2D" : loading ? "PixiJS · 加载中" : renderer ? "PixiJS · " + renderer.version : "PixiJS · 进入战斗时加载";
  }
  function visible() {
    if (!testing) {
      if ($("battleDriver")) {
        show("battleDriver", status());
        document.querySelectorAll(".drivers button").forEach((b, i) => {
          const active2 = selected === (i ? "native" : "pixi");
          b.classList.toggle("selected", active2);
          b.setAttribute("aria-pressed", String(active2));
        });
      }
      return;
    }
    chooseGL.setAttribute("aria-pressed", String(selected === "pixi"));
    choose2D.setAttribute("aria-pressed", String(selected === "native"));
    const active = selected === "pixi" && !error;
    const label2 = error ? "已回退 · Canvas" : active ? loading ? "加载中…" : (renderer == null ? void 0 : renderer.version) || "准备中" : "Canvas 2D";
    show("engineType", label2);
    $("trialBar").classList.toggle("glFailed", !!error);
    $("trialBar").dataset.mode = mode || "idle";
    const stats = mode && meter.read(mode);
    show("liveRate", !playing ? "试玩报告" : reduced ? "静态显示" : !stats || stats.n < 6 ? "采样中…" : stats.fps.toFixed(1) + " FPS");
  }
  function detach() {
    if (bound) {
      bound.removeAttribute("data-pixi");
      bound.removeAttribute("data-portrait");
      renderer == null ? void 0 : renderer.canvas.remove();
      bound = void 0;
    }
  }
  function fail(message) {
    ++attempt;
    loading = false;
    detach();
    const old = renderer;
    renderer = void 0;
    selected = "native";
    mode = void 0;
    error = message;
    meter.pause();
    if (old) {
      try {
        old.destroy();
      } catch {
      }
    }
    if (scenes.current()) scenes.current().dirty = true;
    visible();
  }
  let hinted = false;
  function prefetch() {
    if (hinted || testing || selected !== "pixi" || renderer || loading || host.YunPixiFactory || document.hidden || !document.documentElement.dataset.engine) return;
    const hint = document.createElement("link");
    hint.rel = "preload";
    hint.as = "script";
    hint.fetchPriority = "low";
    hint.href = enginePath();
    hint.onerror = () => hint.remove();
    document.head.append(hint);
    hinted = true;
  }
  async function init() {
    if (loading || renderer || selected !== "pixi") return;
    const id = ++attempt;
    loading = true;
    visible();
    try {
      if (!host.YunPixiFactory) await loadEngine(testing ? "../" : "");
      if (id !== attempt) return;
      if (!host.YunPixiFactory) throw Error("Asset unavailable");
      const instance = await host.YunPixiFactory(host.YunScenery, () => {
        if (id === attempt) fail("WebGL 上下文已中断，点击 PixiJS 可重试。");
      });
      if (id !== attempt) {
        instance.destroy();
        return;
      }
      renderer = instance;
      loading = false;
      if (scenes.current()) scenes.current().dirty = true;
      visible();
    } catch (err) {
      if (id !== attempt) return;
      if (selected !== "pixi") {
        loading = false;
        return;
      }
      const message = err instanceof Error ? err.message : "";
      const unavailable = /not support WebGL|WebGL unavailable|WebGL context|WebGL.*available|WebGL.*supported/i.test(message);
      fail(unavailable ? "当前浏览器未提供 WebGL" : message === "Asset unavailable" ? "引擎加载失败" : "图形初始化失败");
    }
  }
  function select(next) {
    if (next === selected && !error) return;
    detach();
    meter.pause();
    mode = void 0;
    selected = next;
    error = "";
    if (next === "native") renderer == null ? void 0 : renderer.release();
    if (scenes.current()) scenes.current().dirty = true;
    if (next === "pixi") void init();
    visible();
  }
  chooseGL == null ? void 0 : chooseGL.addEventListener("click", () => select("pixi"));
  choose2D == null ? void 0 : choose2D.addEventListener("click", () => select("native"));
  function leave() {
    if (!playing && !bound) return;
    detach();
    meter.pause();
    playing = false;
    mode = void 0;
    renderer == null ? void 0 : renderer.release();
    profile.pause();
    idleRelease();
    visible();
  }
  function frame(f, speed, isCovered) {
    var _a;
    const { arena, now, settings } = f;
    cancelRelease();
    if (bound !== arena && bound) {
      detach();
      renderer == null ? void 0 : renderer.release();
      profile.pause();
      meter.pause();
    }
    if (selected === "pixi" && !renderer && !loading) void init();
    let gpu = false;
    if (selected === "pixi" && renderer) {
      try {
        if (!bound) {
          renderer.canvas.className = "pixiScene";
          arena.prepend(renderer.canvas);
          bound = arena;
        }
        renderer.draw(f);
        if (!arena.hasAttribute("data-pixi")) arena.setAttribute("data-pixi", "on");
        gpu = true;
      } catch {
        fail("绘制中断，已恢复 Canvas。点击 PixiJS 可重试。");
      }
    }
    const current = gpu ? "pixi" : "native";
    const changed = !playing || mode !== current || reduced !== f.reduced;
    playing = true;
    mode = current;
    reduced = f.reduced;
    const preview = arena.id !== "liveArena" && !f.party;
    if (f.reduced || settings.eco || isCovered || preview || loading || document.hidden) profile.pause();
    else profile.tick(f, current, speed, bytes);
    if (!testing || f.reduced || isCovered || preview || loading || document.hidden) meter.pause();
    else {
      const tag = [f.scene || f.zone, speed, settings.name, settings.fps, f.w, f.h, (_a = f.density) != null ? _a : Math.min(devicePixelRatio || 1, settings.dpr)].join("/");
      meter.tick(current, now, tag);
    }
    if (changed || testing && now - lastTick > 750) {
      visible();
      lastTick = now;
    }
    lastFrame = now;
    return gpu;
  }
  function cast(arena, event) {
    if (!renderer || bound !== arena || mode !== "pixi" || performance.now() - lastFrame > 800) return false;
    renderer.cast(event);
    return true;
  }
  const label = (m) => m === "pixi" ? "PixiJS" : "Canvas";
  function row(m) {
    const data = meter.read(m);
    if (!data || data.n < 6) return label(m) + " · 暂无有效样本";
    const [zone, speed, name, cap, w, h, dpr] = data.tag.split("/");
    return label(m) + " · " + data.fps.toFixed(1) + " FPS · " + data.span.toFixed(1) + " 秒\nP95 " + data.p95.toFixed(1) + " ms · 慢帧 " + data.slow.toFixed(1) + "%\n场景 " + (Number.isFinite(Number(zone)) ? Number(zone) + 1 : zone) + " · " + speed + " 倍 · " + name + " " + cap + " 帧 · " + w + "×" + h + " @" + Number(dpr).toFixed(1);
  }
  function report() {
    const a = meter.read("pixi"), b = meter.read("native");
    const note = a && b && a.tag !== b.tag ? "两次采样的场景、画质或倍速不同，建议固定画质后再测。" : "保持同一秘境、倍速和画质，两档各运行至少 20 秒。P95 帧间隔和超过 50 毫秒的慢帧占比越低越好。";
    return {
      note,
      error,
      roleSource,
      rows: [row("pixi"), row("native")],
      text: ["云岫问仙 V" + document.documentElement.dataset.version + " 试玩 · " + ((renderer == null ? void 0 : renderer.version) || "Canvas 2D"), error, row("pixi"), row("native")].filter(Boolean).join("\n")
    };
  }
  document.addEventListener("visibilitychange", () => {
    meter.pause();
    profile.pause();
    scenes.suspend(document.hidden);
    if (document.hidden) idleRelease();
    else if (playing) cancelRelease();
  });
  window.addEventListener("pagehide", () => {
    ++attempt;
    loading = false;
    scenes.clear();
    cancelRelease();
    renderer == null ? void 0 : renderer.destroy();
    renderer = void 0;
    meter.pause();
  });
  const controller = {
    frame,
    cast,
    leave,
    report,
    status,
    select,
    prefetch,
    active: () => selected,
    reset: () => meter.reset(),
    scenes,
    profile,
    start: (source) => {
      roleSource = source;
      void init();
    }
  };
  Object.assign(window, { YunBattle: controller });
  if (testing) Object.assign(window, { YunTrial: controller });
  visible();
})();
