import type { Engine } from "../engine/engine";
import type { Renderer } from "./renderer";

function labelButton(button: HTMLElement, title: string, icon: string) {
  button.title = title;
  button.ariaLabel = title;
  button.firstElementChild!.textContent = icon;
}

export function bindControls(
  shadow: ShadowRoot,
  renderer: Renderer,
  engine: Engine,
  options: AddEventListenerOptions,
): void {
  const byId = (id: string) => shadow.getElementById(id)!;
  const playButton = byId("play");
  const expandButton = byId("expand");
  const speedControl = byId("speed-control");
  const speedButton = speedControl.querySelector("button")!;
  const speedWheel = byId("speed-wheel");
  const speedLabel = byId("speed");

  function showPlayback() {
    const { running } = engine;
    playButton.ariaPressed = String(running);
    if (running) labelButton(playButton, "Pause", "pause");
    else labelButton(playButton, "Play", "play_arrow");
  }

  function togglePlayback() {
    engine.setRunning(!engine.running);
    showPlayback();
  }

  const isExpanded = () => shadow.host.getAttribute("data-expanded") === "true";
  function showExpansion(expanded: boolean) {
    expandButton.ariaExpanded = String(expanded);
    if (expanded) labelButton(expandButton, "Exit expanded", "fullscreen_exit");
    else labelButton(expandButton, "Expand", "fullscreen");
  }

  function toggleExpansion() {
    const expanded = !isExpanded();
    shadow.host.setAttribute("data-expanded", String(expanded));
    showExpansion(expanded);
    renderer.resize(expanded);
  }

  showPlayback();
  showExpansion(isExpanded());
  playButton.addEventListener("click", togglePlayback, options);
  byId("reset").addEventListener("click", () => engine.reset(), options);
  expandButton.addEventListener("click", toggleExpansion, options);

  function handlePanelClick(event: MouseEvent) {
    const path = event.composedPath();
    if (path.includes(speedButton)) {
      speedButton.ariaExpanded = String(speedButton.ariaExpanded !== "true");
    } else if (!path.includes(speedControl)) {
      speedButton.ariaExpanded = "false";
    }
  }

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key !== "Escape") return;
    if (shadow.activeElement === speedWheel) speedButton.focus();
    speedButton.ariaExpanded = "false";
  }

  speedButton.ariaExpanded = "false";
  document.addEventListener("click", handlePanelClick, options);
  document.addEventListener("keydown", closeOnEscape, options);

  const tick = 8;
  let lastTickX = 0;
  let edgeDirection = 0;
  let edgeTimer: number | undefined;

  function setSpeed(rate: number) {
    const speed = Math.max(1, rate);
    if (speed !== engine.stepsPerSecond) engine.setStepsPerSecond(speed);
    if (speedWheel.ariaValueNow === String(speed)) return;
    speedWheel.style.backgroundPositionX = `${speed * tick}px`;
    speedWheel.ariaValueNow = String(speed);
    speedLabel.textContent = `${speed} gen/s`;
  }

  function stepSpeed(event: KeyboardEvent) {
    const { key } = event;
    const increase = key === "ArrowUp" || key === "ArrowRight";
    const decrease = key === "ArrowDown" || key === "ArrowLeft";
    if (!increase && !decrease) return;
    event.preventDefault();
    setSpeed(engine.stepsPerSecond + (increase ? 1 : -1));
  }

  function startDrag(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return;
    speedWheel.setPointerCapture(event.pointerId);
    lastTickX = event.clientX;
  }

  function setEdgeScroll(direction: number) {
    if (direction === edgeDirection) return;
    edgeDirection = direction;
    window.clearInterval(edgeTimer);
    if (direction) {
      edgeTimer = window.setInterval(() => {
        setSpeed(engine.stepsPerSecond + direction);
      }, 1000 / 12);
    }
  }

  function drag(event: PointerEvent) {
    if (!speedWheel.hasPointerCapture(event.pointerId)) return;
    const x = event.clientX;
    const steps = Math.trunc((x - lastTickX) / tick);
    lastTickX += steps * tick;
    setSpeed(engine.stepsPerSecond + steps);
    if (engine.stepsPerSecond === 1 && x < lastTickX) lastTickX = x;
    setEdgeScroll(x <= tick ? -1 : x >= window.innerWidth - tick ? 1 : 0);
  }

  speedWheel.style.backgroundSize = `${tick}px 100%`;
  setSpeed(engine.stepsPerSecond);
  speedWheel.addEventListener("keydown", stepSpeed, options);
  speedWheel.addEventListener("pointerdown", startDrag, options);
  speedWheel.addEventListener("pointermove", drag, options);
  speedWheel.addEventListener(
    "lostpointercapture",
    () => setEdgeScroll(0),
    options,
  );
  options.signal?.addEventListener("abort", () => setEdgeScroll(0));
}

export function bindCanvas(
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
