import { parseRle } from "../patterns/rle";

export interface Cell {
  readonly x: number;
  readonly y: number;
}

export interface Region {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Snapshot {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly cells: Uint8Array;
}

export const DEFAULT_STEPS_PER_SECOND = 12;

export abstract class Engine {
  private playing = false;
  private rate = DEFAULT_STEPS_PER_SECOND;
  private elapsed = 0;

  abstract step(generations?: number): void;
  abstract reset(): void;
  abstract getCell(x: number, y: number): boolean;
  abstract setCell(x: number, y: number, alive: boolean): void;
  abstract snapshot(region: Region): Snapshot;

  loadPattern(rle: string): void {
    const { cells, width, height } = parseRle(rle);
    const left = -Math.floor(width / 2);
    const top = -Math.floor(height / 2);

    this.reset();
    for (const { x, y } of cells) {
      this.setCell(left + x, top + y, true);
    }
  }

  get running(): boolean {
    return this.playing;
  }

  get stepsPerSecond(): number {
    return this.rate;
  }

  setRunning(running: boolean): void {
    if (running === this.playing) return;
    this.playing = running;
    this.elapsed = 0;
  }

  setStepsPerSecond(rate: number): void {
    if (!Number.isFinite(rate) || rate <= 0) {
      throw new RangeError("stepsPerSecond must be a positive finite number.");
    }
    this.rate = rate;
    this.elapsed = 0;
  }

  update(elapsedMilliseconds: number): number {
    if (!Number.isFinite(elapsedMilliseconds) || elapsedMilliseconds < 0) {
      throw new RangeError("Elapsed time must be finite and non-negative.");
    }
    if (!this.playing) return 0;

    this.elapsed += elapsedMilliseconds;
    const interval = 1000 / this.rate;
    const generations = Math.floor(this.elapsed / interval);
    if (generations > 0) {
      this.elapsed -= generations * interval;
      this.step(generations);
    }
    return generations;
  }
}
