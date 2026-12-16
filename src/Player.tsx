import { useEffect, useRef, useState } from 'react';
import { createEngine } from './engine';
import type { Activity } from './content';
import type { Settings } from './settings';
import Art from './Art';
import { fluidFallback } from './gpuModes';
import { useBreathWind } from './useBreathWind';
export function CanvasPlayer({ activity, reduced, settings }: {
    activity: Activity;
    reduced: boolean;
    settings: Settings;
}) {
    const ref = useRef<HTMLCanvasElement>(null);
    const wind = useBreathWind();
    const [cpu, setCpu] = useState(false);
    const fallbackKey = fluidFallback[activity.rendererKey as keyof typeof fluidFallback];
    const fire = activity.id === 'rest-hearth';
    const runGpu = !cpu && (fire || (!reduced && fallbackKey !== undefined));
    useEffect(() => {
        if (!runGpu) return;
        const canvas = ref.current!;
        let aborted = false;
        let dispose: (() => void) | undefined;
        (async () => {
            try {
                const mount = fire
                    ? (await import('./patchHearth.js')).mountPatchHearth
                    : (await import('./gpuFluids')).mountGpuFluid;
                if (aborted) return;
                dispose = fire
                    ? (mount as typeof import('./patchHearth.js').mountPatchHearth)(canvas, reduced, wind.readWind)
                    : (mount as typeof import('./gpuFluids').mountGpuFluid)(canvas, activity.rendererKey, reduced);
                canvas.dataset.renderer = 'webgl';
            } catch {
                if (!aborted) {
                    canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
                    setCpu(true);
                }
            }
        })();
        return () => { aborted = true; dispose?.(); };
    }, [activity.rendererKey, fire, reduced, runGpu, wind.readWind]);
    useEffect(() => {
        if (runGpu) return;
        if (ref.current) ref.current.dataset.renderer = "canvas";
        let audio: AudioContext | undefined;
        let voices = 0;
        const engine = createEngine(ref.current!, fallbackKey ?? activity.rendererKey, reduced, (x) => {
            if (!settings.soundEnabled || voices >= 5)
                return;
            try {
                audio ??= new AudioContext();
                void audio.resume();
                const oscillator = audio.createOscillator(), gain = audio.createGain();
                const notes = [261.63, 293.66, 329.63, 392, 440];
                oscillator.frequency.value = notes[Math.min(4, Math.floor(x * 5))];
                oscillator.type = 'sine';
                const now = audio.currentTime;
                gain.gain.setValueAtTime(0, now);
                gain.gain.linearRampToValueAtTime(settings.volume * .25, now + .03);
                gain.gain.exponentialRampToValueAtTime(.0001, now + 1.3);
                oscillator.connect(gain);
                gain.connect(audio.destination);
                oscillator.start();
                oscillator.stop(now + 1.35);
                voices++;
                oscillator.onended = () => { voices--; oscillator.disconnect(); gain.disconnect(); };
            }
            catch { /* Audio is optional. */ }
        }, wind.readWind);
        const hide = () => { if (document.hidden)
            void audio?.suspend(); };
        document.addEventListener('visibilitychange', hide);
        return () => { engine.dispose(); document.removeEventListener('visibilitychange', hide); void audio?.close(); };
    }, [activity, fallbackKey, reduced, runGpu, settings.soundEnabled, settings.volume, wind.readWind]);
    return <>
        <canvas key={runGpu ? "gpu" : "canvas"} ref={ref} className="play-canvas" tabIndex={0} aria-label={`${activity.title}. ${activity.instruction} 방향키와 엔터로도 조작할 수 있습니다.`}/>
        {activity.id === 'rest-hearth' && <div className="hearth-input">
            <button type="button" onClick={() => void wind.toggle()} aria-pressed={wind.state === 'on'}>
                {wind.state === 'on' ? '마이크 끄기' : wind.state === 'starting' ? '마이크 연결 취소' : '입으로 바람 보내기'}
            </button>
            {wind.state === 'on' && <span role="status">가볍게 후 불어봐요.</span>}
            {wind.state === 'unavailable' && <span role="status">화면을 쓸어도 바람이 불어요.</span>}
        </div>}
    </>;
}
export function Breath({ wave, reduced }: {
    wave?: boolean;
    reduced: boolean;
}) {
    const [elapsed, setElapsed] = useState(0);
    useEffect(() => { let frame = 0, last = performance.now(), accumulated = 0; const tick = (now: number) => { if (!document.hidden)
        accumulated += Math.min(now - last, 100); last = now; setElapsed(accumulated / 1000); frame = requestAnimationFrame(tick); }; frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame); }, []);
    const phase = elapsed % 10, inhale = phase < 4, amount = inhale ? phase / 4 : 1 - (phase - 4) / 6;
    return <div className={`breathing ${wave ? 'wave' : ''}`}><div className="breath-halo" style={{ transform: `scale(${reduced ? 1 : .75 + amount * .3})` }}/><div className="breath-orb" style={{ transform: `scale(${reduced ? 1 : .72 + amount * .28})` }}/><div className="breath-label"><h1>{inhale ? '들이쉬기' : '내쉬기'}</h1><p>편안한 만큼만, 평소의 호흡으로.</p></div><p className="safety">불편하거나 어지러우면 멈추고 편하게 쉬세요.</p></div>;
}
export function RestGuide({ kind }: {
    kind: string;
}) {
    const steps = kind === 'rest-release' ? ['손의 힘을 가볍게 풀기.', '턱을 편안하게 놓기.', '어깨의 힘을 살짝 빼기.'] : kind === 'rest-body' ? ['발바닥에 닿는 바닥 느끼기.', '손에 닿는 감촉 느끼기.', '등을 받치는 곳 느끼기.'] : ['눈에 보이는 색 하나.', '주변에서 들리는 소리 하나.', '가까운 물건의 질감 하나.'];
    const [step, setStep] = useState(0);
    return <div className="guide"><Art theme="senses"/><h1>{steps[step]}</h1><p>{kind === 'rest-release' ? '통증 없는 편한 자세로.' : '불편하면 주변 사물을 바라보세요.'}</p><button className="text-button" onClick={() => setStep((step + 1) % steps.length)}>다른 부위 살펴보기</button></div>;
}
