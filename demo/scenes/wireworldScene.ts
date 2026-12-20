import { WireworldCell, wireworld } from '../../src/index.ts';
import type { Grid } from '../../src/index.ts';
import type { Scene } from '../Scene.ts';

const LOOP_SIZES = [6, 9, 12, 15];

export const wireworldScene: Scene = {
    name: 'Wireworld',
    hint: 'Loops send electrons down the wires. Draw your own.',
    cellSize: 6,
    wrap: false,
    framesPerStep: 4,
    colors: ['#15121a', '#c8ff4d', '#ff6b9a', '#3a3344'],
    brushes: [
        { name: 'Wire', state: WireworldCell.wire, radius: 0 },
        { name: 'Electron', state: WireworldCell.head, radius: 0 },
        { name: 'Erase', state: WireworldCell.empty, radius: 2 },
    ],
    createRule: () => wireworld(),
    build: buildClocks,
};

// Each square loop holds one electron and fires it into a wire on every lap. Bigger loops fire less often.
function buildClocks(grid: Grid) {
    const rowHeight = Math.floor(grid.height / LOOP_SIZES.length);

    LOOP_SIZES.forEach((loopSize, index) => {
        const size = Math.min(loopSize, rowHeight - 4);
        const top = index * rowHeight + Math.floor((rowHeight - size) / 2);
        const left = 3;

        drawSquare(grid, left, top, size);
        grid.set(left + 2, top, WireworldCell.head);
        grid.set(left + 1, top, WireworldCell.tail);

        const outputY = top + Math.floor(size / 2);
        const wireStart = left + size + 1;
        const wireEnd = grid.width - 3;

        for (let x = wireStart; x < wireEnd; x++) {
            const wave = Math.round(Math.sin((x - wireStart) * 0.25) * 2);
            grid.set(x, outputY + wave, WireworldCell.wire);
        }
    });
}

// Corners are left out: a filled corner lets an electron reach both edges at once and split.
function drawSquare(grid: Grid, left: number, top: number, size: number) {
    for (let offset = 1; offset < size; offset++) {
        grid.set(left + offset, top, WireworldCell.wire);
        grid.set(left + offset, top + size, WireworldCell.wire);
        grid.set(left, top + offset, WireworldCell.wire);
        grid.set(left + size, top + offset, WireworldCell.wire);
    }
}
