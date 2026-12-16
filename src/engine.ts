import { createSlowToy } from './slowToys';
import { createTouchToy } from './touchToys';
import { createSurface } from './surfaces';
// Original Canvas2D implementations. All state is ephemeral; no telemetry or persistence.
export type Point = {
    x: number;
    y: number;
};
type Particle = Point & {
    vx: number;
    vy: number;
    ox: number;
    oy: number;
    r: number;
    color: string;
    life: number;
};
const TAU = Math.PI * 2;
const colors = ['#92bdb2', '#c4a8cc', '#e5b684', '#a4b7da', '#e2c7b5'];
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export function createEngine(canvas: HTMLCanvasElement, key: string, reduced: boolean, onTone: (x: number) => void) {
    const ctx = canvas.getContext('2d');
    if (!ctx)
        return { dispose() { } };
    const c = ctx;
    let w = 0, h = 0, raf = 0, last = 0, t = 0, down = false, p: Point = { x: -1000, y: -1000 }, prev = { ...p }, drag = -1, disposed = false, keyboardItem = 0, leafX = 0, leafY = 0;
    let particles: Particle[] = [], marks: {
        a: Point;
        b: Point;
        life: number;
        color: string;
    }[] = [], rings: {
        x: number;
        y: number;
        r: number;
        life: number;
    }[] = [], wipes: Point[] = [];
    let grid = new Uint8Array(1), gw = 1, gh = 1;
    const frost = document.createElement('canvas');
    const fc = frost.getContext('2d')!;
    const id = key.replace(/^(toy|creative|rest)-/, '');
    const rng = (a: number, b: number) => a + Math.random() * (b - a);
    const particle = (x: number, y: number, r = 2): Particle => ({ x, y, ox: x, oy: y, vx: 0, vy: 0, r, color: colors[Math.floor(Math.random() * colors.length)], life: 1 });
    const glassTracks = document.createElement('canvas');
    const track = glassTracks.getContext('2d')!;
    let auroraBend = 0, auroraSpeed = 0, auroraCenter = 0, clothThrow: Point = { x: 0, y: 0 };
    const orbits = new WeakMap<Particle, Point[]>();
    let surface: ReturnType<typeof createSurface> | undefined;
    let touchToy: ReturnType<typeof createTouchToy> | undefined;
    function setup() {
        const rect = canvas.getBoundingClientRect();
        w = rect.width;
        h = rect.height;
        const d = Math.min(devicePixelRatio || 1, 1.7);
        canvas.width = Math.round(w * d);
        canvas.height = Math.round(h * d);
        c.setTransform(d, 0, 0, d, 0, 0);
        if (w > 0 && h > 0 && (id === 'fluid' || id === 'ripple')) {
            surface?.dispose();
            surface = createSurface(id, w, h);
        }
        if (id === 'weave' || id === 'tiles') touchToy = createTouchToy(id, w, h);
        if (id === 'garden' || id === 'connect' || id === 'windmills') touchToy = createSlowToy(id, w, h);
        if (id === 'rain') {
            glassTracks.width = Math.max(1, Math.round(w));
            glassTracks.height = Math.max(1, Math.round(h));
        }
        auroraCenter = w / 2;
        auroraBend = 0;
        auroraSpeed = 0;
        particles = [];
        rings = [];
        marks = [];
        wipes = [];
        leafX = w * .62;
        leafY = h * .42;
        if (id === 'window') {
            frost.width = canvas.width;
            frost.height = canvas.height;
            fc.setTransform(d, 0, 0, d, 0, 0);
            fc.globalCompositeOperation = 'source-over';
            fc.fillStyle = '#d5ded9';
            fc.fillRect(0, 0, w, h);
        }
        gw = Math.max(1, Math.floor(w / 4));
        gh = Math.max(1, Math.floor(h / 4));
        grid = new Uint8Array(gw * gh);
        if (id === 'sand') {
            for (let x=0; x<gw; x++) {
                const depth = Math.round(4 + 8*Math.sin(x/gw*Math.PI)**2);
                for (let y=gh-depth; y<gh; y++) grid[y*gw+x]=5;
            }
        }
        if (id === 'particles')
            for (let i = 0; i < 650; i++) {
                const z = 1 - 2 * (i + .5) / 650;
                const a = i * 2.399963;
                const rr = Math.sqrt(1 - z * z) * Math.min(w * .32, h * .29);
                const q = particle(w / 2 + Math.cos(a) * rr, h * .48 + z * Math.min(w * .32, h * .29), rng(.8, 2));
                q.oy = q.y;
                q.life = Math.sin(a);
                particles.push(q);
            }
        if (['boids', 'magnet', 'bubble', 'rain', 'stars'].includes(id))
            for (let i = 0; i < (id === 'stars' ? 130 : id === 'bubble' ? 18 : 65); i++) {
                const q = particle(rng(10, w - 10), rng(0, h), id === 'bubble' ? rng(14, 37) : id === 'rain' ? rng(2, 6) : rng(1, 3));
                q.vx = rng(-1, 1);
                q.vy = rng(-1, 1);
                particles.push(q);
            }
        if (id === 'cloth')
            for (let y = 0; y < 17; y++)
                for (let x = 0; x < 23; x++)
                    particles.push(particle(w * .14 + x * w * .72 / 22, h * .24 + y * h * .43 / 16));
        if (id === 'hue')
            for (const n of [0, 4, 2, 5, 1, 3]) {
                const q = particle(w / 2 - 100 + particles.length * 40, h / 2, 18);
                q.life = n;
                particles.push(q);
            }
        if (id === 'island')
            for (let i = 0; i < 9; i++) {
                const q = particle(w * .25 + (i % 3) * w * .25, h * .4 + Math.floor(i / 3) * h * .1, 18);
                q.life = i % 3;
                particles.push(q);
            }
        if (id === 'stones')
            for (let i = 0; i < 7; i++)
                particles.push(particle(w * .24 + (i % 3) * w * .26, h * .55 + Math.floor(i / 3) * 45, 23 - i));
        if (id === 'puzzle')
            for (let i = 0; i < 6; i++) {
                const q = particle(w * .27 + (i % 2) * w * .46, h * .35 + Math.floor(i / 2) * h * .16, 35);
                q.life = i;
                particles.push(q);
            }
        draw(0);
    }
    function circle(x: number, y: number, r: number, fill: string) { c.beginPath(); c.arc(x, y, Math.max(.1, r), 0, TAU); c.fillStyle = fill; c.fill(); }
    function landscape() {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#cfddd9');
        g.addColorStop(.65, '#e8d9c2');
        g.addColorStop(1, '#8fa79c');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        circle(w * .72, h * .29, w * .08, '#f8eccf');
        for (let j = 0; j < 4; j++) {
            c.beginPath();
            c.moveTo(0, h);
            for (let x = 0; x <= w + 10; x += 10)
                c.lineTo(x, h * (.58 + j * .09) + Math.sin(x / w * 4 + j * 2) * h * .065);
            c.lineTo(w, h);
            c.fillStyle = ['#a8b9a6', '#819e8d', '#5c8276', '#3b645e'][j];
            c.fill();
        }
    }
    function input(e: PointerEvent) { const r = canvas.getBoundingClientRect(); p = { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function begin(e: PointerEvent) {
        if (!e.isPrimary || disposed)
            return;
        down = true;
        clothThrow = { x: 0, y: 0 };
        input(e);
        prev = { ...p };
        canvas.setPointerCapture(e.pointerId);
        if (['hue', 'island', 'stones', 'puzzle', 'cloth'].includes(id)) {
            let best = 65;
            drag = -1;
            particles.forEach((q, i) => { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < best) {
                best = d;
                drag = i;
            } });
        }
        if (['ripple', 'tone', 'leaf'].includes(id))
            rings.push({ ...p, r: 2, life: 1 });
        if (id === 'tone')
            onTone(p.x / w);
        if (id === 'orbit' && particles.length < 16) {
            const q = particle(p.x, p.y, rng(3, 7));
            q.vx = -(p.y - h / 2) * .005;
            q.vy = (p.x - w / 2) * .005;
            particles.push(q);
        }
        if (id === 'crystal' && particles.length < 12) {
            const q = particle(p.x, p.y);
            q.life = 0;
            particles.push(q);
        }
        if (id === 'cloud' && particles.length === 0) {
            const q = particle(w * .5, h * .45, 50);
            q.vx = (p.x - w / 2) * .02 + 1;
            particles.push(q);
        }
        interact(true);
        draw(1);
    }
    function move(e: PointerEvent) { if (!down || !e.isPrimary)
        return; prev = { ...p }; input(e); interact(); if (reduced)
        draw(1); }
    function end(e: PointerEvent) {
        down = false;
        if (canvas.hasPointerCapture(e.pointerId))
            canvas.releasePointerCapture(e.pointerId);
        if (id === 'hue' && drag >= 0) {
            const target = clamp(Math.round((p.x - (w / 2 - 100)) / 40), 0, 5);
            const q = particles[drag];
            const other = particles[target];
            const val = q.life;
            q.life = other.life;
            other.life = val;
            particles.forEach((v, i) => { v.x = w / 2 - 100 + i * 40; v.y = h / 2; });
        }
        if (id === 'puzzle' && drag >= 0) {
            const q = particles[drag];
            const tx = w / 2 - 40 + (q.life % 2) * 80, ty = h / 2 - 80 + Math.floor(q.life / 2) * 80;
            if (Math.hypot(q.x - tx, q.y - ty) < 55) {
                q.x = tx;
                q.y = ty;
            }
        }
        if (id === 'cloth' && drag >= 0 && e.type === 'pointerup') {
            const held = particles[drag];
            held.vx += clothThrow.x * .34;
            held.vy += clothThrow.y * .34;
        }
        drag = -1;
        if (reduced)
            draw(0);
    }
    function interact(first = false) {
        touchToy?.touch(p, first);
        if (['vanish', 'kaleido'].includes(id)) {
            marks.push({ a: { ...prev }, b: { ...p }, life: 1, color: colors[Math.floor((t * .15) % colors.length)] });
            if (marks.length > 1800)
                marks.shift();
        }
        if (id === 'window') {
            fc.save();
            fc.globalCompositeOperation = 'destination-out';
            fc.beginPath();
            fc.moveTo(prev.x, prev.y);
            fc.lineTo(p.x + .01, p.y);
            fc.lineCap = 'round';
            fc.lineWidth = 64;
            fc.stroke();
            fc.restore();
        }
        const dx = clamp(p.x - prev.x, -42, 42), dy = clamp(p.y - prev.y, -42, 42);
        surface?.inject(p.x, p.y, dx, dy);
        if (id === 'cloth') clothThrow = { x: dx * .6 + clothThrow.x * .4, y: dy * .6 + clothThrow.y * .4 };
        if (id === 'aurora') {
            auroraCenter += (p.x - auroraCenter) * .28;
            auroraSpeed += clamp(dy * .28, -12, 12);
        }
        if (id === 'boids') for (const bird of particles) {
            const distance = Math.hypot(bird.x - p.x, bird.y - p.y);
            if (distance < 120) {
                const influence = (1 - distance / 120) * .035;
                bird.vx += dx * influence;
                bird.vy += dy * influence;
            }
        }
        if (id === 'particles') for (const q of particles) {
            const dx = q.x - p.x, dy = q.y - p.y;
            const force = Math.exp(-(dx * dx + dy * dy) / 5800);
            q.vx += force * (dx * .034 + clamp(p.x-prev.x, -36, 36) * .22);
            q.vy += force * (dy * .034 + clamp(p.y-prev.y, -36, 36) * .22);
        }
        if (id === 'sand')
            for (let i = 0; i < 14; i++) {
                const x = clamp(Math.floor(p.x / 4) + Math.floor(rng(-4, 5)), 0, gw - 1), y = clamp(Math.floor(p.y / 4) + Math.floor(rng(-3, 3)), 0, gh - 1);
                grid[y * gw + x] = 1 + Math.floor(rng(0, 4));
            }
        if (['island', 'stones', 'puzzle', 'hue'].includes(id) && drag >= 0) {
            particles[drag].x = p.x;
            particles[drag].y = p.y;
        }
        if (id === 'rain')
            particles.forEach(q => { if (Math.abs(q.x - p.x) < 20 && Math.abs(q.y - p.y) < 65) {
                q.x = p.x;
                q.vy += .8;
            } });
        if (id === 'bubble') {
            const hit = particles.find(q => Math.hypot(q.x - p.x, q.y - p.y) < q.r + 8);
            if (hit) {
                rings.push({ x: hit.x, y: hit.y, r: hit.r, life: 1 });
                if (rings.length > 28) rings.shift();
                particles = particles.filter(q => q !== hit);
                for (const other of particles) {
                    const x = other.x - hit.x, y = other.y - hit.y, distance = Math.hypot(x, y);
                    const push = Math.max(0, 1 - distance / 155) * 2.7;
                    other.vx += x / (distance + 1) * push;
                    other.vy += y / (distance + 1) * push;
                }
            }
        }
        if (id === 'leaf' && down) {
            leafX += (p.x - leafX) * .04;
            leafY += (p.y - leafY) * .04;
        }
        if (['ripple', 'leaf'].includes(id) && Math.hypot(p.x - prev.x, p.y - prev.y) > 9 && rings.length < 45)
            rings.push({ ...p, r: 2, life: 1 });
    }
    function draw(dt: number) {
        if (!w || !h)
            return;
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = 1;
        const dark = ['particles', 'fluid', 'boids', 'orbit', 'aurora', 'stars', 'tone', 'kaleido', 'crystal'].includes(id);
        c.fillStyle = dark ? '#172729' : '#ecece2';
        c.fillRect(0, 0, w, h);
        if (touchToy) {
            touchToy.draw(c, dt);
        } else if (surface) {
            surface.render(c, dt, t);
        } else if (id === 'particles') {
            const radius = Math.min(w * .41, h * .32);
            const glow = c.createRadialGradient(w/2,h*.48,0,w/2,h*.48,radius*1.6);
            glow.addColorStop(0,'#234454');
            glow.addColorStop(.56,'#152637');
            glow.addColorStop(1,'#0a111c');
            c.fillStyle=glow;
            c.fillRect(0,0,w,h);
            const rotation=t*.15;
            particles.forEach((q,i) => {
                const latitude=1-2*(i+.5)/particles.length;
                const longitude=i*2.399963+rotation;
                const ring=Math.sqrt(1-latitude*latitude);
                const depth=Math.sin(longitude)*ring;
                const scale=1/(1-depth*.27);
                const tx=w*.5+Math.cos(longitude)*ring*radius*scale;
                const ty=h*.48+latitude*radius*scale;
                q.vx=(q.vx+(tx-q.x)*.028*dt)*Math.pow(.89,dt);
                q.vy=(q.vy+(ty-q.y)*.028*dt)*Math.pow(.89,dt);
                q.x+=q.vx*dt;
                q.y+=q.vy*dt;
                const size=q.r*scale*(.7+(depth+1)*.28);
                c.strokeStyle=depth>.2?'#d8f5db':depth>-.35?'#7cc9be':'#4e719b';
                c.globalAlpha=.32+(depth+1)*.32;
                c.lineWidth=size;
                c.lineCap='round';
                c.beginPath();
                c.moveTo(q.x,q.y);
                c.lineTo(q.x-q.vx*.78+.55,q.y-q.vy*.78);
                c.stroke();
            });
            c.globalAlpha=1;
        } else if (id === 'leaf') {
            const g = c.createLinearGradient(0, 0, w, h);
            g.addColorStop(0, '#b9d1c3');
            g.addColorStop(1, '#527d78');
            c.fillStyle = g;
            c.fillRect(0, 0, w, h);
            for (let y = 10; y < h; y += 17) {
                c.beginPath();
                for (let x = 0; x <= w; x += 8) {
                    const v = Math.sin(x * .022 + t * .3 + y * .04) * 3 + rings.reduce((a, r) => a + Math.sin(Math.hypot(x - r.x, y - r.y) * .09 - r.r * .09) * r.life * 3, 0);
                    c.lineTo(x, y + v);
                }
                c.strokeStyle = '#e6f1db20';
                c.stroke();
            }
            rings = rings.filter(r => r.life > 0);
            rings.forEach(r => { r.r += 1.5 * dt; r.life -= .004 * dt; c.beginPath(); c.ellipse(r.x, r.y, r.r, r.r * .45, 0, 0, TAU); c.strokeStyle = `rgba(235,246,217,${r.life * .55})`; c.lineWidth = 1; c.stroke(); });
            c.save();
            c.translate(leafX + Math.sin(t * .2) * 8, leafY + Math.sin(t * .3) * 4);
            c.rotate(-.45);
            c.beginPath();
            c.ellipse(0, 0, 14, 29, .3, 0, TAU);
            c.fillStyle = '#c6b474';
            c.fill();
            c.beginPath();
            c.moveTo(-7, -26);
            c.lineTo(10, 30);
            c.strokeStyle = '#8f8756';
            c.stroke();
            c.restore();
        }
        else if (id === 'sand') {
            if (down && dt) interact();
            const sandSky = c.createLinearGradient(0,0,0,h);
            sandSky.addColorStop(0,'#f5e0c6');
            sandSky.addColorStop(1,'#ac857d');
            c.fillStyle=sandSky;
            c.fillRect(0,0,w,h);
            if (dt) for (let y=gh-2;y>=0;y--) {
                const direction=Math.random()<.5?-1:1;
                for (let k=0;k<gw;k++) {
                    const x=direction===1?k:gw-1-k, i=y*gw+x, material=grid[i];
                    if (!material) continue;
                    for (const offset of [0,direction,-direction]) {
                        if (x+offset<0 || x+offset>=gw) continue;
                        const target=i+gw+offset, below=grid[target];
                        if (below && !(below===5 && material<5)) continue;
                        grid[target]=material;
                        grid[i]=below;
                        break;
                    }
                    if (material===5 && grid[i]===5 && x-direction>=0 && x-direction<gw && grid[i-direction]===0) {
                        grid[i-direction]=5;
                        grid[i]=0;
                    }
                }
            }
            const pigments=['','#9f5f46','#c98255','#e7af75','#f0cb91','#557c85'];
            for (let i=0;i<grid.length;i++) if (grid[i]) {
                c.fillStyle=pigments[grid[i]];
                c.fillRect((i%gw)*4,Math.floor(i/gw)*4,4,4);
            }
        }
        else if (id === 'cloth') {
            particles.forEach((q, i) => { const targetX = q.ox + Math.sin(t * .7 + i * .09) * 4, targetY = q.oy + Math.sin(t * .5 + i * .1) * 6; q.vx = (q.vx + (targetX - q.x) * .025 * dt) * .87; q.vy = (q.vy + (targetY - q.y) * .025 * dt) * .87; q.x += q.vx * dt; q.y += q.vy * dt; });
            if (down && drag >= 0) {
                const held = particles[drag];
                held.x += (p.x-held.x)*.48;
                held.y += (p.y-held.y)*.48;
            }
            for (let iteration = 0; iteration < 3; iteration++)
                particles.forEach((q, i) => { for (const j of [i % 23 < 22 ? i + 1 : -1, i + 23])
                    if (j >= 0 && j < particles.length) {
                        const b = particles[j], dx = b.x - q.x, dy = b.y - q.y, dist = Math.hypot(dx, dy) || 1, rest = j === i + 1 ? w * .72 / 22 : h * .43 / 16, f = (dist - rest) / dist * .4;
                        if (i !== drag) {
                            q.x += dx * f;
                            q.y += dy * f;
                        }
                        if (j !== drag) {
                            b.x -= dx * f;
                            b.y -= dy * f;
                        }
                    } });
            c.fillStyle='#171c2b';
            c.fillRect(0,0,w,h);
            for (let y=0;y<16;y++) for (let x=0;x<22;x++) {
                const i=y*23+x;
                const a=particles[i], b=particles[i+1], d=particles[i+23], e=particles[i+24];
                const fold=(b.y-a.y)/(Math.abs(b.x-a.x)+5);
                const light=clamp(55+fold*54+19*Math.sin(x*.28+y*.19),23,84);
                c.fillStyle=`hsl(${239+x*1.6+y*.7}, 32%, ${light}%)`;
                c.beginPath();
                c.moveTo(a.x,a.y); c.lineTo(b.x,b.y); c.lineTo(e.x,e.y); c.lineTo(d.x,d.y);
                c.closePath();
                c.fill();
                c.strokeStyle=c.fillStyle;
                c.lineWidth=.8;
                c.stroke();
            }
        }
        else if (id === 'boids') {
            particles.forEach(q => { let ax = 0, ay = 0, n = 0, vx = 0, vy = 0, cx = 0, cy = 0; particles.forEach(b => { if (q === b)
                return; const d = Math.hypot(q.x - b.x, q.y - b.y); if (d < 75) {
                n++;
                cx += b.x;
                cy += b.y;
                vx += b.vx;
                vy += b.vy;
                if (d < 22) {
                    ax += (q.x - b.x) / (d * d + 1) * .9;
                    ay += (q.y - b.y) / (d * d + 1) * .9;
                }
            } }); if (n) {
                ax += (cx / n - q.x) * .0007 + (vx / n - q.vx) * .025;
                ay += (cy / n - q.y) * .0007 + (vy / n - q.vy) * .025;
            } if (down) {
                const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
                if (d < 110) {
                    ax += dx / (d + 1) * .15;
                    ay += dy / (d + 1) * .15;
                }
            } q.vx = clamp(q.vx + ax * dt, -1.8, 1.8); q.vy = clamp(q.vy + ay * dt, -1.8, 1.8); q.x = (q.x + q.vx * dt + w) % w; q.y = (q.y + q.vy * dt + h) % h; c.save(); c.translate(q.x, q.y); c.rotate(Math.atan2(q.vy, q.vx)); c.beginPath(); c.moveTo(-5, -3); c.lineTo(3, 0); c.lineTo(-5, 3); c.strokeStyle = '#bdd1bb'; c.stroke(); c.restore(); });
        }
        else if (id === 'orbit') {
            for (const body of particles) {
                const trail = orbits.get(body) ?? [];
                if (dt > 0) trail.push({x:body.x,y:body.y});
                if (trail.length>75) trail.shift();
                orbits.set(body,trail);
                for (let i=1;i<trail.length;i++) {
                    c.globalAlpha=i/trail.length*.42;
                    c.strokeStyle=body.color;
                    c.lineWidth=1.4;
                    c.beginPath();
                    c.moveTo(trail[i-1].x,trail[i-1].y);
                    c.lineTo(trail[i].x,trail[i].y);
                    c.stroke();
                }
            }
            c.globalAlpha=1;
            circle(w / 2, h / 2, 12, '#e5c599');
            for (const body of particles) {
                const dx = w / 2 - body.x, dy = h / 2 - body.y;
                const center = Math.max(26, Math.hypot(dx, dy));
                body.vx += dx * 75 / (center * center * center) * dt;
                body.vy += dy * 75 / (center * center * center) * dt;
            }
            for (let i = 0; i < particles.length; i++) for (let j = i + 1; j < particles.length; j++) {
                const a = particles[i], b = particles[j];
                const dx = b.x - a.x, dy = b.y - a.y, distance = Math.max(12, Math.hypot(dx, dy));
                const force = dt * .65 / (distance * distance * distance);
                a.vx += dx * b.r ** 2 * force;
                a.vy += dy * b.r ** 2 * force;
                b.vx -= dx * a.r ** 2 * force;
                b.vy -= dy * a.r ** 2 * force;
            }
            for (const body of particles) {
                body.vx = clamp(body.vx, -3, 3);
                body.vy = clamp(body.vy, -3, 3);
                body.x += body.vx * dt;
                body.y += body.vy * dt;
                if (body.x < 0 || body.x > w) { body.x = clamp(body.x, 0, w); body.vx *= -.8; }
                if (body.y < 0 || body.y > h) { body.y = clamp(body.y, 0, h); body.vy *= -.8; }
                const halo = c.createRadialGradient(body.x, body.y, 0, body.x, body.y, body.r * 3);
                halo.addColorStop(0, body.color);
                halo.addColorStop(1, 'transparent');
                c.fillStyle = halo;
                c.fillRect(body.x - body.r * 3, body.y - body.r * 3, body.r * 6, body.r * 6);
                circle(body.x, body.y, body.r, body.color);
            }
            for (let i = particles.length - 1; i >= 0; i--) for (let j = 0; j < i; j++) {
                const a = particles[i], b = particles[j];
                if (Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r) continue;
                const share = a.r ** 2 / (a.r ** 2 + b.r ** 2);
                b.vx += (a.vx - b.vx) * share;
                b.vy += (a.vy - b.vy) * share;
                b.r = Math.min(14, Math.hypot(a.r, b.r));
                particles.splice(i, 1);
                break;
            }
        }
        else if (id === 'magnet') {
            particles.forEach(q => { const tx = down ? p.x : q.ox, ty = down ? p.y : q.oy, dx = tx - q.x, dy = ty - q.y; q.vx = (q.vx + dx * .002 * dt) * .94; q.vy = (q.vy + dy * .002 * dt) * .94; q.x += q.vx * dt; q.y += q.vy * dt; c.save(); c.translate(q.x, q.y); c.rotate(Math.atan2(dy, dx)); c.fillStyle = '#6c8e83'; c.fillRect(-7, -2, 14, 4); c.restore(); });
        }
        else if (id === 'bubble') {
            particles.forEach(q => { q.vx *= Math.pow(.965, dt); q.vy *= Math.pow(.965, dt); q.y += (q.vy - .15) * dt; q.x += (q.vx + Math.sin(t * .4 + q.ox) * .12) * dt; if (q.y < -q.r)
                q.y = h + q.r; const g = c.createRadialGradient(q.x - q.r * .3, q.y - q.r * .3, 1, q.x, q.y, q.r); g.addColorStop(0, '#ffffff80'); g.addColorStop(.8, '#d4d8e010'); g.addColorStop(1, '#94afb380'); circle(q.x, q.y, q.r, g as unknown as string); c.beginPath(); c.arc(q.x - 2, q.y - 2, q.r * .8, 3.6, 4.8); c.strokeStyle = '#ffffffc0'; c.lineWidth = 2; c.stroke(); });
            rings = rings.filter(ring => ring.life > 0);
            for (const ring of rings) {
                ring.r += dt * .8;
                ring.life -= dt * .035;
                c.strokeStyle = `rgba(165,186,193,${Math.max(0, ring.life) * .68})`;
                c.lineWidth = 1.3;
                c.beginPath();
                c.arc(ring.x, ring.y, ring.r, 0, TAU);
                c.stroke();
            }
        }
        else if (id === 'rain') {
            landscape();
            track.globalCompositeOperation = 'destination-out';
            track.fillStyle = `rgba(0,0,0,${Math.min(.06, dt * .023)})`;
            track.fillRect(0, 0, w, h);
            track.globalCompositeOperation = 'source-over';
            track.strokeStyle = '#f0faff45';
            track.lineCap = 'round';
            for (const drop of particles) {
                track.lineWidth = Math.max(1, drop.r * .75);
                track.beginPath();
                track.moveTo(drop.x, drop.y);
                track.lineTo(drop.x, drop.y - Math.max(2, drop.vy * 5));
                track.stroke();
            }
            c.drawImage(glassTracks, 0, 0, w, h);
            c.fillStyle = '#dce8e7a0';
            c.fillRect(0, 0, w, h);
            particles.forEach(q => { q.vy = Math.min(2, q.vy + .008 * q.r * dt); q.y += Math.max(0, q.vy) * dt; if (q.y > h) {
                q.y = -10;
                q.x = rng(0, w);
                q.vy = 0;
            } c.beginPath(); c.ellipse(q.x, q.y, q.r * .7, q.r * 1.3, 0, 0, TAU); c.fillStyle = '#f2f8f575'; c.fill(); c.strokeStyle = '#5d817d70'; c.stroke(); });
            for (let i = particles.length - 1; i >= 0; i--)
                for (let j = 0; j < i; j++)
                    if (Math.hypot(particles[i].x - particles[j].x, particles[i].y - particles[j].y) < particles[i].r + particles[j].r) {
                        particles[j].r = Math.min(12, Math.hypot(particles[i].r, particles[j].r));
                        particles[j].vy += .1;
                        particles[i].x = rng(0, w);
                        particles[i].y = -20;
                        particles[i].r = rng(2, 4);
                    }
        }
        else if (id === 'crystal') {
            particles.forEach(q => { q.life = Math.min(1, q.life + dt * .006); c.save(); c.translate(q.x, q.y); c.strokeStyle = '#b8d6ce'; c.lineWidth = 1; for (let k = 0; k < 6; k++) {
                c.rotate(TAU / 6);
                c.beginPath();
                c.moveTo(0, 0);
                c.lineTo(0, -70 * q.life);
                for (let j = 1; j < 5; j++) {
                    const y = -j * 13 * q.life;
                    c.moveTo(0, y);
                    c.lineTo(-j * 4 * q.life, y - 12 * q.life);
                    c.moveTo(0, y);
                    c.lineTo(j * 4 * q.life, y - 12 * q.life);
                }
                c.stroke();
            } c.restore(); });
        }
        else if (id === 'aurora') {
            const target = down ? (p.y - h * .5) * .47 : 0;
            auroraSpeed = (auroraSpeed + (target - auroraBend) * .022 * dt) * Math.pow(.91, dt);
            auroraBend += auroraSpeed * dt;
            for (let j = 0; j < 32; j++) {
                c.beginPath();
                for (let x = 0; x <= w; x += 6) {
                    const y = h * .45 + Math.sin(x * .009 + t * .13 + j * .03) * h * .15 + Math.cos(x * .018 - j * .06) * 22 + Math.exp(-Math.pow((x - auroraCenter) / 110, 2)) * auroraBend;
                    c.lineTo(x, y + j * 2);
                }
                c.strokeStyle = `hsla(${145 + j * 2},38%,68%,${.06 + Math.sin(j / 32 * Math.PI) * .18})`;
                c.lineWidth = 2;
                c.stroke();
            }
        }
        else if (['vanish', 'kaleido'].includes(id)) {
            marks = marks.filter(m => m.life > 0);
            marks.forEach(m => { m.life -= dt / (60 * 9); c.globalAlpha = m.life; c.strokeStyle = m.color; c.lineWidth = 2.5; c.lineCap = 'round'; const count = id === 'kaleido' ? 12 : 1; for (let i = 0; i < count; i++) {
                c.save();
                if (count > 1) {
                    c.translate(w / 2, h / 2);
                    c.rotate(Math.floor(i / 2) * TAU / 6);
                    c.scale(i % 2 ? -1 : 1, 1);
                    c.translate(-w / 2, -h / 2);
                }
                c.beginPath();
                c.moveTo(m.a.x, m.a.y);
                c.lineTo(m.b.x, m.b.y);
                c.stroke();
                c.restore();
            } });
            c.globalAlpha = 1;
        }
        else if (id === 'window') {
            landscape();
            c.drawImage(frost, 0, 0, w, h);
        }
        else if (id === 'hue') {
            particles.forEach((q, i) => { c.fillStyle = `hsl(${150 + q.life * 13},25%,${38 + q.life * 6}%)`; c.beginPath(); c.roundRect(q.x - 18, q.y - 72, 36, 144, 10); c.fill(); if (i === drag) {
                c.strokeStyle = '#fff';
                c.lineWidth = 2;
                c.stroke();
            } });
        }
        else if (id === 'island') {
            c.fillStyle = '#cbded7';
            c.fillRect(0, 0, w, h);
            c.beginPath();
            c.ellipse(w * .5, h * .52, w * .4, h * .22, 0, 0, TAU);
            c.fillStyle = '#d9d2a8';
            c.fill();
            particles.forEach(q => { if (q.life === 0) {
                c.fillStyle = '#7f6c50';
                c.fillRect(q.x - 3, q.y, 6, 25);
                circle(q.x, q.y - 8, 18, '#648674');
                circle(q.x - 8, q.y, 13, '#749783');
            }
            else if (q.life === 1) {
                c.beginPath();
                c.ellipse(q.x, q.y, 18, 12, -.2, 0, TAU);
                c.fillStyle = '#9caaa1';
                c.fill();
            }
            else {
                c.strokeStyle = '#708b68';
                c.beginPath();
                c.moveTo(q.x, q.y + 18);
                c.lineTo(q.x, q.y);
                c.stroke();
                for (let k = 0; k < 5; k++)
                    circle(q.x + Math.cos(k * TAU / 5) * 7, q.y + Math.sin(k * TAU / 5) * 7, 5, '#d6a394');
                circle(q.x, q.y, 4, '#ebd69c');
            } });
        }
        else if (id === 'stones') {
            c.fillStyle = '#d4d6c7';
            c.fillRect(0, h * .83, w, h * .17);
            particles.forEach((q, i) => { if (i !== drag) {
                q.vy += .12 * dt;
                q.y += q.vy * dt;
                const floor = h * .83 - q.r * .6;
                if (q.y > floor) {
                    q.y = floor;
                    q.vy = 0;
                }
                particles.forEach((b, j) => { if (i !== j && q.y < b.y && Math.abs(q.x - b.x) < q.r + b.r - 12 && q.y + q.r * .6 > b.y - b.r * .6) {
                    q.y = b.y - (q.r + b.r) * .6;
                    q.vy = 0;
                    if (Math.abs(q.x - b.x) > b.r * .65)
                        q.x += Math.sign(q.x - b.x) * .2 * dt;
                } });
            }
            else
                q.vy = 0; c.beginPath(); c.ellipse(q.x, q.y, q.r, q.r * .6, Math.sin(i) * .15, 0, TAU); c.fillStyle = ['#82948b', '#9ca79b', '#b6b6a4'][i % 3]; c.fill(); });
        }
        else if (id === 'puzzle') {
            c.strokeStyle = '#a5b8a650';
            c.strokeRect(w / 2 - 80, h / 2 - 120, 160, 240);
            particles.forEach(q => { const col = q.life % 2, row = Math.floor(q.life / 2); c.save(); c.beginPath(); c.rect(q.x - 40, q.y - 40, 80, 80); c.clip(); c.translate(q.x - 40 - col * 80, q.y - 40 - row * 80); const g = c.createLinearGradient(0, 0, 0, 240); g.addColorStop(0, '#b7ccc7'); g.addColorStop(1, '#f0d9ae'); c.fillStyle = g; c.fillRect(0, 0, 160, 240); circle(115, 55, 20, '#f9e5b4'); for (let j = 0; j < 3; j++) {
                c.beginPath();
                c.moveTo(0, 240);
                for (let x = 0; x <= 160; x += 5)
                    c.lineTo(x, 140 + j * 30 + Math.sin(x * .025 + j) * 25);
                c.lineTo(160, 240);
                c.fillStyle = ['#95ab92', '#6e9581', '#456e65'][j];
                c.fill();
            } c.restore(); c.strokeStyle = '#f5f3ed'; c.lineWidth = 2; c.strokeRect(q.x - 40, q.y - 40, 80, 80); });
        }
        else if (id === 'tone') {
            for (let i = 0; i < 5; i++) {
                c.fillStyle = `hsla(${150 + i * 20},30%,65%,.06)`;
                c.fillRect(i * w / 5, 0, w / 5, h);
            }
            rings = rings.filter(r => r.life > 0);
            rings.forEach(r => { r.r += dt * 2; r.life -= dt * .006; c.globalAlpha = r.life; circle(r.x, r.y, r.r, '#adcdb866'); c.globalAlpha = 1; });
        }
        else if (id === 'cloud') {
            c.fillStyle = '#ccdcd9';
            c.fillRect(0, 0, w, h);
            const q = particles[0];
            if (q) {
                q.x += q.vx * dt * .3;
                q.y -= dt * .03;
            }
            const x = q ? q.x : w * .5, y = q ? q.y : h * .45;
            circle(x - 30, y, 35, '#f8f6eb');
            circle(x, y - 16, 45, '#f8f6eb');
            circle(x + 40, y + 2, 30, '#f8f6eb');
        }
        else if (id === 'stars') {
            particles.forEach(q => { const dx = down ? (p.x - w / 2) * .04 : Math.sin(t * .04) * 3, dy = down ? (p.y - h / 2) * .04 : 0; circle((q.x + dx + w) % w, (q.y + dy + h) % h, q.r * .5, '#dbe1c6'); });
        }
        else if (id === 'nature') {
            c.fillStyle = '#ccddd7';
            c.fillRect(0, 0, w, h);
            circle(w * .7, h * .28, 26, '#f1dfbb');
            for (let j = 0; j < 7; j++) {
                c.beginPath();
                c.moveTo(0, h);
                for (let x = 0; x <= w + 8; x += 8)
                    c.lineTo(x, h * (.46 + j * .06) + Math.sin(x * .012 + t * .25 + j * .7) * 12);
                c.lineTo(w, h);
                c.fillStyle = `hsl(${167 + j * 2},20%,${64 - j * 4}%)`;
                c.fill();
            }
        }
        else
            landscape();
    }
    function frame(now: number) { if (disposed)
        return; if (reduced && now - last < 66) {
        raf = requestAnimationFrame(frame);
        return;
    } const dt = Math.min((now - last) / 16.667, 2) * (reduced ? .12 : 1); last = now; t += dt / 60; draw(dt); raf = requestAnimationFrame(frame); }
    function visibility() { cancelAnimationFrame(raf); down = false; last = performance.now(); if (!document.hidden && !disposed)
        raf = requestAnimationFrame(frame); }
    function keyboard(e: KeyboardEvent) {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter'].includes(e.key))
            return;
        e.preventDefault();
        if (p.x < 0)
            p = { x: w / 2, y: h / 2 };
        prev = { ...p };
        const movable = ['cloth', 'island', 'stones', 'puzzle', 'hue'].includes(id);
        if (movable && particles.length) {
            if (e.key === 'Enter' || e.key === ' ')
                keyboardItem = (keyboardItem + 1) % particles.length;
            drag = keyboardItem % particles.length;
            p = { x: particles[drag].x, y: particles[drag].y };
            prev = { ...p };
        }
        p.x = clamp(p.x + (e.key === 'ArrowRight' ? 18 : e.key === 'ArrowLeft' ? -18 : 0), 0, w);
        p.y = clamp(p.y + (e.key === 'ArrowDown' ? 18 : e.key === 'ArrowUp' ? -18 : 0), 0, h);
        down = true;
        interact();
        if (['ripple', 'tone'].includes(id))
            rings.push({ ...p, r: 2, life: 1 });
        if (id === 'tone')
            onTone(p.x / w);
        if (id === 'crystal' && particles.length < 12) {
            const q = particle(p.x, p.y);
            q.life = 0;
            particles.push(q);
        }
        if (id === 'orbit' && particles.length < 16) {
            const q = particle(p.x, p.y);
            q.vx = .9;
            q.vy = -.7;
            particles.push(q);
        }
        if (id === 'bubble' && particles.length)
            particles.splice(keyboardItem++ % particles.length, 1);
        if (id === 'cloud' && !particles.length) {
            const q = particle(w / 2, h * .45, 50);
            q.vx = 1;
            particles.push(q);
        }
        if (id === 'hue' && drag >= 0) {
            const target = (drag + (e.key === 'ArrowLeft' ? 5 : 1)) % 6;
            const life = particles[drag].life;
            particles[drag].life = particles[target].life;
            particles[target].life = life;
            particles.forEach((q, i) => { q.x = w / 2 - 100 + i * 40; q.y = h / 2; });
        }
        for (let i = 0; i < 8; i++)
            draw(1);
        down = false;
        drag = -1;
    }
    canvas.addEventListener('pointerdown', begin);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('keydown', keyboard);
    document.addEventListener('visibilitychange', visibility);
    const observer = new ResizeObserver(setup);
    observer.observe(canvas);
    setup();
    last = performance.now();
    raf = requestAnimationFrame(frame);
    return { dispose() { disposed = true; surface?.dispose(); cancelAnimationFrame(raf); observer.disconnect(); document.removeEventListener('visibilitychange', visibility); canvas.removeEventListener('pointerdown', begin); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', end); canvas.removeEventListener('pointercancel', end); canvas.removeEventListener('keydown', keyboard); } };
}
