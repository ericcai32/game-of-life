import type { Engine } from "../app/engine";

function labelButton(button: HTMLElement, title: string, icon: string) {
  button.title = title;
  button.ariaLabel = title;
  button.firstElementChild!.textContent = icon;
}

export function bindControls(
  shadow: ShadowRoot,
  engine: Engine,
  options: AddEventListenerOptions,
  onExpand: () => void,
  onReset: () => void,
): void {
  const byId = (id: string) => shadow.getElementById(id)!;
  const play = byId("play");
  const expand = byId("expand");
  const speedControl = byId("speed-control");
  const speedButton = speedControl.querySelector("button")!;
  const wheel = byId("speed-wheel");
  const label = byId("speed");

  function showPlayback() {
    const { running } = engine;
    play.ariaPressed = String(running);
    if (running) labelButton(play, "Pause", "pause");
    else labelButton(play, "Play", "play_arrow");
  }

  function togglePlayback() {
    engine.setRunning(!engine.running);
    showPlayback();
  }

  const isExpanded = () => shadow.host.getAttribute("data-expanded") === "true";
  function showExpansion(expanded: boolean) {
    expand.ariaExpanded = String(expanded);
    if (expanded) labelButton(expand, "Exit expanded", "fullscreen_exit");
    else labelButton(expand, "Expand", "fullscreen");
  }

  function toggleExpansion() {
    const expanded = !isExpanded();
    shadow.host.setAttribute("data-expanded", String(expanded));
    showExpansion(expanded);
    onExpand();
  }

  showPlayback();
  showExpansion(isExpanded());
  play.addEventListener("click", togglePlayback, options);
  byId("reset").addEventListener("click", onReset, options);
  expand.addEventListener("click", toggleExpansion, options);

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
    if (shadow.activeElement === wheel) speedButton.focus();
    speedButton.ariaExpanded = "false";
  }

  speedButton.ariaExpanded = "false";
  document.addEventListener("click", handlePanelClick, options);
  document.addEventListener("keydown", closeOnEscape, options);

  const tick = 8;
  let startX = 0;
  let startSpeed = 0;

  function setSpeed(rate: number) {
    const speed = Math.max(1, rate);
    if (speed !== engine.stepsPerSecond) engine.setStepsPerSecond(speed);
    if (wheel.ariaValueNow === String(speed)) return;
    wheel.style.backgroundPositionX = `${speed * tick}px`;
    wheel.ariaValueNow = String(speed);
    label.textContent = `${speed} gen/s`;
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
    wheel.setPointerCapture(event.pointerId);
    startX = event.clientX;
    startSpeed = engine.stepsPerSecond;
  }

  function drag(event: PointerEvent) {
    if (!wheel.hasPointerCapture(event.pointerId)) return;
    setSpeed(startSpeed + Math.trunc((event.clientX - startX) / tick));
  }

  wheel.style.backgroundSize = `${tick}px 100%`;
  setSpeed(engine.stepsPerSecond);
  wheel.addEventListener("keydown", stepSpeed, options);
  wheel.addEventListener("pointerdown", startDrag, options);
  wheel.addEventListener("pointermove", drag, options);
}
