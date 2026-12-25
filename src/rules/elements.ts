import type { Grid } from '../Grid.ts';
import type { Rule } from '../Rule.ts';

// Element ids. A cell's state holds the element and a shade: state = element * SHADES + shade,
// so every grain keeps its own slightly different color as it moves around.
export const Element = {
    empty: 0,
    wall: 1,
    sand: 2,
    water: 3,
    stone: 4,
    oil: 5,
    fire: 6,
    smoke: 7,
    steam: 8,
    lava: 9,
    plant: 10,
} as const;

export type ElementName = keyof typeof Element;

export const SHADES = 4;

export function elementOf(state: number) {
    return Math.floor(state / SHADES);
}

export function elementState(element: number, shade: number) {
    return element * SHADES + (shade % SHADES);
}

type Behavior = {
    // drops: straight down into empty space only, so a plant lands and stacks but never sinks through water it grows into.
    moves: 'never' | 'drops' | 'falls' | 'flows' | 'rises';
    // Heavier grains and liquids sink through lighter liquids.
    density: number;
    // Sideways cells a liquid may slide per step.
    spread: number;
    // Chance per step that the cell moves at all; lower is slower and thicker.
    mobility: number;
};

const BEHAVIORS: Behavior[] = [];
BEHAVIORS[Element.empty] = { moves: 'never', density: 0, spread: 0, mobility: 0 };
BEHAVIORS[Element.wall] = { moves: 'never', density: 99, spread: 0, mobility: 0 };
BEHAVIORS[Element.plant] = { moves: 'drops', density: 99, spread: 0, mobility: 1 };
BEHAVIORS[Element.sand] = { moves: 'falls', density: 4, spread: 0, mobility: 1 };
BEHAVIORS[Element.stone] = { moves: 'falls', density: 5, spread: 0, mobility: 1 };
BEHAVIORS[Element.oil] = { moves: 'flows', density: 1, spread: 3, mobility: 1 };
BEHAVIORS[Element.water] = { moves: 'flows', density: 2, spread: 4, mobility: 1 };
BEHAVIORS[Element.lava] = { moves: 'flows', density: 3, spread: 1, mobility: 0.35 };
BEHAVIORS[Element.fire] = { moves: 'rises', density: 0, spread: 1, mobility: 0.45 };
BEHAVIORS[Element.smoke] = { moves: 'rises', density: 0, spread: 1, mobility: 0.7 };
BEHAVIORS[Element.steam] = { moves: 'rises', density: 0, spread: 1, mobility: 0.8 };

// Chance per step that something burns when fire or lava touches it.
const FLAMMABILITY: Partial<Record<number, number>> = { [Element.oil]: 0.6, [Element.plant]: 0.12 };

const FIRE_BURNS_OUT = 0.07;
const FIRE_LEAVES_SMOKE = 0.4;
const SMOKE_FADES = 0.02;
const STEAM_FADES = 0.006;
const STEAM_RAINS = 0.003;
const PLANT_GROWS = 0.04;
const FIRE_BOILS_WATER = 0.5;

const STEP_X = [0, 1, 0, -1];
const STEP_Y = [-1, 0, 1, 0];

export type ElementsOptions = {
    random?: () => number;
};

export function elements(options: ElementsOptions = {}): Rule {
    return new ElementsRule(options.random ?? Math.random);
}

// A falling-sand world with reactions. Updates in place from the bottom row up, like `sand`.
// Each cell first reacts with one random neighbor (fire spreads, lava meets water, plants drink),
// then moves: grains fall, plants drop, liquids fall and flow, gases rise.
class ElementsRule implements Rule {
    private readonly random: () => number;
    private grid: Grid | undefined;
    private touchedThisStep = new Uint8Array(0);

    constructor(random: () => number) {
        this.random = random;
    }

    step(grid: Grid) {
        this.grid = grid;

        if (this.touchedThisStep.length !== grid.cells.length) {
            this.touchedThisStep = new Uint8Array(grid.cells.length);
        }
        this.touchedThisStep.fill(0);

        const scanLeftToRight = grid.generation % 2 === 0;

        for (let y = grid.height - 1; y >= 0; y--) {
            for (let column = 0; column < grid.width; column++) {
                let x = grid.width - 1 - column;
                if (scanLeftToRight) {
                    x = column;
                }

                const index = y * grid.width + x;
                if (this.touchedThisStep[index]) continue;

                const stillHere = this.react(x, y);
                if (stillHere) this.move(x, y);
            }
        }
    }

    private elementAt(x: number, y: number) {
        const grid = this.grid!;
        if (!grid.contains(x, y)) return Element.wall;

        return elementOf(grid.cells[y * grid.width + x]);
    }

    // Writes a new element with a fresh random shade, and keeps it from acting again this step.
    private become(x: number, y: number, element: number) {
        const grid = this.grid!;
        const shade = Math.floor(this.random() * SHADES);
        const index = y * grid.width + x;

        grid.cells[index] = elementState(element, shade);
        this.touchedThisStep[index] = 1;
    }

