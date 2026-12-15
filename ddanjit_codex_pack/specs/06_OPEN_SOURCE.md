# 06 오픈소스 재활용 및 검수

코드와 에셋의 라이선스는 별개다. 공개 GitHub 저장소라도 사용 허락이 명시되지 않았다면 복제·배포하지 않는다. 개인용 웹앱도 정적 파일을 호스팅하면 전달/배포가 될 수 있다. 아래는 후보 목록이며 패키지에 외부 코드 자체를 포함하지 않았다. 실제 사용할 버전의 라이선스와 의존성·에셋을 재확인한다.

| 후보 | 확인된 루트 라이선스 | 활용 |
|---|---|---|
| https://github.com/PavelDoGreat/WebGL-Fluid-Simulation | MIT (https://github.com/PavelDoGreat/WebGL-Fluid-Simulation/blob/master/LICENSE) | 유체. 기존 패널·외부 링크 제거, 물리 코어 재활용. |
| https://github.com/MaxBittker/sandspiel | MIT (저장소 표기) | 모래. WASM/툴체인 부담이 크면 작은 자체 셀룰러 오토마타 구현. 공유/서버 코드 제외. |
| https://github.com/tsparticles/tsparticles | MIT (https://github.com/tsparticles/tsparticles/blob/main/LICENSE) | 파티클 엔진. 필요한 모듈만 import, 폭죽/보상 연출 제외. 구체 복원이 더 쉬우면 직접 구현. |
| https://github.com/Tonejs/Tone.js | MIT (저장소 표기) | 오음음계 기반 원본 화음. 단순 Web Audio 직접 구현도 가능. |

## 도입 체크리스트
1. 정확한 repo/commit 또는 package@version과 LICENSE 확인. 패키지 매니저 lockfile 고정. README·코드 내 attribution 보존. 의존성 및 이식된 코드·셰이더 라이선스도 확인.
2. MIT 등 허가형 우선. GPL/LGPL/비영리/저작자 표시 등 조건 있는 자산은 의무 이행 가능한지 별도 검토. 불명·충돌은 교체. 직접 창작 SVG/Canvas/합성음 우선. 라이선스를 회피하기 위한 복제 금지.
3. telemetry, fetch, CDN, remote image/font, analytics, ad, social share, login 코드 제거. 빌드 결과 및 브라우저 네트워크로 검증.
4. 임베드 iframe보다 모듈 통합 우선. 기존 UI 제거, 공통 셸과 lifecycle 연결, 레이아웃/제스처/모션/오프라인 대응.
5. `THIRD_PARTY_NOTICES.md`와 배포 dist에 해당 고지 포함. 설정 > 오픈소스 라이선스에서 읽을 수 있도록 한다. 링크만으로 원문 고지를 대체하지 말 것. 실제 사용한 라이선스 텍스트를 로컬 보관.
6. 카메라 사진·음원·폰트·일러스트 별도 권리 확인. 자연음은 CC0 등 확실한 로컬 자산 또는 직접 합성한 소리로 구현. 실제 자연 녹음이 아니면 해설에 구별. 오픈소스라고 해서 이미지/음원까지 자유로운 것은 아님.
7. 오픈소스 도입이 불가능해도 기능을 가짜로 구현하지 말고, 합법적인 단순 대안으로 변경하고 기록.
