import { test, expect, type Page } from '@playwright/test';
import { playable, activities, evidenceActivities } from '../src/content';
async function openActivity(page: Page, id: string) {
    const target = activities.find(a => a.id === id)!;
    const groupRoll = { toy: .15, mission: .45, rest: .675, creative: .825, imagine: .95 }[target.group];
    const pool = activities.filter(a => a.group === target.group);
    const itemRoll = (pool.findIndex(a => a.id === id) + .3) / pool.length;
    await page.addInitScript(({ groupRoll, itemRoll }) => { let i = 0, state = 617; Math.random = () => { if (i++ < 4)
        return i % 2 ? groupRoll : itemRoll; state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; }; }, { groupRoll, itemRoll });
    if (page.url().startsWith('http')) await page.evaluate(() => sessionStorage.removeItem('ddanjit.recent.v1'));
    await page.goto('/');
    await expect(page.locator('[data-activity]')).toHaveAttribute('data-activity', id);
}
test('모든 Canvas 놀이의 실제 입력과 캡처', async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: 390, height: 844 });
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    for (const a of playable.filter(a => a.group !== 'rest')) {
        await openActivity(page, a.id);
        const canvas = page.locator('canvas');
        await expect(canvas).toBeVisible();
        const box = (await canvas.boundingBox())!;
        const before = await canvas.screenshot();
        let x = box.x + box.width * .5, y = box.y + box.height * .5;
        if (a.id === 'creative-island') {
            x = box.x + box.width * .25;
            y = box.y + box.height * .4;
        }
        if (a.id === 'creative-stones') {
            x = box.x + box.width * .19;
            y = box.y + box.height * .79 - 17;
            await page.waitForTimeout(380);
        }
        if (a.id === 'toy-pendulum') {
            x = box.x + box.width / 2 - 62;
            y = box.y + box.height * .25 + Math.min(box.height * .39, box.width * .65);
        }
        if (a.id === 'creative-puzzle') {
            x = box.x + box.width * .27;
            y = box.y + box.height * .35;
        }
        if (a.id === 'toy-cloth') {
            x = box.x + box.width * .5;
            y = box.y + box.height * .45;
        }
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + 50, y + 65, { steps: 12 });
        await page.mouse.up();
        await page.waitForTimeout(250);
        const after = await canvas.screenshot();
        expect(before.equals(after), a.id + ' must react').toBe(false);
        await expect(page.locator('[data-activity]')).toHaveAttribute('data-activity', a.id);
        await page.screenshot({ path: `public/evidence/${a.id}.png` });
    }
    expect(errors).toEqual([]);
});
test('휴식, 미션·상상 화면과 근거용 실제 캡처', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const a of evidenceActivities.filter(a => a.group !== 'toy' && a.group !== 'creative')) {
        await openActivity(page, a.id);
        await page.waitForTimeout(150);
        await page.screenshot({ path: `public/evidence/${a.id}.png` });
    }
});
test('상단 제스처·취소·캔버스 분리·설정·호흡·뒤로가기', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openActivity(page, 'toy-ripple');
    const before = await page.locator('[data-activity]').getAttribute('data-activity');
    await page.mouse.move(195, 35);
    await page.mouse.down();
    await page.mouse.move(195, 85, { steps: 4 });
    await page.mouse.up();
    await expect(page.locator('[data-activity]')).toHaveAttribute('data-activity', before!);
    await page.mouse.move(195, 35);
    await page.mouse.down();
    await page.mouse.move(310, 125, { steps: 4 });
    await page.mouse.up();
    await expect(page.locator('[data-activity]')).toHaveAttribute('data-activity', before!);
    await page.locator('header').dispatchEvent('pointerdown', { pointerId: 33, isPrimary: true, clientX: 195, clientY: 35 });
    await page.locator('header').dispatchEvent('pointercancel', { pointerId: 33 });
    await expect(page.locator('[data-activity]')).toHaveAttribute('data-activity', before!);
    await page.mouse.move(195, 35);
    await page.mouse.down();
    await page.mouse.move(195, 145, { steps: 7 });
    await page.mouse.up();
    await expect(page.locator('[data-activity]')).not.toHaveAttribute('data-activity', before!);
    await page.getByRole('button', { name: '설정', exact: true }).click();
    await page.getByRole('switch', { name: '소리', exact: true }).check();
    await page.getByRole('switch', { name: '실외 활동', exact: true }).uncheck();
    await page.getByLabel('움직임 줄이기').selectOption('on');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('ddanjit.settings.v1')!));
    expect(Object.keys(stored).sort()).toEqual(['soundEnabled', 'volume', 'hapticsEnabled', 'reducedMotion', 'outdoorEnabled', 'firstHintSeen'].sort());
    await page.getByRole('button', { name: '이렇게 만든 이유' }).click();
    await page.getByRole('button', { name: '입자 구체' }).click();
    await expect(page.getByText('자율적인 즐거움을 위한 설계 가설입니다.', { exact: false })).toBeVisible();
    await page.getByRole('button', { name: '뒤로', exact: true }).click();
    await page.getByRole('button', { name: '뒤로', exact: true }).click();
    await page.getByRole('button', { name: '뒤로', exact: true }).click();
    await page.getByRole('button', { name: '바로 호흡하기' }).click();
    await expect(page.getByRole('heading', { name: '들이쉬기' })).toBeVisible();
    await expect(page.getByText('불편하거나 어지러우면 멈추고 편하게 쉬세요.')).toBeVisible();
    await page.goBack();
    await expect(page.locator('[data-activity]')).toBeVisible();
});
test('오프라인 재실행·리롤·호흡·설정, 외부 자동 요청 없음', async ({ page, context }) => {
    const external: string[] = [];
    page.on('request', r => { if (!r.url().startsWith('http://127.0.0.1:4173'))
        external.push(r.url()); });
    await page.goto('/');
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.reload();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('[data-activity]')).toBeVisible();
    await page.keyboard.press('Alt+r');
    await page.getByRole('button', { name: '바로 호흡하기' }).click();
    await expect(page.locator('.breath-label')).toBeVisible();
    await page.getByRole('button', { name: '호흡 중단하고 돌아가기' }).click();
    await page.getByRole('button', { name: '설정', exact: true }).click();
    await expect(page.getByRole('switch', { name: '소리', exact: true })).toBeVisible();
    expect(external).toEqual([]);
    await context.setOffline(false);
});
test('모바일 세 크기·데스크톱·확대·저장소 차단', async ({ page }) => {
    await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked'); } }); });
    for (const size of [{ width: 360, height: 780 }, { width: 390, height: 844 }, { width: 412, height: 915 }, { width: 1440, height: 1000 }]) {
        await page.setViewportSize(size);
        await page.goto('/');
        await expect(page.locator('[data-activity]')).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.getByRole('button', { name: '설정', exact: true }).click();
        await page.getByRole('switch', { name: '소리', exact: true }).check();
        await expect(page.getByRole('switch', { name: '소리', exact: true })).toBeChecked();
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => document.documentElement.style.fontSize = '200%');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('같은 탭을 새로고침해도 최근 활동은 다시 나오지 않는다', async ({ page }) => {
    const seen = new Set<string>();
    await page.addInitScript(() => { Math.random = () => .12; });
    await page.goto('/');
    for (let i = 0; i < 8; i++) {
        const activity = page.locator('[data-activity]');
        await expect(activity).toBeVisible();
        const id = (await activity.getAttribute('data-activity'))!;
        expect(seen.has(id)).toBe(false);
        seen.add(id);
        await page.waitForFunction(id => JSON.parse(sessionStorage.getItem('ddanjit.recent.v1') || '[]').includes(id), id);
        await page.reload();
    }
});

test('모바일 화면 아래에서 다음 활동을 한 번에 연다', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await openActivity(page, 'toy-particles');
    const next = page.getByRole('button', { name: '다른 딴짓' });
    await expect(next).toBeInViewport();
    const box = (await next.boundingBox())!;
    expect(box.y).toBeGreaterThan(500);
    expect(box.height).toBeGreaterThanOrEqual(48);
    await next.click();
    await expect(page.locator('[data-activity]')).not.toHaveAttribute('data-activity', 'toy-particles');
    await expect(next).toBeFocused();
});