    // Returns false when the cell turned into something else or disappeared.
    private react(x: number, y: number) {
        const element = this.elementAt(x, y);
        if (element === Element.empty || element === Element.wall) return true;

        const direction = Math.floor(this.random() * 4);
        const neighborX = x + STEP_X[direction];
        const neighborY = y + STEP_Y[direction];
        const neighbor = this.elementAt(neighborX, neighborY);
        const isNeighborInside = this.grid!.contains(neighborX, neighborY);

        if (element === Element.fire) return this.burn(x, y, neighborX, neighborY, neighbor, isNeighborInside);
        if (element === Element.lava) return this.melt(x, y, neighborX, neighborY, neighbor);

        if (element === Element.plant && neighbor === Element.water && this.random() < PLANT_GROWS) {
            this.become(neighborX, neighborY, Element.plant);
            return true;
        }

        if (element === Element.smoke && this.random() < SMOKE_FADES) {
            this.become(x, y, Element.empty);
            return false;
        }

        if (element === Element.steam) {
            const roll = this.random();

            if (roll < STEAM_RAINS) {
                this.become(x, y, Element.water);
                return false;
            }

            if (roll < STEAM_RAINS + STEAM_FADES) {
                this.become(x, y, Element.empty);
                return false;
            }
        }

        return true;
    }

    private burn(x: number, y: number, neighborX: number, neighborY: number, neighbor: number, isNeighborInside: boolean) {
        if (this.random() < FIRE_BURNS_OUT) {
            const leavesSmoke = this.random() < FIRE_LEAVES_SMOKE;
            const remains = leavesSmoke ? Element.smoke : Element.empty;
            this.become(x, y, remains);
            return false;
        }

        if (isNeighborInside && neighbor === Element.water && this.random() < FIRE_BOILS_WATER) {
            this.become(neighborX, neighborY, Element.steam);
            this.become(x, y, Element.empty);
            return false;
        }

        this.ignite(neighborX, neighborY, neighbor);

        // A new shade every step makes flames flicker.
        const flickerShade = Math.floor(this.random() * SHADES);
        const flickeringFire = elementState(Element.fire, flickerShade);
        this.grid!.set(x, y, flickeringFire);

        return true;
    }

    private melt(x: number, y: number, neighborX: number, neighborY: number, neighbor: number) {
        if (neighbor === Element.water) {
            this.become(neighborX, neighborY, Element.steam);
            this.become(x, y, Element.stone);
            return false;
        }

        this.ignite(neighborX, neighborY, neighbor);

        return true;
    }

    private ignite(x: number, y: number, element: number) {
        const flammability = FLAMMABILITY[element] ?? 0;
        if (this.random() < flammability) this.become(x, y, Element.fire);
    }

    private move(x: number, y: number) {
        const element = this.elementAt(x, y);
        const behavior = BEHAVIORS[element];
        if (behavior.moves === 'never') return;
        if (this.random() >= behavior.mobility) return;

        if (behavior.moves === 'drops') {
            const isBelowEmpty = this.grid!.contains(x, y + 1) && this.elementAt(x, y + 1) === Element.empty;
            if (isBelowEmpty) this.swap(x, y, x, y + 1);
            return;
        }

        const side = this.random() < 0.5 ? -1 : 1;

        if (behavior.moves === 'rises') {
            this.tryMoves(x, y, element, [[x, y - 1], [x + side, y - 1], [x - side, y - 1], [x + side, y]]);
            return;
        }

        const fell = this.tryMoves(x, y, element, [[x, y + 1], [x + side, y + 1], [x - side, y + 1]]);
        if (fell || behavior.moves !== 'flows') return;

        const flowX = this.farthestFlow(x, y, side, behavior.spread);
        if (flowX !== x) {
            this.swap(x, y, flowX, y);
            return;
        }

        const otherFlowX = this.farthestFlow(x, y, -side, behavior.spread);
        if (otherFlowX !== x) this.swap(x, y, otherFlowX, y);
    }

    private tryMoves(x: number, y: number, element: number, targets: number[][]) {
        for (const [targetX, targetY] of targets) {
            if (!this.canEnter(element, targetX, targetY)) continue;

            this.swap(x, y, targetX, targetY);
            return true;
        }

        return false;
    }

    // Anything moves into empty space. Grains and liquids also sink into lighter liquids.
    private canEnter(element: number, targetX: number, targetY: number) {
        const grid = this.grid!;
        if (!grid.contains(targetX, targetY)) return false;

        const target = this.elementAt(targetX, targetY);
        if (target === Element.empty) return true;

        const mover = BEHAVIORS[element];
        const targetBehavior = BEHAVIORS[target];
        const isSinking = mover.moves !== 'rises' && targetBehavior.moves === 'flows';

        return isSinking && mover.density > targetBehavior.density;
    }

    private farthestFlow(x: number, y: number, direction: number, spread: number) {
        let reachedX = x;

        for (let distance = 1; distance <= spread; distance++) {
            const nextX = x + direction * distance;
            const isEmpty = this.grid!.contains(nextX, y) && this.elementAt(nextX, y) === Element.empty;
            if (!isEmpty) break;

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
        this.touchedThisStep[toIndex] = 1;
    }
}
