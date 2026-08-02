import assert from "node:assert/strict";
import test from "node:test";

import type { Cell } from "../src/engine/engine";
import { NaiveLifeEngine } from "../src/engine/naive-engine";
import { createSeededPattern } from "../src/patterns/seeded-random";

function liveCells(engine: NaiveLifeEngine): string[] {
  const snapshot = engine.snapshot();
  const cells: string[] = [];
  for (let y = 0; y < snapshot.height; y += 1) {
    for (let x = 0; x < snapshot.width; x += 1) {
      if (snapshot.cells[y * snapshot.width + x] === 1) {
        cells.push(`${x},${y}`);
      }
    }
  }
  return cells;
}

test("a block is a still life", () => {
  const engine = new NaiveLifeEngine(6, 6);
  const block: Cell[] = [
    { x: 2, y: 2 },
    { x: 3, y: 2 },
    { x: 2, y: 3 },
    { x: 3, y: 3 },
  ];
  engine.replace(block);

  const result = engine.step();

  assert.deepEqual(liveCells(engine), ["2,2", "3,2", "2,3", "3,3"]);
  assert.deepEqual(result, {
    generation: 1,
    population: 4,
    births: 0,
    deaths: 0,
  });
});

test("a blinker has period two", () => {
  const engine = new NaiveLifeEngine(7, 7);
  engine.replace([
    { x: 2, y: 3 },
    { x: 3, y: 3 },
    { x: 4, y: 3 },
  ]);

  engine.step();
  assert.deepEqual(liveCells(engine), ["3,2", "3,3", "3,4"]);

  engine.step();
  assert.deepEqual(liveCells(engine), ["2,3", "3,3", "4,3"]);
});

test("finite edges do not wrap", () => {
  const engine = new NaiveLifeEngine(5, 5);
  engine.replace([
    { x: 0, y: 0 },
    { x: 0, y: 1 },
    { x: 4, y: 0 },
  ]);

  engine.step();

  assert.deepEqual(liveCells(engine), []);
});

test("resize preserves and centers the overlapping region", () => {
  const engine = new NaiveLifeEngine(3, 3);
  engine.replace([
    { x: 0, y: 0 },
    { x: 1, y: 1 },
    { x: 2, y: 2 },
  ]);

  engine.resize(5, 5);

  assert.deepEqual(liveCells(engine), ["1,1", "2,2", "3,3"]);
  assert.equal(engine.population, 3);
  assert.equal(engine.generation, 0);
});

test("translation preserves generation and clips at finite edges", () => {
  const engine = new NaiveLifeEngine(5, 4);
  engine.replace([
    { x: 0, y: 1 },
    { x: 1, y: 1 },
    { x: 0, y: 2 },
    { x: 1, y: 2 },
  ]);
  engine.step();
  const generation = engine.generation;

  engine.translate(-1, -1);

  assert.deepEqual(liveCells(engine), ["0,0", "0,1"]);
  assert.equal(engine.generation, generation);
});

test("snapshots cannot mutate engine state", () => {
  const engine = new NaiveLifeEngine(3, 3);
  engine.setCell(1, 1, true);

  engine.snapshot().cells.fill(0);

  assert.equal(engine.getCell(1, 1), true);
  assert.equal(engine.population, 1);
});

function referenceStep(
  width: number,
  height: number,
  cells: ReadonlySet<string>,
): Set<string> {
  const next = new Set<string>();
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let neighbors = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (
            (dx !== 0 || dy !== 0) &&
            cells.has(`${x + dx},${y + dy}`)
          ) {
            neighbors += 1;
          }
        }
      }
      const key = `${x},${y}`;
      if (neighbors === 3 || (neighbors === 2 && cells.has(key))) {
        next.add(key);
      }
    }
  }
  return next;
}

test("randomized generations agree with an independent set-based reference", () => {
  const width = 11;
  const height = 9;

  for (const seed of [1, 7, 0x5eed1234, 0xffffffff]) {
    const engine = new NaiveLifeEngine(width, height);
    const initial = createSeededPattern(width, height, 0.32, seed);
    engine.replace(initial);
    let reference = new Set(initial.map(({ x, y }) => `${x},${y}`));

    for (let generation = 0; generation < 12; generation += 1) {
      engine.step();
      reference = referenceStep(width, height, reference);
      assert.deepEqual(
        liveCells(engine),
        [...reference].sort((a, b) => {
          const [ax = 0, ay = 0] = a.split(",").map(Number);
          const [bx = 0, by = 0] = b.split(",").map(Number);
          return ay - by || ax - bx;
        }),
        `seed ${seed}, generation ${generation + 1}`,
      );
    }
  }
});
