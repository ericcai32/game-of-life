import assert from "node:assert/strict";
import test from "node:test";

import { fitGridToRows, positionViewport } from "../src/ui/canvas-view";

test("fits square cells to the requested row count", () => {
  assert.deepEqual(fitGridToRows(1280, 720, 72), {
    width: 128,
    height: 72,
    cellSize: 10,
  });
  assert.deepEqual(fitGridToRows(393, 852, 72), {
    width: 34,
    height: 72,
    cellSize: 852 / 72,
  });
  assert.throws(() => fitGridToRows(1280, 720, 0), RangeError);
  assert.throws(() => fitGridToRows(1280, 720, 72.5), RangeError);
});

test("positions a fixed-size viewport around its focus", () => {
  const size = { width: 120, height: 72 };
  const focus = { x: 60, y: 36 };

  assert.deepEqual(positionViewport(size, focus, 1 / 3), {
    x: 20,
    y: 0,
    ...size,
  });
  assert.deepEqual(positionViewport(size, focus, 1 / 2), {
    x: 0,
    y: 0,
    ...size,
  });
  assert.throws(
    () => positionViewport({ width: 0, height: 72 }, focus),
    RangeError,
  );
  assert.throws(() => positionViewport(size, focus, 2), RangeError);
});
