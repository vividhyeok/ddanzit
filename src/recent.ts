const key = 'ddanjit.recent.v1';

export function readRecent(): string[] {
    try {
        const stored: unknown = JSON.parse(sessionStorage.getItem(key) ?? '[]');
        return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string').slice(-50) : [];
    } catch {
        return [];
    }
}

export function rememberRecent(ids: string[]): void {
    try {
        sessionStorage.setItem(key, JSON.stringify(ids.slice(-50)));
    } catch {
        // The in-memory history still works if storage is unavailable.
    }
}
