import { packColor } from './color.ts';
import type { Grid } from './Grid.ts';

export type DrawOptions = {
    scale: number;
    colors: string[];
};

// One offscreen canvas the size of the grid, one pixel per cell, drawn scaled up with smoothing off.
export class GridRenderer {
    readonly pixels: Uint32Array;

    private readonly grid: Grid;
    private readonly canvas: HTMLCanvasElement;
    private readonly context: CanvasRenderingContext2D;
    private readonly image: ImageData;
    private packedColors: number[] = [];
    private lastColors: string[] = [];

    constructor(grid: Grid) {
        this.grid = grid;
        this.canvas = document.createElement('canvas');
        this.canvas.width = grid.width;
        this.canvas.height = grid.height;
        this.context = this.canvas.getContext('2d')!;
        this.image = this.context.createImageData(grid.width, grid.height);
        this.pixels = new Uint32Array(this.image.data.buffer);
    }

    draw(target: CanvasRenderingContext2D, options: DrawOptions) {
        const packedColors = this.packed(options.colors);
        const cells = this.grid.cells;

        for (let index = 0; index < cells.length; index++) {
            this.pixels[index] = packedColors[cells[index]] ?? 0;
        }

        this.present(target, options.scale);
    }

    // For custom coloring: write into `pixels` yourself, then call this.
    present(target: CanvasRenderingContext2D, scale: number) {
        this.context.putImageData(this.image, 0, 0);
        target.imageSmoothingEnabled = false;
        target.drawImage(this.canvas, 0, 0, this.grid.width * scale, this.grid.height * scale);
    }

    private packed(colors: string[]) {
        if (colors === this.lastColors) return this.packedColors;

        this.lastColors = colors;
        this.packedColors = colors.map(packColor);

        return this.packedColors;
    }
}
