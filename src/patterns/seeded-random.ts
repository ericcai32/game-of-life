import type { Cell } from "../engine/engine";

function xorshift32(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x1_0000_0000;
  };
}

export function createSeededPattern(
  width: number,
  height: number,
  density: number,
  seed: number,
): Cell[] {
  if (density < 0 || density > 1) {
    throw new RangeError("density must be between 0 and 1");
  }
  if ((seed >>> 0) === 0) {
    throw new RangeError("seed must normalize to a nonzero 32-bit integer");
  }

  const random = xorshift32(seed);
  const cells: Cell[] = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (random() < density) {
        cells.push({ x, y });
      }
    }
  }
  return cells;
}
