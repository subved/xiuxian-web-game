/* Generated from src/runtime.ts by npm run build. */
(function() {
  "use strict";
  function ensureDialogs(doc) {
    const stack = [];
    for (const dialog of doc.querySelectorAll("dialog")) {
      if (typeof dialog.showModal === "function") continue;
      let previous = null;
      dialog.classList.add("legacyModal");
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");
      dialog.tabIndex = -1;
      Object.defineProperty(dialog, "open", { get: () => dialog.hasAttribute("open") });
      dialog.showModal = () => {
        if (dialog.open) return;
        previous = doc.activeElement;
        dialog.setAttribute("open", "");
        dialog.style.zIndex = String(1e3 + stack.push(dialog));
        dialog.focus();
      };
      dialog.close = () => {
        var _a;
        if (!dialog.open) return;
        dialog.removeAttribute("open");
        stack.splice(stack.indexOf(dialog), 1);
        (_a = stack[stack.length - 1] || previous) == null ? void 0 : _a.focus();
        previous = null;
        dialog.dispatchEvent(new Event("close"));
      };
    }
    if (!doc.querySelector(".legacyModal")) return;
    for (const event of ["click", "pointerdown", "focusin", "keydown"]) {
      doc.addEventListener(event, (e) => {
        const top = stack[stack.length - 1];
        if (!top) return;
        if (event === "keydown" && e.key === "Escape") {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (top.dispatchEvent(new Event("cancel", { cancelable: true }))) top.close();
        } else if (!top.contains(e.target)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (event === "focusin") top.focus();
        }
      }, true);
    }
  }
  function startReplay(request, progress, complete, fallback) {
    var _a, _b;
    if (location.protocol === "file:" || typeof Worker === "undefined") return null;
    let worker;
    const base = ((_a = document.documentElement) == null ? void 0 : _a.dataset.edition) === "pixi" ? "../" : "";
    try {
      worker = new Worker(base + (((_b = document.documentElement) == null ? void 0 : _b.dataset.worker) || "settlement.worker.js"));
    } catch {
      return null;
    }
    let stopped = false, timeout;
    const stop = () => {
      if (stopped) return;
      stopped = true;
      clearTimeout(timeout);
      worker.onmessage = worker.onerror = worker.onmessageerror = null;
      worker.terminate();
    };
    const fail = () => {
      if (!stopped) {
        stop();
        fallback();
      }
    };
    const watch = () => {
      clearTimeout(timeout);
      timeout = window.setTimeout(fail, 12e3);
    };
    worker.onerror = (e) => {
      e.preventDefault();
      fail();
    };
    worker.onmessageerror = fail;
    worker.onmessage = ({ data }) => {
      var _a2, _b2, _c;
      if (stopped) return;
      if ((data == null ? void 0 : data.type) === "progress" && data.ratio >= 0 && data.ratio <= 1) {
        watch();
        progress(data.ratio);
        return;
      }
      if ((data == null ? void 0 : data.type) !== "done" || ((_a2 = data.state) == null ? void 0 : _a2.clock) !== request.now || !data.state.paths || ((_b2 = request.state) == null ? void 0 : _b2.bonds) && !data.state.bonds || !data.state.road || !Number.isInteger(data.state.lv) || ((_c = data.report) == null ? void 0 : _c.offline) !== request.offline || !Number.isFinite(data.report.kills) || !Number.isFinite(data.report.delta)) {
        fail();
        return;
      }
      stop();
      complete(data);
    };
    try {
      watch();
      worker.postMessage(request);
    } catch {
      stop();
      return null;
    }
    return stop;
  }
  const tiers = [
    { name: "省电", quality: 0, fps: 15, dpr: 1, particles: 0.1, eco: true },
    { name: "流畅", quality: 0, fps: 30, dpr: 1, particles: 0.4, eco: false },
    { name: "高清", quality: 1, fps: 60, dpr: 1.5, particles: 0.75, eco: false },
    { name: "极致", quality: 2, fps: 60, dpr: 2, particles: 1, eco: false }
  ];
  const idleDelay = 5 * 60 * 1e3;
  function recommend(device) {
    var _a;
    const cores = device.hardwareConcurrency || 0, memory = device.deviceMemory || 0;
    if (((_a = device.connection) == null ? void 0 : _a.saveData) || memory && memory <= 3 || cores && cores <= 4) return 1;
    if (cores >= 8 && memory >= 8) return 3;
    return 2;
  }
  function createQuality(device, now) {
    const base = recommend(device);
    let lastAction = now(), automatic = base, start = -1, frames = 0, last = -1, slow = 0;
    let seen = -2, lastCap = 0;
    let cached;
    function resetWindow() {
      start = last = -1;
      frames = slow = 0;
    }
    function input() {
      if (now() - lastAction >= idleDelay) resetWindow();
      lastAction = now();
    }
    function reset() {
      automatic = base;
      resetWindow();
    }
    function sample(t, cap, enabled) {
      if (!enabled || automatic <= 1) {
        resetWindow();
        return;
      }
      if (start < 0 || t - last > 650 || lastCap !== cap) {
        resetWindow();
        start = last = t;
        lastCap = cap;
        return;
      }
      last = t;
      frames++;
      if (t - start < 3e3) return;
      const fps = 1e3 * frames / (t - start);
      slow = fps < cap * 0.72 ? slow + 1 : 0;
      start = t;
      frames = 0;
      if (slow >= 2) {
        automatic--;
        resetWindow();
      }
    }
    function current(o) {
      if (seen !== o.preset) {
        seen = o.preset;
        reset();
      }
      const idle = o.autoEco && now() - lastAction >= idleDelay;
      const tier = idle ? 0 : o.preset === -1 ? automatic : o.preset;
      const row = tiers[tier] || tiers[1];
      const fps = Math.min(row.fps, o.fps), shake = o.shake && tier >= 2, recommended = tiers[automatic].name;
      if (!cached || cached.tier !== tier || cached.idle !== idle || cached.fps !== fps || cached.shake !== shake || cached.recommended !== recommended)
        cached = { ...row, tier, idle, recommended, fps, shake };
      return cached;
    }
    return { input, reset, sample, current };
  }
  ensureDialogs(document);
  Object.assign(window, { YunRuntime: { startReplay, createQuality } });
})();
