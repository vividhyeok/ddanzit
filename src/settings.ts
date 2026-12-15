export type Settings = {
    soundEnabled: boolean;
    volume: number;
    hapticsEnabled: boolean;
    reducedMotion: 'system' | 'on' | 'off';
    outdoorEnabled: boolean;
    firstHintSeen: boolean;
};
export const defaults: Settings = { soundEnabled: false, volume: 0.25, hapticsEnabled: true, reducedMotion: 'system', outdoorEnabled: true, firstHintSeen: false };
export const storageKey = 'ddanjit.settings.v1';
export function validateSettings(value: unknown): Settings {
    const s = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
    return { soundEnabled: typeof s.soundEnabled === 'boolean' ? s.soundEnabled : defaults.soundEnabled, volume: typeof s.volume === 'number' && Number.isFinite(s.volume) ? Math.max(0, Math.min(1, s.volume)) : defaults.volume, hapticsEnabled: typeof s.hapticsEnabled === 'boolean' ? s.hapticsEnabled : defaults.hapticsEnabled, outdoorEnabled: typeof s.outdoorEnabled === 'boolean' ? s.outdoorEnabled : true, firstHintSeen: s.firstHintSeen === true, reducedMotion: ['system', 'on', 'off'].includes(String(s.reducedMotion)) ? s.reducedMotion as Settings['reducedMotion'] : 'system' };
}
export function readSettings(): Settings { try {
    return validateSettings(JSON.parse(localStorage.getItem(storageKey) || '{}'));
}
catch {
    return { ...defaults };
} }
export function writeSettings(s: Settings) { try {
    localStorage.setItem(storageKey, JSON.stringify(validateSettings(s)));
}
catch { /* Private mode: in-memory React state remains usable. */ } }
