import assert from "node:assert/strict";
import test from "node:test";

import { LifeSimulator } from "../src/app/simulator";
import type { LifeEngine } from "../src/engine/engine";
import { NaiveLifeEngine } from "../src/engine/naive-engine";

const R_PENTOMINO_RLE = `x = 3, y = 3, rule = B3/S23
b2o$2o$bo!`;

test("loads a pattern around an explicit world coordinate", () => {
  const simulator = new LifeSimulator(new NaiveLifeEngine(20, 20));
  assert.equal(simulator.stepsPerSecond, 8);

  simulator.loadPattern(R_PENTOMINO_RLE, { x: 10, y: 10 });

  assert.equal(simulator.getCell(9, 8), true);
  assert.equal(simulator.getCell(10, 8), true);
  assert.equal(simulator.getCell(8, 9), true);
  assert.equal(simulator.getCell(9, 9), true);
  assert.equal(simulator.getCell(9, 10), true);
});

test("delegates direct and timed advancement to its engine", () => {
  const engine = {
    stepCount: 0,
    step() {
      this.stepCount += 1;
    },
    clear() {},
    replace() {},
    getCell() {
      return false;
    },
    setCell() {},
    snapshot() {
      return { x: 0, y: 0, width: 1, height: 1, cells: new Uint8Array(1) };
    },
  } satisfies LifeEngine & { stepCount: number };
  const simulator = new LifeSimulator(engine);
  simulator.setStepsPerSecond(4);

  simulator.advance(2);
  assert.equal(engine.stepCount, 2);
  assert.equal(simulator.update(1_000), 0);
  simulator.setRunning(true);
  assert.equal(simulator.update(249), 0);
  assert.equal(simulator.update(1), 1);
  assert.equal(simulator.update(500), 2);
  assert.equal(engine.stepCount, 5);
  assert.equal(simulator.running, true);
  assert.equal(simulator.stepsPerSecond, 4);
});

test("validates headless simulation inputs", () => {
  const simulator = new LifeSimulator(new NaiveLifeEngine(5, 5));

  assert.throws(() => simulator.advance(-1), RangeError);
  assert.throws(() => simulator.update(-1), RangeError);
  assert.throws(() => simulator.setStepsPerSecond(0), RangeError);
  assert.throws(
    () => simulator.loadPattern(R_PENTOMINO_RLE, { x: Number.NaN, y: 0 }),
    RangeError,
  );
});
