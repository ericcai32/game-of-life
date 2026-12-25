import assert from "node:assert/strict";
import test from "node:test";

import { NaiveEngine } from "../src/engine/naive";

test("all 512 possible 3×3 boards obey Conway's rules at every cell", () => {
  const cells = Array.from({ length: 9 }, (_, i) => ({
    x: (i % 3) - 1,
    y: Math.floor(i / 3) - 1,
  }));

  for (let mask = 0; mask < 2 ** cells.length; mask++) {
    const engine = new NaiveEngine(3, 3);
    const live = cells.filter((_, i) => mask & (1 << i));
    for (const { x, y } of live) engine.setCell(x, y, true);
    engine.step();

    for (const cell of cells) {
      const { x, y } = cell;
      const neighbors = live.filter(
        (p) => Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) === 1,
      ).length;
      const counts = live.includes(cell) ? [2, 3] : [3];
      assert.equal(
        engine.getCell(x, y),
        counts.includes(neighbors),
        `board ${mask} at (${x}, ${y})`,
      );
    }
  }
});

test("edits stay in bounds and snapshots keep their own padded crop", () => {
  const engine = new NaiveEngine(2, 3);
  engine.setCell(0, -1, true);
  engine.setCell(0, 0, true);
  engine.setCell(-1, 1, true);
  // Each invalid coordinate would otherwise index a live cell.
  engine.setCell(1, 0, false);
  engine.setCell(-2, 1, false);
  engine.setCell(-1, 0.5, false);

  const view = { x: -2, y: 0, width: 4, height: 3 };
  const snapshot = engine.snapshot(view);
  engine.setCell(0, 0, false);
  const column = engine.snapshot({ x: 0, y: -2, width: 1, height: 3 });
  assert.deepEqual([...column.cells], [0, 1, 0]);
  assert.deepEqual(snapshot, {
    ...view,
    cells: Uint8Array.of(0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0),
  });
});
