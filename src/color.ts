// Packs "#rrggbb" or "#rrggbbaa" into one number laid out as RGBA bytes, ready for a Uint32Array view of ImageData.
// Assumes a little-endian machine, which covers every current browser platform.
export function packColor(hexColor: string) {
    const hexDigits = hexColor.replace('#', '');
    const red = parseInt(hexDigits.slice(0, 2), 16);
    const green = parseInt(hexDigits.slice(2, 4), 16);
    const blue = parseInt(hexDigits.slice(4, 6), 16);

    let alpha = 255;
    if (hexDigits.length === 8) {
        alpha = parseInt(hexDigits.slice(6, 8), 16);
    }

    const packed = (alpha << 24) | (blue << 16) | (green << 8) | red;

    return packed >>> 0;
}
