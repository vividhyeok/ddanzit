import * as THREE from 'three';
import { FireLayer } from './vendor/patch-fire/fire/index.js';
import { makeCampfire, makeGround, uni } from './vendor/patch-fire/dressing.js';

export function mountPatchHearth(canvas, reduced, readWind) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('Floating point targets unavailable');
    const renderer = new THREE.WebGLRenderer({ canvas, context: gl });
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#100e19');
    scene.add(new THREE.HemisphereLight('#8e9acd', '#2e2025', .75));
    scene.add(makeGround());
    const dressing = makeCampfire();
    scene.add(dressing.set);
    const camera = new THREE.PerspectiveCamera(49, 1, .1, 60);
    camera.position.set(2.15, 1.65, 3.45);
    camera.lookAt(0, .45, 0);
    const layer = new FireLayer(renderer, { resolution: reduced ? .35 : .44, samples: 0, bloom: .27, exposure: .89 });
    const fire = layer.add({ type: 'campfire', position: [0, 0, 0], intensity: .85, shadow: false, smoke: .67 });
    scene.add(fire);
    let raf = 0, previous = 0, gust = 0, direction = 0, held = false, disposed = false;
    let downX = 0;

    function resize() {
        const { clientWidth: w, clientHeight: h } = canvas;
        if (!w || !h) return;
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.15, 900 / Math.max(w, h)));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.fov = camera.aspect < .55 ? 53 : 44;
        camera.updateProjectionMatrix();
    }
    function frame(now) {
        if (disposed || document.hidden || gl.isContextLost()) return;
        raf = requestAnimationFrame(frame);
        if (previous && now - previous < (reduced ? 58 : 25)) return;
        const dt = previous ? Math.min(.05, (now - previous) / 1000) : 0;
        previous = now;
        const breath = readWind();
        const air = Math.max(gust, held ? .19 : 0, breath);
        const target = .14 + Math.min(1, air) * 1.25;
        fire.intensity += (target - fire.intensity) * (target > fire.intensity ? dt * 3.4 : dt * .21);
        fire.wind = Math.min(.56, air * .35);
        fire.windDirection = direction;
        gust *= Math.exp(-dt * 1.8);
        uni.uFlicker.value = .19 + fire.intensity * .68;
        uni.uAsh.value = 1;
        uni.uK.value = fire.size;
        layer.update(dt * (reduced ? .38 : 1));
        layer.render(scene, camera);
    }
    const press = e => { held = true; downX = e.clientX; gust = .78; canvas.setPointerCapture(e.pointerId); };
    const move = e => {
        if (!held) return;
        const dx = e.clientX - downX;
        downX = e.clientX;
        if (Math.abs(dx) > 2) direction = dx > 0 ? 0 : Math.PI;
        gust = Math.min(1, gust + .12);
    };
    const release = () => { held = false; };
    const key = e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); gust = .9; }
    };
    const visibility = () => {
        cancelAnimationFrame(raf);
        held = false;
        previous = 0;
        if (!document.hidden && !disposed) raf = requestAnimationFrame(frame);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    canvas.addEventListener('pointerdown', press);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('lostpointercapture', release);
    canvas.addEventListener('keydown', key);
    canvas.addEventListener('webglcontextrestored', visibility);
    document.addEventListener('visibilitychange', visibility);
    raf = requestAnimationFrame(frame);
    return () => {
        disposed = true;
        cancelAnimationFrame(raf);
        observer.disconnect();
        document.removeEventListener('visibilitychange', visibility);
        canvas.removeEventListener('pointerdown', press);
        canvas.removeEventListener('pointermove', move);
        canvas.removeEventListener('pointerup', release);
        canvas.removeEventListener('pointercancel', release);
        canvas.removeEventListener('lostpointercapture', release);
        canvas.removeEventListener('keydown', key);
        canvas.removeEventListener('webglcontextrestored', visibility);
        layer.remove(fire);
        for (const target of [layer.rtScene, layer.rtComposite, layer.rtFire, ...layer.rtDown, ...layer.rtUp]) target.dispose();
        for (const material of [layer.compositeMaterial, layer.bloomFirst, layer.bloomDown, layer.bloomUp,
            layer.finalMaterial, layer.emberMaterial, layer.burstMaterial]) material.dispose();
        layer.fsMesh.geometry.dispose();
        scene.traverse(object => {
            object.geometry?.dispose();
            if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
            else object.material?.dispose();
        });
        renderer.dispose();
        renderer.forceContextLoss();
    };
}
