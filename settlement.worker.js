/* Generated from src/settlement.worker.ts by npm run build. */
(function() {
  "use strict";
  const scope = globalThis;
  scope.importScripts("treasures.js?v=v20.169", "temper.js?v=v20.169", "paths.js?v=v20.169", "road.js?v=v20.169", "dungeon.js?v=v20.169", "bonds.js?v=v20.169", "wild-combat.js?v=v20.169", "wild.js?v=v20.169", "furnace.js?v=v20.169", "duo-training.js?v=v20.169", "duo-atlas.js?v=v20.169", "duo.js?v=v20.169", "duo-stories.js?v=v20.169", "duo-events.js?v=v20.169", "caravan.js?v=v20.169", "world.js?v=v20.169");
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
