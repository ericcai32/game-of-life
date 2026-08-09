import type { Cell, LifeSnapshot } from "../engine/engine";

export interface GridSize {
  readonly width: number;
  readonly height: number;
}

export interface FittedGrid extends GridSize {
  readonly cellSize: number;
}

export interface LifeViewPalette {
  readonly background: string;
  readonly grid: string;
  readonly alive: string;
  readonly hover: string;
}

const DEFAULT_PALETTE: LifeViewPalette = {
  background: "oklch(96% 0.002 17.2)",
  grid: "oklch(14.7% 0.004 49.3 / 4.5%)",
  alive: "oklch(14.7% 0.004 49.3)",
  hover: "oklch(64.6% 0.222 41.116)",
};

export function fitGridToRows(
  width: number,
  height: number,
  rows: number,
): FittedGrid {
  if (!Number.isInteger(rows) || rows < 1) {
    throw new RangeError("rows must be a positive integer");
  }

  const safeWidth = Math.max(1, width);
  const safeHeight = Math.max(1, height);
  const cellSize = safeHeight / rows;

  return {
    width: Math.max(1, Math.ceil(safeWidth / cellSize)),
    height: rows,
    cellSize,
  };
}

export class CanvasLifeView {
  private readonly context: CanvasRenderingContext2D;
  private readonly palette: LifeViewPalette;
  private cssWidth = 1;
  private cssHeight = 1;
  private columns = 1;
  private rows = 1;
  private resolvedCellSize = 1;
  private hoveredCell: Cell | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    palette?: LifeViewPalette,
    private readonly fittedRows = 72,
  ) {
    const context = canvas.getContext("2d", { alpha: true });
    if (!context) {
      throw new Error("Canvas 2D rendering is unavailable");
    }
    this.context = context;
    this.palette = palette ?? DEFAULT_PALETTE;
  }

  get cellSize(): number {
    return this.resolvedCellSize;
  }

  resize(): GridSize {
    const bounds = this.canvas.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.cssWidth = Math.max(1, bounds.width);
    this.cssHeight = Math.max(1, bounds.height);
    this.canvas.width = Math.round(this.cssWidth * pixelRatio);
    this.canvas.height = Math.round(this.cssHeight * pixelRatio);
    this.context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const grid = fitGridToRows(
      this.cssWidth,
      this.cssHeight,
      this.fittedRows,
    );
    this.columns = grid.width;
    this.rows = grid.height;
    this.resolvedCellSize = grid.cellSize;

    return {
      width: this.columns,
      height: this.rows,
    };
  }

  render(snapshot: LifeSnapshot): void {
    this.context.clearRect(0, 0, this.cssWidth, this.cssHeight);
    this.context.fillStyle = this.palette.background;
    this.context.fillRect(0, 0, this.cssWidth, this.cssHeight);
    this.drawGrid(snapshot.width, snapshot.height);

    this.context.fillStyle = this.palette.alive;
    const inset = Math.max(1, Math.round(this.cellSize * 0.12));
    const size = this.cellSize - inset * 2;
    for (let y = 0; y < snapshot.height; y += 1) {
      for (let x = 0; x < snapshot.width; x += 1) {
        if (snapshot.cells[y * snapshot.width + x] === 1) {
          this.context.fillRect(
            x * this.cellSize + inset,
            y * this.cellSize + inset,
            size,
            size,
          );
        }
      }
    }

    if (this.hoveredCell) {
      this.context.fillStyle = this.palette.hover;
      this.context.fillRect(
        this.hoveredCell.x * this.cellSize + inset,
        this.hoveredCell.y * this.cellSize + inset,
        size,
        size,
      );
    }
  }

  cellAt(clientX: number, clientY: number): Cell | null {
    const bounds = this.canvas.getBoundingClientRect();
    const x = Math.floor((clientX - bounds.left) / this.cellSize);
    const y = Math.floor((clientY - bounds.top) / this.cellSize);
    if (
      x < 0 ||
      y < 0 ||
      x >= this.columns ||
      y >= this.rows
    ) {
      return null;
    }
    return { x, y };
  }

  setHoveredCell(cell: Cell | null): void {
    this.hoveredCell = cell;
  }

  private drawGrid(columns: number, rows: number): void {
    this.context.beginPath();
    this.context.strokeStyle = this.palette.grid;
    this.context.lineWidth = 1;

    for (let x = 0; x <= columns; x += 1) {
      const coordinate = x * this.cellSize + 0.5;
      this.context.moveTo(coordinate, 0);
      this.context.lineTo(coordinate, this.cssHeight);
    }
    for (let y = 0; y <= rows; y += 1) {
      const coordinate = y * this.cellSize + 0.5;
      this.context.moveTo(0, coordinate);
      this.context.lineTo(this.cssWidth, coordinate);
    }
    this.context.stroke();
  }
}
