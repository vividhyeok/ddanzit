import type { Point } from './engine';

export function createGlassScene(kind: 'rain' | 'window') {
    const photo = new Image();
    photo.src = `${import.meta.env.BASE_URL}art/glass-${kind}.webp`;
    const clear = document.createElement('canvas'), fog = document.createElement('canvas');
    const mask = document.createElement('canvas'), composite = document.createElement('canvas');
    const scene = clear.getContext('2d')!, haze = fog.getContext('2d')!;
    const stencil = mask.getContext('2d')!, pane = composite.getContext('2d')!;
    let width = 1, height = 1, loaded = false, dirty = true;

    function resize(w: number, h: number) {
        width = Math.max(1, Math.round(w));
        height = Math.max(1, Math.round(h));
        for (const layer of [clear, fog, mask, composite]) { layer.width = width; layer.height = height; }
        stencil.fillRect(0, 0, width, height);
        loaded = false;
        dirty = true;
    }

    function rebuild() {
        if (loaded || !photo.naturalWidth) return;
        const ratio = Math.max(width / photo.naturalWidth, height / photo.naturalHeight);
        const w = photo.naturalWidth * ratio, h = photo.naturalHeight * ratio;
        scene.drawImage(photo, (width - w) / 2, (height - h) / 2, w, h);
        haze.fillStyle = kind === 'rain' ? '#1f2734' : '#bbbeb4';
        haze.fillRect(0, 0, width, height);
        haze.filter = kind === 'rain' ? 'blur(6px)' : 'blur(17px)';
        haze.drawImage(clear, -12, -12, width + 24, height + 24);
        haze.filter = 'none';
        if (kind === 'window') {
            haze.fillStyle = '#ddded580';
            haze.fillRect(0, 0, width, height);
            for (let i = 0; i < 1100; i++) {
                const x = (i * 137.508 % 1) * width, y = (i * .8317 % 1) * height;
                const r = .4 + (i * .37 % 1) * 1.25;
                haze.fillStyle = i % 2 ? '#ffffff38' : '#24353e24';
                haze.beginPath();
                haze.ellipse(x, y, r * .8, r, 0, 0, Math.PI * 2);
                haze.fill();
            }
        }
        loaded = true;
        dirty = true;
    }

    function wipe(from: Point, to: Point) {
        stencil.save();
        stencil.globalCompositeOperation = 'destination-out';
        stencil.lineCap = 'round';
        for (const [size, alpha] of [[83, .25], [71, .48], [57, 1]]) {
            stencil.globalAlpha = alpha;
            stencil.lineWidth = size;
            stencil.beginPath();
            stencil.moveTo(from.x, from.y);
            stencil.lineTo(to.x + .01, to.y);
            stencil.stroke();
        }
        stencil.restore();
        dirty = true;
    }

    function draw(ctx: CanvasRenderingContext2D) {
        rebuild();
        if (!loaded) return false;
        if (kind === 'rain') {
            ctx.drawImage(fog, 0, 0);
        } else {
            if (dirty) {
                pane.globalCompositeOperation = 'copy';
                pane.drawImage(fog, 0, 0);
                pane.globalCompositeOperation = 'destination-in';
                pane.drawImage(mask, 0, 0);
                dirty = false;
            }
            ctx.drawImage(clear, 0, 0);
            ctx.drawImage(composite, 0, 0);
        }
        return true;
    }

    function refract(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, speed: number) {
        const stretch = 1.1 + speed * .095;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * stretch, 0, 0, Math.PI * 2);
        ctx.clip();
        if (loaded && x > r * 3 && y > r * 3 && x < width - r * 3 && y < height - r * 3) {
            ctx.translate(x, y);
            ctx.scale(-1, -1);
            ctx.drawImage(clear, x - r * 2.5, y - r * 2.5, r * 5, r * 5, -r, -r * stretch, r * 2, r * stretch * 2);
            ctx.scale(-1, -1);
            ctx.translate(-x, -y);
        }
        const lens = ctx.createRadialGradient(x - r * .3, y - r * .6, 0, x, y, r * stretch);
        lens.addColorStop(0, '#edf7ff42');
        lens.addColorStop(.68, '#07132211');
        lens.addColorStop(1, '#0a1026c0');
        ctx.fillStyle = lens;
        ctx.fillRect(x - r, y - r * stretch, r * 2, r * stretch * 2);
        ctx.fillStyle = '#fff3d3bc';
        ctx.beginPath();
        ctx.ellipse(x - r * .32, y - r * .56, Math.max(.5, r * .23), Math.max(.5, r * .12), -.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    return { resize, wipe, draw, refract };
}
