import type {
  Cell,
  LifeEngine,
  LifeEngineFactory,
} from "../engine/engine";
import {
  centerCells,
  parseRle,
} from "../patterns/rle";
import {
  FEATURED_PRESETS,
  type LifePreset,
} from "../patterns/presets";
import {
  CanvasLifeView,
  type LifeViewPalette,
} from "../ui/canvas-view";

export interface SimulatorElements {
  readonly root: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  readonly playButton: HTMLButtonElement;
  readonly playIcon: HTMLElement;
  readonly editingTip: HTMLElement;
  readonly speedButton: HTMLButtonElement;
  readonly speedPanel: HTMLElement;
  readonly speedInput: HTMLInputElement;
  readonly speedValue: HTMLElement;
  readonly clearButton: HTMLButtonElement;
  readonly expandButton: HTMLButtonElement;
  readonly expandIcon: HTMLElement;
  readonly learnMoreLink: HTMLAnchorElement;
  readonly learnMoreName: HTMLElement;
  readonly learnMoreDescription: HTMLElement;
  readonly status: HTMLElement;
}

export interface SimulatorOptions {
  readonly autoplay?: boolean | undefined;
  readonly center?: number | undefined;
  readonly expandedCenter?: number | undefined;
  readonly gridRows?: number | undefined;
  readonly palette?: LifeViewPalette | undefined;
}

const GRID_ROWS = 72;
const DEFAULT_STEPS_PER_SECOND = 8;
const LAST_PRESET_KEY = "portfolio-life:last-preset";
export const DEFAULT_CENTER = 1 / 3;
export const DEFAULT_EXPANDED_CENTER = 1 / 2;

function assertCenter(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 1) {
    throw new RangeError(`${name} must be between 0 and 1.`);
  }
}

function randomIndex(length: number): number {
  if (length <= 0) {
    throw new RangeError("Cannot select from an empty preset list.");
  }
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return (values[0] ?? 0) % length;
}

export class LifeSimulator {
  private readonly view: CanvasLifeView;
  private readonly eventController = new AbortController();
  private readonly resizeObserver: ResizeObserver | null;
  private engine: LifeEngine;
  private running = false;
  private destroyed = false;
  private stepsPerSecond = DEFAULT_STEPS_PER_SECOND;
  private animationFrame = 0;
  private nextStepAt = 0;
  private drawState: boolean | null = null;
  private lastDrawnCell: Cell | null = null;
  private editingTipTimer = 0;
  private hasShownEditingTip = false;
  private center: number;
  private expandedCenter: number;
  private expanded = false;

