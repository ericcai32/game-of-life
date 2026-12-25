import type { Engine } from "../engine/engine";
import { NaiveEngine } from "../engine/naive";
import { GOSPER_GLIDER_GUN } from "../patterns/gosper-glider-gun";
import { Renderer } from "./renderer";
import { bindControls, bindCanvas } from "./interaction";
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
    const isExpanded = () => this.dataset.expanded === "true";
    const engine = createEngine(this.getAttribute("engine"));
    const renderer = new Renderer(canvas, isExpanded());
    engine.loadPattern(GOSPER_GLIDER_GUN);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const autoplay = this.getAttribute("autoplay") !== "false";
    engine.setRunning(autoplay && !reducedMotion.matches);

    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    bindControls(shadow, renderer, engine, options);
    bindCanvas(renderer, engine, options);
    const observer = new ResizeObserver(() => renderer.resize(isExpanded()));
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
