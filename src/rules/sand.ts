import type { Grid } from '../Grid.ts';
import type { Rule } from '../Rule.ts';

export type Material = 'empty' | 'powder' | 'liquid' | 'solid';

export type SandOptions = {
    materialOf?: (state: number) => Material;
    random?: () => number;
    spread?: number;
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

export function sand(options: SandOptions = {}): Rule {
    return new SandRule(options);
}

// Updates the grid in place from the bottom row up, so a grain can fall into the space another grain just left.
// Powder falls straight down or diagonally and sinks through liquid. Liquid also flows sideways.
class SandRule implements Rule {
    private readonly materials: Material[] = [];
    private readonly random: () => number;
    private readonly spread: number;
    private grid: Grid | undefined;
    private movedThisStep = new Uint8Array(0);

    constructor(options: SandOptions) {
        const materialOf = options.materialOf ?? defaultMaterialOf;
        this.random = options.random ?? Math.random;
        this.spread = options.spread ?? 4;

        for (let state = 0; state < 256; state++) {
            this.materials.push(materialOf(state));
        }
    }

    step(grid: Grid) {
        this.grid = grid;

        if (this.movedThisStep.length !== grid.cells.length) {
            this.movedThisStep = new Uint8Array(grid.cells.length);
        }
        this.movedThisStep.fill(0);

        // Alternating the scan direction keeps piles from leaning to one side.
        const scanLeftToRight = grid.generation % 2 === 0;

        for (let y = grid.height - 1; y >= 0; y--) {
            for (let column = 0; column < grid.width; column++) {
                let x = grid.width - 1 - column;
                if (scanLeftToRight) {
                    x = column;
                }

                this.moveCell(grid, x, y);
            }
        }
    }

    private moveCell(grid: Grid, x: number, y: number) {
        const index = y * grid.width + x;
        if (this.movedThisStep[index]) return;

        const material = this.materials[grid.cells[index]];
        const canMove = material === 'powder' || material === 'liquid';
        if (!canMove) return;

        const sideDirection = this.random() < 0.5 ? -1 : 1;
        const fallTargets = [x, x + sideDirection, x - sideDirection];
        const fallX = fallTargets.find(targetX => this.canEnter(material, targetX, y + 1));

        if (fallX !== undefined) {
            this.swap(x, y, fallX, y + 1);
            return;
        }

        if (material !== 'liquid') return;

        const flowX = this.farthestFlow(x, y, sideDirection);
        if (flowX !== x) {
            this.swap(x, y, flowX, y);
            return;
        }

        const otherFlowX = this.farthestFlow(x, y, -sideDirection);
        if (otherFlowX !== x) {
            this.swap(x, y, otherFlowX, y);
        }
    }

    private canEnter(material: Material, targetX: number, targetY: number) {
        const grid = this.grid!;
        if (!grid.contains(targetX, targetY)) return false;

        const targetState = grid.cells[targetY * grid.width + targetX];
        const targetMaterial = this.materials[targetState];
        const sinksIntoLiquid = material === 'powder' && targetMaterial === 'liquid';

        return targetMaterial === 'empty' || sinksIntoLiquid;
    }

    // Liquid slides along its row until something blocks it, up to `spread` cells per step.
    private farthestFlow(x: number, y: number, direction: number) {
        let reachedX = x;

        for (let distance = 1; distance <= this.spread; distance++) {
            const nextX = x + direction * distance;
            if (!this.canEnter('liquid', nextX, y)) break;

            reachedX = nextX;
        }

        return reachedX;
    }

    private swap(fromX: number, fromY: number, toX: number, toY: number) {
        const grid = this.grid!;
        const fromIndex = fromY * grid.width + fromX;
        const toIndex = toY * grid.width + toX;

        const displacedState = grid.cells[toIndex];
        grid.cells[toIndex] = grid.cells[fromIndex];
        grid.cells[fromIndex] = displacedState;
        this.movedThisStep[toIndex] = 1;
    }
}
