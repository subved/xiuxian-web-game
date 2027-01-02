/* Generated from src/settlement.worker.ts by npm run build. */
(function() {
  "use strict";
  const scope = globalThis;
  scope.importScripts("treasures.js?v=v20.192", "temper.js?v=v20.192", "stone-collection.js?v=v20.192", "paths.js?v=v20.192", "road.js?v=v20.192", "dungeon.js?v=v20.192", "bonds.js?v=v20.192", "wild-combat.js?v=v20.192", "wild.js?v=v20.192", "furnace.js?v=v20.192", "duo-training.js?v=v20.192", "duo-atlas.js?v=v20.192", "duo.js?v=v20.192", "duo-stories.js?v=v20.192", "duo-events.js?v=v20.192", "caravan.js?v=v20.192", "world.js?v=v20.192");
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
