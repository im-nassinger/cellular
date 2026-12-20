# @nassinger/cellular

A generic cellular automaton simulator in plain TypeScript with no dependencies. One grid, many rule sets: Conway's Game of Life, any Life-like rule written as `B3/S23`, falling sand and Wireworld.

[Live demo](https://nassinger.com/#lab) | [npm](https://www.npmjs.com/package/@nassinger/cellular)

> Status: in development. The API below is the plan and may change before 1.0.

## Install

```sh
npm install @nassinger/cellular
```

## Quick start

```ts
import { Grid, lifeLike, render } from '@nassinger/cellular';

const grid = new Grid(160, 100);
grid.randomize(0.25);

const rule = lifeLike('B3/S23'); // Conway's Game of Life

function frame() {
  grid.step(rule);
  render(grid, ctx, { scale: 4, colors: ['#0f0d13', '#c8ff4d'] });
  requestAnimationFrame(frame);
}
frame();
```

## Rules included

| Rule | What it does |
| --- | --- |
| `lifeLike('B3/S23')` | Any birth/survival rule. Try `B36/S23` (HighLife) or `B2/S` (Seeds). |
| `sand()` | Falling sand with sand, water and wall cells. Sand piles up, water spreads sideways. |
| `wireworld()` | Electrons move along wires, so you can build logic gates. |

You can also write your own rule: a function that receives a cell and its neighbors and returns the next state.

```ts
const myRule = (cell: number, neighbors: (dx: number, dy: number) => number) => {
  // return the new state
};
```

## API

| Call | What it does |
| --- | --- |
| `new Grid(width, height)` | A grid of small integer states, stored in a `Uint8Array`. |
| `grid.get(x, y)`, `grid.set(x, y, state)` | Read and paint cells. |
| `grid.step(rule)` | Runs one generation. |
| `grid.randomize(density)`, `grid.clear()` | Fill or empty the grid. |
| `render(grid, ctx, { scale, colors })` | Draws the grid to a canvas through one `ImageData`. |

## How it works

- **Two buffers.** Life-like rules read from one array and write to another, then swap. Every cell sees the same "before" picture.
- **In place for sand.** Falling sand updates the same array from the bottom row up, with a random left or right order per row, so grains do not all slide the same way.
- **Fast drawing.** Each state maps to one color, written straight into a `Uint32Array` view of the pixel data, then drawn scaled up with smoothing off.

## Demos

The `demo/` folder has Life with a rule input box, a sand box you can paint into, and a Wireworld circuit.

## License

MIT
