import assert from "node:assert/strict";
import test from "node:test";

import { fitGrid, getViewport } from "../src/ui/renderer";

test("a partial column is visible with the origin one-third across or centered", () => {
  const { columns } = fitGrid(1201, 720);
  assert.deepEqual(getViewport(columns, false), {
    x: -41,
    y: -36,
    width: 121,
    height: 72,
  });
  assert.equal(getViewport(columns, true).x, -61);
  const empty = fitGrid(0, 0);
  assert.ok(Number.isSafeInteger(empty.columns) && empty.columns > 0);
});
