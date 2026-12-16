import type { Point } from './engine';

export type SlowToy = 'garden' | 'connect' | 'windmills';

export function createSlowToy(kind: SlowToy, width: number, height: number) {
    const palette = ['#e8a88e', '#f4cf89', '#b9b6e6', '#a3d5af'];
    const flowers: (Point & { growth: number; color: string; angle: number })[] = [];
    const stars: Point[] = [];
    const mills = Array.from({ length: 9 }, (_, i) => ({
        x: width * (.25 + (i % 3) * .25),
        y: height * (.30 + Math.floor(i / 3) * .19),
        angle: i * .6,
        speed: 0,
    }));
    const radius = Math.min(39, width / 11, height / 13);

    function touch(point: Point, first: boolean) {
        if (kind === 'windmills') {
            for (const mill of mills) {
                const distance = Math.hypot(point.x - mill.x, point.y - mill.y);
                if (distance < radius * 2) mill.speed = Math.min(.25, mill.speed + (1 - distance / (radius * 2)) * .1);
            }
        } else if (kind === 'garden') {
            const last = flowers.at(-1);
            if (!first && last && Math.hypot(point.x - last.x, point.y - last.y) < 31) return;
            flowers.push({ ...point, growth: .2, color: palette[flowers.length % palette.length], angle: flowers.length * 1.6 });
            if (flowers.length > 65) flowers.shift();
        } else if (first || !stars.length || Math.hypot(point.x - stars.at(-1)!.x, point.y - stars.at(-1)!.y) > 46) {
            stars.push({ ...point });
            if (stars.length > 48) stars.shift();
        }
    }

    function draw(ctx: CanvasRenderingContext2D, dt: number) {
        const sky = ctx.createLinearGradient(0, 0, width, height);
        const colors = { garden: ['#284b47', '#152f36'], connect: ['#202040', '#332851'], windmills: ['#f4daba', '#917c9e'] }[kind];
        sky.addColorStop(0, colors[0]);
        sky.addColorStop(1, colors[1]);
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, width, height);
        ctx.save();
        if (kind === 'connect') {
            ctx.strokeStyle = '#e9d6ae80';
            ctx.lineWidth = 1.5;
            if (stars.length) {
                ctx.beginPath();
                ctx.moveTo(stars[0].x, stars[0].y);
                for (const point of stars.slice(1)) ctx.lineTo(point.x, point.y);
                ctx.stroke();
            }
            ctx.fillStyle = '#fff0c0';
            for (const point of stars) {
                ctx.beginPath();
                ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (kind === 'garden') {
            for (const flower of flowers) {
                flower.growth += (1 - flower.growth) * Math.min(1, dt * .075);
                ctx.save();
                ctx.translate(flower.x, flower.y);
                ctx.rotate(flower.angle);
                ctx.scale(flower.growth, flower.growth);
                ctx.fillStyle = flower.color;
                for (let n = 0; n < 6; n++) {
                    ctx.rotate(Math.PI / 3);
                    ctx.beginPath();
                    ctx.ellipse(0, 11, 5, 11, 0, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.fillStyle = '#fff1ca';
                ctx.beginPath();
                ctx.arc(0, 0, 4, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        } else {
            mills.forEach((mill, i) => {
                mill.angle += mill.speed * dt;
                mill.speed *= Math.pow(.976, dt);
                ctx.save();
                ctx.translate(mill.x, mill.y);
                ctx.rotate(mill.angle);
                for (let blade = 0; blade < 4; blade++) {
                    ctx.rotate(Math.PI / 2);
                    ctx.fillStyle = palette[(i + blade) % palette.length];
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.quadraticCurveTo(radius * .98, -radius * .05, radius, -radius * .78);
                    ctx.quadraticCurveTo(radius * .27, -radius * .7, 0, 0);
                    ctx.fill();
                }
                ctx.fillStyle = '#594257';
                ctx.beginPath();
                ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            });
        }
        ctx.restore();
    }
    return { touch, draw };
}
