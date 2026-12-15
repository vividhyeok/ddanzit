# 03 기술 요구사항

## 기술 스택
React, TypeScript, Vite, CSS, Canvas2D/SVG/WebGL(필요 시), Web Audio API, Web App Manifest, Service Worker. 안정적인 현재 호환 버전을 공식 문서로 확인한 뒤 lockfile 고정. PWA 플러그인은 검증된 라이선스일 때 사용 가능. 무조건 프레임워크나 물리 엔진을 여러 개 도입하지 않는다. 외부 API, 환경 변수 비밀키, 서버, DB, 광고/분석 SDK 불필요.

권장 구조(변경 가능):
```
src/app/          공통 셸·설정·호흡 직접 접근
src/activities/   모듈별 실제 플레이어, 공통 lifecycle
src/content/      검증된 JSON, 활동 registry, 선택기
src/engine/       포인터, canvas resize, RAF, audio, 성능
src/evidence/     출처/해설/실제 스크린샷 매핑
src/storage/      allowlist 설정만
public/assets/    로컬 에셋, 라이선스
public/icons/     설치용 아이콘
```

## 콘텐츠 모델
각 모듈은 id, group (`toy|mission|rest|creative|imagine`), title, instruction(선택), environment (`any|indoor|outdoor`), evidenceIds, rendererKey, localAssetId(선택), motionLevel(선택), canPlayMuted를 가진다. seed JSON은 미션과 상상 카드만 포함하며 rendererKey로 실제 공통 렌더러를 연결한다. 빌드 전 스키마, 유효 ID, 중복 문구, 금지 문구, 누락 자산, 출처 연결 검사. 모든 카드 제목은 사용자에게 짧게 보이고 근거 ID는 숨긴다.

모듈 lifecycle: mount / resize / pause / resume / dispose. 화면 이탈 시 RAF·타이머·event listener·pointer capture·audio node·texture·GPU buffer를 해제. 모듈마다 동일한 셸/제스처 우선순위를 사용. 렌더링 상태는 메모리에만 보존. 동작에 따라 새 패턴이 생성될 수 있으나 사용자 행동은 기록하지 않는다.

## 로컬 저장 allowlist
버전이 있는 `ddanjit.settings.v1` (soundEnabled, volume, hapticsEnabled, reducedMotion, outdoorEnabled, optional recentIds 최대 5, firstHintSeen). 설정은 validate/default/migrate. localStorage 차단/용량 초과 시 앱은 정상 동작(메모리 fallback). 시간·횟수·감정·기록·사진·실시간 시뮬레이션 결과를 저장하지 않는다. 서비스워커 캐시는 정적 리소스 전용. 데이터베이스를 의도적으로 도입하지 않는다.

## 오프라인 PWA
- manifest: name, short_name, lang ko, start_url, scope, standalone, theme/background_color, 실제 192/512 및 maskable icon. HTTPS 또는 localhost. Android Chrome 설치 가능성 실측. 자동 설치 팝업 강제 없음.
- 최초 온라인 방문 후 필수 셸·카드·모든 활성 콘텐츠 JS 및 로컬 자산을 캐싱해 네트워크 차단 상태에서도 열고 리롤/호흡/설정을 사용 가능하게 한다. 대형 자산을 지연 캐시할 경우 준비되지 않은 모듈은 오프라인 후보에서 제외하고 오프라인 지원 범위를 README에 명시한다. 첫 방문부터 오프라인이라고 주장 금지. 브라우저 캐시 삭제/축출 가능성 안내는 설정/README에만.
- 앱 빌드 변경 시 버전별 캐시 정리, 안전한 갱신, 플레이 중 강제 reload 금지. 탐색 fallback 및 서브패스/정적 호스팅 대응. 교차 출처 요청 cache 금지. 원문 링크 클릭 시만 명시적 외부 탐색(앱 기본 실행과 분리). 호스팅 사업자 접근 로그가 생길 수 있으므로 앱 수준 추적 없음과 서버 로그 없음은 구별.
- 카메라는 필수 기능 아님. 사진 미션은 사용자가 기기 카메라를 직접 열도록 안내만 해도 충족. PWA에서 OS 카메라 호출을 안전하고 간단하게 제공할 수 있을 때만 선택적 구현. 파일 선택·권한·사진 업로드 강제 금지, 앱에 이미지 보존 금지. GPS 및 마이크 권한 불필요.

## 성능 / 안전
안드로이드 중급기 목표: 평상시 30~60fps, 터치 즉각 반응, 첫 화면 표시 캐시 상태 1초 내외 목표(측정 결과에 따라 보고), 전환 지연 최소. 측정 없이는 보장 금지. Canvas DPR 상한 1.5~2, 입자/해상도/시뮬레이션 step 적응형 제한, delta clamp, 오프스크린·숨김 탭 정지. WebGL unavailable/context lost 시 실제 조작 가능한 Canvas2D 대안 또는 해당 모듈 제외. 느린 기기에서도 정적 미션·호흡은 항상 가능. 배터리/발열은 실기기 측정 없이 통과 선언 금지.

## 개발자 실행/배포
npm run dev / build / preview / test / typecheck를 제공한다. production dist로 SW 검증. 공개 배포는 하지 않고 정적 호스팅(Vercel 등)에 올릴 수 있게 README만 작성. 앱은 모든 요청을 같은 origin 정적 파일로 제한(사용자 명시 외부 논문 링크 제외). 개발 의존성 다운로드는 허용되지만 런타임 CDN·외부 fetch는 금지. 불필요한 환경변수와 계정 연결 없음.
