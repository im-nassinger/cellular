import type { Grid } from '../Grid.ts';
import type { Rule } from '../Rule.ts';

const ALIVE = 1;
const DEAD = 0;
const NOTATION = /^B([0-8]*)\/S([0-8]*)$/i;

// Reads birth/survival notation such as "B3/S23" (Conway) or "B36/S23" (HighLife).
export function lifeLike(notation: string): Rule {
    const match = NOTATION.exec(notation.trim());
    if (!match) {
        throw new Error(`Invalid Life-like rule "${notation}". Expected something like B3/S23.`);
    }

    const birthCounts = toCountTable(match[1]);
    const survivalCounts = toCountTable(match[2]);

    return {
        step(grid: Grid) {
            grid.computeNext((x, y) => {
                const isAlive = grid.get(x, y) === ALIVE;
                const aliveNeighbors = grid.countNeighbors(x, y, ALIVE);

                let staysAlive = birthCounts[aliveNeighbors];
                if (isAlive) {
                    staysAlive = survivalCounts[aliveNeighbors];
                }

                return staysAlive ? ALIVE : DEAD;
            });
        },
    };
}

function toCountTable(digits: string) {
    const table: boolean[] = new Array(9).fill(false);

    for (const digit of digits) {
        table[Number(digit)] = true;
    }

    return table;
}
