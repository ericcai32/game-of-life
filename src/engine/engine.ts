export interface Cell {
  readonly x: number;
  readonly y: number;
}

export interface EngineDescriptor {
  readonly id: string;
  readonly label: string;
  readonly implementation: string;
  readonly boundary: string;
}

export interface GenerationResult {
  readonly generation: number;
  readonly population: number;
  readonly births: number;
  readonly deaths: number;
}

export interface LifeSnapshot {
  readonly width: number;
  readonly height: number;
  readonly generation: number;
  readonly population: number;
  readonly cells: Uint8Array;
}

export interface LifeEngine {
  readonly descriptor: EngineDescriptor;
  readonly width: number;
  readonly height: number;
  readonly generation: number;
  readonly population: number;

  step(): GenerationResult;
  clear(): void;
  resize(width: number, height: number): void;
  translate(deltaX: number, deltaY: number): void;
  replace(cells: Iterable<Cell>): void;
  getCell(x: number, y: number): boolean;
  setCell(x: number, y: number, alive: boolean): void;
  snapshot(): LifeSnapshot;
}

export type LifeEngineFactory = (width: number, height: number) => LifeEngine;
