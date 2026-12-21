// Famous Game of Life patterns, one string per row: 'O' is alive, '.' is dead.
// Stamp them with grid.stamp(pattern, x, y).
export const lifePatterns = {
    // Moves one cell diagonally every 4 generations.
    glider: [
        '.O.',
        '..O',
        'OOO',
    ],
    // The lightweight spaceship: flies sideways, 2 cells every 4 generations.
    spaceship: [
        '.O..O',
        'O....',
        'O...O',
        'OOOO.',
    ],
    // Blinks through three shapes and repeats.
    pulsar: [
        '..OOO...OOO..',
        '.............',
        'O....O.O....O',
        'O....O.O....O',
        'O....O.O....O',
        '..OOO...OOO..',
        '.............',
        '..OOO...OOO..',
        'O....O.O....O',
        'O....O.O....O',
        'O....O.O....O',
        '.............',
        '..OOO...OOO..',
    ],
    // Seven cells that grow for 5206 generations before settling.
    acorn: [
        '.O.....',
        '...O...',
        'OO..OOO',
    ],
    // The Gosper glider gun: fires a new glider every 30 generations.
    gun: [
        '........................O...........',
        '......................O.O...........',
        '............OO......OO............OO',
        '...........O...O....OO............OO',
        'OO........O.....O...OO..............',
        'OO........O...O.OO....O.O...........',
        '..........O.....O.......O...........',
        '...........O...O....................',
        '............OO......................',
    ],
};

export type LifePatternName = keyof typeof lifePatterns;

// Mirrors a pattern left to right and/or top to bottom, which turns gliders and spaceships around.
export function flipPattern(pattern: string[], flipX: boolean, flipY: boolean) {
    let rows = [...pattern];

    if (flipY) rows = rows.reverse();
    if (flipX) rows = rows.map(row => [...row].reverse().join(''));

    return rows;
}
