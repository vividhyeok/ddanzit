import type { Point } from './engine';

export function createTouchToy(kind: string, width: number, height: number) {
    const threads: { points: Point[]; color: string }[] = [];
    const tiles = Array.from({ length: 42 }, (_, i) => ({
        x: width / 2 + (i % 6 - 2.5) * Math.min(62, width / 7.5),
        y: height / 2 + (Math.floor(i / 6) - 3) * Math.min(72, height / 10),
        angle: 0, speed: 0, face: false,
    }));
    let lastPoint: Point | undefined;
    let currentThread: (typeof threads)[number] | undefined;
    let previousTile = -1;
    const palette = ['#ffb785', '#91d1bf', '#cdbcf2', '#efd891'];

    function touch(point: Point, first: boolean) {
        if (kind === 'weave') {
            if (first || !currentThread) {
                currentThread = { points: [], color: palette[threads.length % palette.length] };
                threads.push(currentThread);
                if (threads.length > 20) threads.shift();
                lastPoint = undefined;
            }
            if (lastPoint && Math.hypot(point.x - lastPoint.x, point.y - lastPoint.y) < 5) return;
            currentThread.points.push({ ...point });
            if (currentThread.points.length > 360) currentThread.points.shift();
            lastPoint = point;
        } else {
            if (first) previousTile = -1;
            const index = tiles.findIndex(tile => Math.hypot(tile.x - point.x, tile.y - point.y) < Math.min(30, width / 15));
            if (index < 0) { previousTile = -1; return; }
            if (index === previousTile) return;
            const tile = tiles[index];
            tile.face = !tile.face;
            tile.speed = tile.face ? .16 : -.16;
            previousTile = index;
        }
    }

    function draw(ctx: CanvasRenderingContext2D, dt: number) {
        const back = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, height * .7);
        back.addColorStop(0, kind === 'weave' ? '#322b3d' : '#d4c5b2');
        back.addColorStop(1, kind === 'weave' ? '#171b28' : '#87776c');
        ctx.fillStyle = back;
        ctx.fillRect(0, 0, width, height);
        if (kind === 'weave') {
            for (const thread of threads) {
                const copies = [0, -1, 1, -2, 2];
                for (const offset of copies) {
                    ctx.strokeStyle = thread.color;
                    ctx.globalAlpha = offset === 0 ? .95 : .38;
                    ctx.lineWidth = offset === 0 ? 2.6 : 1.25;
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                    ctx.beginPath();
                    thread.points.forEach((point, i) => {
                        const x = point.x + offset * 7, y = point.y + Math.sin(i * .25) * offset * 3;
                        if (i === 0) ctx.moveTo(x - .4, y);
                        ctx.lineTo(x, y);
                    });
                    ctx.stroke();
                }
            }
            ctx.globalAlpha = 1;
            return;
        }
        const size = Math.min(44, width / 9.5);
        tiles.forEach((tile, i) => {
            const target = tile.face ? Math.PI : 0;
            tile.speed = (tile.speed + (target - tile.angle) * .075 * dt) * Math.pow(.78, dt);
            tile.angle += tile.speed * dt;
            const face = Math.cos(tile.angle);
            const thickness = Math.max(3, size * Math.abs(face));
            ctx.fillStyle = '#42382b36';
            ctx.fillRect(tile.x - size / 2 + 1, tile.y - thickness / 2 + 4, size, thickness);
            ctx.fillStyle = face > 0 ? ['#d99580', '#e9c9a2', '#9ba99b'][i % 3] : ['#274d52', '#526187', '#884f60'][i % 3];
            ctx.beginPath();
            ctx.roundRect(tile.x - size / 2, tile.y - thickness / 2, size, thickness, 3);
            ctx.fill();
        });
    }
    return { touch, draw };
}
