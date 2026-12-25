import assert from "node:assert/strict";
import test from "node:test";

import { NaiveEngine } from "../src/engine/naive";

const view = { x: -1, y: -1, width: 3, height: 3 };

test("loading centers the declared RLE rectangle, clips it and replaces old cells", () => {
  const engine = new NaiveEngine(3, 3);
  engine.setCell(1, -1, true);
  const pattern =
    "# sample\r\nx = 5, y = 3, rule = s23/b3\r\n2bO2$\n# row\n3o!";
  engine.loadPattern(pattern);
  const { cells } = engine.snapshot(view);
  assert.deepEqual([...cells], [0, 1, 0, 0, 0, 0, 1, 1, 0]);
});

test("failed loads leave the original board intact", () => {
  const engine = new NaiveEngine(3, 3);
  engine.setCell(1, 1, true);
  const before = engine.snapshot(view);
  const reject = (rle: string) => {
    assert.throws(() => engine.loadPattern(rle), rle);
    assert.deepEqual(engine.snapshot(view), before);
  };

  reject("x=1,\ny=1\no!");
  reject("x=0,y=2\n!");
  reject("x=2,y=2,rule=B36/S23\no!");
  for (const body of ["3o!", "3b!", "2$!", "0o!", "o?!", "o"]) {
    reject(`x=2,y=2\n${body}`);
  }
});
