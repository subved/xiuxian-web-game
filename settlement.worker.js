/* Generated from src/settlement.worker.ts by npm run build. */
(function() {
  "use strict";
  const scope = globalThis;
  scope.importScripts("treasures.js?v=v20.173", "temper.js?v=v20.173", "stone-collection.js?v=v20.173", "paths.js?v=v20.173", "road.js?v=v20.173", "dungeon.js?v=v20.173", "bonds.js?v=v20.173", "wild-combat.js?v=v20.173", "wild.js?v=v20.173", "furnace.js?v=v20.173", "duo-training.js?v=v20.173", "duo-atlas.js?v=v20.173", "duo.js?v=v20.173", "duo-stories.js?v=v20.173", "duo-events.js?v=v20.173", "caravan.js?v=v20.173", "world.js?v=v20.173");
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
