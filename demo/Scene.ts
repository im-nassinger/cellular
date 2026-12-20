import type { Grid, Rule } from '../src/index.ts';

export type Brush = {
    name: string;
    state: number;
    radius: number;
};

export type Scene = {
    name: string;
    hint: string;
    cellSize: number;
    wrap: boolean;
    framesPerStep: number;
    colors: string[];
    brushes: Brush[];
    rulePresets?: string[];
    createRule(notation: string): Rule;
    build(grid: Grid): void;
    update?(grid: Grid, isPainting: boolean): void;
};
