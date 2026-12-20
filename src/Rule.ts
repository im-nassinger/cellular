import type { Grid } from './Grid.ts';

export type Rule = {
    step(grid: Grid): void;
};
