import { describe, it, expect } from 'vitest';
import { choose, activities, playable } from './content';
import { validateSettings, storageKey, readSettings, writeSettings, defaults } from './settings';
import { shouldReroll } from './gesture';
describe('콘텐츠 선택', () => {
    it('비허용 실외 활동을 제외한다', () => { for (let i = 0; i < 3000; i++)
        expect(choose(activities, [], false).environment).not.toBe('outdoor'); });
    it('최근 다섯 개를 피한다', () => { let recent: string[] = []; for (let i = 0; i < 1000; i++) {
        const a = choose(activities, recent, true);
        expect(recent).not.toContain(a.id);
        recent = [...recent, a.id].slice(-5);
    } });
    it('빈 그룹과 후보 부족을 처리한다', () => { const a = playable[0], b = playable[1]; expect(choose([a, b], [a.id, b.id], true, () => .5).id).toBe(a.id); expect(choose([a], [a.id], true).id).toBe(a.id); expect(() => choose([], [], true)).toThrow(); });
    it('카드 개수와 독립된 그룹 가중치를 적용한다', () => { let state = 42; const rng = () => ((state = (state * 1664525 + 1013904223) >>> 0) / 4294967296); const counts: Record<string, number> = {}; for (let i = 0; i < 20000; i++) {
        const g = choose(activities, [], true, rng).group;
        counts[g] = (counts[g] || 0) + 1;
    } expect(counts.toy / 20000).toBeCloseTo(.3, 1); expect(counts.mission / 20000).toBeCloseTo(.3, 1); expect(counts.creative / 20000).toBeCloseTo(.15, 1); expect(counts.rest / 20000).toBeCloseTo(.15, 1); expect(counts.imagine / 20000).toBeCloseTo(.1, 1); });
    it('전체 활동에 고유 ID와 근거가 있다', () => { expect(new Set(activities.map(a => a.id)).size).toBe(activities.length); expect(playable).toHaveLength(30); expect(activities.every(a => a.evidenceIds.length > 0)).toBe(true); });
});
describe('설정 개인정보 경계', () => {
    it('허용한 값만 남기고 잘못된 값을 정규화한다', () => { expect(validateSettings({ soundEnabled: 'true', volume: Infinity, thought: '비밀', reducedMotion: 'wrong' })).toEqual(defaults); expect(validateSettings({ volume: 10 })).toMatchObject({ volume: 1 }); expect(Object.keys(validateSettings({ photo: 'image' }))).not.toContain('photo'); });
    it('저장소 차단 시에도 기본값과 메모리 설정으로 동작한다', () => { Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); } } }); expect(readSettings()).toEqual(defaults); expect(() => writeSettings(defaults)).not.toThrow(); expect(storageKey).toBe('ddanjit.settings.v1'); });
});
describe('리롤 제스처', () => {
    it('수직 우세와 거리 임계값, 취소 상태를 지킨다', () => { expect(shouldReroll(2, 76)).toBe(true); expect(shouldReroll(0, 74)).toBe(false); expect(shouldReroll(90, 80)).toBe(false); expect(shouldReroll(0, -100)).toBe(false); expect(shouldReroll(0, 100, true)).toBe(false); });
});
