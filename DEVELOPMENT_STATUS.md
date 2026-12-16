# 개발 상태 — 2026-12-16

## 구현

- React 19.3.1 / TypeScript 5.9.3 / Vite 8.4.4 기반 한국어 모바일 PWA. 정확한 모든 의존성은 package-lock.json 참조.
- 장난감 12종: toy-particles, toy-fluid, toy-ripple, toy-sand, toy-cloth, toy-boids, toy-orbit, toy-magnet, toy-bubble, toy-rain, toy-crystal, toy-aurora.
- 창작 8종: creative-kaleido, creative-window, creative-hue, creative-island, creative-stones, creative-puzzle, creative-tone, creative-vanish.
- 휴식 10종: rest-breath, rest-wave, rest-release, rest-body, rest-senses, rest-cloud, rest-leaf, rest-nature, rest-stars, rest-still.
- 첨부 seed의 미션 75개, 상상 60개. 총 165개. 최종 확장 목표 미션 300·상상 200은 미달이며, 반복 문구로 채우지 않음.
- 앱 셸, 헤더 전용 아래 당기기, 키보드 대체 조작, 즉시 호흡, 뒤로가기·Escape·브라우저 히스토리, 실외 제외, 가중 그룹 선택, 최근 5개 제외, 설정 allowlist 및 저장소 차단 fallback.
- 기본 무음. 소리 그림에서 사용자 조작 후 Web Audio 오음음계 합성. 이탈 시 AudioContext close, 숨김 시 suspend. RAF·이벤트·ResizeObserver 정리.
- OS 우선 저모션 및 수동 설정. Canvas 저모션 15fps 이하의 느린 물리 반응, 호흡 크기 고정 + 텍스트 위상.
- 오프라인 정적 precache, 버전별 캐시 정리, 강제 reload 없음. 실제 PNG 192·512·maskable 아이콘, 상대 base/manifest 경로.
- 직접 제작 SVG 12유형, 활동별 실제 브라우저 캡처 43장, 설정 내 기능별 근거와 한계, 로컬 라이선스 원문 고지.

## 합리적 단순화

- 별도 물리/WebGL 라이브러리 없이 직접 만든 Canvas2D로 구현. 유체는 속도를 주입한 입자형 잉크, 물결은 거리별 사인 간섭선이며 정밀 Navier–Stokes / 얕은 수면 솔버는 아님.
- 천은 질점 복원력과 거리 제약, 돌은 중력·타원 접촉으로 근사. 돌 회전·마찰 등 정밀 강체 물리는 제외.
- 오로라는 여러 사인 곡선 리본. 결정은 터치 위치에서 6방향 가지가 자라는 제한된 절차적 성장.
- 퍼즐은 여섯 직사각 조각의 위치 조작·근접 스냅. 점수·정오답·완료율·저장 없음.
- 자연은 직접 그린 절차적 바다와 풍경이며 실제 자연 영상·음원은 사용하지 않음. 소리는 소리 그림에 한정.
- resize 시 캔버스의 일시 상태를 초기화함. 행동은 저장하지 않음.
- 설정만 저장하고 최근 ID는 메모리에만 보존함. 정적 서비스워커 캐시는 허용 범위.

## 실제 검증 결과