  constructor(
    private readonly elements: SimulatorElements,
    engineFactory: LifeEngineFactory,
    options: SimulatorOptions = {},
  ) {
    this.view = new CanvasLifeView(
      elements.canvas,
      options.palette,
      options.gridRows ?? GRID_ROWS,
    );
    const size = this.view.resize();
    this.engine = engineFactory(size.width, size.height);
    this.center = options.center ?? DEFAULT_CENTER;
    this.expandedCenter =
      options.expandedCenter ?? DEFAULT_EXPANDED_CENTER;
    assertCenter(this.center, "center");
    assertCenter(this.expandedCenter, "expandedCenter");

    this.bindControls();
    this.resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => this.resize());
    this.resizeObserver?.observe(elements.canvas);
    this.loadPreset(
      this.selectStartupPreset(),
      (options.autoplay ?? true) && !window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches,
    );
    this.animationFrame = requestAnimationFrame(this.animate);
  }

  setCenters(center: number, expandedCenter: number): void {
    assertCenter(center, "center");
    assertCenter(expandedCenter, "expandedCenter");
    if (center === this.center && expandedCenter === this.expandedCenter) {
      return;
    }
    this.center = center;
    this.expandedCenter = expandedCenter;
    this.recenterLiveCells();
  }

  destroy(): void {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;
    cancelAnimationFrame(this.animationFrame);
    this.eventController.abort();
    this.resizeObserver?.disconnect();
    window.clearTimeout(this.editingTipTimer);
  }

  private readonly animate = (timestamp: number): void => {
    if (this.destroyed) {
      return;
    }
    if (this.running && timestamp >= this.nextStepAt) {
      this.engine.step();
      this.resetStepDeadline(timestamp);
    }

    this.view.render(this.engine.snapshot());
    this.animationFrame = requestAnimationFrame(this.animate);
  };

  private bindControls(): void {
    const {
      canvas,
      playButton,
      speedButton,
      clearButton,
      expandButton,
      speedInput,
    } = this.elements;
    const listenerOptions = { signal: this.eventController.signal };

    playButton.addEventListener(
      "click",
      () => this.setRunning(!this.running),
      listenerOptions,
    );
    speedButton.addEventListener(
      "click",
      () => this.setSpeedOpen(this.elements.speedPanel.hidden),
      listenerOptions,
    );
    clearButton.addEventListener("click", () => {
      this.setRunning(false);
      this.engine.clear();
      this.updatePatternDetails(
        "Blank Canvas",
        "A blank canvas.",
      );
      this.announce("Simulation cleared.");
    }, listenerOptions);
    expandButton.addEventListener(
      "click",
      () => this.setExpanded(!this.expanded),
      listenerOptions,
    );
    speedInput.addEventListener("input", () => {
      this.stepsPerSecond = Number(speedInput.value);
      this.elements.speedValue.textContent = `${this.stepsPerSecond}/s`;
      this.resetStepDeadline();
    }, listenerOptions);

    canvas.addEventListener("pointerdown", (event) => {
      const cell = this.view.cellAt(event.clientX, event.clientY);
      if (!cell) {
        return;
      }
      if (this.running) {
        this.showEditingTipOnce();
      }
      canvas.setPointerCapture(event.pointerId);
      this.drawState = !this.engine.getCell(cell.x, cell.y);
      this.lastDrawnCell = cell;
      this.engine.setCell(cell.x, cell.y, this.drawState);
      this.view.setHoveredCell(cell);
    }, listenerOptions);
    canvas.addEventListener("pointermove", (event) => {
      const cell = this.view.cellAt(event.clientX, event.clientY);
      this.view.setHoveredCell(cell);
      if (
        this.drawState === null ||
        !cell ||
        (this.lastDrawnCell?.x === cell.x && this.lastDrawnCell.y === cell.y)
      ) {
        return;
      }
      this.engine.setCell(cell.x, cell.y, this.drawState);
      this.lastDrawnCell = cell;
    }, listenerOptions);
    const finishDrawing = (): void => {
      this.drawState = null;
      this.lastDrawnCell = null;
    };
    canvas.addEventListener("pointerup", finishDrawing, listenerOptions);
    canvas.addEventListener("pointercancel", finishDrawing, listenerOptions);
    canvas.addEventListener("pointerleave", () => {
      finishDrawing();
      this.view.setHoveredCell(null);
    }, listenerOptions);

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", () => this.resize(), listenerOptions);
    }
  }

  private resize(): void {
    const size = this.view.resize();
    if (size.width === this.engine.width && size.height === this.engine.height) {
      return;
    }
    this.engine.resize(size.width, size.height);
    this.recenterLiveCells();
  }

  private loadPreset(preset: LifePreset, autoplay: boolean): void {
    const pattern = parseRle(preset.rle);
    this.setRunning(false);
    this.engine.replace(
      centerCells(
        pattern.cells,
        pattern.width,
        pattern.height,
        this.engine.width,
        this.engine.height,
        this.focusRatio,
      ),
    );
    for (let generation = 0; generation < (preset.warmup ?? 0); generation += 1) {
      this.engine.step();
    }

    this.stepsPerSecond =
      preset.stepsPerSecond ?? DEFAULT_STEPS_PER_SECOND;
    this.updatePatternDetails(preset.name, preset.description);
    this.elements.speedValue.textContent = `${this.stepsPerSecond}/s`;
    this.elements.speedInput.value = String(this.stepsPerSecond);
    this.setRunning(autoplay);
    this.announce(`${preset.name} loaded${autoplay ? " and running" : ""}.`);
  }

  private selectStartupPreset(): LifePreset {
    let previousId: string | null = null;
    try {
      previousId = sessionStorage.getItem(LAST_PRESET_KEY);
    } catch {
      // Storage can be unavailable in privacy-restricted browsing contexts.
    }

    const alternatives = FEATURED_PRESETS.filter(
      ({ id }) => id !== previousId,
    );
    const candidates = alternatives.length > 0
      ? alternatives
      : FEATURED_PRESETS;
    const preset = candidates[randomIndex(candidates.length)];
    if (!preset) {
      throw new Error("At least one Life preset is required.");
    }
    this.rememberPreset(preset.id);
    return preset;
  }

  private rememberPreset(id: string): void {
    try {
      sessionStorage.setItem(LAST_PRESET_KEY, id);
    } catch {
      // Random selection still works without session storage.
    }
  }

  private get focusRatio(): number {
    return this.expanded ? this.expandedCenter : this.center;
  }

  private setExpanded(expanded: boolean): void {
    this.expanded = expanded;
    this.elements.root.dataset.expanded = String(expanded);
    this.elements.expandButton.dataset.active = String(expanded);
    this.elements.expandButton.setAttribute("aria-expanded", String(expanded));
    const label = expanded ? "Exit expanded" : "Expand";
    this.elements.expandButton.setAttribute("aria-label", label);
    this.elements.expandButton.title = label;
    this.elements.expandIcon.textContent = expanded
      ? "fullscreen_exit"
      : "fullscreen";
    this.recenterLiveCells();
    this.elements.root.dispatchEvent(
      new CustomEvent("life:expandchange", {
        detail: { expanded: String(expanded) },
      }),
    );
  }

  private recenterLiveCells(): void {
    const snapshot = this.engine.snapshot();
    let minX = snapshot.width;
    let maxX = -1;
    let minY = snapshot.height;
    let maxY = -1;
    for (let y = 0; y < snapshot.height; y += 1) {
      for (let x = 0; x < snapshot.width; x += 1) {
        if (snapshot.cells[y * snapshot.width + x] === 1) {
          minX = Math.min(minX, x);
          maxX = Math.max(maxX, x);
          minY = Math.min(minY, y);
          maxY = Math.max(maxY, y);
        }
      }
    }
    if (maxX < 0) {
      return;
    }
    const currentCenterX = (minX + maxX) / 2;
    const currentCenterY = (minY + maxY) / 2;
    const targetCenterX = (this.engine.width - 1) * this.focusRatio;
    const targetCenterY = (this.engine.height - 1) / 2;
    this.engine.translate(
      Math.round(targetCenterX - currentCenterX),
      Math.round(targetCenterY - currentCenterY),
    );
  }

  private setRunning(running: boolean): void {
    this.running = running;
    this.resetStepDeadline();
    if (!running) {
      this.hideEditingTip();
    }
    this.updatePlayback();
  }

  private resetStepDeadline(now = performance.now()): void {
    this.nextStepAt = now + 1000 / this.stepsPerSecond;
  }

  private setSpeedOpen(open: boolean): void {
    this.elements.speedButton.dataset.active = String(open);
    this.elements.speedButton.setAttribute("aria-expanded", String(open));
    this.elements.speedPanel.hidden = !open;
  }

  private showEditingTipOnce(): void {
    if (this.hasShownEditingTip) {
      return;
    }
    this.hasShownEditingTip = true;
    this.elements.editingTip.hidden = false;
    this.elements.editingTip.setAttribute("aria-hidden", "false");
    this.announce("It may be helpful to pause before editing.");
    this.editingTipTimer = window.setTimeout(
      () => this.hideEditingTip(),
      4000,
    );
  }

  private hideEditingTip(): void {
    window.clearTimeout(this.editingTipTimer);
    this.elements.editingTip.hidden = true;
    this.elements.editingTip.setAttribute("aria-hidden", "true");
  }

  private updatePatternDetails(name: string, description: string): void {
    this.elements.learnMoreName.textContent = name;
    this.elements.learnMoreDescription.textContent = description;
    this.elements.learnMoreLink.setAttribute(
      "aria-label",
      `Learn more`,
    );
  }

  private updatePlayback(): void {
    const { playButton, playIcon } = this.elements;
    playIcon.textContent = this.running ? "pause" : "play_arrow";
    playButton.dataset.active = String(this.running);
    playButton.setAttribute("aria-pressed", String(this.running));
    const label = this.running ? "Pause" : "Play";
    playButton.setAttribute("aria-label", label);
    playButton.title = label;
  }

  private announce(message: string): void {
    this.elements.status.textContent = message;
  }
}
