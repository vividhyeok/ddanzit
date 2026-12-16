import { createNoise2D } from 'simplex-noise';
import type { Point } from './engine';

const cap = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export function createMaterialToy(kind: 'oil' | 'dyes', width: number, height: number) {
    return kind === 'oil' ? createOil(width, height) : createDyes(width, height);
}

function createOil(width: number, height: number) {
    const noise = createNoise2D();
    const waterline = height * .54;
    const glassWidth = Math.min(width * .73, height * .51);
    const left = (width - glassWidth) / 2, right = width - left;
    const bottom = height * .78;
    const drops: (Point & { vx: number; vy: number; r: number; volume: number; wet: boolean })[] = [];
    const impulses: { x: number; age: number; power: number }[] = [];
    const splash: (Point & { vx: number; vy: number; age: number; r: number })[] = [];
    let held: Point | undefined, nozzleSpeed = 0, delay = 0, time = 0, splitCooldown = 0;
    let pouring = false;
    function surfaceY(x: number) {
        return waterline + impulses.reduce((sum, wave) => {
            const offset = Math.abs(x - wave.x) - wave.age * 2.15;
            return sum + Math.cos(offset * .20) * Math.exp(-offset * offset / 440 - wave.age / 19) * wave.power;
        }, 0);
    }
    function release() { held = undefined; nozzleSpeed = 0; }
    function pour(point: Point) {
        const r = 3.8 + Math.random() * 5.2;
        const x = cap(point.x + (Math.random() - .5) * 16, left + r, right - r);
        if (drops.length >= 100) {
            const lens = drops.filter(drop => drop.wet).sort((a, b) => Math.abs(x - a.x) - Math.abs(x - b.x))[0];
            if (lens) {
                lens.volume += r * r;
                lens.r = Math.min(glassWidth * .24, Math.sqrt(lens.volume));
            }
            return;
        }
        drops.push({ x, y: cap(point.y, height * .12, waterline - 72),
            vx: (Math.random() - .5) * .85 + nozzleSpeed * .12, vy: .35, r, volume: r * r, wet: false });
    }
    function touch(point: Point, first: boolean) {
        const dx = first || !held ? 0 : cap(point.x - held.x, -32, 32);
        const dy = first || !held ? 0 : cap(point.y - held.y, -32, 32);
        nozzleSpeed = dx;
        held = { ...point };
        if (first) {
            pouring = point.y < waterline - 8;
            if (pouring) { pour(point); delay = 3; }
        }
        if (pouring) return;
        const speed = Math.hypot(dx, dy);
        if (speed < 2 || point.x < left || point.x > right || point.y > bottom) return;
        const surfaceInfluence = Math.max(0, 1 - Math.abs(point.y - waterline) / (height * .19));
        if (surfaceInfluence <= 0) return;
        for (const drop of drops) if (drop.wet) {
            const influence = Math.max(0, 1 - Math.abs(point.x - drop.x) / 95) * surfaceInfluence;
            drop.vx += dx * influence * .16;
            drop.vy += dy * influence * .11;
        }
        if (splitCooldown <= 0 && drops.length < 100 && speed * surfaceInfluence > 11) {
            const lens = drops.find(drop => drop.wet && drop.r > 16 && Math.abs(drop.x - point.x) < drop.r + 14);
            if (lens) {
                const portion = lens.volume * .29;
                lens.volume -= portion;
                lens.r = Math.min(glassWidth * .24, Math.sqrt(lens.volume));
                const r = Math.min(glassWidth * .24, Math.sqrt(portion));
                drops.push({ x: lens.x + Math.sign(dx || 1) * lens.r * 1.4, y: lens.y + Math.sign(dy) * 3,
                    vx: lens.vx + dx * .24, vy: lens.vy + dy * .08, r, volume: portion, wet: true });
                lens.vx -= dx * .09;
                splitCooldown = 24;
            }
        }
    }
    function draw(ctx: CanvasRenderingContext2D, dt: number) {
        time += dt / 60;
        splitCooldown -= dt;
        if (pouring && held && (delay -= dt) <= 0) { pour(held); delay = 2.7; }
        for (const drop of drops) {
            const surface = surfaceY(drop.x);
            if (!drop.wet && drop.y + drop.r >= surface) {
                drop.wet = true;
                impulses.push({ x: drop.x, age: 0, power: Math.min(16, drop.vy * 1.5) });
                if (impulses.length > 22) impulses.shift();
                if (drop.vy > 6) for (let i = 0; i < 3; i++) splash.push({
                    x: drop.x, y: surface, vx: drop.vx * .25 + (i - 1) * 1.25,
                    vy: -1.5 - Math.random() * 1.9, age: 0, r: .7 + Math.random() * 1.2,
                });
                if (splash.length > 45) splash.splice(0, splash.length - 45);
                drop.vy *= .46;
            }
            if (drop.wet) {
                const depth = drop.y - (surface + drop.r * .23);
                drop.vy = (drop.vy - depth * .042 * dt) * Math.pow(.865, dt);
                drop.vx = (drop.vx + (surfaceY(drop.x - 4) - surfaceY(drop.x + 4)) * .022 * dt) * Math.pow(.989, dt);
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
                const mass = a.volume / (a.volume + b.volume);
                b.x += (a.x - b.x) * mass;
                b.vx += (a.vx - b.vx) * mass;
                b.vy += (a.vy - b.vy) * mass;
                b.volume += a.volume;
                b.r = Math.min(glassWidth * .24, Math.sqrt(b.volume));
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
            ctx.lineTo(x, surfaceY(x));
        }
        ctx.lineTo(right, bottom); ctx.closePath();
        ctx.fillStyle = water; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = '#d3fff089'; ctx.stroke();
        for (const { x, y, r, vy, vx, wet } of drops) {
            const flatten = wet ? cap(.43 + Math.abs(y - surfaceY(x)) / (r * 2.3), .43, 1) : 1 + Math.abs(vy) * .037;
            const shine = ctx.createRadialGradient(x - r * .23, y - r * .3, 1, x, y, r * 1.2);
            shine.addColorStop(0, '#fff1b8'); shine.addColorStop(.42, '#e7ad5dbf'); shine.addColorStop(1, '#c678367d');
            const wide = r * (flatten < 1 ? Math.min(1.62, 1 / Math.sqrt(flatten)) : 1);
            const tall = Math.max(1, r * flatten);
            const wobble = wet ? noise(x / 47, time * .4) * .15 : 0;
            ctx.beginPath(); ctx.ellipse(x, y, wide, tall, wobble + cap(vx * .018, -.18, .18), 0, Math.PI * 2);
            if (wet && r > 11) {
                const film = ctx.createLinearGradient(x - wide, y - tall, x + wide, y + tall);
                const phase = 22 + noise(x / 83, time * .29) * 26;
                film.addColorStop(0, '#733059b8');
                film.addColorStop(.25, `hsla(${phase + 76},57%,61%,.67)`);
                film.addColorStop(.49, '#f1c453bd');
                film.addColorStop(.67, `hsla(${phase + 134},58%,67%,.69)`);
                film.addColorStop(1, '#a65b49bd');
                ctx.fillStyle = film;
            } else ctx.fillStyle = shine;
            ctx.fill(); ctx.strokeStyle = '#ffd78bc9'; ctx.lineWidth = .85; ctx.stroke();
        }
        for (let i = splash.length - 1; i >= 0; i--) {
            const drop = splash[i];
            drop.age += dt;
            drop.vy += .23 * dt;
            drop.x += drop.vx * dt;
            drop.y += drop.vy * dt;
            if (drop.age > 25 || (drop.vy > 0 && drop.y >= surfaceY(drop.x))) { splash.splice(i, 1); continue; }
            ctx.beginPath();
            ctx.ellipse(drop.x, drop.y, drop.r, drop.r * 1.35, 0, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(229,249,236,${.75 * (1 - drop.age / 25)})`;
            ctx.fill();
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
