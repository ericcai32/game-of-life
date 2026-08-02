import assert from "node:assert/strict";
import test from "node:test";

import { createSeededPattern } from "../src/patterns/seeded-random";

test("the same seed produces the same pattern", () => {
  const first = createSeededPattern(20, 10, 0.25, 0x12345678);
  const second = createSeededPattern(20, 10, 0.25, 0x12345678);

  assert.deepEqual(first, second);
});

test("density endpoints are exact", () => {
  assert.deepEqual(createSeededPattern(4, 3, 0, 7), []);
  assert.equal(createSeededPattern(4, 3, 1, 7).length, 12);
});

test("rejects a zero PRNG state", () => {
  assert.throws(
    () => createSeededPattern(4, 3, 0.5, 0),
    /seed must normalize to a nonzero 32-bit integer/,
  );
});
