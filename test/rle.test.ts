import assert from "node:assert/strict";
import test from "node:test";

import {
  centerCells,
  parseRle,
} from "../src/patterns/rle";
import { FEATURED_PRESETS } from "../src/patterns/presets";

test("parses standard RLE runs and blank rows", () => {
  const pattern = parseRle(`x = 5, y = 4, rule = B3/S23
2bo$2$3o!`);

  assert.deepEqual(pattern.cells, [
    { x: 2, y: 0 },
    { x: 0, y: 3 },
    { x: 1, y: 3 },
    { x: 2, y: 3 },
  ]);
});

test("rejects unsupported rules and out-of-bounds data", () => {
  assert.throws(
    () => parseRle("x = 2, y = 2, rule = B36/S23\n2o$2o!"),
    /Unsupported rule/,
  );
  assert.throws(
    () => parseRle("x = 2, y = 2, rule = B3/S23\n3o!"),
    /declared bounds/,
  );
});

test("centers cells in the target viewport", () => {
  assert.deepEqual(
    centerCells([{ x: 0, y: 0 }], 3, 3, 9, 7),
    [{ x: 3, y: 2 }],
  );
  assert.deepEqual(
    centerCells([{ x: 0, y: 0 }], 3, 3, 12, 7, 1 / 3),
    [{ x: 2, y: 2 }],
  );
});

test("every featured preset is valid, non-empty B3/S23 RLE", () => {
  assert.equal(FEATURED_PRESETS.length, 10);
  for (const preset of FEATURED_PRESETS) {
    const pattern = parseRle(preset.rle);
    assert.ok(pattern.cells.length > 0, preset.name);
  }
});
