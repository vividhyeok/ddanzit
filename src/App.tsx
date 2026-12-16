import { useCallback, useEffect, useRef, useState } from 'react';
import { activities, choose, evidenceActivities, type Activity } from './content';
import { readSettings, writeSettings, type Settings } from './settings';
import { readRecent, rememberRecent } from './recent';
import { shouldReroll } from './gesture';
import { CanvasPlayer, Breath, RestGuide } from './Player';
import Art from './Art';
import evidence from './evidence.json';
import notices from '../THIRD_PARTY_NOTICES.md?raw';
type Page = 'play' | 'breath' | 'settings' | 'why' | 'licenses';
function Icon({ kind }: {
    kind: 'settings' | 'breath' | 'back';
}) { return <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{kind === 'settings' ? <><path d="m9.3 3-.6 2.2-2 .9-2-.7-2 3.4 1.6 1.6v2.3l-1.6 1.6 2 3.5 2.1-.7 2 .9.5 2.2h4l.6-2.2 2-.9 2 .7 2-3.5-1.6-1.6v-2.3l1.6-1.6-2-3.4-2.1.7-2-.9L13.3 3Z"/><circle cx="11.3" cy="11.4" r="3.2"/></> : kind === 'breath' ? <><path d="M3 8h11c4 0 4-5 1-5-2 0-2.5 1-2.5 2M3 12h15c4 0 4 6 0 6-2 0-2.5-1-2.5-2M3 16h6c4 0 4 5 1 5"/></> : <path d="m14 5-7 7 7 7"/>}</svg>; }
export default function App() {
    const [settings, setSettings] = useState(readSettings), [page, setPage] = useState<Page>('play'), [current, setCurrent] = useState<Activity>(() => choose(activities, readRecent(), readSettings().outdoorEnabled)), [pull, setPull] = useState(0), [fading, setFading] = useState(false), [osMotion, setOsMotion] = useState(matchMedia('(prefers-reduced-motion: reduce)').matches), [detail, setDetail] = useState<string | null>(null);
    const history = useRef<string[]>([...readRecent(), current.id]), start = useRef<{
        x: number;
        y: number;
        id: number;
        cancelled: boolean;
        vibrated: boolean;
    } | null>(null), lock = useRef(false), transitionTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined), backRef = useRef<HTMLButtonElement>(null), settingsRef = useRef<HTMLButtonElement>(null), breathRef = useRef<HTMLButtonElement>(null), previousPage = useRef<Page>('play');
    const reduced = settings.reducedMotion === 'on' || (settings.reducedMotion === 'system' && osMotion);
    const update = useCallback((patch: Partial<Settings>) => setSettings(s => { const next = { ...s, ...patch }; writeSettings(next); return next; }), []);
    const reroll = useCallback(() => { if (lock.current || page !== 'play')
        return; lock.current = true; setFading(true); transitionTimer.current = setTimeout(() => { const next = choose(activities, history.current, settings.outdoorEnabled); history.current = [...history.current, next.id].slice(-50); setCurrent(next); update({ firstHintSeen: true }); setFading(false); lock.current = false; }, reduced ? 0 : 190); }, [page, settings.outdoorEnabled, reduced, update]);
    useEffect(() => rememberRecent(history.current), [current.id]);
    useEffect(() => () => clearTimeout(transitionTimer.current), []);
    useEffect(() => { const m = matchMedia('(prefers-reduced-motion: reduce)'); const change = () => setOsMotion(m.matches); m.addEventListener('change', change); return () => m.removeEventListener('change', change); }, []);
    useEffect(() => { window.history.replaceState({ page: 'play' }, ''); const pop = (e: PopStateEvent) => { setDetail(null); setPage(e.state?.page || 'play'); }; window.addEventListener('popstate', pop); return () => window.removeEventListener('popstate', pop); }, []);
    useEffect(() => { if (window.history.state?.page !== page)
        window.history.pushState({ page }, ''); }, [page]);
    useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === 'Escape') {
        if (detail)
            setDetail(null);
        else if (page !== 'play')
            window.history.back();
    } if (e.altKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        reroll();
    } }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, [reroll, detail, page]);
    useEffect(() => { if (page !== 'play')
        backRef.current?.focus();
    else if (previousPage.current !== 'play') {
        (previousPage.current === 'breath' ? breathRef : settingsRef).current?.focus();
    } previousPage.current = page; }, [page]);
    useEffect(() => { if (!settings.outdoorEnabled && current.environment === 'outdoor') {
        const next = choose(activities, history.current, false);
        history.current = [...history.current, next.id].slice(-50);
        setCurrent(next);
    } }, [settings.outdoorEnabled, current]);
    const back = () => { if (detail) {
        setDetail(null);
        return;
    } window.history.back(); };
    const interactive = current.group === 'toy' || current.group === 'creative' || (current.group === 'rest' && !['rest-breath', 'rest-wave', 'rest-release', 'rest-body', 'rest-senses'].includes(current.id));
    const currentEvidence = detail ? activities.find(a => a.id === detail) : undefined;
    return <div className={`app ${reduced ? 'reduced' : ''} ${page === 'play' && interactive ? 'full-play' : ''}`}>
 <header className="header" onPointerDown={e => { if (page !== 'play' || (e.target as HTMLElement).closest('button'))
        return; if (start.current) {
        start.current.cancelled = true;
        return;
    } start.current = { x: e.clientX, y: e.clientY, id: e.pointerId, cancelled: !e.isPrimary, vibrated: false }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={e => { const s = start.current; if (!s || e.pointerId !== s.id)
        return; const dx = e.clientX - s.x, dy = e.clientY - s.y; setPull(s.cancelled || Math.abs(dx) > Math.max(14, dy / 1.3) ? 0 : 112 * (1 - Math.exp(-Math.max(0, dy) / 112))); if (shouldReroll(dx, dy, s.cancelled) && !s.vibrated) {
        s.vibrated = true;
        if (settings.hapticsEnabled)
            try {
                navigator.vibrate?.(12);
            }
            catch { /* Optional hardware. */ }
    } }} onPointerUp={e => { const s = start.current; if (!s || s.id !== e.pointerId)
        return; if (shouldReroll(e.clientX - s.x, e.clientY - s.y, s.cancelled))
        reroll(); start.current = null; setPull(0); if (e.currentTarget.hasPointerCapture(e.pointerId))
        e.currentTarget.releasePointerCapture(e.pointerId); }} onPointerCancel={() => { start.current = null; setPull(0); }} onLostPointerCapture={() => { start.current = null; setPull(0); }}>
 {page === 'play' ? <><button ref={settingsRef} className="icon-button" aria-label="설정" onClick={() => setPage('settings')}><Icon kind="settings"/></button><div className="pull-zone" tabIndex={0} role="slider" aria-label="새 활동. 위에서 아래로 당기거나 방향키 아래, Alt R을 누르세요." aria-valuemin={0} aria-valuemax={1} aria-valuenow={pull > 40 ? 1 : 0} onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        reroll();
    } }}><span className="handle" style={{ transform: `translateY(${pull * .3}px) scaleX(${1 + pull * .006})` }}/></div><button ref={breathRef} className="icon-button" aria-label="바로 호흡하기" onClick={() => setPage('breath')}><Icon kind="breath"/></button></> : <><button ref={backRef} className="icon-button" aria-label={page === 'breath' ? '호흡 중단하고 돌아가기' : '뒤로'} onClick={back}><Icon kind="back"/></button><span className="page-title">{page === 'settings' ? '설정' : page === 'why' ? '이렇게 만든 이유' : page === 'licenses' ? '오픈소스 라이선스' : ''}</span><span className="header-spacer"/></>}
 </header>
 {page === 'play' && <main className={`activity ${interactive ? 'immersive' : ''} ${fading ? 'leaving' : pull ? 'dragging' : 'settling'}`} data-activity={current.id} style={{ transform: `translateY(${reduced ? 0 : pull}px)` }} key={current.id}>
 {interactive ? <><div className="canvas-wrap"><CanvasPlayer activity={current} reduced={reduced} settings={settings}/></div><div className="activity-caption"><h1 className="sr-only">{current.title}</h1><p>{current.instruction}</p></div></> : current.id === 'rest-breath' || current.id === 'rest-wave' ? <Breath reduced={reduced} wave={current.id === 'rest-wave'}/> : ['rest-release', 'rest-body', 'rest-senses'].includes(current.id) ? <RestGuide key={current.id} kind={current.id}/> : <div className="card-scene">{current.group === 'imagine' && <p className="imagine-invitation">잠깐, 혼자 생각해 봐요.</p>}<Art theme={current.localAssetId}/><h1>{current.title}</h1></div>}
 </main>}
 {page === 'play' && <footer className="play-actions">
     <button className="next-activity" type="button" aria-disabled={fading} onClick={reroll}>
         다른 딴짓 <span aria-hidden="true">→</span>
     </button>
 </footer>}
 {page === 'breath' && <main className="activity"><Breath reduced={reduced}/></main>}
 {page === 'settings' && <main className="settings content"><div className="setting-section"><label className="setting-row"><span>소리</span><input type="checkbox" role="switch" checked={settings.soundEnabled} onChange={e => update({ soundEnabled: e.target.checked })}/></label>{settings.soundEnabled && <label className="setting-row"><span>음량</span><input aria-label="음량" type="range" min="0" max="1" step=".05" value={settings.volume} onChange={e => update({ volume: Number(e.target.value) })}/></label>}<label className="setting-row"><span>손끝 진동</span><input type="checkbox" role="switch" checked={settings.hapticsEnabled} onChange={e => update({ hapticsEnabled: e.target.checked })}/></label><label className="setting-row"><span>움직임 줄이기</span><select value={settings.reducedMotion} onChange={e => update({ reducedMotion: e.target.value as Settings['reducedMotion'] })}><option value="system">기기 설정에 맞게</option><option value="on">켜기</option><option value="off">끄기</option></select></label><label className="setting-row"><span>실외 활동</span><input type="checkbox" role="switch" checked={settings.outdoorEnabled} onChange={e => update({ outdoorEnabled: e.target.checked })}/></label></div><div className="setting-section"><button className="setting-link" onClick={() => setPage('why')}>이렇게 만든 이유 <span>›</span></button><button className="setting-link" onClick={() => setPage('licenses')}>오픈소스 라이선스 <span>›</span></button></div><div className="about"><span className="wordmark">딴짓.</span><p>일상 여가용 앱이며 치료나 전문 지원을 대체하지 않습니다. 불편해지면 언제든 중단할 수 있습니다.</p><p>설정은 이 기기에 저장합니다. 최근에 본 항목은 같은 탭에서만 기억합니다.</p><p>처음 온라인으로 연 뒤 오프라인에서도 사용할 수 있습니다. 브라우저의 캐시를 지우면 온라인 연결이 다시 필요합니다.</p><p className="shortcut">다른 활동은 하단 버튼이나 Alt + R로 열 수 있습니다.</p></div></main>}
 {page === 'why' && <main className="content evidence">{currentEvidence ? <><h1>{currentEvidence.title}</h1><EvidenceImage activity={currentEvidence}/><p>{explain(currentEvidence)}</p><p>자율적인 즐거움을 위한 설계 가설입니다. 이 앱의 활동 자체가 스트레스를 줄이는지는 직접 검증하지 않았습니다.</p>{currentEvidence.evidenceIds.map(id => { const r = evidence.find(r => r.id === id); return r && <article key={id}><h2>{r.name}</h2><p>{r.description}</p><a href={r.url} target="_blank" rel="noreferrer">연구 원문 보기</a></article>; })}</> : <><p className="intro">짧은 놀이와 잠깐의 휴식을, 스스로 고를 수 있도록 만들었습니다. 연구에서 얻은 아이디어와 실제로 확인된 결과는 구분합니다.</p>{evidenceActivities.map(a => <button key={a.id} className="setting-link" onClick={() => setDetail(a.id)}>{a.title}<span>›</span></button>)}<p>어려움이 계속되거나 일상에 영향을 준다면 가까운 정신건강 전문가 또는 지역 정신건강복지센터에 도움을 요청할 수 있습니다.</p></>}</main>}
 {page === 'licenses' && <main className="content licenses"><pre>{notices}</pre></main>}
 </div>;
}
function EvidenceImage({ activity }: {
    activity: Activity;
}) { const [failed, setFailed] = useState(false); return failed ? <p className="capture-note">이 활동의 실제 화면 캡처는 아직 없습니다.</p> : <img className="evidence-capture" src={`${import.meta.env.BASE_URL}evidence/${activity.id}.png`} alt={`${activity.title} 실제 실행 화면`} onError={() => setFailed(true)}/>; }
function explain(a: Activity) {
    const descriptions: Record<string, string> = {
        'toy-particles': '입자가 손끝에서 흩어졌다가 구형으로 돌아옵니다. 완성이나 정답 없이 손의 움직임에 집중하는 놀이입니다.',
        'toy-fluid': '손의 움직임에 따라 색과 속도를 더합니다. 격자 위에서 잉크가 이동하고 퍼지며, 손을 뗀 뒤에도 흐름이 잦아듭니다.',
        'toy-sand': '손끝에서 내려온 모래가 아래로 떨어져 쌓입니다. 작은 알갱이들의 이동을 직접 바꿀 수 있습니다.',
        'rest-leaf': '손끝 가까이 생긴 물결이 나뭇잎을 밀고, 잎은 물 위에서 방향을 틀며 서서히 떠갑니다.',
        'toy-dew': '손을 대면 생기는 이슬을 다른 방울로 밀면 한 방울로 합쳐집니다. 손을 놓고도 잠시 움직입니다.',
        'creative-paperink': '종이 결을 따라 젖은 잉크가 번집니다. 수분이 줄어들어도 스며든 자국은 남습니다.',
        'toy-embers': '손이 스쳐 지나간 방향으로 작은 불씨들이 흩어지고, 천천히 다시 위로 떠오릅니다.',
        'rest-hearth': '불꽃이 천천히 잦아들고, 손끝이나 마이크로 바람을 보내면 불씨에서 다시 올라옵니다. 마이크는 켠 동안 입력의 크기와 파형만 이 기기에서 읽습니다.',
        'toy-oil': '기름방울이 컵의 수면에 닿아 잠깐 잠겼다가 떠오릅니다. 표면에서 방울이 합쳐져 유막이 커지고, 빠르게 저으면 유막이 작은 방울로 나뉩니다.',
        'creative-dyes': '화면의 왼쪽, 가운데, 오른쪽에서 시작한 손짓이 각각 다른 염료를 흘립니다. 염료 두 가지가 같은 곳에 퍼지면 흡수하는 색이 겹쳐 다른 빛깔이 생깁니다.',
        'toy-rain': '손을 그은 자리에 물길이 잠깐 남습니다. 빗방울이 길을 타고 흐르거나 다른 방울과 합쳐지고, 저녁 골목의 빛이 방울 안에서 굴절됩니다.',
        'toy-marbles': '구슬을 밀면 맞닿은 다른 구슬도 움직입니다. 크기에 따라 무게가 다르고, 테두리에 닿으면 튕겨 돌아옵니다.',
        'toy-pendulum': '추를 당겨 놓으면 줄을 따라 흔들리며 옆 추에 움직임을 전달합니다.',
        'creative-rosette': '손으로 그린 궤적이 여덟 방향에 비치고, 선이 밖으로 천천히 번지다 사라집니다.',
        'toy-strings': '손을 스친 실에서 파동이 시작되어 서로 연결된 옆 실로 이어집니다.',
        'toy-ripple': '손끝의 방향에 따라 수면에 잔물결과 흐름이 생깁니다. 여러 물결이 겹쳐 빛을 바꾸고, 남은 흐름을 따라 떠 있는 잎이 밀려납니다.',
        'creative-window': '손가락으로 흐린 창을 닦으면 풍경이 드러납니다. 끝내야 하는 시간이나 완성률은 없습니다.',
        'creative-tone': '손의 위치에 따라 다섯 음과 빛이 반응합니다. 소리는 기본으로 꺼져 있으며, 설정에서 켠 뒤 화면을 누르면 합성음이 납니다.',
        'creative-hue': '색 조각을 끌어 자리를 바꿉니다. 조화로운 순서를 탐색하되 정답이나 오답을 판정하지 않습니다.',
        'rest-breath': '들이쉬기 약 4초, 내쉬기 약 6초로 크기가 변합니다. 연구의 호흡법을 그대로 재현한 것은 아니며, 자신의 편한 호흡을 우선합니다.',
        'rest-wave': '파도의 색감으로 4초 들숨, 6초 날숨을 안내합니다. 불편하면 평소 호흡으로 돌아가거나 즉시 중단할 수 있습니다.',
        'rest-nature': '직접 그린 절차적 바다를 관찰합니다. 실제 자연환경이나 자연음 녹음과 같은 효과를 주장하지 않습니다.',
        'toy-cloth': '천의 작은 점들은 이웃과 거리를 유지하려고 움직입니다. 잡아당긴 뒤 부드럽게 돌아오는 촉감을 화면에서 탐색하도록 만들었습니다.',
        'toy-boids': '새들은 가까운 이웃과 간격을 두고 방향을 맞춥니다. 손끝을 피했다가 다시 모이는 작은 집단의 움직임을 관찰할 수 있습니다.',
        'toy-orbit': '누른 곳에 별이 생기고 중심을 향한 힘에 따라 움직입니다. 가까워진 별은 합쳐지며 경쟁이나 목표 없이 작은 계를 만들 수 있습니다.',
        'toy-magnet': '손끝이 자석처럼 조각을 끌어당깁니다. 손을 떼면 각 조각이 제자리로 돌아오며 모으고 흩는 동작을 반복할 수 있습니다.',
        'toy-bubble': '방울은 닿으면 사라지고 나머지는 천천히 떠갑니다. 없앤 개수를 세거나 새로운 방울을 보상으로 주지 않습니다.',
        'toy-crystal': '화면을 누르면 여섯 방향의 가지가 천천히 자랍니다. 제한된 크기에서 성장이 멈추어 결과를 조용히 바라볼 수 있습니다.',
        'toy-aurora': '여러 빛의 리본이 손의 위치에 따라 휘어집니다. 실제 오로라를 재현하는 대신 느린 빛의 변화와 호기심에 초점을 맞췄습니다.',
        'creative-kaleido': '한 번의 선이 여섯 방향으로 반사되어 무늬가 됩니다. 그림 실력에 상관없이 대칭을 탐색할 수 있는 창작 도구입니다.',
        'creative-island': '나무와 돌, 꽃을 작은 섬 안에서 자유롭게 옮깁니다. 자원이나 정해진 배치 없이 공간을 스스로 바꿀 수 있게 했습니다.',
        'creative-stones': '돌을 옮겨 다른 돌 위에 올릴 수 있습니다. 균형을 잃으면 자연스럽게 내려오며 무너짐을 실패로 판정하지 않습니다.',
        'creative-puzzle': '여섯 개의 풍경 조각을 옮기면 가까운 자리에서 붙습니다. 시간 제한과 오답 경고 없이 작은 맞물림을 경험하도록 했습니다.',
        'creative-vanish': '그린 선은 약 아홉 초에 걸쳐 흐려집니다. 남기거나 완성해야 한다는 부담 없이 손을 움직이는 활동을 의도했습니다.',
        'rest-release': '손, 턱, 어깨의 힘을 부드럽게 놓아봅니다. 강한 수축 없이 힘 빼기만 안내하므로 정식 점진적 근육 이완 훈련과 다릅니다.',
        'rest-body': '발바닥, 손, 등에 닿는 감각을 차례로 살펴봅니다. 내부 감각이 불편하게 느껴지면 주변의 사물로 주의를 바꿀 수 있습니다.',
        'rest-senses': '가까운 색, 소리, 질감을 하나씩 발견합니다. 기기 센서로 감지하거나 답을 수집하지 않고 실제 주변을 살피는 여백을 둡니다.',
        'rest-cloud': '구름을 한 번 밀어 보내고 천천히 이동하는 모습을 바라봅니다. 짧은 감각 놀이이며 생각을 분석하거나 정규 마음챙김 개입을 제공하지 않습니다.',
        'rest-stars': '고요한 별 사이에서 손의 위치로 시선을 옮깁니다. 별을 빠르게 점멸시키지 않으며 작은 크기의 차이만으로 깊이를 표현했습니다.',
        'rest-still': '아무 조작을 요구하지 않는 풍경입니다. 짧은 휴식 연구에서 아이디어를 얻었지만 이 화면의 효과나 필요한 감상 시간을 정하지 않았습니다.',
    };
    return descriptions[a.id] || (a.group === 'mission' ? '작은 현실 행동을 선택적으로 제안합니다. 자연 걷기와 촬영 연구에서 아이디어를 얻었지만, 짧은 미션은 해당 연구의 조건과 다릅니다. 사진은 기기 카메라로 직접 찍으며 앱에서 접근하지 않습니다.' : a.group === 'imagine' ? '현실 고민과 거리를 둔 가벼운 가정을 제안합니다. 답을 입력하거나 저장하지 않으며, 상상의 심리적 효과는 직접 검증하지 않았습니다.' : `${a.instruction || a.title} 결과를 저장하거나 평가하지 않고, 스스로 조작하고 멈출 수 있는 경험을 의도했습니다.`);
}
