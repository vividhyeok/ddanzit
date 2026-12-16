import type { Point } from './engine';

export type KineticKind = 'stones' | 'marbles' | 'magnet' | 'pendulum';
type Body = Point & { vx: number; vy: number; radius: number; mass: number; hue: number };
type Toy = { touch(point: Point, first: boolean): void; release(): void; draw(ctx: CanvasRenderingContext2D, dt: number): void };
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

export function createKineticToy(kind: KineticKind, width: number, height: number): Toy {
    if (kind === 'pendulum') return createPendulum(width, height);
    const isStone = kind === 'stones';
    const isMagnet = kind === 'magnet';
    const bottom = height * .79;
    const unit = Math.min(width / 390, height / 650, 1.3);
    const bodies: Body[] = Array.from({ length: isStone ? 8 : isMagnet ? 31 : 15 }, (_, i) => {
        const radius = (isStone ? 15 + (i * 7 % 19) : isMagnet ? 4 + (i % 4) : 12 + (i * 5 % 12)) * unit;
        return {
            x: width * (.19 + (i % 5) * .155), y: height * (.46 + Math.floor(i / 5) * .09),
            vx: 0, vy: 0, radius, mass: radius ** 2,
            hue: (isStone ? 28 : isMagnet ? 184 : 161) + i * (isStone ? 6 : 37) % (isStone ? 36 : 170),
        };
    });
    let held: Body | undefined;
    let pointer: Point | undefined;
    let lastPoint: Point | undefined;

    function touch(point: Point, first: boolean) {
        if (first && isStone) {
            held = bodies.find(body => Math.hypot(point.x - body.x, point.y - body.y) < body.radius + 16);
        }
        const dx = clamp(point.x - (lastPoint?.x ?? point.x), -35, 35);
        const dy = clamp(point.y - (lastPoint?.y ?? point.y), -35, 35);
        pointer = { ...point };
        if (!isStone) for (const body of bodies) {
            const x = body.x - point.x, y = body.y - point.y, distance = Math.hypot(x, y);
            const strength = Math.max(0, 1 - distance / (isMagnet ? 135 : 79));
            const push = isMagnet ? -.75 : 1.8;
            body.vx += (x / (distance + 1) * push + dx * .13) * strength;
            body.vy += (y / (distance + 1) * push + dy * .13) * strength;
        }
        lastPoint = point;
    }

    function collide(a: Body, b: Body) {
        const dx = b.x - a.x, dy = b.y - a.y;
        const distance = Math.hypot(dx, dy);
        const gap = a.radius + b.radius - distance;
        if (gap <= 0) return;
        const nx = distance > .001 ? dx / distance : 1;
        const ny = distance > .001 ? dy / distance : 0;
        const ma = a === held ? 0 : 1 / a.mass, mb = b === held ? 0 : 1 / b.mass;
        const overlap = gap / (ma + mb);
        a.x -= nx * overlap * ma; a.y -= ny * overlap * ma;
        b.x += nx * overlap * mb; b.y += ny * overlap * mb;
        const approach = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (approach >= 0) return;
        const bounce = -approach * (isStone ? 1.08 : isMagnet ? 1.17 : 1.84) / (ma + mb);
        a.vx -= bounce * nx * ma; a.vy -= bounce * ny * ma;
        b.vx += bounce * nx * mb; b.vy += bounce * ny * mb;
    }

    function step(dt: number) {
        for (const body of bodies) {
            if (body === held && pointer) {
                body.vx = (pointer.x - body.x) * .19;
                body.vy = (pointer.y - body.y) * .19;
            } else {
                const drag = Math.pow(isStone ? .965 : isMagnet ? .958 : .994, dt);
                body.vx *= drag;
                body.vy = body.vy * drag + (isStone ? .42 * dt : 0);
                if (isMagnet && pointer) {
                    const dx = pointer.x - body.x, dy = pointer.y - body.y;
                    const distance = Math.hypot(dx, dy);
                    const pull = Math.max(0, 1 - distance / 190) * .31 * dt;
                    body.vx += dx / (distance + 5) * pull;
                    body.vy += dy / (distance + 5) * pull;
                }
            }
            body.x += clamp(body.vx, -22, 22) * dt;
            body.y += clamp(body.vy, -22, 22) * dt;
            const low = body.radius, high = width - body.radius;
            if (body.x < low || body.x > high) { body.x = clamp(body.x, low, high); body.vx *= -.72; }
            if (body.y < low || body.y > bottom - low) {
                body.y = clamp(body.y, low, bottom - low);
                body.vy *= isStone ? -.16 : -.72;
                if (isStone) body.vx *= .82;
            }
        }
        for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) collide(bodies[i], bodies[j]);
    }

    function draw(ctx: CanvasRenderingContext2D, dt: number) {
        if (dt > 0) for (let i = 0; i < 3; i++) step(dt / 3);
        const backdrop = ctx.createLinearGradient(0, 0, width, height);
        backdrop.addColorStop(0, isStone ? '#bfab8e' : isMagnet ? '#254a59' : '#283a60');
        backdrop.addColorStop(1, isStone ? '#695a50' : '#111b29');
        ctx.fillStyle = backdrop;
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = '#17162245';
        ctx.fillRect(0, bottom, width, height - bottom);
        for (const body of bodies) {
            const { x, y, radius: r, hue } = body;
            ctx.beginPath();
            ctx.ellipse(x + r * .22, y + r * .65, r * .9, r * .42, 0, 0, Math.PI * 2);
            ctx.fillStyle = '#080a164f';
            ctx.fill();
            const surface = ctx.createRadialGradient(x - r * .36, y - r * .42, r * .05, x, y, r);
            surface.addColorStop(0, `hsl(${hue} ${isStone ? 27 : 65}% 85%)`);
            surface.addColorStop(.56, `hsl(${hue} ${isStone ? 20 : 53}% 49%)`);
            surface.addColorStop(1, `hsl(${hue} 33% 22%)`);
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fillStyle = surface;
            ctx.fill();
            if (!isStone) {
                ctx.beginPath();
                ctx.arc(x, y, r * .77, 3.8, 4.8);
                ctx.lineWidth = Math.max(1, r * .075);
                ctx.strokeStyle = '#fff9';
                ctx.stroke();
            }
        }
    }
    return { touch, draw, release() { held = undefined; pointer = undefined; lastPoint = undefined; } };
}

