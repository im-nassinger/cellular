import { Grid, GridRenderer } from '../src/index.ts';
import type { Rule } from '../src/index.ts';
import { PointerPaint } from './PointerPaint.ts';
import type { Brush, Scene } from './Scene.ts';
import { SCENES } from './scenes/index.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!;
const hintLine = document.querySelector<HTMLElement>('#hint')!;
const sceneButtons = document.querySelector<HTMLElement>('#scenes')!;
const brushButtons = document.querySelector<HTMLElement>('#tools')!;
const ruleForm = document.querySelector<HTMLFormElement>('#rule-form')!;
const ruleInput = document.querySelector<HTMLInputElement>('#rule-input')!;
const presetButtons = document.querySelector<HTMLElement>('#presets')!;
const statsLine = document.querySelector<HTMLElement>('#stats')!;
const context = canvas.getContext('2d')!;

const pointerPaint = new PointerPaint(canvas);

let currentScene = SCENES[0];
let currentBrush = currentScene.brushes[0];
let ruleNotation = currentScene.rulePresets?.[0] ?? '';
let grid = new Grid(1, 1);
let rule: Rule = currentScene.createRule(ruleNotation);
let renderer = new GridRenderer(grid);
let frameCount = 0;

function resizeCanvas() {
    const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * pixelRatio);
    canvas.height = Math.round(canvas.clientHeight * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

function loadScene(scene: Scene) {
    currentScene = scene;
    currentBrush = scene.brushes[0];
    ruleNotation = scene.rulePresets?.[0] ?? '';

    // The controls change height between scenes, so measure the canvas after they are rendered.
    renderControls();
    resizeCanvas();

    const columns = Math.floor(canvas.clientWidth / scene.cellSize);
    const rows = Math.floor(canvas.clientHeight / scene.cellSize);
    grid = new Grid(columns, rows, { wrap: scene.wrap });
    rule = scene.createRule(ruleNotation);
    renderer = new GridRenderer(grid);
    scene.build(grid);

    pointerPaint.grid = grid;
    pointerPaint.brush = currentBrush;
    pointerPaint.cellSize = scene.cellSize;
    hintLine.textContent = scene.hint;
}

function selectBrush(brush: Brush) {
    currentBrush = brush;
    pointerPaint.brush = brush;
    renderControls();
}

function applyRule(notation: string) {
    try {
        rule = currentScene.createRule(notation);
        ruleNotation = notation;
        ruleInput.classList.remove('invalid');
    } catch {
        ruleInput.classList.add('invalid');
    }
}

function makeButton(label: string, isActive: boolean, onClick: () => void) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.classList.toggle('active', isActive);
    button.addEventListener('click', onClick);

    return button;
}

function renderControls() {
    const sceneElements = SCENES.map(scene => makeButton(scene.name, scene === currentScene, () => loadScene(scene)));
    sceneButtons.replaceChildren(...sceneElements);

    const brushElements = currentScene.brushes.map(brush => makeButton(brush.name, brush === currentBrush, () => selectBrush(brush)));
    const resetButton = makeButton('Reset', false, () => loadScene(currentScene));
    brushButtons.replaceChildren(...brushElements, resetButton);

    const presets = currentScene.rulePresets ?? [];
    ruleForm.hidden = presets.length === 0;
    ruleInput.value = ruleNotation;
    ruleInput.classList.remove('invalid');

    const presetElements = presets.map(preset => makeButton(preset, preset === ruleNotation, () => {
        applyRule(preset);
        renderControls();
    }));
    presetButtons.replaceChildren(...presetElements);
}

function frame() {
    frameCount++;
    pointerPaint.update();
    currentScene.update?.(grid, pointerPaint.isPainting);

    const isStepFrame = frameCount % currentScene.framesPerStep === 0;
    if (isStepFrame) {
        grid.step(rule);
    }

    context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    renderer.draw(context, { scale: currentScene.cellSize, colors: currentScene.colors });
    statsLine.textContent = `${grid.width} x ${grid.height} cells, generation ${grid.generation}`;

    requestAnimationFrame(frame);
}

ruleInput.addEventListener('input', () => applyRule(ruleInput.value));
ruleForm.addEventListener('submit', event => event.preventDefault());

window.addEventListener('resize', () => loadScene(currentScene));

loadScene(currentScene);
requestAnimationFrame(frame);
