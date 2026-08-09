import assert from "node:assert/strict";
import test from "node:test";
import { fitGridToRows } from "../src/ui/canvas-view";

test("fits exactly 72 square-cell rows to the viewport height", () => {
  const grid = fitGridToRows(1280, 720, 72);

  assert.equal(grid.height, 72);
  assert.equal(grid.cellSize, 10);
  assert.equal(grid.width, 128);
});

test("rounds the width up to cover the full viewport", () => {
  const grid = fitGridToRows(393, 852, 72);

  assert.equal(grid.height, 72);
  assert.equal(grid.cellSize, 852 / 72);
  assert.equal(grid.width, 34);
  assert.ok(grid.width * grid.cellSize >= 393);
});

test("rejects invalid target row counts", () => {
  assert.throws(() => fitGridToRows(1280, 720, 0), RangeError);
  assert.throws(() => fitGridToRows(1280, 720, 72.5), RangeError);
});
