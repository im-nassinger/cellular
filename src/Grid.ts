import type { Rule } from './Rule.ts';

export type GridOptions = {
    wrap?: boolean;
};

export class Grid {
    readonly width: number;
    readonly height: number;
    readonly wrap: boolean;
    generation = 0;

    private current: Uint8Array;
    private next: Uint8Array;

    constructor(width: number, height: number, options: GridOptions = {}) {
        this.width = width;
        this.height = height;
        this.wrap = options.wrap ?? false;
        this.current = new Uint8Array(width * height);
        this.next = new Uint8Array(width * height);
    }

    // Row by row, one byte per cell. Rules that update in place (like sand) write to it directly.
    get cells() {
        return this.current;
    }

    contains(x: number, y: number) {
        const insideX = x >= 0 && x < this.width;
        const insideY = y >= 0 && y < this.height;

        return insideX && insideY;
    }

    get(x: number, y: number) {
        if (this.wrap) {
            const wrappedX = wrapIndex(x, this.width);
            const wrappedY = wrapIndex(y, this.height);

            return this.current[wrappedY * this.width + wrappedX];
        }

        if (!this.contains(x, y)) return 0;

        return this.current[y * this.width + x];
    }

    set(x: number, y: number, state: number) {
        if (!this.contains(x, y)) return;

        this.current[y * this.width + x] = state;
    }

    paint(centerX: number, centerY: number, radius: number, state: number) {
        const radiusSquared = radius * radius;

        for (let offsetY = -radius; offsetY <= radius; offsetY++) {
            for (let offsetX = -radius; offsetX <= radius; offsetX++) {
                const distanceSquared = offsetX * offsetX + offsetY * offsetY;
                if (distanceSquared > radiusSquared) continue;

                this.set(centerX + offsetX, centerY + offsetY, state);
            }
        }
    }

    // Writes a text pattern with its top-left corner at (left, top). Characters other than '.' and ' '
    // become `state`; dots and spaces leave the cell as it is.
    stamp(pattern: string[], left: number, top: number, state = 1) {
        for (let row = 0; row < pattern.length; row++) {
            for (let column = 0; column < pattern[row].length; column++) {
                const character = pattern[row][column];
                const isBlank = character === '.' || character === ' ';
                if (isBlank) continue;

                const x = this.wrap ? wrapIndex(left + column, this.width) : left + column;
                const y = this.wrap ? wrapIndex(top + row, this.height) : top + row;
                this.set(x, y, state);
            }
        }
    }

    countNeighbors(x: number, y: number, state: number) {
        let count = 0;

        for (let offsetY = -1; offsetY <= 1; offsetY++) {
            for (let offsetX = -1; offsetX <= 1; offsetX++) {
                const isSelf = offsetX === 0 && offsetY === 0;
                if (isSelf) continue;

                const neighborState = this.get(x + offsetX, y + offsetY);
                if (neighborState === state) count++;
            }
        }

        return count;
    }

    count(state: number) {
        let total = 0;

        for (const cellState of this.current) {
            if (cellState === state) total++;
        }

        return total;
    }

    step(rule: Rule) {
        rule.step(this);
        this.generation++;
    }

    // Every cell reads the old generation and writes the new one, so the order of updates does not matter.
    computeNext(nextStateAt: (x: number, y: number) => number) {
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                this.next[y * this.width + x] = nextStateAt(x, y);
            }
        }

        const previous = this.current;
        this.current = this.next;
        this.next = previous;
    }

    randomize(density: number, state = 1, random = Math.random) {
        for (let index = 0; index < this.current.length; index++) {
            const isFilled = random() < density;
            this.current[index] = isFilled ? state : 0;
        }
    }

    clear() {
        this.current.fill(0);
    }
}

function wrapIndex(index: number, size: number) {
    return ((index % size) + size) % size;
}
