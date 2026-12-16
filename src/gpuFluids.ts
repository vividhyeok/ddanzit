import { createFluid, custom, dye, threshold } from '@dilukangelo/fluidkit';

import { fluidFallback } from './gpuModes';

type Mode = keyof typeof fluidFallback;

const currentShader = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uDye;
uniform sampler2D uVelocity;
uniform vec2 texelSize;
uniform float uTime;
out vec4 fragColor;
void main() {
    vec2 flow = texture(uVelocity, vUv).xy;
    vec2 p = vUv + clamp(flow * .0012, -.08, .08);
    float strands = pow(.5 + .5 * sin(p.x * 69. + sin(p.y * 25. + uTime * .15) * 2.), 8.);
    float braid = pow(.5 + .5 * sin(p.y * 45. + cos(p.x * 22. - uTime * .15) * 2.), 12.);
    vec3 ink = 1. - exp(-max(texture(uDye, vUv).rgb, 0.) * 3.);
    vec3 base = mix(vec3(.025,.082,.122), vec3(.11,.32,.35), exp(-8. * length(vUv - vec2(.53,.47))));
    fragColor = vec4(base + vec3(.25,.57,.54) * (strands * .14 + braid * .12) + ink * .47, 1.);
}`;

const vortexShader = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uDye;
out vec4 fragColor;
vec3 stone(vec3 color, vec2 point, vec2 center, float radius) {
    vec2 q = (point - center) / radius;
    float r = length(q);
    float cover = 1. - smoothstep(.91, 1.05, r);
    vec3 n = normalize(vec3(q, sqrt(max(0., 1. - r*r))));
    float light = max(0., dot(n, normalize(vec3(-.51, -.35, .76))));
    return mix(color, vec3(.052,.066,.088) + vec3(.16,.20,.22)*light, cover);
}
void main() {
    vec2 point = vec2(vUv.x, 1. - vUv.y) * vec2(128.,256.);
    vec3 dyeColor = 1. - exp(-max(texture(uDye, vUv).rgb, 0.) * 1.6);
    vec3 color = vec3(.036,.054,.085) + dyeColor * vec3(.75,.64,.62);
    color = stone(color, point, vec2(47.,102.), 13.);
    color = stone(color, point, vec2(84.,142.), 17.);
    color = stone(color, point, vec2(53.,183.), 9.);
    fragColor = vec4(color,1.);
}`;

export function mountGpuFluid(canvas: HTMLCanvasElement, key: string, reduced: boolean) {
    if (reduced) throw new Error('Use the lower motion renderer');
    const mode = key as Mode;
    const vortex = mode === 'toy-vortex';
    const molten = mode === 'toy-molten';
    const prism = mode === 'creative-prism';
    const current = mode === 'toy-current';
    const colors = molten ? [[.72, .42, .14]] : prism ? [[.63, .09, .35], [.08, .59, .73], [.67, .59, .13]] :
        [[.16, .51, .58], [.48, .21, .61], [.63, .34, .24]];
    let color = 0;
    let last: { x: number; y: number } | undefined;
    let pointer: number | undefined;
    let obstruction: HTMLCanvasElement | undefined;
    const fluid = createFluid(canvas, {
        simResolution: 85,
        dyeResolution: 320,
        pressureIterations: 15,
        curl: molten ? 8 : vortex ? 38 : 29,
        densityDissipation: molten ? .56 : .88,
        velocityDissipation: molten ? 2.9 : 1.35,
        render: molten ? threshold({
            background: '#1b171c',
            levels: [{ cutoff: .02, color: '#4c282b' }, { cutoff: .07, color: '#b86f43' }, { cutoff: .16, color: '#edb476' }],
            outline: { color: '#ffe0a8', width: 1.5, opacity: .65 }, softness: 2,
            lighting: { strength: .64, specular: .82, direction: [-.6, -.3] },
        }) : current ? custom({ frag: currentShader }) : vortex ? custom({ frag: vortexShader }) : dye({
            background: '#110f22', brightness: prism ? 1.58 : 1.42,
            glow: prism ? .48 : .26, glowRadius: 14,
        }),
        emitters: { pointer: false },
    });
    if (vortex) {
        obstruction = document.createElement('canvas');
        obstruction.width = 128; obstruction.height = 256;
        const context = obstruction.getContext('2d')!;
        context.fillStyle = '#fff';
        for (const [x, y, r] of [[47, 102, 13], [84, 142, 17], [53, 183, 9]]) {
            context.beginPath(); context.arc(x, y, r, 0, Math.PI * 2); context.fill();
        }
        fluid.setObstacle(obstruction);
    }
    function splat(x: number, y: number, dx: number, dy: number) {
        const pigment = colors[color % colors.length];
        fluid.splat(x, y, dx, dy, { color: [pigment[0], pigment[1], pigment[2]], radius: molten ? .54 : current ? .29 : .37 });
    }
    function coordinates(e: PointerEvent) {
        const box = canvas.getBoundingClientRect();
        return { x: Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)),
            y: Math.max(0, Math.min(1, 1 - (e.clientY - box.top) / box.height)) };
    }
    function press(e: PointerEvent) {
        if (!e.isPrimary) return;
        pointer = e.pointerId;
        color++;
        last = coordinates(e);
        canvas.setPointerCapture(pointer);
        splat(last.x, last.y, 45, 0);
    }
    function move(e: PointerEvent) {
        if (e.pointerId !== pointer || !last) return;
        const p = coordinates(e);
        const dx = (p.x - last.x), dy = (p.y - last.y);
        if (Math.hypot(dx, dy) < .003) return;
        splat(p.x, p.y, Math.max(-470, Math.min(470, dx * 5900)), Math.max(-470, Math.min(470, dy * 5900)));
        last = p;
    }
    function release() { pointer = undefined; last = undefined; }
    let x = .5, y = .52;
    function keyPress(e: KeyboardEvent) {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter'].includes(e.key)) return;
        e.preventDefault();
        const dx = e.key === 'ArrowRight' ? .045 : e.key === 'ArrowLeft' ? -.045 : 0;
        const dy = e.key === 'ArrowUp' ? .045 : e.key === 'ArrowDown' ? -.045 : 0;
        x = Math.max(.05, Math.min(.95, x + dx)); y = Math.max(.05, Math.min(.95, y + dy));
        if (!dx && !dy) color++;
        splat(x, y, dx * 4500, dy * 4500);
    }
    splat(.42, .58, 50, 12);
    color++;
    splat(.59, .44, -38, 42);
    canvas.addEventListener('pointerdown', press);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('lostpointercapture', release);
    canvas.addEventListener('keydown', keyPress);
    return () => {
        canvas.removeEventListener('pointerdown', press);
        canvas.removeEventListener('pointermove', move);
        canvas.removeEventListener('pointerup', release);
        canvas.removeEventListener('pointercancel', release);
        canvas.removeEventListener('lostpointercapture', release);
        canvas.removeEventListener('keydown', keyPress);
        fluid.destroy();
        canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
    };
}
