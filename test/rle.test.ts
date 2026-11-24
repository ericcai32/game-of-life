import assert from "node:assert/strict";
import test from "node:test";

import { parseRle } from "../src/patterns/rle";

test("parses RLE cell coordinates", () => {
  const pattern = parseRle(`x = 5, y = 4, rule = B3/S23
2bo$2$3o!`);

  assert.deepEqual(pattern.cells, [
    { x: 2, y: 0 },
    { x: 0, y: 3 },
    { x: 1, y: 3 },
    { x: 2, y: 3 },
  ]);
});

test("rejects unsupported or out-of-bounds RLE", () => {
  assert.throws(
    () => parseRle("x = 2, y = 2, rule = B36/S23\n2o$2o!"),
    /Unsupported rule/,
  );
  assert.throws(
    () => parseRle("x = 2, y = 2, rule = B3/S23\n3o!"),
    /declared bounds/,
  );
});
