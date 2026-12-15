/* Generated from src/battle.ts by npm run build. */
(function() {
  "use strict";
  function loadEngine(base) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = base + "pixi/engine.js?v=v17.0";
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
  const meter = new BattleMeter();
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
    return error ? "Canvas · 自动回退" : selected === "native" ? "Canvas 2D" : loading ? "PixiJS · 加载中" : renderer ? "PixiJS · " + renderer.version : "PixiJS · 进入战斗时加载";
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
    visible();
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
      visible();
    } catch (err) {
      if (id !== attempt) return;
      if (selected !== "pixi") {
        loading = false;
        return;
      }
      const unavailable = err instanceof Error && /not support WebGL|WebGL unavailable/i.test(err.message);
      fail(unavailable ? "当前浏览器未提供 WebGL。可换用系统浏览器后重试。" : "图形初始化失败，点击 PixiJS 可重试。");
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
    visible();
  }
  function frame(f, speed, isCovered) {
    var _a;
    const { arena, now, settings } = f;
    if (bound !== arena && bound) detach();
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
    const preview = arena.id !== "liveArena";
    if (!testing || f.reduced || isCovered || preview || loading || document.hidden) meter.pause();
    else {
      const tag = [f.zone, speed, settings.name, settings.fps, f.w, f.h, (_a = f.density) != null ? _a : Math.min(devicePixelRatio || 1, settings.dpr)].join("/");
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
    return label(m) + " · " + data.fps.toFixed(1) + " FPS · " + data.span.toFixed(1) + " 秒\nP95 " + data.p95.toFixed(1) + " ms · 慢帧 " + data.slow.toFixed(1) + "%\n场景 " + (Number(zone) + 1) + " · " + speed + " 倍 · " + name + " " + cap + " 帧 · " + w + "×" + h + " @" + Number(dpr).toFixed(1);
  }
  function report() {
    const a = meter.read("pixi"), b = meter.read("native");
    const note = a && b && a.tag !== b.tag ? "两次采样的场景、画质或倍速不同，建议固定画质后再测。" : "保持同一秘境、倍速和画质，两档各运行至少 20 秒。P95 帧间隔和超过 50 毫秒的慢帧占比越低越好。";
    return {
      note,
      error,
      roleSource,
      rows: [row("pixi"), row("native")],
      text: ["云岫问仙 V17.0 试玩 · " + ((renderer == null ? void 0 : renderer.version) || "Canvas 2D"), error, row("pixi"), row("native")].filter(Boolean).join("\n")
    };
  }
  document.addEventListener("visibilitychange", () => {
    meter.pause();
  });
  window.addEventListener("pagehide", () => {
    ++attempt;
    loading = false;
    leave();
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
    active: () => selected,
    reset: () => meter.reset(),
    async party() {
      if (selected === "pixi" && !host.YunPixiFactory && !loading) await loadEngine(testing ? "../" : "");
    },
    start: (source) => {
      roleSource = source;
      void init();
    }
  };
  Object.assign(window, { YunBattle: controller });
  if (testing) Object.assign(window, { YunTrial: controller });
  visible();
})();
