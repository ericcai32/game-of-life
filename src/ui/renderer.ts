import type { Cell, Region, Snapshot } from "../app/engine";

const ROWS = 72;

export function fitGrid(width: number, height: number) {
  width = Math.max(1, width);
  height = Math.max(1, height);
  const cellSize = height / ROWS;
  return { width, height, columns: Math.ceil(width / cellSize), cellSize };
}

export function getViewport(columns: number, expanded: boolean): Region {
  return {
    x: Math.floor(-columns / (expanded ? 2 : 3)),
    y: -ROWS / 2,
    width: columns,
    height: ROWS,
  };
}

export class Renderer {
  private readonly context;
  private readonly palette;
  private grid;
  viewport: Region;
  hoveredCell: Cell | null = null;

  constructor(
    readonly canvas: HTMLCanvasElement,
    expanded: boolean,
  ) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D rendering is unavailable");
    this.context = context;
    const style = getComputedStyle(canvas);
    this.palette = {
      background: style.getPropertyValue("--life-background-color").trim(),
      alive: style.getPropertyValue("--life-alive-color").trim(),
      hover: style.getPropertyValue("--life-accent-color").trim(),
    };

    this.grid = this.measure();
    this.viewport = getViewport(this.grid.columns, expanded);
  }

  private measure() {
    const bounds = this.canvas.getBoundingClientRect();
    const grid = fitGrid(bounds.width, bounds.height);
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(grid.width * ratio);
    const height = Math.round(grid.height * ratio);
    if (this.canvas.width !== width) this.canvas.width = width;
    if (this.canvas.height !== height) this.canvas.height = height;
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    return grid;
  }

  resize(expanded: boolean): void {
    this.grid = this.measure();
    this.viewport = getViewport(this.grid.columns, expanded);
  }

  render(snapshot: Snapshot): void {
    const { context, palette, hoveredCell } = this;
    const { width, height, cellSize } = this.grid;
    context.clearRect(0, 0, width, height);
    context.fillStyle = palette.background;
    context.fillRect(0, 0, width, height);

    const inset = Math.max(1, Math.round(cellSize * 0.12));
    const size = cellSize - inset * 2;
    const drawCell = (column: number, row: number) => {
      context.fillRect(
        column * cellSize + inset,
        row * cellSize + inset,
        size,
        size,
      );
    };

    context.fillStyle = palette.alive;
    const { cells, width: columns } = snapshot;
    for (let i = 0; i < cells.length; i++) {
      if (cells[i]) drawCell(i % columns, Math.floor(i / columns));
    }

    if (hoveredCell) {
      context.fillStyle = palette.hover;
      drawCell(hoveredCell.x - snapshot.x, hoveredCell.y - snapshot.y);
    }
  }

  cellAt({ clientX, clientY }: PointerEvent): Cell | null {
    const bounds = this.canvas.getBoundingClientRect();
    const { cellSize, columns } = this.grid;
    const column = Math.floor((clientX - bounds.left) / cellSize);
    const row = Math.floor((clientY - bounds.top) / cellSize);
    if (column < 0 || row < 0 || column >= columns || row >= ROWS) return null;
    return { x: this.viewport.x + column, y: this.viewport.y + row };
  }
}
