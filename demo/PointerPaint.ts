import type { Grid } from '../src/index.ts';
import type { Brush } from './Scene.ts';

// Paints along the whole path between two pointer events, so fast strokes leave no gaps.
export class PointerPaint {
    grid: Grid | undefined;
    brush: Brush | undefined;
    cellSize = 1;

    private readonly canvas: HTMLCanvasElement;
    private isDown = false;
    private lastCellX = 0;
    private lastCellY = 0;

    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas;

        canvas.addEventListener('pointerdown', event => this.start(event));
        canvas.addEventListener('pointermove', event => this.move(event));
        canvas.addEventListener('pointerup', () => this.stop());
        canvas.addEventListener('pointercancel', () => this.stop());
    }

    get isPainting() {
        return this.isDown;
    }

    // Held still, the brush keeps painting, which is how sand keeps pouring from a finger.
    update() {
        if (!this.isDown) return;

        this.paintAt(this.lastCellX, this.lastCellY);
    }

    private start(event: PointerEvent) {
        this.canvas.setPointerCapture(event.pointerId);
        this.isDown = true;

        const [cellX, cellY] = this.cellUnder(event);
        this.lastCellX = cellX;
        this.lastCellY = cellY;
        this.paintAt(cellX, cellY);
    }

    private move(event: PointerEvent) {
        if (!this.isDown) return;

        const [cellX, cellY] = this.cellUnder(event);
        const distanceX = cellX - this.lastCellX;
        const distanceY = cellY - this.lastCellY;
        const steps = Math.max(Math.abs(distanceX), Math.abs(distanceY), 1);

        for (let step = 1; step <= steps; step++) {
            const progress = step / steps;
            const pathX = Math.round(this.lastCellX + distanceX * progress);
            const pathY = Math.round(this.lastCellY + distanceY * progress);
            this.paintAt(pathX, pathY);
        }

        this.lastCellX = cellX;
        this.lastCellY = cellY;
    }

    private stop() {
        this.isDown = false;
    }

    private paintAt(cellX: number, cellY: number) {
        if (!this.grid || !this.brush) return;

        this.grid.paint(cellX, cellY, this.brush.radius, this.brush.state);
    }

    private cellUnder(event: PointerEvent) {
        const canvasBox = this.canvas.getBoundingClientRect();
        const cellX = Math.floor((event.clientX - canvasBox.left) / this.cellSize);
        const cellY = Math.floor((event.clientY - canvasBox.top) / this.cellSize);

        return [cellX, cellY];
    }
}