function createPendulum(width: number, height: number): Toy {
    const length = Math.min(height * .39, width * .65);
    const center = width / 2, top = height * .25, r = Math.min(17, width / 23);
    const spacing = r * 2;
    const bobs = Array.from({ length: 5 }, (_, i) => ({ anchor: center + spacing * (i - 2), angle: 0, speed: 0 }));
    let selected = -1;
    const position = (bob: (typeof bobs)[number]) => ({
        x: bob.anchor + Math.sin(bob.angle) * length,
        y: top + Math.cos(bob.angle) * length,
    });
    function touch(point: Point, first: boolean) {
        if (first) selected = bobs.findIndex(bob => {
            const p = position(bob);
            return Math.hypot(point.x - p.x, point.y - p.y) < r + 18;
        });
        if (selected >= 0) {
            const bob = bobs[selected];
            bob.angle = clamp(Math.atan2(point.x - bob.anchor, Math.max(20, point.y - top)), -1.1, 1.1);
            bob.speed = 0;
        }
    }
    function draw(ctx: CanvasRenderingContext2D, dt: number) {
        const step = dt / 4;
        for (let iteration = 0; iteration < 4; iteration++) {
            for (const [i, bob] of bobs.entries()) if (i !== selected) {
                bob.speed = (bob.speed - Math.sin(bob.angle) * .0038 * step) * Math.pow(.998, step);
                bob.angle += bob.speed * step;
            }
            for (let i = 0; i < bobs.length - 1; i++) {
                const a = bobs[i], b = bobs[i + 1], left = position(a), right = position(b);
                if (right.x - left.x >= spacing || Math.abs(right.y - left.y) >= r || a.speed <= b.speed) continue;
                const overlap = (spacing - (right.x - left.x)) / length * .5;
                if (i !== selected) a.angle -= overlap;
                if (i + 1 !== selected) b.angle += overlap;
                const speed = a.speed;
                if (i !== selected) a.speed = b.speed * .96;
                if (i + 1 !== selected) b.speed = speed * .96;
            }
        }
        const backdrop = ctx.createLinearGradient(0, 0, width, height);
        backdrop.addColorStop(0, '#514262');
        backdrop.addColorStop(1, '#191d35');
        ctx.fillStyle = backdrop;
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = '#c59b6a';
        ctx.fillRect(center - spacing * 2.8, top - 3, spacing * 5.6, 6);
        for (const bob of bobs) {
            const { x, y } = position(bob);
            ctx.beginPath();
            ctx.moveTo(bob.anchor, top);
            ctx.lineTo(x, y);
            ctx.strokeStyle = '#e9cb9c';
            ctx.lineWidth = 1.25;
            ctx.stroke();
            const shine = ctx.createRadialGradient(x - r * .35, y - r * .42, 1, x, y, r);
            shine.addColorStop(0, '#fff6d6');
            shine.addColorStop(.53, '#bd8e54');
            shine.addColorStop(1, '#604258');
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fillStyle = shine;
            ctx.fill();
        }
    }
    return { touch, draw, release() { selected = -1; } };
}
