import type { Point } from './engine';

export type QuietScene = 'dusk' | 'cloudsea' | 'fireflies';

export function createQuietScene(kind: QuietScene, width: number, height: number) {
    const picture = kind === 'fireflies' ? undefined : new Image();
    if (picture) picture.src = `${import.meta.env.BASE_URL}art/quiet-${kind}.webp`;
    const lights = Array.from({ length: 21 }, (_, i) => ({
        x: width * (.11 + ((i * 23 % 53) / 53) * .78),
        y: height * (.22 + ((i * 31 % 71) / 71) * .5),
        vx: 0, vy: 0, phase: i * 3.27,
    }));
    const ripples: (Point & { age: number })[] = [];
    let elapsed = 0;
    let shift = 0;
    let drift = 0;

    function touch(point: Point, first: boolean) {
        if (kind === 'dusk') {
            const last = ripples.at(-1);
            if (point.y > height * .44 && (first || !last || Math.hypot(last.x - point.x, last.y - point.y) > 34)) {
                ripples.push({ ...point, age: 0 });
                if (ripples.length > 15) ripples.shift();
            }
        } else if (kind === 'cloudsea') {
            drift += (point.x - width / 2) * .004;
            drift = Math.max(-3, Math.min(3, drift));
        } else {
            for (const light of lights) {
                const x = light.x - point.x, y = light.y - point.y;
                const force = Math.max(0, 1 - Math.hypot(x, y) / 115) * .025;
                light.vx += x * force;
                light.vy += y * force;
            }
        }
    }

    function draw(ctx: CanvasRenderingContext2D, delta: number) {
        const dt = Math.min(delta, 1);
        elapsed += dt;
        const sky = ctx.createLinearGradient(0, 0, 0, height);
        sky.addColorStop(0, kind === 'cloudsea' ? '#a1bccc' : '#213546');
        sky.addColorStop(1, kind === 'cloudsea' ? '#eadcc7' : '#0c2025');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, width, height);
        if (picture?.complete && picture.naturalWidth) {
            drift = (drift - shift * .005 * dt) * Math.pow(.95, dt);
            shift = Math.max(-width * .08, Math.min(width * .08, shift + drift * dt));
            const zoom = Math.max(width / picture.naturalWidth, height / picture.naturalHeight) * (kind === 'cloudsea' ? 1.20 : 1.02);
            const w = picture.naturalWidth * zoom, h = picture.naturalHeight * zoom;
            ctx.drawImage(picture, (width - w) / 2 + shift, (height - h) / 2, w, h);
        }

        if (kind === 'dusk') {
            while (ripples.length && ripples[0].age > 100) ripples.shift();
            for (const ripple of ripples) {
                ripple.age += dt;
                ctx.beginPath();
                const r = 3 + ripple.age * 1.28;
                ctx.ellipse(ripple.x, ripple.y, r, r * .24, 0, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(234,193,147,${Math.max(0, 1 - ripple.age / 100) * .44})`;
                ctx.lineWidth = 1.3;
                ctx.stroke();
            }
        } else if (kind === 'fireflies') {
            for (const light of lights) {
                light.vx = light.vx * Math.pow(.986, dt) + Math.sin(elapsed * .013 + light.phase) * .003 * dt;
                light.vy = light.vy * Math.pow(.986, dt) + Math.cos(elapsed * .009 + light.phase) * .002 * dt;
                light.x = (light.x + light.vx * dt + width) % width;
                light.y = (light.y + light.vy * dt + height) % height;
                const alpha = .28 + (1 + Math.sin(elapsed * .019 + light.phase)) * .29;
                const glow = ctx.createRadialGradient(light.x, light.y, .7, light.x, light.y, 13);
                glow.addColorStop(0, `rgba(248,232,155,${alpha})`);
                glow.addColorStop(1, '#dae9a100');
                ctx.fillStyle = glow;
                ctx.fillRect(light.x - 13, light.y - 13, 26, 26);
            }
        }
    }
    return { touch, draw };
}
