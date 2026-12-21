# @nassinger/cellular

A generic cellular automaton simulator in plain TypeScript with no dependencies. One grid, many rule sets: Conway's Game of Life, any Life-like rule written as `B3/S23`, falling sand, a falling-sand world with fire, lava and plants, and Wireworld.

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
| `elements()` | A falling-sand world with reactions: sand, water, oil, stone, fire, smoke, steam, lava, plant and wall. Oil and plants burn, fire boils water into steam, lava turns water into stone, plants grow into water, steam rains back down. A state is `elementState(Element.oil, shade)`: the element plus one of `SHADES` (4) shades, so each grain keeps its own color. `elementOf(state)` reads the element back. |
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
| `grid.stamp(pattern, left, top, state?)` | Writes a text pattern such as `['.O.', '..O', 'OOO']`. Dots and spaces are skipped. Wraps if the grid does. |
| `lifePatterns.glider`, `.spaceship`, `.pulsar`, `.acorn`, `.gun` | Famous Life patterns, ready for `stamp`. `flipPattern(pattern, flipX, flipY)` turns them around. |
| `grid.countNeighbors(x, y, state)` | How many of the 8 neighbors have that state. |
| `grid.count(state)` | How many cells have that state. |
| `grid.randomize(density, state?, random?)`, `grid.clear()` | Fill or empty the grid. |
| `grid.cells` | The raw `Uint8Array`, row by row. |
| `new GridRenderer(grid)` | Draws the grid to a canvas. |
| `renderer.draw(context, { scale, colors })` | `colors[state]` is a `#rrggbb` string, or `#rrggbbaa` for see-through cells. Each cell becomes `scale` pixels. |
| `elementPalette({ sand: '#e8c07a', ... })` | The `colors` list for `elements()`: every element in its shades. Leave an element out to make it transparent. |
| `renderer.pixels`, `renderer.present(context, scale)` | For custom colors (fades, glows): write packed colors into `pixels`, then present. `packColor('#rrggbb')` makes one. |

## How it works

- **Two buffers.** Life-like and cell rules read from one array and write to another, then swap. Every cell sees the same "before" picture.
- **Reactions.** In `elements()`, each cell first looks at one random neighbor and maybe reacts (fire spreads, lava meets water), then moves. Gases rise, grains fall, liquids fall and flow, and heavier things sink through lighter liquids. Fire and smoke have no timer: each step they have a small chance to burn out, which averages to a lifetime.
- **In place for sand.** Falling sand updates the same array from the bottom row up, alternating left-to-right and right-to-left each step so piles do not lean. A moved cell is marked so it does not move twice in one step.
- **Fast drawing.** Each state maps to one color, written straight into a `Uint32Array` view of the pixel data, then drawn scaled up with smoothing off.

## Demo

`npm run demo` starts the `demo/` page: Life with a rule box, a sand box you can paint sand, water and walls into, an Elements box with every material, and a Wireworld circuit.

## License

MIT
