import type {
  Cell,
  EngineDescriptor,
  GenerationResult,
  LifeEngine,
  LifeSnapshot,
} from "./engine";

function assertDimension(value: number, name: string): number {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive integer`);
  }
  return value;
}

export class NaiveLifeEngine implements LifeEngine {
  readonly descriptor: EngineDescriptor = {
    id: "naive-typescript",
    label: "Naive",
    implementation: "TypeScript · O(width × height)",
    boundary: "Finite grid · outside cells are dead",
  };

  private current: Uint8Array;
  private next: Uint8Array;
  private liveCount = 0;
  private gridWidth: number;
  private gridHeight: number;
  private generationCount = 0;

  constructor(width: number, height: number) {
    this.gridWidth = assertDimension(width, "width");
    this.gridHeight = assertDimension(height, "height");
    this.current = new Uint8Array(this.width * this.height);
    this.next = new Uint8Array(this.current.length);
  }

  get width(): number {
    return this.gridWidth;
  }

  get height(): number {
    return this.gridHeight;
  }

  get generation(): number {
    return this.generationCount;
  }

  get population(): number {
    return this.liveCount;
  }

  step(): GenerationResult {
    let births = 0;
    let deaths = 0;
    let nextPopulation = 0;

    for (let y = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1) {
        const index = this.indexOf(x, y);
        const wasAlive = this.current[index] === 1;
        const neighbors = this.countNeighbors(x, y);
        const isAlive =
          neighbors === 3 || (wasAlive && neighbors === 2);

        this.next[index] = isAlive ? 1 : 0;
        if (isAlive) {
          nextPopulation += 1;
        }
        if (!wasAlive && isAlive) {
          births += 1;
        } else if (wasAlive && !isAlive) {
          deaths += 1;
        }
      }
    }

    [this.current, this.next] = [this.next, this.current];
    this.next.fill(0);
    this.liveCount = nextPopulation;
    this.generationCount += 1;

    return {
      generation: this.generation,
      population: this.liveCount,
      births,
      deaths,
    };
  }

  clear(): void {
    this.current.fill(0);
    this.next.fill(0);
    this.liveCount = 0;
    this.generationCount = 0;
  }

  resize(width: number, height: number): void {
    const nextWidth = assertDimension(width, "width");
    const nextHeight = assertDimension(height, "height");
    if (nextWidth === this.width && nextHeight === this.height) {
      return;
    }

    const resized = new Uint8Array(nextWidth * nextHeight);
    const xOffset = Math.floor((nextWidth - this.width) / 2);
    const yOffset = Math.floor((nextHeight - this.height) / 2);
    let population = 0;

    for (let y = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1) {
        if (this.current[this.indexOf(x, y)] !== 1) {
          continue;
        }
        const nextX = x + xOffset;
        const nextY = y + yOffset;
        if (this.isInside(nextX, nextY, nextWidth, nextHeight)) {
          resized[nextY * nextWidth + nextX] = 1;
          population += 1;
        }
      }
    }

    this.gridWidth = nextWidth;
    this.gridHeight = nextHeight;
    this.current = resized;
    this.next = new Uint8Array(resized.length);
    this.liveCount = population;
  }

  translate(deltaX: number, deltaY: number): void {
    if (!Number.isSafeInteger(deltaX) || !Number.isSafeInteger(deltaY)) {
      throw new RangeError("translation must use integer cell offsets");
    }
    if (deltaX === 0 && deltaY === 0) {
      return;
    }

    const translated = new Uint8Array(this.current.length);
    let population = 0;
    for (let y = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1) {
        if (this.current[this.indexOf(x, y)] !== 1) {
          continue;
        }
        const nextX = x + deltaX;
        const nextY = y + deltaY;
        if (this.isInside(nextX, nextY)) {
          translated[nextY * this.width + nextX] = 1;
          population += 1;
        }
      }
    }

    this.current = translated;
    this.next = new Uint8Array(translated.length);
    this.liveCount = population;
  }

  replace(cells: Iterable<Cell>): void {
    this.clear();
    for (const cell of cells) {
      this.setCell(cell.x, cell.y, true);
    }
  }

  getCell(x: number, y: number): boolean {
    return this.isInside(x, y) && this.current[this.indexOf(x, y)] === 1;
  }

  setCell(x: number, y: number, alive: boolean): void {
    if (!this.isInside(x, y)) {
      return;
    }

    const index = this.indexOf(x, y);
    const previous = this.current[index] === 1;
    if (previous === alive) {
      return;
    }

    this.current[index] = alive ? 1 : 0;
    this.liveCount += alive ? 1 : -1;
  }

  snapshot(): LifeSnapshot {
    return {
      width: this.width,
      height: this.height,
      generation: this.generation,
      population: this.liveCount,
      cells: this.current.slice(),
    };
  }

  private countNeighbors(x: number, y: number): number {
    let count = 0;
    const minX = Math.max(0, x - 1);
    const maxX = Math.min(this.width - 1, x + 1);
    const minY = Math.max(0, y - 1);
    const maxY = Math.min(this.height - 1, y + 1);

    for (let neighborY = minY; neighborY <= maxY; neighborY += 1) {
      for (let neighborX = minX; neighborX <= maxX; neighborX += 1) {
        if (
          (neighborX !== x || neighborY !== y) &&
          this.current[this.indexOf(neighborX, neighborY)] === 1
        ) {
          count += 1;
        }
      }
    }
    return count;
  }

  private isInside(
    x: number,
    y: number,
    width = this.width,
    height = this.height,
  ): boolean {
    return (
      Number.isInteger(x) &&
      Number.isInteger(y) &&
      x >= 0 &&
      x < width &&
      y >= 0 &&
      y < height
    );
  }

  private indexOf(x: number, y: number): number {
    return y * this.width + x;
  }
}
