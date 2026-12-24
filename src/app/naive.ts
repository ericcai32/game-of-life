import { Engine, type Region, type Snapshot } from "./engine";

function assertRegion({ x, y, width, height }: Region): void {
  if (
    ![x, y, width, height, x + width, y + height].every(Number.isSafeInteger) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new RangeError(
      "Region must have integer coordinates and positive dimensions.",
    );
  }
}

export class NaiveEngine extends Engine {
  private current: Uint8Array;
  private next: Uint8Array;

  constructor(
    private readonly width: number,
    private readonly height: number,
  ) {
    super();
    assertRegion({ x: 0, y: 0, width, height });
    this.current = new Uint8Array(width * height);
    this.next = new Uint8Array(width * height);
  }

  step(generations = 1): void {
    if (!Number.isSafeInteger(generations) || generations < 0) {
      throw new RangeError("generations must be a non-negative safe integer.");
    }
    for (let i = 0; i < generations; i++) this.stepOnce();
  }

  private stepOnce(): void {
    const { width, height } = this;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const index = y * width + x;
        const neighbors = this.countNeighbors(x, y);
        const alive =
          neighbors === 3 || (neighbors === 2 && this.current[index] === 1);
        this.next[index] = alive ? 1 : 0;
      }
    }
    [this.current, this.next] = [this.next, this.current];
  }

  private countNeighbors(x: number, y: number): number {
    const maxX = Math.min(this.width - 1, x + 1);
    const maxY = Math.min(this.height - 1, y + 1);
    let count = 0;
    for (let row = Math.max(0, y - 1); row <= maxY; row++) {
      for (let col = Math.max(0, x - 1); col <= maxX; col++) {
        if ((col !== x || row !== y) && this.current[row * this.width + col]) {
          count++;
        }
      }
    }
    return count;
  }

  reset(): void {
    this.current.fill(0);
  }

  private indexOf(x: number, y: number): number {
    if (!Number.isInteger(x) || !Number.isInteger(y)) return -1;
    x += Math.floor(this.width / 2);
    y += Math.floor(this.height / 2);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return -1;
    return y * this.width + x;
  }

  getCell(x: number, y: number): boolean {
    return this.current[this.indexOf(x, y)] === 1;
  }

  setCell(x: number, y: number, alive: boolean): void {
    const index = this.indexOf(x, y);
    if (index >= 0) this.current[index] = alive ? 1 : 0;
  }

  snapshot(region: Region): Snapshot {
    assertRegion(region);
    const { x, y, width, height } = region;
    const cells = new Uint8Array(width * height);
    for (let row = 0; row < height; row++) {
      for (let col = 0; col < width; col++) {
        cells[row * width + col] = Number(this.getCell(x + col, y + row));
      }
    }
    return { x, y, width, height, cells };
  }
}
