import type { Grid } from '../Grid.ts';
import type { Rule } from '../Rule.ts';

export type Material = 'empty' | 'powder' | 'liquid' | 'solid';

export type SandOptions = {
    materialOf?: (state: number) => Material;
    random?: () => number;
};

export const SandCell = {
    empty: 0,
    sand: 1,
    water: 2,
    wall: 3,
} as const;

const DEFAULT_MATERIALS: Material[] = ['empty', 'powder', 'liquid', 'solid'];

function defaultMaterialOf(state: number) {
    return DEFAULT_MATERIALS[state] ?? 'solid';
}

// Updates the grid in place from the bottom row up, so a grain can fall into the space another grain just left.
// Powder falls straight down or slides diagonally and sinks through liquid. Liquid also spreads sideways.
export function sand(options: SandOptions = {}): Rule {
    const materialOf = options.materialOf ?? defaultMaterialOf;
    const random = options.random ?? Math.random;
    const materials = buildMaterialTable(materialOf);
    let movedThisStep = new Uint8Array(0);

    return {
        step(grid: Grid) {
            const cells = grid.cells;
            const { width, height } = grid;

            if (movedThisStep.length !== cells.length) {
                movedThisStep = new Uint8Array(cells.length);
            }
            movedThisStep.fill(0);

            const scanLeftToRight = grid.generation % 2 === 0;

            for (let y = height - 1; y >= 0; y--) {
                for (let column = 0; column < width; column++) {
                    let x = width - 1 - column;
                    if (scanLeftToRight) {
                        x = column;
                    }

                    const index = y * width + x;
                    if (movedThisStep[index]) continue;

                    const material = materials[cells[index]];
                    if (material !== 'powder' && material !== 'liquid') continue;

                    const sideDirection = random() < 0.5 ? -1 : 1;
                    const targets = movesFor(material, x, y, sideDirection);

                    for (const [targetX, targetY] of targets) {
                        if (!grid.contains(targetX, targetY)) continue;

                        const targetIndex = targetY * width + targetX;
                        const targetMaterial = materials[cells[targetIndex]];
                        const canEnter = targetMaterial === 'empty' || (material === 'powder' && targetMaterial === 'liquid');
                        if (!canEnter) continue;

                        const displaced = cells[targetIndex];
                        cells[targetIndex] = cells[index];
                        cells[index] = displaced;
                        movedThisStep[targetIndex] = 1;
                        break;
                    }
                }
            }
        },
    };
}

function movesFor(material: Material, x: number, y: number, sideDirection: number) {
    const below: [number, number] = [x, y + 1];
    const diagonal: [number, number] = [x + sideDirection, y + 1];
    const otherDiagonal: [number, number] = [x - sideDirection, y + 1];

    if (material === 'powder') return [below, diagonal, otherDiagonal];

    const side: [number, number] = [x + sideDirection, y];
    const otherSide: [number, number] = [x - sideDirection, y];

    return [below, diagonal, otherDiagonal, side, otherSide];
}

function buildMaterialTable(materialOf: (state: number) => Material) {
    const table: Material[] = [];

    for (let state = 0; state < 256; state++) {
        table.push(materialOf(state));
    }

    return table;
}
