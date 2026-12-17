---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: 퐁퐁샷
summary: 끝없이 내려오는 브릭을 퍽 조합으로 막아 내는 로그라이트 벽돌깨기로, Google Play와 App Store에 출시한 1인 개발 게임이다.
sourceHash: eb7f558e0ace882b
generatedAt: 2026-12-18
---

Claude Code로 바이브 코딩하며 코드를 보고 품질을 꾸준히 개선하는 일을 주로 했고, 구조 설계·라이브러리 선택·라이브러리 사이 통신 방식은 직접 정했다. AI를 활용하는 감각을 익히고 혼자 라이브 서비스를 해 보는 것이 목표였다. Claude Code가 GameScene(2,403줄) 곳곳에 흩어 놓은 퍽 22개를 파일 하나씩으로 나눠, 이후 카드 헤비 볼·지뢰는 GameScene 수정 없이 추가했다.

## 신경 쓴 점

<article class="point">

### 퍽·업그레이드 파일 분리

```js
// perks/registry.js
const modules = import.meta.glob('./*.js', { eager: true });
const PERK_MAP = {};
for (const [path, mod] of Object.entries(modules)) {
  if (path === './registry.js' || path === './constants.js') continue;
  const perk = mod.default;
  if (perk && perk.id) PERK_MAP[perk.id] = perk;
}

// GameScene.js
_dispatchHook(hook, ...args) {
  for (const id of this._activePerks) {
    PERK_MAP[id]?.[hook]?.(this, ...args);
  }
}
```

- **목표** 퍽 22개 효과가 GameScene(2,403줄)에 흩어져 퍽 하나 추가에 대여섯 곳을 고쳐야 했다
- **방법**
  - 퍽·업그레이드를 파일 하나씩으로 나눴다 (Strategy 패턴)
  - import.meta.glob 레지스트리로 폴더 안 파일을 자동 등록했다
  - GameScene은 장착된 퍽의 훅을 차례로 부르기만 한다
- **결과** **GameScene.js가 2,403줄에서 1,630줄로 줄고, 헤비 볼·지뢰는 GameScene 수정 없이 들어갔다**

노트 · [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)

</article>

<article class="point">

### UI 라이브러리 조합

![인게임 화면 구성](../diary/images/pongpong-shot/ui-structure.svg)

- **목표** Phaser 하나로 모든 화면을 캔버스에 그려 UI·애니메이션 표현이 부족하고 UI 문제가 많았다
- **방법**
  - 글자·레이아웃은 DOM, 파티클·실시간 그리기는 캔버스로 경계를 나눴다
  - Phaser·Svelte 5·Tailwind CSS·GSAP에 역할을 나누고 이벤트로 주고받게 했다
  - 저장은 localStorage 기준, Svelte 스토어는 캐시로만 썼다
- **결과** **Phaser 씬이 14개에서 1개로 줄고 메뉴 씬 12개(약 4,700줄)를 지웠다**

노트 · [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)

</article>

<article class="point">

### 문제를 잡아내는 검증 장치

- **목표** 문제가 보이면 짚어서, Claude Code가 그 문제를 다시 잡아내는 장치를 만들게 했다
- **방법**
  - Playwright로 화면마다 요소 겹침을 자동 검사했다
  - 봇 플레이로 투자 수준별 합격 기준 4가지를 판정했다
  - 로직 변경은 테스트 먼저(TDD) 하고, 테스트는 903개다
- **결과** **겹침 검사로 강화 화면에서 겹침 버그 5건을 발견했다**

노트 · [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)

</article>

## 추가 경험

- Claude Code가 옛 기획 문서를 보고 코드를 바꾸는 일이 생겨, 옛 기획·설계 문서 57개를 지우고 코드를 단일 진실로 두기로 직접 정했다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 아이콘 4종과 새 카드 블리자드 아이콘은 직접 그린 스케치를 Claude Code가 따라 그리게 했다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 게임을 만드는 데 2주, 프레임 저하와 연출 버그를 AI 도움으로 코드를 탐색해 고치는 데 2주가 걸렸고 원인은 코드 가독성이라고 판단했다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- UI를 React로 옮기는 브랜치는 합치지 않았고, 2주 뒤 Svelte 5로 다시 옮겼다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 튜토리얼을 이틀 동안 커밋 50개 넘게 만들고 고치다가 통째로 지웠다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 스토어 업로드와 심사 제출은 Claude Code에 스크립트를 만들게 해 자동화했다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- App Store 심사에서 구매 복원 버튼 누락(3.1.1)과 ATT 팝업 미표시(2.1)로 거절돼 둘 다 고쳐 다시 냈다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- Android 2026.6.2가 빌드 캐시 문제로 AAB에서 MainActivity가 빠져 실행 직후 꺼졌고, 클린 빌드로 2026.6.3을 다시 냈다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
