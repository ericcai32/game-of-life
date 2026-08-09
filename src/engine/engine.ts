export interface Cell {
  readonly x: number;
  readonly y: number;
}

export interface LifeRegion {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface LifeSnapshot extends LifeRegion {
  readonly cells: Uint8Array;
}

export interface LifeEngine {
  step(): void;
  clear(): void;
  replace(cells: Iterable<Cell>): void;
  getCell(x: number, y: number): boolean;
  setCell(x: number, y: number, alive: boolean): void;
  snapshot(region?: LifeRegion): LifeSnapshot;
}
