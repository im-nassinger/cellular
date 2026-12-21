import { Element, SHADES } from './rules/elements.ts';
import type { ElementName } from './rules/elements.ts';

// The shades of each element, from a little darker to a little lighter than its base color.
const SHADE_BRIGHTNESS = [0.86, 0.95, 1.04, 1.13];

// Builds the colors list for GridRenderer from one '#rrggbb' or '#rrggbbaa' per element: every state gets its element's
// color at its own shade, which gives piles a grainy look. Missing elements are transparent.
export function elementPalette(baseColors: Partial<Record<ElementName, string>>) {
    const colors: string[] = [];
    const elementNames = Object.keys(Element) as ElementName[];

    for (const name of elementNames) {
        const baseColor = baseColors[name];

        for (let shade = 0; shade < SHADES; shade++) {
            const state = Element[name] * SHADES + shade;

            if (baseColor === undefined) {
                colors[state] = '#00000000';
                continue;
            }

            colors[state] = brighten(baseColor, SHADE_BRIGHTNESS[shade]);
        }
    }

    return colors;
}

function brighten(hex: string, factor: number) {
    const value = Number.parseInt(hex.slice(1, 7), 16);
    const red = scaleChannel((value >> 16) & 255, factor);
    const green = scaleChannel((value >> 8) & 255, factor);
    const blue = scaleChannel(value & 255, factor);
    const alpha = hex.slice(7, 9);

    return `#${red}${green}${blue}${alpha}`;
}

function scaleChannel(channel: number, factor: number) {
    const scaled = Math.min(255, Math.round(channel * factor));

    return scaled.toString(16).padStart(2, '0');
}
