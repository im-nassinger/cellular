import { cellRule } from './cellRule.ts';

export const WireworldCell = {
    empty: 0,
    head: 1,
    tail: 2,
    wire: 3,
} as const;

// A wire turns into an electron head when one or two of its neighbors are heads.
export function wireworld() {
    return cellRule((cell, neighbor) => {
        if (cell === WireworldCell.head) return WireworldCell.tail;
        if (cell === WireworldCell.tail) return WireworldCell.wire;
        if (cell !== WireworldCell.wire) return cell;

        let headNeighbors = 0;

        for (let offsetY = -1; offsetY <= 1; offsetY++) {
            for (let offsetX = -1; offsetX <= 1; offsetX++) {
                const neighborState = neighbor(offsetX, offsetY);
                if (neighborState === WireworldCell.head) headNeighbors++;
            }
        }

        const becomesHead = headNeighbors === 1 || headNeighbors === 2;
        if (becomesHead) return WireworldCell.head;

        return WireworldCell.wire;
    });
}
