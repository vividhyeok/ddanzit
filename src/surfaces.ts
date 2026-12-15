// Small simulation grids keep the rendering cost independent of display DPR.
export function createSurface(kind: 'fluid' | 'ripple', width: number, height: number) {
    const cols = 90, rows = Math.max(48, Math.min(160, Math.round(cols * height / width)));
    const size = cols * rows;
    let field = new Float32Array(size), next = new Float32Array(size);
    const velocity = new Float32Array(size), horizontal = new Float32Array(size), vertical = new Float32Array(size);
    const layer = document.createElement('canvas');
    layer.width = cols;
    layer.height = rows;
    const ctx = layer.getContext('2d')!;
    const pixels = ctx.createImageData(cols, rows);
    const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
    function inject(x: number, y: number, dx: number, dy: number) {
        const cx = Math.round(x / width * cols), cy = Math.round(y / height * rows);
        for (let j = Math.max(1, cy - 8); j < Math.min(rows - 1, cy + 9); j++) {
            for (let i = Math.max(1, cx - 8); i < Math.min(cols - 1, cx + 9); i++) {
                const a = i - cx, b = j - cy, falloff = Math.exp(-(a * a + b * b) / 18), k = j * cols + i;
                if (kind === 'ripple') velocity[k] += falloff * Math.min(1.3, .4 + Math.hypot(dx, dy) * .035);
                else {
                    field[k] = Math.min(1.4, field[k] + falloff * .42);
                    horizontal[k] += falloff * clamp(dx * .09 - b * .1, -3, 3);
                    vertical[k] += falloff * clamp(dy * .09 + a * .1, -3, 3);
                }
            }
        }
    }
    if (kind === 'fluid') {
        inject(width * .43, height * .48, 17, -12);
        inject(width * .59, height * .52, -12, 15);
    }
    function render(canvas: CanvasRenderingContext2D, dt: number, time: number) {
        const step = Math.min(dt, 1);
        for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
            const i = y * cols + x;
            const laplacian = field[i - 1] + field[i + 1] + field[i - cols] + field[i + cols] - 4 * field[i];
            if (kind === 'ripple') {
                velocity[i] = (velocity[i] + laplacian * .21 * step) * Math.pow(.977, step);
                next[i] = (field[i] + velocity[i] * step) * Math.pow(.991, step);
            } else {
                const u = clamp(x - horizontal[i] * step, 0, cols - 1.01);
                const v = clamp(y - vertical[i] * step, 0, rows - 1.01);
                const a = Math.floor(u), b = Math.floor(v), k = b * cols + a, fx = u - a, fy = v - b;
                const advected = (field[k] * (1 - fx) + field[k + 1] * fx) * (1 - fy) +
                    (field[k + cols] * (1 - fx) + field[k + cols + 1] * fx) * fy;
                next[i] = Math.max(0, advected + laplacian * .055 * step) * Math.pow(.995, step);
                horizontal[i] *= Math.pow(.982, step);
                vertical[i] *= Math.pow(.982, step);
            }
        }
        [field, next] = [next, field];
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
            const i = y * cols + x, k = i * 4;
            const sx = field[i + (x < cols - 1 ? 1 : 0)] - field[i - (x > 0 ? 1 : 0)];
            const sy = field[i + (y < rows - 1 ? cols : 0)] - field[i - (y > 0 ? cols : 0)];
            const light = Math.exp(-((x / cols - .64) ** 2 + (y / rows - .32) ** 2) * 7);
            if (kind === 'ripple') {
                const prism = (Math.sin(x * .17 + sy * 2 + y * .19 + time * .35) + 1) ** 4;
                const shine = 41 * light + prism * (1.5 + light) + clamp((sx - sy) * 108, -52, 105);
                pixels.data[k] = 12 + shine * .95;
                pixels.data[k + 1] = 50 + shine * 1.31;
                pixels.data[k + 2] = 53 + shine * 1.17;
            } else {
                const ink = Math.pow(Math.min(1, field[i]), .61), hue = .5 + .5 * Math.sin(x * .09 + y * .07 + sx * 3);
                const edge = Math.min(34, Math.hypot(sx, sy) * 115);
                pixels.data[k] = 12 + light * 12 + ink * (76 + hue * 139) + edge;
                pixels.data[k + 1] = 16 + light * 13 + ink * (174 - hue * 81) + edge;
                pixels.data[k + 2] = 29 + light * 19 + ink * (188 - hue * 40) + edge;
            }
            pixels.data[k + 3] = 255;
        }
        ctx.putImageData(pixels, 0, 0);
        canvas.drawImage(layer, 0, 0, width, height);
    }
    return { inject, render };
}