- `npm install`: 성공, 감사 결과 취약점 0. 최초 디스크 공간 부족으로 설치 실패 후 개발 의존성을 D:로 옮겨 재설치. 로컬 node_modules는 D:\ddanjit-dev\app\node_modules로 이어지는 junction이며 Git에 포함하지 않음. 새 환경은 일반 `npm ci` 사용.
- `npm run typecheck`: 통과.
- `npm test`: 8개 통과. 20,000회 seeded RNG 그룹 비율, 실외 제외 3,000회, 최근 활동 1,000회 회피, 빈 그룹·후보 부족, ID/근거, 설정 검증·저장소 예외, 제스처 경계 검증.
- `npm run build`: 통과. 활성 카드 135개 스키마·고유성·금지 문구·renderer/그림/근거 매핑, 설치 아이콘 검사.
- Chrome 프로덕션 Playwright E2E: 5개 시나리오 통과(45.1초). 20개 Canvas 입력 전후 화면 변화, 10개 휴식, 미션·상상, 콘솔 예외 없음, 캔버스 드래그와 리롤 분리, 상단 임계값·짧은·수평·취소, 설정 및 개인정보 저장 키, 근거 상세, 호흡 즉시 접근·중단·히스토리, 오프라인 reload·리롤·호흡·설정, 자동 외부 요청 0, 360x780·390x844·412x915·1440x1000, 200% 글자 크기 가로 넘침, localStorage 차단.
- 최초 오프라인 E2E에서 Vite preview의 `Vary: Origin`과 crossorigin 자원 요청의 차이로 캐시 hit 실패 발견. 정적 동일 출처 캐시 조회에만 ignoreVary를 사용해 수정 후 재통과.
- 캡처 경로 public/evidence/*.png. 가짜 목업/생성 이미지를 실행 캡처로 사용하지 않음. 대표 입자 화면·미션 화면 육안 확인.
- 출처 14개는 첨부 문서 기반으로 연결. JMIR, PMC 호흡·창작 논문, 경이감 PubMed, Cochrane, W3C 페이지 응답 확인. 일부 PubMed 링크는 자동화 브라우저 확인 화면 때문에 원문 재열람 제한, DOI 한 건은 도구 접근 제한. 초록 이상의 추가 결과·수치나 앱 효능을 새로 주장하지 않음.

## 미검증 및 제한

- 실제 Android Chrome 설치와 오프라인, 한 손 터치, 진동, 홈·복귀, 회전, 브라우저 pull-to-refresh 충돌은 실기기 미검증.
- 중급 Android의 FPS·발열·배터리·캐시 첫 화면 1초 목표는 실측하지 않음. 성능/건강 효과를 보장하지 않음.
- 오디오 출력은 합성 코드와 lifecycle 검토, 실제 스피커 청취 미실시. 멀티터치와 오디오 노드 수량 정밀 E2E는 추가 검증 필요.
- 근거는 기능 설계 참고이며 임상시험이나 정식 정신건강 개입을 대신하지 않음.

## GitHub / Vercel

사용자 후속 요청으로 원본 명세의 배포 금지보다 커밋·푸시·배포 승인을 우선 적용. 대상: https://github.com/vividhyeok/ddanzit, main. Vercel u-sukims-projects / ddanzit, Node 24, 정적 dist.

- 첫 구현 커밋: 351dfe6089f874e6dc2b250365aa32ba9e87bdff. origin/main 푸시 성공.
- 프로덕션: https://ddanzit-tau.vercel.app — READY. Vercel deployment dpl_9FucJgntQPXaHntU25Y3UBGzJdrA, 빌드 약 8초.
- 배포 Chrome 모바일 390x844 검증: HTTP 200, 활동 로드 → 리롤 → 호흡 → 설정 변경 → 서비스워커 활성 → 네트워크 offline → reload 성공. 정적 캐시 53개, pageerror 0, 자동 외부 출처 요청 0.
- 원격 GitHub Actions에서도 npm ci / test / build 성공 확인. 브라우저 E2E 작업은 진행 상태를 별도 확인.
- 추가 코드 변경 없이 배포 결과 문서 및 CSS 공백 정리만 후속 커밋. 앱 번들의 JS/CSS 내용에는 차이가 없음.

## 2026-12-16 시각·터치 개편

- 프로덕션 기준선: 고정된 여백과 둥근 캔버스가 장면을 분리했다. 잉크는 반투명 원, 수면은 타원과 선으로 표현했고 당긴 콘텐츠는 손가락 이동보다 훨씬 적게 움직였다.
- 전면 캔버스와 상단 오버레이, 당기는 거리에 따라 뻣뻣해지는 저항 곡선, 놓았을 때 복귀 이징을 적용했다. 씬은 새 활동에서 교체된다. 상단 조작 위치와 키보드 입력은 유지했다.
- 입자 구체는 원근 투영과 깊이별 채색, 이동 벡터를 따른 충격과 감쇠를 사용한다. 잉크는 속도장에서 역추적한 격자 확산을 사용한다. 수면에는 감쇠하는 높이장과 기울기에 따른 반사 표현을 사용한다.
- 천은 잡은 점을 보간하고 국소 기울기로 주름을 그린다. 모래는 물보다 무거워 물을 밀어내고 가라앉는다. 천체는 제한된 길이의 궤적을 사용한다.
- 미션과 상상에는 주제별 과슈 이미지 12점을 사용한다. 모두 로컬 WebP로 오프라인 캐시에 포함된다.
- 검토한 후보는 PavelDoGreat WebGL Fluid, Sandspiel, tsParticles, Three.js, Matter.js, p5.js, Tone.js다. GPU 전용 유체·범용 엔진을 붙이는 대신 이 브랜치에서는 원본 코드를 복제하지 않은 제한 해상도의 CPU 격자를 택했다. 유체에 압력 투영과 여러 염료의 물리적 혼합은 없다.
- 군무, 오로라 및 나머지 미니게임은 전면 화면을 공유하지만 물리·렌더러를 개별 재작성하지 않았다. 설치 아이콘은 기존 자산을 사용한다. 실기기 발열·프레임률과 GPU 경로는 검증하지 않았다.
- 검토 브랜치: codex/visual-overhaul. 프로덕션은 이 변경으로 교체하지 않았다.

- 검증: TypeScript 및 프로덕션 빌드 통과, 단위 테스트 8개와 Chrome E2E 5개 통과. Chrome E2E에서 모바일 가로 넘침, 설정, 상단과 캔버스의 입력 분리, 오프라인 리로드를 확인했다.
- 비교 자료는 동일한 390×844 Chromium 에뮬레이션에서 기존 프로덕션과 로컬 빌드를 터치해 생성했다. 입력 전, 입력 중 두 시점, 손을 뗀 뒤 두 시점을 기록했다.

## 활동과 홈 화면 아이콘 후속 개편

- 미션은 주제별 삽화와 한 줄에 집중한다. 반복되던 장소·촬영 보조 문구를 제거했다.
- 전체 211개. 미션 28개, 상상 16개, 실 그림과 뒤집는 색을 추가했다. 생성 삽화는 총 18점이다.
- 최근 활동 ID 50개까지 현재 탭의 sessionStorage에 저장한다. 사진, 답변, 시간은 저장하지 않는다.
- 홈 화면 아이콘을 보라색 바탕의 종이비행기로 교체했다. Android용 192·512 PNG와 maskable, iOS 홈 화면 링크, SVG 파비콘을 맞췄다.
- 단위 테스트 8개 및 Chrome E2E 6개 통과. 같은 난수로 8회 새로고침하며 활동 중복이 없는지 확인했다.
