import type { Point } from './engine';

export type LabKind = 'dew' | 'paperink' | 'embers';

export function createSensoryLab(kind: LabKind, width: number, height: number) {
    if (kind === 'paperink') return paperInk(width, height);
    const dew = kind === 'dew';
    const motes = Array.from({ length: dew ? 16 : 96 }, (_, i) => ({
        x: width * (.12 + ((i * 29 % 67) / 67) * .76),
        y: height * (.21 + ((i * 37 % 83) / 83) * .55),
        vx: 0, vy: 0, phase: i * 2.4, r: dew ? 3 + i % 7 : .6 + i % 5 * .35,
    }));
    let previous: Point | undefined, held = -1, time = 0;

    function touch(point: Point, first: boolean) {
        const last = first || !previous ? point : previous;
        const dx = Math.max(-37, Math.min(37, point.x - last.x));
        const dy = Math.max(-37, Math.min(37, point.y - last.y));
        if (dew) {
            if (first) {
                held = motes.findIndex(drop => Math.hypot(drop.x - point.x, drop.y - point.y) < drop.r + 16);
                if (held < 0 && motes.length < 30) {
                    held = motes.length;
                    motes.push({ ...point, vx: 0, vy: 0, r: 8, phase: 0 });
                }
            }
            if (held >= 0 && motes[held]) {
                motes[held].vx += dx * .24;
                motes[held].vy += dy * .24;
            }
        } else for (const mote of motes) {
            const distance = Math.hypot(mote.x - point.x, mote.y - point.y);
            const strength = Math.max(0, 1 - distance / 116);
            mote.vx += dx * .067 * strength;
            mote.vy += dy * .067 * strength;
        }
        previous = { ...point };
    }

    function draw(ctx: CanvasRenderingContext2D, dt: number) {
        const step = Math.min(dt, 1);
        time += step;
        const background = ctx.createRadialGradient(width * .48, height * .57, 0, width * .48, height * .57, height * .7);
        background.addColorStop(0, dew ? '#477467' : '#45272c');
        background.addColorStop(1, dew ? '#172f31' : '#150f21');
        ctx.fillStyle = background; ctx.fillRect(0, 0, width, height);
        for (const [index, mote] of motes.entries()) {
            mote.vx *= Math.pow(dew ? .942 : .974, step);
            mote.vy *= Math.pow(dew ? .942 : .974, step);
            if (dew && held === index && previous) {
                mote.vx += (previous.x - mote.x) * .072 * step;
                mote.vy += (previous.y - mote.y) * .072 * step;
            } else if (!dew) {
                mote.vx += Math.sin(time * .023 + mote.phase) * .009 * step;
                mote.vy -= .002 * step;
            }
            mote.x += mote.vx * step;
            mote.y += (mote.vy - (dew ? 0 : .2 + (index % 6) * .085)) * step;
            if (dew) {
                if (mote.x < mote.r || mote.x > width - mote.r) mote.vx *= -.3;
                if (mote.y < mote.r || mote.y > height * .81 - mote.r) mote.vy *= -.3;
                mote.x = Math.max(mote.r, Math.min(width - mote.r, mote.x));
                mote.y = Math.max(mote.r, Math.min(height * .81 - mote.r, mote.y));
            } else {
                mote.x = (mote.x + width) % width;
                if (mote.y < -8) { mote.y = height * .75 + index % 40; mote.x = width * (.2 + (index % 23) / 38); mote.vy = 0; }
            }
        }
        if (dew) for (let i = motes.length - 1; i >= 0; i--) for (let j = 0; j < i; j++) {
            const a = motes[i], b = motes[j];
            if (Math.hypot(a.x - b.x, a.y - b.y) > (a.r + b.r) * .72) continue;
            const share = a.r ** 2 / (a.r ** 2 + b.r ** 2);
            b.x += (a.x - b.x) * share; b.y += (a.y - b.y) * share;
            b.vx += (a.vx - b.vx) * share; b.vy += (a.vy - b.vy) * share;
            b.r = Math.min(35, Math.hypot(a.r, b.r));
            if (held === i) held = j;
            else if (held > i) held--;
            motes.splice(i, 1);
            break;
        }
        for (const mote of motes) {
            const r = dew ? mote.r : mote.r * 4.9;
            const glow = ctx.createRadialGradient(mote.x - r * .24, mote.y - r * .38, 0, mote.x, mote.y, r);
            glow.addColorStop(0, dew ? '#e8ffeba9' : '#fff2b7c0');
            glow.addColorStop(.32, dew ? '#98cdb754' : '#ed996e40');
            glow.addColorStop(1, dew ? '#172a2cd9' : '#dd694800');
            ctx.beginPath(); ctx.arc(mote.x, mote.y, r, 0, Math.PI * 2);
            ctx.fillStyle = glow; ctx.fill();
            if (dew) {
                ctx.strokeStyle = '#bcf7dc58'; ctx.lineWidth = .8; ctx.stroke();
            }
        }
    }
    return { touch, draw, release() { previous = undefined; held = -1; } };
}

function paperInk(width: number, height: number) {
    const cols = 93, rows = Math.max(45, Math.min(156, Math.round(cols * height / width)));
    const count = cols * rows;
    let wetness = new Float32Array(count), next = new Float32Array(count);
    const deposit = new Float32Array(count);
    const layer = document.createElement('canvas');
    layer.width = cols; layer.height = rows;
    const ctx = layer.getContext('2d')!;
    const image = ctx.createImageData(cols, rows);
    function touch(point: Point, first: boolean) {
        const cx = Math.round(point.x / width * cols), cy = Math.round(point.y / height * rows);
        for (let y = Math.max(1, cy - 5); y <= Math.min(rows - 2, cy + 5); y++) {
            for (let x = Math.max(1, cx - 5); x <= Math.min(cols - 2, cx + 5); x++) {
                const i = y * cols + x;
                const amount = Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / 8) * (first ? .98 : .68);
                wetness[i] = Math.min(1.5, wetness[i] + amount);
            }
        }
    }
    function draw(target: CanvasRenderingContext2D, dt: number) {
        const step = Math.min(dt, 1);
        for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
            const i = y * cols + x;
            const grain = .62 + (i * 73 % 43) / 100;
            const flow = (wetness[i - 1] + wetness[i + 1] - wetness[i] * 2) * .11 +
                (wetness[i - cols] + wetness[i + cols] - wetness[i] * 2) * .15;
            next[i] = Math.max(0, wetness[i] + (flow * grain - wetness[i] * .012) * step);
            deposit[i] = Math.min(1.2, deposit[i] + next[i] * (.007 + grain * .009) * step);
        }
        [wetness, next] = [next, wetness];
        for (let i = 0; i < count; i++) {
            const grain = (i * 107 % 31) / 3.5;
            const dye = Math.min(.93, Math.sqrt(wetness[i] * .37 + deposit[i] * 1.15));
            image.data[i * 4] = (239 + grain) * (1 - dye * .82);
            image.data[i * 4 + 1] = (230 + grain) * (1 - dye * .72);
            image.data[i * 4 + 2] = (208 + grain) * (1 - dye * .46);
            image.data[i * 4 + 3] = 255;
        }
        ctx.putImageData(image, 0, 0);
        target.drawImage(layer, 0, 0, width, height);
    }
    return { touch, draw, release() {} };
}
