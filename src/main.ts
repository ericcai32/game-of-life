import { GameOfLifeElement } from "./ui/game-of-life-element";

export {
  Engine,
  DEFAULT_STEPS_PER_SECOND,
  type Cell,
  type Region,
  type Snapshot,
} from "./app/engine";
export { NaiveEngine } from "./app/naive";
export { GameOfLifeElement };

customElements.define("game-of-life", GameOfLifeElement);
