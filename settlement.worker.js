/* Generated from src/settlement.worker.ts by npm run build. */
(function() {
  "use strict";
  const scope = globalThis;
  scope.importScripts("treasures.js?v=v20.147", "paths.js?v=v20.147", "road.js?v=v20.147", "dungeon.js?v=v20.147", "bonds.js?v=v20.147", "wild-combat.js?v=v20.147", "wild.js?v=v20.147", "furnace.js?v=v20.147", "duo-training.js?v=v20.147", "duo-atlas.js?v=v20.147", "duo.js?v=v20.147", "world.js?v=v20.147");
  scope.onmessage = ({ data }) => {
    try {
      const { state, now, offline } = data;
      const turns = scope.Yun.settlement(state, now, Math.random, { now, offline }, 2048);
      let next = turns.next(), last = -1;
      while (!next.done) {
        const pct = Math.floor(next.value * 100);
        if (pct !== last) {
          scope.postMessage({ type: "progress", ratio: next.value });
          last = pct;
        }
        next = turns.next();
      }
      scope.postMessage({ type: "done", state, report: next.value });
    } catch {
      scope.postMessage({ type: "error" });
    }
  };
})();
