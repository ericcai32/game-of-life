import type { Engine } from "../app/engine";
import { NaiveEngine } from "../app/naive";
import { GOSPER_GLIDER_GUN } from "../patterns/gosper-glider-gun";
import { Renderer } from "./renderer";
import { bindControls } from "./controls";
import { template } from "./template";

function createEngine(name: string | null): Engine {
  if (name === null || name === "naive") return new NaiveEngine(512, 144);
  throw new RangeError(`Unsupported engine "${name}".`);
}

export class GameOfLifeElement extends HTMLElement {
  private disconnect?: () => void;

  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = template;
  }

  connectedCallback(): void {
    const shadow = this.shadowRoot!;
    const canvas = shadow.querySelector("canvas")!;
    const expanded = () => this.dataset.expanded === "true";
    const engine = createEngine(this.getAttribute("engine"));
    const renderer = new Renderer(canvas, expanded());
    engine.loadPattern(GOSPER_GLIDER_GUN);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const autoplay = this.getAttribute("autoplay") !== "false";
    engine.setRunning(autoplay && !reducedMotion.matches);

    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    const resize = () => renderer.resize(expanded());
    bindControls(shadow, engine, options, resize, () => engine.reset());
    bindPointerEvents(renderer, engine, options);
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let previousFrame: number | undefined;
    const renderFrame = (timestamp: number) => {
      const elapsed = timestamp - (previousFrame ?? timestamp);
      previousFrame = timestamp;
      engine.update(elapsed);
      renderer.render(engine.snapshot(renderer.viewport));
      frame = requestAnimationFrame(renderFrame);
    };
    let frame = requestAnimationFrame(renderFrame);

    this.disconnect = () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      listeners.abort();
    };
  }

  disconnectedCallback(): void {
    this.disconnect?.();
    delete this.disconnect;
  }
}

function bindPointerEvents(
  renderer: Renderer,
  engine: Engine,
  options: AddEventListenerOptions,
): void {
  const { canvas } = renderer;
  let drawState: boolean | null = null;

  function draw(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    const cell = renderer.cellAt(event);
    renderer.hoveredCell = cell;
    if (cell && event.type === "pointerdown") {
      canvas.setPointerCapture(event.pointerId);
      drawState = !engine.getCell(cell.x, cell.y);
    }
    if (cell && drawState !== null) engine.setCell(cell.x, cell.y, drawState);
  }

  function finish(event: PointerEvent) {
    if (event.pointerType !== "touch") {
      drawState = null;
      return;
    }
    const cell = renderer.cellAt(event);
    if (!cell) return;
    const { x, y } = cell;
    engine.setCell(x, y, !engine.getCell(x, y));
  }

  function clearHover() {
    drawState = null;
    renderer.hoveredCell = null;
  }

  canvas.addEventListener("pointerenter", draw, options);
  canvas.addEventListener("pointerdown", draw, options);
  canvas.addEventListener("pointermove", draw, options);
  canvas.addEventListener("pointerup", finish, options);
  canvas.addEventListener("pointercancel", clearHover, options);
  canvas.addEventListener("pointerleave", clearHover, options);
  window.addEventListener("blur", clearHover, options);
}
