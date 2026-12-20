import { SandCell, sand } from '../../src/index.ts';
import type { Grid } from '../../src/index.ts';
import type { Scene } from '../Scene.ts';

const SPOUT_SPEED = 0.03;
const SPOUT_SWING = 0.38;

export const sandScene: Scene = {
    name: 'Sand',
    hint: 'Pour sand and water. Build walls.',
    cellSize: 4,
    wrap: false,
    framesPerStep: 1,
    colors: ['#15121a', '#ffb347', '#9a86ff', '#5a5266'],
    brushes: [
        { name: 'Sand', state: SandCell.sand, radius: 2 },
        { name: 'Water', state: SandCell.water, radius: 2 },
        { name: 'Wall', state: SandCell.wall, radius: 1 },
        { name: 'Erase', state: SandCell.empty, radius: 4 },
    ],
    createRule: () => sand(),
    build: buildLedges,
    update: pourFromSpout,
};

function buildLedges(grid: Grid) {
    const ledgeY = Math.floor(grid.height * 0.55);
    const ledgeLength = Math.floor(grid.width * 0.35);

    for (let offset = 0; offset < ledgeLength; offset++) {
        grid.set(offset, ledgeY - Math.floor(offset / 3), SandCell.wall);
        grid.set(grid.width - 1 - offset, ledgeY + 12 - Math.floor(offset / 3), SandCell.wall);
    }
}

// Pours on its own while nobody is painting, and empties the box once it is half full.
function pourFromSpout(grid: Grid, isPainting: boolean) {
    const filledCells = grid.width * grid.height - grid.count(SandCell.empty);
    const isHalfFull = filledCells > grid.width * grid.height * 0.5;

    if (isHalfFull) {
        grid.clear();
        buildLedges(grid);
    }

    if (isPainting) return;

    const swing = Math.sin(grid.generation * SPOUT_SPEED);
    const spoutX = Math.round(grid.width / 2 + swing * grid.width * SPOUT_SWING);
    const isWaterPhase = Math.floor(grid.generation / 300) % 2 === 1;
    const state = isWaterPhase ? SandCell.water : SandCell.sand;

    grid.paint(spoutX, 1, 1, state);
}
