export interface LifePreset {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly credit: string;
  readonly year: number | string;
  readonly description: string;
  readonly referenceUrl: string;
  readonly rle: string;
  readonly warmup?: number;
  readonly stepsPerSecond?: number;
}

export const FEATURED_PRESETS: readonly LifePreset[] = [];
