import { useCallback, useEffect, useRef, useState } from 'react';

type Input = { audio: AudioContext; stream: MediaStream; analyser: AnalyserNode; samples: Float32Array<ArrayBuffer> };

export function useBreathWind() {
    const input = useRef<Input | undefined>(undefined);
    const generation = useRef(0);
    const [state, setState] = useState<'off' | 'starting' | 'on' | 'unavailable'>('off');
    const stop = useCallback(() => {
        generation.current++;
        const current = input.current;
        input.current = undefined;
        current?.stream.getTracks().forEach(track => track.stop());
        if (current?.audio.state !== 'closed') void current?.audio.close().catch(() => {});
    }, []);
    useEffect(() => {
        const onHide = () => {
            if (document.hidden) { stop(); setState('off'); }
        };
        document.addEventListener('visibilitychange', onHide);
        return () => { document.removeEventListener('visibilitychange', onHide); stop(); };
    }, [stop]);

    const toggle = async () => {
        if (state === 'on' || state === 'starting') {
            stop();
            setState('off');
            return;
        }
        if (!navigator.mediaDevices?.getUserMedia || typeof AudioContext === 'undefined') {
            setState('unavailable');
            return;
        }
        const request = ++generation.current;
        setState('starting');
        let stream: MediaStream | undefined;
        let audio: AudioContext | undefined;
        let keep = false;
        try {
            // Resume under the same tap that opened the microphone prompt.
            audio = new AudioContext();
            const resume = audio.resume().catch(() => {});
            stream = await navigator.mediaDevices.getUserMedia({
                audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
            });
            await resume;
            if (request !== generation.current || document.hidden) return;
            const analyser = audio.createAnalyser();
            analyser.fftSize = 512;
            audio.createMediaStreamSource(stream).connect(analyser);
            input.current = { audio, stream, analyser, samples: new Float32Array(analyser.fftSize) };
            keep = true;
            setState('on');
        } catch {
            if (request === generation.current) setState('unavailable');
        } finally {
            if (!keep) {
                stream?.getTracks().forEach(track => track.stop());
                if (audio?.state !== 'closed') void audio?.close().catch(() => {});
            }
        }
    };

    const readWind = useCallback(() => {
        const current = input.current;
        if (!current) return 0;
        current.analyser.getFloatTimeDomainData(current.samples);
        let power = 0, changes = 0, previous = 0;
        for (const sample of current.samples) {
            power += sample * sample;
            if ((sample > 0) !== (previous > 0)) changes++;
            previous = sample;
        }
        const rms = Math.sqrt(power / current.samples.length);
        const broadband = Math.min(1, changes / 35);
        return Math.min(1, Math.max(0, (rms - .018) * 10) * broadband);
    }, []);
    return { state, toggle, readWind };
}
