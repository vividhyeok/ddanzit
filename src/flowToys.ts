import type { Point } from './engine';

export function createFlowToy(kind: 'rosette' | 'strings', width: number, height: number) {
    const center = { x: width / 2, y: height * .46 };
    const rows = 13, columns = 31;
    const offsets = new Float32Array(rows * columns);
    const speeds = new Float32Array(offsets.length);
    const next = new Float32Array(offsets.length);
    const marks: { a: Point; b: Point; age: number; tint: number }[] = [];
    let previous: Point | undefined;
    let palette = 0;

    function touch(point: Point, first: boolean) {
        if (first) { previous = undefined; palette += 37; }
        const last = previous ?? { x: point.x - 2, y: point.y };
        const distance = Math.hypot(point.x - last.x, point.y - last.y);
        const force = Math.min(7, .8 + distance * .23);
        if (kind === 'strings') {
            const x = point.x / width * (columns - 1), y = (point.y / height - .22) / .52 * (rows - 1);
            for (let row = 0; row < rows; row++) for (let col = 1; col < columns - 1; col++) {
                const d = ((row - y) * 2.5) ** 2 + (col - x) ** 2;
                if (d < 24) speeds[row * columns + col] += Math.exp(-d / 5) * force * (point.y < last.y ? -1 : 1);
            }
        } else {
            marks.push({ a: last, b: { ...point }, age: 0, tint: 165 + palette % 115 });
            if (marks.length > 220) marks.shift();
        }
        previous = { ...point };
    }

    function drawStrings(ctx: CanvasRenderingContext2D, dt: number) {
        for (let row = 0; row < rows; row++) for (let col = 1; col < columns - 1; col++) {
            const i = row * columns + col;
            const horizontal = offsets[i - 1] + offsets[i + 1] - 2 * offsets[i];
            const vertical = (offsets[i - columns] ?? offsets[i]) + (offsets[i + columns] ?? offsets[i]) - 2 * offsets[i];
            speeds[i] = (speeds[i] + (horizontal * .22 + vertical * .045 - offsets[i] * .022) * dt) * Math.pow(.976, dt);
            next[i] = offsets[i] + speeds[i] * dt;
        }
        offsets.set(next);
        for (let row = 0; row < rows; row++) {
            ctx.beginPath();
            for (let col = 0; col < columns; col++) {
                const x = width * col / (columns - 1);
                const y = height * (.22 + .52 * row / (rows - 1)) + offsets[row * columns + col];
                if (col === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = `hsl(${178 + row * 7} 49% 68% / .22)`;
            ctx.lineWidth = 6;
            ctx.stroke();
            ctx.strokeStyle = `hsl(${178 + row * 7} 54% 73%)`;
            ctx.lineWidth = 1.4;
            ctx.stroke();
        }
    }

    function drawRosette(ctx: CanvasRenderingContext2D, dt: number) {
        while (marks.length && marks[0].age > 160) marks.shift();
        for (const mark of marks) mark.age += dt;
        ctx.save();
        ctx.translate(center.x, center.y);
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        for (let arm = 0; arm < 8; arm++) {
            ctx.save();
            ctx.rotate(arm * Math.PI / 4);
            if (arm % 2) ctx.scale(-1, 1);
            for (const mark of marks) {
                const life = Math.max(0, 1 - mark.age / 160);
                const expansion = 1 + mark.age * .0022;
                ctx.beginPath();
                ctx.moveTo((mark.a.x - center.x) * expansion, (mark.a.y - center.y) * expansion);
                ctx.lineTo((mark.b.x - center.x) * expansion, (mark.b.y - center.y) * expansion);
                ctx.strokeStyle = `hsl(${mark.tint + mark.age * .17} 72% 64% / ${life * .17})`;
                ctx.lineWidth = 9;
                ctx.stroke();
                ctx.strokeStyle = `hsl(${mark.tint + mark.age * .17} 77% 72% / ${life * .74})`;
                ctx.lineWidth = 2;
                ctx.stroke();
            }
            ctx.restore();
        }
        ctx.restore();
    }

    return {
        touch,
        draw(ctx: CanvasRenderingContext2D, dt: number) {
            const backdrop = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, height * .72);
            backdrop.addColorStop(0, kind === 'rosette' ? '#292345' : '#193d48');
            backdrop.addColorStop(1, '#101426');
            ctx.fillStyle = backdrop;
            ctx.fillRect(0, 0, width, height);
            if (kind === 'strings') {
                // Substeps keep the coupled strings stable even after a slow frame.
                const step = Math.min(dt, 1) / 2;
                drawStrings(ctx, step);
                drawStrings(ctx, step);
            } else drawRosette(ctx, dt);
        },
    };
}
