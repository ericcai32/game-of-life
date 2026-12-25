export const template = /* html */ `<style>
  :host {
    --background: var(--color-taupe-100, oklch(96% 0.002 17.2));
    --foreground: var(--color-taupe-950, oklch(14.7% 0.004 49.3));
    --accent: var(--color-orange-600, oklch(64.6% 0.222 41.116));

    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
  }

  canvas {
    display: block;
    width: 100%;
    height: 100%;
    opacity: var(--life-canvas-opacity, 1);
    pointer-events: auto;
  }

  :host([interactive="false"]) canvas {
    pointer-events: none;
  }

  [role="toolbar"] {
    color: var(--foreground);
    position: absolute;
    font-size: 0.875rem;
    line-height: 1.75rem;
    letter-spacing: 0.025em;
    top: 50%;
    translate: 0 -50%;
    left: 0.5lh;
    display: grid;
    grid-template-columns: 1lh;
    grid-auto-rows: 1lh;
    pointer-events: auto;
  }

  :host([controls="false"]) [role="toolbar"] {
    display: none;
  }

  ::selection {
    color: var(--background);
    background-color: var(--accent);
  }

  button, a {
    display: grid;
    font: inherit;
    padding: 0;
    place-items: center;
    border: 0;
    outline: none;
    color: inherit;
    background: none;
    text-decoration: none;
    cursor: pointer;
    transition-property: color, background-color, border-color, outline-color,
      text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via,
      --tw-gradient-to;
    transition-timing-function: var(--tw-ease, var(--default-transition-timing-function, cubic-bezier(0.4, 0, 0.2, 1)));
    transition-duration: var(--tw-duration, var(--default-transition-duration, 150ms));
  }

  :is(button, a):is(:hover, :focus-visible),
  #speed-wheel:is(:active, :focus-visible),
  #speed-control:hover > button {
    color: var(--accent);
  }

  :is(button, a) > span {
    font-family: "Material Symbols Outlined";
    line-height: 1;
    letter-spacing: normal;
  }

  #speed-control {
    display: grid;
    position: relative;
  }

  #speed-panel {
    display: none;
    position: absolute;
    z-index: 1;
    top: 0;
    left: 100%;
    width: max-content;
    height: 100%;
    padding: 0 0.5rem;
    align-items: center;
    gap: 0.5rem;
    user-select: none;
  }

  button[aria-expanded="true"] + #speed-panel {
    display: flex;
  }

  #speed-wheel {
    width: 2lh;
    height: 1em;
    outline: none;
    border-radius: 0.25rem;
    background-image: linear-gradient(to right, currentColor 2px, transparent 2px);
    transition: background-position-x 60ms linear;
    mask-image: linear-gradient(to right, transparent, black 25% 75%, transparent);
    cursor: grab;
    touch-action: none;
  }

  #speed-wheel:active {
    cursor: grabbing;
  }

  #speed {
    font-variant-numeric: tabular-nums;
  }
</style>
<canvas aria-hidden="true"></canvas>
<div role="toolbar" aria-label="Simulation controls">
  <button id="play" type="button">
    <span aria-hidden="true"></span>
  </button>
  <button id="reset" type="button" aria-label="Reset" title="Reset">
    <span aria-hidden="true">replay</span>
  </button>
  <div id="speed-control">
    <button
      type="button"
      aria-controls="speed-panel"
      aria-label="Adjust speed"
      title="Adjust speed"
    >
      <span aria-hidden="true">speed</span>
    </button>
    <div id="speed-panel">
      <div
        id="speed-wheel"
        tabindex="0"
        role="spinbutton"
        aria-label="Generations per second"
        aria-valuemin="1"
      ></div>
      <span id="speed" aria-hidden="true"></span>
    </div>
  </div>
  <button id="expand" type="button">
    <span aria-hidden="true"></span>
  </button>
  <a title="Learn more" href="/game-of-life" aria-label="Learn more">
    <span aria-hidden="true">question_mark</span>
  </a>
</div>
`;
