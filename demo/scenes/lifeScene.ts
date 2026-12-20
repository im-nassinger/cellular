import { lifeLike } from '../../src/index.ts';
import type { Scene } from '../Scene.ts';

export const lifeScene: Scene = {
    name: 'Life',
    hint: 'Draw cells. Type any B/S rule.',
    cellSize: 5,
    wrap: true,
    framesPerStep: 3,
    colors: ['#15121a', '#c8ff4d'],
    brushes: [
        { name: 'Draw', state: 1, radius: 1 },
        { name: 'Erase', state: 0, radius: 3 },
    ],
    rulePresets: ['B3/S23', 'B36/S23', 'B2/S', 'B3678/S34678'],
    createRule: notation => lifeLike(notation),
    build: grid => grid.randomize(0.22),
};
