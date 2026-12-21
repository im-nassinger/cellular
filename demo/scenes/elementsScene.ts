import { Element, elementPalette, elementState, elements } from '../../src/index.ts';
import type { ElementName, Grid } from '../../src/index.ts';
import type { Brush, Scene } from '../Scene.ts';

const SPOUT_SPEED = 0.025;
const SPOUT_SWING = 0.4;
const FRAMES_PER_SPOUT_MATERIAL = 200;
const SPOUT_ORDER: ElementName[] = ['sand', 'water', 'oil', 'lava', 'fire'];

const BRUSH_NAMES: ElementName[] = ['sand', 'water', 'oil', 'fire', 'lava', 'plant', 'stone', 'wall', 'empty'];

function toBrush(name: ElementName): Brush {
    const isEraser = name === 'empty';
    const label = isEraser ? 'Erase' : name[0].toUpperCase() + name.slice(1);
    const radius = isEraser ? 4 : 2;

    return { name: label, state: elementState(Element[name], 1), radius };
}

export const elementsScene: Scene = {
    name: 'Elements',
    hint: 'Oil burns, fire leaves smoke, lava turns water to stone and steam, plants grow into water.',
    cellSize: 4,
    wrap: false,
    framesPerStep: 1,
    colors: elementPalette({
        empty: '#15121a',
        wall: '#3a3346',
        sand: '#e8c07a',
        water: '#3f8cff',
        stone: '#8a8595',
        oil: '#5b3a1e',
        fire: '#ff8a2a',
        smoke: '#4a4352',
        steam: '#a9b4c8',
        lava: '#ff4d1f',
        plant: '#5fd35a',
    }),
    brushes: BRUSH_NAMES.map(toBrush),
    createRule: () => elements(),
    build: buildGarden,
    update: pourFromSpout,
};

function buildGarden(grid: Grid) {
    const ledgeY = Math.floor(grid.height * 0.6);
    const ledgeEnd = Math.floor(grid.width * 0.4);
    const wall = elementState(Element.wall, 1);
    const plant = elementState(Element.plant, 2);

    for (let x = 0; x < ledgeEnd; x++) {
        grid.set(x, ledgeY, wall);
        grid.set(x, ledgeY - 1, plant);
    }
}

// Pours a new material every few seconds while nobody is painting, and starts over once the box is mostly full.
function pourFromSpout(grid: Grid, isPainting: boolean) {
    const filledCells = grid.width * grid.height - grid.count(0);
    const isMostlyFull = filledCells > grid.width * grid.height * 0.6;

    if (isMostlyFull) {
        grid.clear();
        buildGarden(grid);
    }

    if (isPainting) return;

    const swing = Math.sin(grid.generation * SPOUT_SPEED);
    const spoutX = Math.round(grid.width / 2 + swing * grid.width * SPOUT_SWING);
    const turn = Math.floor(grid.generation / FRAMES_PER_SPOUT_MATERIAL) % SPOUT_ORDER.length;
    const material = Element[SPOUT_ORDER[turn]];
    const shade = grid.generation % 4;
    const state = elementState(material, shade);

    grid.paint(spoutX, 1, 1, state);
}
