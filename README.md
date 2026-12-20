# @nassinger/cellular

A generic cellular automaton simulator in plain TypeScript with no dependencies. One grid, many rule sets: Conway's Game of Life, any Life-like rule written as `B3/S23`, falling sand and Wireworld.

[Live demo](https://nassinger.com/#lab) | [npm](https://www.npmjs.com/package/@nassinger/cellular)

## Install

```sh
npm install @nassinger/cellular
```

## Quick start

```ts
import { Grid, GridRenderer, lifeLike } from '@nassinger/cellular';

const grid = new Grid(160, 100, { wrap: true });
grid.randomize(0.25);

const rule = lifeLike('B3/S23'); // Conway's Game of Life
const renderer = new GridRenderer(grid);

function frame() {
  grid.step(rule);
  renderer.draw(context, { scale: 4, colors: ['#0f0d13', '#c8ff4d'] });
  requestAnimationFrame(frame);
}
frame();
```

## Rules included

| Rule | What it does |
| --- | --- |
| `lifeLike('B3/S23')` | Any birth/survival rule. Try `B36/S23` (HighLife), `B2/S` (Seeds) or `B3678/S34678` (Day and Night). Throws on bad notation. |
| `sand()` | Falling sand. States in `SandCell`: `empty`, `sand`, `water`, `wall`. Sand piles up and sinks through water, water levels out. |
| `wireworld()` | Electrons move along wires, so you can build logic gates. States in `WireworldCell`: `empty`, `head`, `tail`, `wire`. |

`sand()` takes options:

| Option | Default | What it does |
| --- | --- | --- |
| `materialOf(state)` | 0 empty, 1 powder, 2 liquid, 3 solid | Maps each state to `'empty'`, `'powder'`, `'liquid'` or `'solid'`. Map several states to `'powder'` for sand in many colors. |
| `spread` | `4` | How many cells liquid can flow sideways in one step. |
| `random` | `Math.random` | Pass your own for repeatable runs. |

## Your own rule

`cellRule` turns a function of one cell and its neighbors into a rule. `neighbor(dx, dy)` reads the old generation, so update order does not matter.

```ts
import { cellRule } from '@nassinger/cellular';

// Majority vote: a cell takes the state most of its 3x3 block has.
const majority = cellRule((cell, neighbor) => {
  let alive = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) alive += neighbor(dx, dy);
  }
  return alive >= 5 ? 1 : 0;
});
```

For full control, any object with a `step(grid)` method is a rule.

## API

| Call | What it does |
| --- | --- |
| `new Grid(width, height, { wrap })` | A grid of small integer states, one byte per cell. With `wrap`, edges connect to the opposite side. |
| `grid.get(x, y)`, `grid.set(x, y, state)` | Read and write one cell. Outside the grid, `get` returns 0 and `set` does nothing (unless wrapping). |
| `grid.paint(x, y, radius, state)` | Fills a disc of cells. |
| `grid.step(rule)` | Runs one generation and adds 1 to `grid.generation`. |
| `grid.countNeighbors(x, y, state)` | How many of the 8 neighbors have that state. |
| `grid.count(state)` | How many cells have that state. |
| `grid.randomize(density, state?, random?)`, `grid.clear()` | Fill or empty the grid. |
| `grid.cells` | The raw `Uint8Array`, row by row. |
| `new GridRenderer(grid)` | Draws the grid to a canvas. |
| `renderer.draw(context, { scale, colors })` | `colors[state]` is a `#rrggbb` string, or `#rrggbbaa` for see-through cells. Each cell becomes `scale` pixels. |
| `renderer.pixels`, `renderer.present(context, scale)` | For custom colors (fades, glows): write packed colors into `pixels`, then present. `packColor('#rrggbb')` makes one. |

## How it works

- **Two buffers.** Life-like and cell rules read from one array and write to another, then swap. Every cell sees the same "before" picture.
- **In place for sand.** Falling sand updates the same array from the bottom row up, alternating left-to-right and right-to-left each step so piles do not lean. A moved cell is marked so it does not move twice in one step.
- **Fast drawing.** Each state maps to one color, written straight into a `Uint32Array` view of the pixel data, then drawn scaled up with smoothing off.

## Demo

`npm run demo` starts the `demo/` page: Life with a rule box, a sand box you can paint sand, water and walls into, and a Wireworld circuit.

## License

MIT
