import { createWaterGL } from './waterGL';

// Small simulation grids keep the rendering cost independent of display DPR.
export function createSurface(kind: 'fluid' | 'ripple' | 'leaf', width: number, height: number) {
    const cols = 90, rows = Math.max(48, Math.min(160, Math.round(cols * height / width)));
    const size = cols * rows;
    let field = new Float32Array(size), next = new Float32Array(size);
    let warm = new Float32Array(size), nextWarm = new Float32Array(size);
    let inkHue = 0;
    const velocity = new Float32Array(size), horizontal = new Float32Array(size), vertical = new Float32Array(size);
    const layer = document.createElement('canvas');
    layer.width = cols;
    layer.height = rows;
    const ctx = layer.getContext('2d')!;
    const pixels = ctx.createImageData(cols, rows);
    const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
    const water = kind !== 'fluid';
    const waterGL = water ? createWaterGL(width, height, cols, rows) : undefined;
    const slopes = new Uint8Array(size * 4);
    const leaves = kind === 'leaf' ? [
        { x: width * .5, y: height * .46, vx: 0, vy: 0, angle: -.45, size: Math.min(49, width * .125), spin: 0 },
    ] : [
        { x: width * .39, y: height * .45, vx: 0, vy: 0, angle: -.7, size: 22, spin: 0 },
        { x: width * .66, y: height * .59, vx: 0, vy: 0, angle: 1.9, size: 15, spin: 0 },
        { x: width * .47, y: height * .66, vx: 0, vy: 0, angle: 3.1, size: 11, spin: 0 },
    ];

    function drawLeaves(canvas: CanvasRenderingContext2D, step: number) {
        for (const leaf of leaves) {
            const x = clamp(Math.round(leaf.x / width * cols), 1, cols - 2);
            const y = clamp(Math.round(leaf.y / height * rows), 1, rows - 2);
            const i = y * cols + x;
            const slopeX = field[i + 1] - field[i - 1];
            const slopeY = field[i + cols] - field[i - cols];
            leaf.vx = (leaf.vx + (horizontal[i] * .12 - slopeX * .20) * step) * Math.pow(.972, step);
            leaf.vy = (leaf.vy + (vertical[i] * .12 - slopeY * .20) * step) * Math.pow(.972, step);
            leaf.x = clamp(leaf.x + leaf.vx * step, leaf.size, Math.max(leaf.size, width - leaf.size));
            leaf.y = clamp(leaf.y + leaf.vy * step, leaf.size, Math.max(leaf.size, height - leaf.size));
            leaf.spin = (leaf.spin + (slopeX * .001 - slopeY * .002) * step) * Math.pow(.97, step);
            leaf.angle += leaf.spin * step;

            canvas.save();
            canvas.translate(leaf.x, leaf.y);
            canvas.rotate(leaf.angle);
            canvas.fillStyle = '#061c2590';
            canvas.beginPath();
            canvas.ellipse(3, 5, leaf.size, leaf.size * .32, 0, 0, Math.PI * 2);
            canvas.fill();
            const tint = canvas.createLinearGradient(0, -leaf.size / 2, 0, leaf.size / 2);
            tint.addColorStop(0, '#d1c77b');
            tint.addColorStop(.49, '#89994f');
            tint.addColorStop(.51, '#526b3b');
            tint.addColorStop(1, '#b5a958');
            canvas.fillStyle = tint;
            canvas.beginPath();
            canvas.moveTo(-leaf.size, 0);
            canvas.quadraticCurveTo(0, -leaf.size * .75, leaf.size, 0);
            canvas.quadraticCurveTo(0, leaf.size * .68, -leaf.size, 0);
            canvas.fill();
            canvas.strokeStyle = '#eae0a68c';
            canvas.lineWidth = .7;
            canvas.beginPath();
            canvas.moveTo(-leaf.size * .77, 0);
            canvas.quadraticCurveTo(0, -2, leaf.size * .87, 0);
            canvas.stroke();
            canvas.strokeStyle = '#d2ce8885';
            for (let vein = 0; vein < 6; vein++) {
                const x = leaf.size * (-.61 + vein * .22);
                const reach = leaf.size * Math.sin((vein + 1) * Math.PI / 7) * .29;
                canvas.beginPath();
                canvas.moveTo(x, -1);
                canvas.quadraticCurveTo(x + leaf.size * .12, -reach * .52, x + leaf.size * .24, -reach);
                canvas.moveTo(x, -1);
                canvas.quadraticCurveTo(x + leaf.size * .1, reach * .48, x + leaf.size * .21, reach);
                canvas.stroke();
            }
            canvas.restore();
        }
    }
    function inject(x: number, y: number, dx: number, dy: number) {
        const cx = Math.round(x / width * cols), cy = Math.round(y / height * rows);
        if (kind === 'leaf') for (const leaf of leaves) {
            const dx2 = dx * dx + dy * dy;
            const along = clamp(1 + ((leaf.x - x) * dx + (leaf.y - y) * dy) / Math.max(1, dx2), 0, 1);
            const ox = leaf.x - (x - dx * (1 - along)), oy = leaf.y - (y - dy * (1 - along));
            const distance = Math.hypot(ox, oy);
            const influence = Math.max(0, 1 - distance / (leaf.size + 38));
            leaf.vx = clamp(leaf.vx + (dx * .105 + ox / (distance + 2) * .3) * influence, -6, 6);
            leaf.vy = clamp(leaf.vy + (dy * .105 + oy / (distance + 2) * .3) * influence, -6, 6);
            leaf.spin = clamp(leaf.spin + (dx * oy - dy * ox) * .000074 * influence, -.085, .085);
        }
        inkHue += Math.hypot(dx, dy) * .012;
        const warmShare = .5 + Math.sin(inkHue + x / width * 4) * .45;
        for (let j = Math.max(1, cy - 8); j < Math.min(rows - 1, cy + 9); j++) {
            for (let i = Math.max(1, cx - 8); i < Math.min(cols - 1, cx + 9); i++) {
                const a = i - cx, b = j - cy, falloff = Math.exp(-(a * a + b * b) / 18), k = j * cols + i;
                if (water) {
                    const speed = Math.hypot(dx, dy);
                    const direction = (a * dx + b * dy) / (speed + 1);
                    velocity[k] = clamp(velocity[k] + falloff * (.12 + clamp(direction, -4, 4) * Math.min(.13, speed * .008)), -1.8, 1.8);
                    horizontal[k] = clamp(horizontal[k] + falloff * dx * .1, -4, 4);
                    vertical[k] = clamp(vertical[k] + falloff * dy * .1, -4, 4);
                }
                else {
                    field[k] = Math.min(1.4, field[k] + falloff * .42 * (1 - warmShare));
                    warm[k] = Math.min(1.4, warm[k] + falloff * .42 * warmShare);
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
        const inkDecay = Math.pow(.995, step);
        const waveDecay = Math.pow(.991, step), currentDecay = Math.pow(.985, step), velocityDecay = Math.pow(.977, step);
        for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
            const i = y * cols + x;
            const laplacian = field[i - 1] + field[i + 1] + field[i - cols] + field[i + cols] - 4 * field[i];
            if (water) {
                velocity[i] = (velocity[i] + laplacian * .21 * step) * velocityDecay;
                next[i] = (field[i] + velocity[i] * step) * waveDecay;
                horizontal[i] *= currentDecay;
                vertical[i] *= currentDecay;
            } else {
                const u = clamp(x - horizontal[i] * step, 0, cols - 1.01);
                const v = clamp(y - vertical[i] * step, 0, rows - 1.01);
                const a = Math.floor(u), b = Math.floor(v), k = b * cols + a, fx = u - a, fy = v - b;
                const advected = (field[k] * (1 - fx) + field[k + 1] * fx) * (1 - fy) +
                    (field[k + cols] * (1 - fx) + field[k + cols + 1] * fx) * fy;
                const advectedWarm = (warm[k] * (1 - fx) + warm[k + 1] * fx) * (1 - fy) +
                    (warm[k + cols] * (1 - fx) + warm[k + cols + 1] * fx) * fy;
                const heatDiffusion = warm[i - 1] + warm[i + 1] + warm[i - cols] + warm[i + cols] - 4 * warm[i];
                next[i] = Math.max(0, advected + laplacian * .055 * step) * inkDecay;
                nextWarm[i] = Math.max(0, advectedWarm + heatDiffusion * .055 * step) * inkDecay;
                horizontal[i] *= Math.pow(.982, step);
                vertical[i] *= Math.pow(.982, step);
            }
        }
        [field, next] = [next, field];
        if (kind === "fluid") [warm, nextWarm] = [nextWarm, warm];
        if (waterGL) {
            for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
                const i = y * cols + x;
                const sx = field[i + (x + 1 < cols ? 1 : 0)] - field[i - (x > 0 ? 1 : 0)];
                const sy = field[i + (y + 1 < rows ? cols : 0)] - field[i - (y > 0 ? cols : 0)];
                slopes[i * 4] = Math.round(clamp(128 + sx * 58, 0, 255));
                slopes[i * 4 + 1] = Math.round(clamp(128 + sy * 58, 0, 255));
            }
            if (waterGL.draw(canvas, slopes, time)) {
                drawLeaves(canvas, step);
                return;
            }
        }
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
            const i = y * cols + x, k = i * 4;
            const sx = field[i + (x < cols - 1 ? 1 : 0)] - field[i - (x > 0 ? 1 : 0)];
            const sy = field[i + (y < rows - 1 ? cols : 0)] - field[i - (y > 0 ? cols : 0)];
            const light = Math.exp(-((x / cols - .64) ** 2 + (y / rows - .32) ** 2) * 7);
            if (water) {
                const prism = (Math.sin(x * .17 + sy * 2 + y * .19 + time * .35) + 1) ** 4;
                const shine = 41 * light + prism * (1.5 + light) + clamp((sx - sy) * 108, -52, 105);
                pixels.data[k] = 12 + shine * .95;
                pixels.data[k + 1] = 50 + shine * 1.31;
                pixels.data[k + 2] = 53 + shine * 1.17;
            } else {
                const concentration = field[i] + warm[i];
                const ink = Math.pow(Math.min(1, concentration), .61), hue = warm[i] / Math.max(.001, concentration);
                const edge = Math.min(34, Math.hypot(sx, sy) * 115);
                pixels.data[k] = 12 + light * 12 + ink * (76 + hue * 139) + edge;
                pixels.data[k + 1] = 16 + light * 13 + ink * (174 - hue * 81) + edge;
                pixels.data[k + 2] = 29 + light * 19 + ink * (188 - hue * 40) + edge;
            }
            pixels.data[k + 3] = 255;
        }
        ctx.putImageData(pixels, 0, 0);
        canvas.drawImage(layer, 0, 0, width, height);
        if (water) drawLeaves(canvas, step);
    }
    return { inject, render, dispose: () => waterGL?.dispose() };
}
