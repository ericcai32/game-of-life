import assert from "node:assert/strict";
import test from "node:test";

import { NaiveLifeEngine } from "../src/engine/naive-engine";
import { createSeededPattern } from "../src/patterns/seeded-random";

function liveCells(engine: NaiveLifeEngine): number[] {
  return [...engine.snapshot().cells.entries()]
    .filter(([, alive]) => alive === 1)
    .map(([index]) => index);
}

function referenceStep(
  width: number,
  height: number,
  cells: ReadonlySet<number>,
): Set<number> {
  const next = new Set<number>();
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let neighbors = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const neighborX = x + dx;
          const neighborY = y + dy;
          if (
            (dx !== 0 || dy !== 0) &&
            neighborX >= 0 &&
            neighborX < width &&
            neighborY >= 0 &&
            neighborY < height &&
            cells.has(neighborY * width + neighborX)
          ) {
            neighbors += 1;
          }
        }
      }
      const index = y * width + x;
      if (neighbors === 3 || (neighbors === 2 && cells.has(index))) {
        next.add(index);
      }
    }
  }
  return next;
}

test("randomized generations agree with an independent reference", () => {
  const width = 11;
  const height = 9;

  for (const seed of [1, 7, 0x5eed1234, 0xffffffff]) {
    const engine = new NaiveLifeEngine(width, height);
    const initial = createSeededPattern(width, height, 0.32, seed);
    engine.replace(initial);
    let reference = new Set(initial.map(({ x, y }) => y * width + x));

    for (let generation = 1; generation <= 12; generation += 1) {
      engine.step();
      reference = referenceStep(width, height, reference);
      assert.deepEqual(
        liveCells(engine),
        [...reference].sort((a, b) => a - b),
        `seed ${seed}, generation ${generation}`,
      );
    }
  }
});

test("resize centers the overlapping region", () => {
  const engine = new NaiveLifeEngine(3, 3);
  engine.replace([
    { x: 0, y: 0 },
    { x: 1, y: 1 },
    { x: 2, y: 2 },
  ]);

  engine.resize(5, 5);

  assert.deepEqual(liveCells(engine), [6, 12, 18]);
});

test("snapshots are isolated and pad regions beyond finite edges", () => {
  const engine = new NaiveLifeEngine(8, 6);
  engine.replace([
    { x: 1, y: 1 },
    { x: 6, y: 4 },
  ]);

  engine.snapshot().cells.fill(0);
  assert.equal(engine.getCell(1, 1), true);

  const snapshot = engine.snapshot({ x: 4, y: 2, width: 5, height: 4 });
  const { cells, ...region } = snapshot;
  assert.deepEqual(region, { x: 4, y: 2, width: 5, height: 4 });
  assert.equal(cells[2 * snapshot.width + 2], 1);
  assert.equal(cells[2 * snapshot.width + 4], 0);
});
