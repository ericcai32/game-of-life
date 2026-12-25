import assert from "node:assert/strict";
import test from "node:test";

import { NaiveEngine } from "../src/engine/naive";
import { GOSPER_GLIDER_GUN } from "../src/patterns/gosper-glider-gun";

test("timed steps reproduce the Gosper gun and its first glider at generation 30", () => {
  const view = { x: -20, y: -8, width: 40, height: 16 };
  const engine = new NaiveEngine(view.width, view.height);
  engine.loadPattern(GOSPER_GLIDER_GUN);
  const expected = engine.snapshot(view);
  expected.cells.set([1, 0, 0], 13 * view.width + 25);
  expected.cells.set([0, 1, 1], 14 * view.width + 25);
  expected.cells.set([1, 1, 0], 15 * view.width + 25);

  engine.step(0);
  engine.setStepsPerSecond(10);
  assert.equal(engine.update(100), 0);
  engine.setRunning(true);
  assert.equal(engine.update(2999), 29);
  assert.equal(engine.update(1), 1);
  assert.deepEqual(engine.snapshot(view), expected);
});

test("pause and speed changes discard partial steps, pattern loading preserves them", () => {
  const engine = new NaiveEngine(1, 1);
  engine.setStepsPerSecond(2);
  engine.setRunning(true);
  assert.equal(engine.update(400), 0);
  engine.setRunning(false);
  assert.equal(engine.update(500), 0);
  engine.setRunning(true);
  assert.equal(engine.update(100), 0);

  engine.setStepsPerSecond(4);
  assert.equal(engine.update(200), 0);
  engine.loadPattern("x=1,y=1\no!");
  assert.equal(engine.getCell(0, 0), true);
  assert.equal(engine.running, true);
  assert.equal(engine.stepsPerSecond, 4);
  assert.equal(engine.update(50), 1);
});

test("rejects invalid board dimensions, regions and playback inputs", () => {
  const engine = new NaiveEngine(1, 1);
  assert.throws(() => new NaiveEngine(0, 1), RangeError);
  const region = { x: 0.5, y: 0, width: 1, height: 1 };
  assert.throws(() => engine.snapshot(region), RangeError);
  for (const count of [-1, 1.5, 2 ** 53]) {
    assert.throws(() => engine.step(count), RangeError);
  }
  assert.throws(() => engine.update(-1), RangeError);
  assert.throws(() => engine.update(NaN), RangeError);
  assert.throws(() => engine.setStepsPerSecond(0), RangeError);
  assert.throws(() => engine.setStepsPerSecond(Infinity), RangeError);
});
