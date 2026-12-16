import seed from '../ddanjit_codex_pack/seed/activities.json' with { type: 'json' };
export type Group = 'toy' | 'creative' | 'mission' | 'rest' | 'imagine';
export type Activity = {
    id: string;
    group: Group;
    title: string;
    instruction?: string;
    environment: string;
    evidenceIds: string[];
    rendererKey: string;
    localAssetId?: string;
    canPlayMuted: boolean;
};
const entries = [
    ['toy-particles', '입자 구체', '손끝으로 흩트려 보기.', 'R02,R08'],
    ['toy-fluid', '흐르는 색', '손끝으로 색을 흘려보기.', 'R02'],
    ['toy-ripple', '물결', '수면을 가볍게 건드리기.', 'R02,R07'],
    ['toy-sand', '모래', '손끝에서 모래를 흘려보기.', 'R02'],
    ['toy-cloth', '빛의 천', '천을 살짝 당겼다 놓기.', 'R02,R08'],
    ['toy-boids', '새 떼', '새들 사이로 손을 움직이기.', 'R02,R08'],
    ['toy-orbit', '작은 우주', '빈 곳을 눌러 작은 별 만들기.', 'R02,R08'],
    ['toy-magnet', '자석', '손끝으로 작은 조각 모으기.', 'R02'],
    ['toy-bubble', '비눗방울', '방울을 가볍게 톡.', 'R02'],
    ['toy-rain', '유리창의 비', '손끝으로 물길 내기.', 'R02,R07'],
    ['toy-crystal', '결정', '빈 곳을 눌러 결정 피우기.', 'R02,R08'],
    ['toy-aurora', '오로라', '빛의 커튼을 천천히 움직이기.', 'R02,R08'],
    ['creative-kaleido', '만화경', '손끝으로 대칭 무늬 그리기.', 'R02,R09'],
    ['creative-window', '창문 닦기', '손끝으로 흐린 창문 닦기.', 'R02'],
    ['creative-hue', '색 이어 붙이기', '색 조각을 끌어 자리를 바꾸기.', 'R01,R02'],
    ['creative-island', '작은 섬', '나무와 돌, 꽃을 옮겨보기.', 'R01,R09'],
    ['creative-stones', '돌 쌓기', '돌을 끌어 천천히 쌓기.', 'R01,R02'],
    ['creative-puzzle', '조각', '조각을 끌어 풍경 이어보기.', 'R01,R02'],
    ['creative-tone', '소리 그림', '화면을 톡, 빛으로 소리 그리기.', 'R01,R02'],
    ['creative-vanish', '사라지는 그림', '잠깐 머물다 사라지는 선 그리기.', 'R09,R10'],
    ['creative-weave', '실 그림', '손끝으로 색실을 엮어보기.', 'R09'],
    ['creative-tiles', '뒤집는 색', '스치듯 지나가며 조각 뒤집기.', 'R02'],
    ['creative-garden', '손끝 정원', '손이 닿는 곳마다 꽃 피우기.', 'R09'],
    ['creative-connect', '내 별자리', '점과 점을 이어 밤하늘 그리기.', 'R09'],
    ['toy-windmills', '종이 바람개비', '가까이 스치면 바람개비가 돌아요.', 'R02'],
    ['toy-marbles', '유리구슬', '구슬을 밀어 서로 부딪치게 해봐요.', 'R02'],
    ['toy-pendulum', '흔들리는 추', '끝의 추를 당겼다가 놓아봐요.', 'R02'],
    ['creative-rosette', '번지는 빛무늬', '선을 그리면 여덟 방향으로 빛이 번져요.', 'R09'],
    ['toy-strings', '물결 실', '한 줄을 스치면 옆줄까지 흔들려요.', 'R02'],
    ['toy-oil', '물 위의 기름', '위에서 기름을 붓고, 수면을 저어봐요.', 'R02'],
    ['creative-dyes', '물감이 만나는 곳', '다른 쪽에서 선을 그어 색을 섞어봐요.', 'R09'],
    ['toy-dew', '이슬 모으기', '이슬을 밀어 다른 방울과 만나게 해봐요.', 'R02'],
    ['creative-paperink', '종이가 먹는 잉크', '종이에 닿은 잉크가 번지는 걸 보세요.', 'R09'],
    ['toy-embers', '따뜻한 불씨', '작은 불씨 사이로 바람을 보내봐요.', 'R02'],
    ['creative-prism', '빛깔 연기', '다른 쪽에서 빛을 끌어 서로 감아봐요.', 'R09'],
    ['toy-molten', '녹은 금속', '빛나는 액체를 밀어 얇게 펼쳐봐요.', 'R02'],
    ['toy-current', '굴절하는 물빛', '물빛을 저어 바닥의 빛무늬를 비틀어봐요.', 'R02,R07'],
    ['toy-vortex', '소용돌이 사이', '물감을 밀어 그 속의 흐름을 살펴봐요.', 'R02'],
    ['rest-hearth', '장작불', '불씨가 사그라들면 손끝으로 바람을 보내요.', 'R07,R12'],
    ['rest-dusk', '저녁 호수', '물 위로 잔잔한 빛을 보내봐요.', 'R07,R12'],
    ['rest-cloudsea', '산 위의 구름', '손을 움직여 구름 너머를 바라봐요.', 'R07,R08'],
    ['rest-fireflies', '반딧불 밤', '작은 빛 사이로 손을 지나가 봐요.', 'R07,R12'],
    ['rest-breath', '편하게 숨쉬기', '', 'R03,R04'],
    ['rest-wave', '파도에 맞춰 숨쉬기', '', 'R03,R04'],
    ['rest-release', '힘 빼기', '통증 없는 편한 자세로.', 'R11'],
    ['rest-body', '닿는 감각', '불편하면 주변 사물을 바라보세요.', 'R10'],
    ['rest-senses', '가까운 감각', '주변에서 하나씩 발견하기.', 'R10'],
    ['rest-cloud', '구름 보내기', '구름을 한 번 밀어 보내기.', 'R10'],
    ['rest-leaf', '흐르는 잎', '나뭇잎을 천천히 밀어보기.', 'R07,R10'],
    ['rest-nature', '잔잔한 바다', '잠깐 바라보기.', 'R07'],
    ['rest-stars', '별빛', '손끝으로 시선을 옮겨보기.', 'R08'],
    ['rest-still', '고요', '아무것도 하지 않아도 되는 풍경.', 'R01,R12'],
];
export const playable: Activity[] = entries.map(([id, title, instruction, refs]) => ({ id, title, instruction, group: id.split('-')[0] as Group, environment: 'any', evidenceIds: refs.split(','), rendererKey: id, canPlayMuted: true }));
export const activities: Activity[] = [...playable, ...seed as Activity[]];
export const evidenceActivities: Activity[] = [...playable, ...(seed as Activity[]).filter((a, i, all) => all.findIndex(b => b.group === a.group && b.localAssetId === a.localAssetId) === i)];
export const weights: Record<Group, number> = { toy: 30, mission: 30, rest: 15, creative: 15, imagine: 10 };
export function choose(items: Activity[], recent: string[], outdoor: boolean, rng = Math.random): Activity {
    const allowed = items.filter(a => outdoor || a.environment !== 'outdoor');
    if (!allowed.length)
        throw new Error('선택 가능한 활동이 없습니다.');
    let pool = allowed.filter(a => !recent.includes(a.id));
    if (!pool.length)
        pool = allowed.filter(a => a.id !== recent.at(-1));
    if (!pool.length)
        pool = allowed;
    const groups = (Object.keys(weights) as Group[]).filter(g => pool.some(a => a.group === g));
    let n = rng() * groups.reduce((s, g) => s + weights[g], 0);
    let group = groups.at(-1)!;
    for (const g of groups) {
        n -= weights[g];
        if (n < 0) {
            group = g;
            break;
        }
    }
    const candidates = pool.filter(a => a.group === group);
    return candidates[Math.min(candidates.length - 1, Math.floor(rng() * candidates.length))];
}
