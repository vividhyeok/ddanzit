import type { Point } from './engine';

const cap = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export function createMaterialToy(kind: 'oil' | 'dyes', width: number, height: number) {
    return kind === 'oil' ? createOil(width, height) : createDyes(width, height);
}

function createOil(width: number, height: number) {
    const waterline = height * .54;
    const glassWidth = Math.min(width * .73, height * .51);
    const left = (width - glassWidth) / 2, right = width - left;
    const bottom = height * .78;
    const drops: (Point & { vx: number; vy: number; r: number; wet: boolean })[] = [];
    const impulses: { x: number; age: number; power: number }[] = [];
    let held: Point | undefined, delay = 0, motion = 0;
    function release() { held = undefined; }
    function pour(point: Point) {
        if (drops.length >= 55) {
            const airborne = drops.findIndex(drop => drop.y < waterline - 40);
            drops.splice(Math.max(0, airborne), 1);
        }
        const r = 4 + Math.random() * 5;
        drops.push({ x: cap(point.x + (Math.random() - .5) * 12, left + r, right - r),
            y: Math.min(point.y, waterline - 38), vx: (Math.random() - .5) * .5, vy: .5, r, wet: false });
    }
    function touch(point: Point, first: boolean) {
        held = point;
        if (first) { pour(point); delay = 4; }
    }
    function draw(ctx: CanvasRenderingContext2D, dt: number) {
        motion += dt;
        if (held && (delay -= dt) <= 0) { pour(held); delay = 4; }
        for (const drop of drops) {
            if (!drop.wet && drop.y + drop.r >= waterline) {
                drop.wet = true;
                impulses.push({ x: drop.x, age: 0, power: Math.min(16, drop.vy * 1.5) });
                if (impulses.length > 22) impulses.shift();
                drop.vy *= .45;
            }
            if (drop.wet) {
                const depth = drop.y - (waterline + drop.r * .38);
                drop.vy = (drop.vy - depth * .047 * dt) * Math.pow(.88, dt);
                drop.vx = (drop.vx + Math.sin(motion * .018 + drop.x * .026) * .012 * dt) * Math.pow(.985, dt);
            } else drop.vy = Math.min(15, drop.vy + .42 * dt);
            drop.x += drop.vx * dt;
            drop.y += drop.vy * dt;
            if (drop.x - drop.r < left || drop.x + drop.r > right) {
                drop.x = cap(drop.x, left + drop.r, right - drop.r);
                drop.vx *= -.6;
            }
            if (drop.y > bottom - drop.r) { drop.y = bottom - drop.r; drop.vy *= -.34; }
        }
        for (let i = drops.length - 1; i >= 0; i--) {
            const a = drops[i];
            if (!a.wet) continue;
            for (let j = 0; j < i; j++) {
                const b = drops[j];
                if (!b.wet || Math.hypot(a.x - b.x, (a.y - b.y) * 1.7) > (a.r + b.r) * .88) continue;
                const mass = a.r ** 2 / (a.r ** 2 + b.r ** 2);
                b.x += (a.x - b.x) * mass;
                b.vx += (a.vx - b.vx) * mass;
                b.vy += (a.vy - b.vy) * mass;
                b.r = Math.min(glassWidth / 10, Math.hypot(a.r, b.r));
                drops.splice(i, 1);
                break;
            }
        }
        while (impulses.length && impulses[0].age > 84) impulses.shift();
        for (const wave of impulses) wave.age += dt;
        const gradient = ctx.createRadialGradient(width * .45, height * .48, 0, width * .45, height * .48, height * .62);
        gradient.addColorStop(0, '#304457'); gradient.addColorStop(1, '#171e32');
        ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
        const water = ctx.createLinearGradient(0, waterline, 0, bottom);
        water.addColorStop(0, '#aee1d191'); water.addColorStop(1, '#3c7487a0');
        ctx.beginPath(); ctx.moveTo(left, bottom); ctx.lineTo(left, waterline);
        for (let x = left; x <= right + 1; x += 3) {
            const y = impulses.reduce((sum, wave) => {
                const distance = Math.abs(x - wave.x);
                const offset = distance - wave.age * 2.15;
                return sum + Math.cos(offset * .20) * Math.exp(-offset * offset / 440) * Math.exp(-wave.age / 19) * wave.power;
            }, 0);
            ctx.lineTo(x, waterline + y);
        }
        ctx.lineTo(right, bottom); ctx.closePath();
        ctx.fillStyle = water; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = '#d3fff089'; ctx.stroke();
        for (const { x, y, r, vy, wet } of drops) {
            const flatten = wet && Math.abs(y - waterline) < r * 1.4 ? .58 : 1 + Math.abs(vy) * .028;
            const shine = ctx.createRadialGradient(x - r * .23, y - r * .3, 1, x, y, r * 1.2);
            shine.addColorStop(0, '#fff1b8'); shine.addColorStop(.42, '#e7ad5dbf'); shine.addColorStop(1, '#c678367d');
            ctx.beginPath(); ctx.ellipse(x, y, r * (flatten < 1 ? 1.18 : 1), r * flatten, 0, 0, Math.PI * 2);
            ctx.fillStyle = shine; ctx.fill(); ctx.strokeStyle = '#ffd78bc9'; ctx.lineWidth = .85; ctx.stroke();
        }
        const rim = height * .36;
        const shine = ctx.createLinearGradient(left, 0, right, 0);
        shine.addColorStop(0, '#d1f5f6a0');
        shine.addColorStop(.11, '#c6e8f625');
        shine.addColorStop(.48, '#c6e8f608');
        shine.addColorStop(.9, '#c6e8f636');
        shine.addColorStop(1, '#d1f5f6a0');
        ctx.fillStyle = shine;
        ctx.fillRect(left, rim, glassWidth, bottom - rim);
        ctx.beginPath();
        ctx.moveTo(left, rim); ctx.lineTo(left, bottom - 8);
        ctx.quadraticCurveTo(left, bottom + 6, left + 14, bottom + 6);
        ctx.lineTo(right - 14, bottom + 6);
        ctx.quadraticCurveTo(right, bottom + 6, right, bottom - 8);
        ctx.lineTo(right, rim);
        ctx.strokeStyle = '#d0edec86'; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath();
        ctx.ellipse((left + right) / 2, rim, glassWidth / 2, 8, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#e0f5fa77';
        ctx.stroke();
    }
    return { touch, release, draw };
}

function createDyes(width: number, height: number) {
    const cols = 56, rows = Math.min(104, Math.max(32, Math.round(cols * height / width)));
    const count = cols * rows;
    let pigment = new Float32Array(count * 3), next = new Float32Array(count * 3);
    const u = new Float32Array(count), v = new Float32Array(count);
    const canvas = document.createElement('canvas');
    canvas.width = cols; canvas.height = rows;
    const ink = canvas.getContext('2d')!, image = ink.createImageData(cols, rows);
    let last: Point | undefined, color = 0;
    const weights = [[1.22, .05, .13], [.04, .98, .25], [.08, .29, 1.18]];
    function touch(point: Point, first: boolean) {
        if (first || !last) {
            color = cap(Math.floor(point.x / width * 3), 0, 2);
            last = point;
        }
        const dx = cap((point.x - last.x) * .1, -2, 2), dy = cap((point.y - last.y) * .1, -2, 2);
        const x = point.x / width * cols, y = point.y / height * rows;
        for (let row = Math.max(1, Math.floor(y - 6)); row < Math.min(rows - 1, y + 6); row++) {
            for (let col = Math.max(1, Math.floor(x - 6)); col < Math.min(cols - 1, x + 6); col++) {
                const i = row * cols + col, a = col - x, b = row - y;
                const falloff = Math.exp(-(a * a + b * b) / 12);
                pigment[i * 3 + color] = Math.min(2, pigment[i * 3 + color] + falloff * .83);
                u[i] = cap(u[i] + falloff * (dx - b * .11), -3.4, 3.4);
                v[i] = cap(v[i] + falloff * (dy + a * .11), -3.4, 3.4);
            }
        }
        last = point;
    }
    function draw(ctx: CanvasRenderingContext2D, dt: number) {
        const step = Math.min(dt, 1);
        const decay = Math.pow(.998, step), drag = Math.pow(.981, step);
        if (step > 0) {
            for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
                const i = y * cols + x, k = i * 3;
                const sx = cap(x - u[i] * step, 0, cols - 1.01), sy = cap(y - v[i] * step, 0, rows - 1.01);
                const a = Math.floor(sx), b = Math.floor(sy), source = (b * cols + a) * 3;
                const fx = sx - a, fy = sy - b;
                for (let c = 0; c < 3; c++) {
                    const j = source + c, z = k + c;
                    const moved = (pigment[j] * (1 - fx) + pigment[j + 3] * fx) * (1 - fy) +
                        (pigment[j + cols * 3] * (1 - fx) + pigment[j + cols * 3 + 3] * fx) * fy;
                    const diffusion = pigment[z - 3] + pigment[z + 3] + pigment[z - cols * 3] + pigment[z + cols * 3] - 4 * pigment[z];
                    next[z] = Math.max(0, moved + diffusion * .048 * step) * decay;
                }
                u[i] *= drag; v[i] *= drag;
            }
            [pigment, next] = [next, pigment];
        }
        for (let i = 0; i < count; i++) {
            const shade = 1 - .13 * Math.hypot(i % cols / cols - .47, Math.floor(i / cols) / rows - .42);
            for (let c = 0; c < 3; c++) {
                const absorption = weights[0][c] * pigment[i * 3] + weights[1][c] * pigment[i * 3 + 1] + weights[2][c] * pigment[i * 3 + 2];
                image.data[i * 4 + c] = 247 * shade * Math.exp(-Math.pow(Math.max(0, absorption), .64) * 2.1);
            }
            image.data[i * 4 + 3] = 255;
        }
        ink.putImageData(image, 0, 0);
        ctx.drawImage(canvas, 0, 0, width, height);
        for (const [i, pigmentColor] of ['#50bccc', '#da6b9c', '#e6c15c'].entries()) {
            ctx.beginPath();
            ctx.arc(width * (i * .22 + .28), height * .77, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = pigmentColor;
            ctx.fill();
        }
    }
    return { touch, draw, release() { last = undefined; } };
}
