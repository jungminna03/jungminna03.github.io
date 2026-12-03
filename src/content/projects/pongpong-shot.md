---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: 퐁퐁샷
summary: 끝없이 내려오는 브릭을 퍽 조합으로 막아 내는 로그라이트 벽돌깨기로, Google Play와 App Store에 출시한 1인 개발 모바일 게임이다.
sourceHash: 63fcd4b0c6623afa
generatedAt: 2026-12-03
---

Claude Code로 바이브 코딩한 1인 개발 게임에서 코드를 보면서 품질을 꾸준히 개선하는 일을 주로 했고, 구조 설계와 라이브러리 선택, 라이브러리 사이 통신 방식은 직접 정했다. 카드와 업그레이드를 계속 추가해 나가는 게임이라 새 콘텐츠를 쉽게 넣을 수 있는 구조가 필요했다. Claude Code가 GameScene(2,403줄) 곳곳에 흩어 놓은 퍽 22개를 파일 하나씩으로 나눠, 이후 카드 헤비 볼·지뢰는 GameScene 수정 없이 추가했다.

## 신경 쓴 점

<article class="point">

### 퍽·업그레이드 파일 분리와 자동 등록

![퍽 구조](../diary/images/pongpong-shot/perk-structure.svg)

- **목표** Claude Code가 짠 코드는 퍽 22개의 효과가 GameScene.js(2,403줄) 곳곳에 흩어져 있어, 퍽 하나를 추가하려면 GameScene을 대여섯 군데 고쳐야 했다
- **방법**
  - 퍽과 업그레이드를 하나씩 파일로 나누고(Strategy 패턴), 퍽 파일은 onBrickHit·onUpdate처럼 필요한 훅만 구현하게 했다
  - 레지스트리가 Vite의 import.meta.glob으로 폴더 안 파일을 모두 읽어 등록하고, GameScene은 장착된 퍽의 훅을 차례로 부르기만 하게 했다
  - 6개 이상 파일에 똑같이 들어 있던 이펙트 코드를 src/effects/로 모아 fx API 하나로 부르게 하고, 강도는 5단계 프리셋을 한 파일에 두었다
- **결과** **GameScene.js가 2,403줄에서 1,630줄로 줄었고, 나중에 추가한 카드 헤비 볼·지뢰는 GameScene.js를 고치지 않고 퍽 파일과 메타데이터·아이콘·번역·테스트만 더해서 들어갔다**

노트 · [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)

</article>

<article class="point">

### Phaser·Svelte·GSAP 역할 분담

![인게임 화면 구성](../diary/images/pongpong-shot/ui-structure.svg)

- **목표** Phaser 하나로 모든 화면을 캔버스에 그려 UI와 애니메이션 표현이 부족했고, UI가 끊기거나 예상과 다르게 움직이는 문제를 개별 버그가 아니라 구조 문제로 봤다
- **방법**
  - 글자와 레이아웃은 DOM이, 파티클과 실시간 그리기는 캔버스가 잘한다고 보고 Phaser·Svelte 5·Tailwind CSS·GSAP로 경계를 나눴다
  - 라이브러리 사이는 이벤트로 주고받게 하고, 저장은 localStorage를 기준으로 두고 Svelte 스토어는 화면에 비추는 캐시로만 썼다
  - Phaser 인스턴스는 하나만 두고, 게임을 시작하면 캔버스를 위아래 Svelte 바 사이로 옮겨 게임 영역만 차지하게 했다
- **결과** **Phaser에 등록된 씬이 14개에서 게임 씬 1개로 줄었고, 메뉴 씬 12개(약 4,700줄)와 씬끼리 입력을 막던 가드를 지웠다**

노트 · [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)

</article>

<article class="point">

### 문제를 다시 잡아내는 검증 장치

- **목표** 문제가 보이면 그때그때 짚어서, Claude Code가 그 문제를 다시 잡아내는 장치를 만들게 했다
- **방법**
  - Playwright로 화면마다 요소 겹침을 자동 검사하고, 봇이 실제 게임을 플레이해 투자 수준별 합격 기준 4가지를 판정하게 했다
  - 모든 로직 변경은 테스트를 먼저 쓰는 TDD로 진행했다
  - Claude Code가 옛 기획 문서를 보고 코드를 바꾸는 일이 생겨, 옛 문서 57개를 지우고 코드를 단일 진실로 두기로 직접 정했다
- **결과** **강화 화면에서 겹침 버그 5건을 발견했고, 테스트는 903개다**

노트 · [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)

</article>

## 추가 경험

- 피드백을 줘서 Claude Code가 아이콘 13종을 다시 그리게 했고, 그중 4종과 새 카드 블리자드 아이콘은 직접 그린 스케치를 따라 그리게 했다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 스토어 업로드와 심사 제출은 Claude Code에 스크립트를 만들게 해 자동화했다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- App Store 심사에서 구매 복원 버튼 누락(3.1.1)과 ATT 팝업 미표시(2.1)로 거절돼, 둘 다 고쳐서 다시 냈다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- Android 2026.6.2가 빌드 캐시 문제로 AAB에서 MainActivity가 빠져 실행하자마자 꺼졌고, 클린 빌드로 2026.6.3을 다시 냈다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- UI를 React로 옮기는 브랜치는 합치지 않았고, 2주 뒤 Svelte 5로 다시 옮겼다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 튜토리얼을 이틀 동안 커밋 50개 넘게 만들고 고치다가 결국 통째로 지웠다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- Claude Code로 게임을 만들면서 기획서 작성·프로토타입·브레인스토밍·자료 조사는 맡길 수 있고 재미 검증·코드 구조 설계는 맡기기 어렵다는 경계를 봤다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
