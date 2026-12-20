import type { Grid } from '../Grid.ts';
import type { Rule } from '../Rule.ts';

export type NeighborReader = (offsetX: number, offsetY: number) => number;
export type CellFunction = (cell: number, neighbor: NeighborReader) => number;

// Turns a function of one cell and its neighbors into a rule for the whole grid.
export function cellRule(nextState: CellFunction): Rule {
    return {
        step(grid: Grid) {
            let cellX = 0;
            let cellY = 0;
            const neighbor: NeighborReader = (offsetX, offsetY) => grid.get(cellX + offsetX, cellY + offsetY);

            grid.computeNext((x, y) => {
                cellX = x;
                cellY = y;
                const cell = grid.get(x, y);

                return nextState(cell, neighbor);
            });
        },
    };
}
