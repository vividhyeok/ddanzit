import { createNoise2D } from 'simplex-noise';
import type { Point } from './engine';

const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));

export function createHearth(width: number, height: number, breath: () => number) {
    const noise = createNoise2D();
    const unit = Math.min(width, height * .68);
    const base = height * .742;
    const flameWidth = 104, flameHeight = 114;
    const flameLayer = document.createElement('canvas');
    flameLayer.width = flameWidth;
    flameLayer.height = flameHeight;
    const flameContext = flameLayer.getContext('2d')!;
    const flamePixels = flameContext.createImageData(flameWidth, flameHeight);
    const roots = [-.67, -.47, -.31, -.15, .05, .22, .42, .61];
    const sparks: (Point & { vx: number; vy: number; age: number; span: number })[] = [];
    let time = 0, heat = .54, gust = 0, wind = 0, emission = 0, grounded = false;
    let previous: Point | undefined;

    function touch(point: Point, first: boolean) {
        const delta = first || !previous ? 0 : point.x - previous.x;
        gust = Math.min(1, gust + (first ? .48 : .18 + Math.min(.22, Math.abs(delta) / 90)));
        wind = clamp(wind + delta * .04, -1, 1);
        previous = { ...point };
        grounded = true;
    }

    function draw(ctx: CanvasRenderingContext2D, delta: number) {
        const dt = Math.min(delta, 1);
        time += dt / 60;
        const air = Math.max(gust, breath(), grounded ? .27 : 0);
        const want = air > .06 ? .21 + Math.min(1, air) * .79 : .035;
        heat += (want - heat) * (want > heat ? .034 : .0026) * dt;
        gust *= Math.pow(.967, dt);
        wind *= Math.pow(.973, dt);
        ctx.fillStyle = '#110c0b';
        ctx.fillRect(0, 0, width, height);
        const logSize = unit * .53;
        for (let index = 0; index < 5; index++) {
            const angle = (index - 2) * .24;
            ctx.save();
            ctx.translate(width / 2 + (index - 2) * unit * .062, base);
            ctx.rotate(angle);
            const bark = ctx.createLinearGradient(0, -11, 0, 15);
            bark.addColorStop(0, '#635045');
            bark.addColorStop(.26, '#2d201c');
            bark.addColorStop(.63, '#231719');
            bark.addColorStop(1, '#161013');
            ctx.fillStyle = bark;
            ctx.beginPath();
            ctx.roundRect(-logSize / 2, -13, logSize, 26, 9);
            ctx.fill();
            ctx.restore();
        }
        const spill = ctx.createRadialGradient(width * .5, base, 0, width * .5, base, unit * .73);
        spill.addColorStop(0, `rgba(227,73,18,${.11 + heat * .37})`);
        spill.addColorStop(.42, `rgba(178,49,15,${heat * .14})`);
        spill.addColorStop(1, '#b24b1e00');
        ctx.fillStyle = spill;
        ctx.fillRect(0, base - unit * .8, width, unit * 1.18);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const flameScale = unit * (.14 + heat * .75);
        const outputWidth = unit * .79;
        const phase = time * 1.35;
        const lengths = roots.map((_, i) => .36 + .09 * (i % 4) + .20 * noise(i * .46, time * .87));
        for (let row = 0; row < flameHeight; row++) {
            const z = 1 - (row + .5) / flameHeight;
            const bottom = Math.min(1, (1 - z) * 8, z * 19);
            for (let col = 0; col < flameWidth; col++) {
                const x = (col + .5) / flameWidth * 2 - 1;
                const curl = noise(x * 3.5 + phase * .18, z * 3.4 + phase) * (.15 + z * .35);
                const folds = noise(x * 7.7, z * 7.1 + phase * 1.77);
                const side = x - curl - wind * z * .38;
                let mass = 0;
                for (let i = 0; i < roots.length; i++) {
                    const taper = Math.max(.035, (.22 - z * .158) * (i % 2 ? .86 : 1.12));
                    const reach = lengths[i];
                    const distance = Math.abs(side - roots[i] * (1 - z * .6));
                    const edge = Math.max(0, 1 - distance / taper);
                    mass = Math.max(mass, edge * Math.max(0, 1 - z / Math.max(.1, reach)));
                }
                const density = clamp((mass + folds * .24 - .026) * (1.2 + heat * .42), 0, 1);
                const temperature = clamp(density * 1.36 + (1 - z) * .23, 0, 1);
                const i = (row * flameWidth + col) * 4;
                flamePixels.data[i] = 237 + temperature * 18;
                flamePixels.data[i + 1] = 28 + temperature ** 1.52 * 210;
                flamePixels.data[i + 2] = 9 + temperature ** 3 * 141;
                flamePixels.data[i + 3] = density * bottom * Math.min(1, heat * 1.45) * 242;
            }
        }
        flameContext.putImageData(flamePixels, 0, 0);
        ctx.drawImage(flameLayer, (width - outputWidth) / 2, base - flameScale, outputWidth, flameScale);
        emission += dt * heat * (.14 + air * .22);
        while (emission >= 1 && sparks.length < 42) {
            emission--;
            sparks.push({
                x: width / 2 + (Math.random() - .5) * unit * .39, y: base - unit * .15,
                vx: (Math.random() - .5) * .72 + wind * .8, vy: -.6 - Math.random() * (1.2 + air),
                age: 0, span: 20 + Math.random() * 50,
            });
        }
        emission = Math.min(1, emission);
        for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i];
            s.age += dt;
            if (s.age >= s.span) { sparks.splice(i, 1); continue; }
            s.x += (s.vx + Math.sin(time * 3 + i) * .17) * dt;
            s.y += s.vy * dt;
            s.vy *= Math.pow(.996, dt);
            const alpha = (1 - s.age / s.span) * .79;
            ctx.fillStyle = `rgba(255,185,91,${alpha})`;
            ctx.beginPath();
            ctx.ellipse(s.x, s.y, .8, 1.45, .15, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
    return { touch, draw, release() { previous = undefined; grounded = false; } };
}
