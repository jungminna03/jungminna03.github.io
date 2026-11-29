---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: 퐁퐁샷
summary: 끝없이 내려오는 브릭을 퍽 조합으로 막아 내는 로그라이트 벽돌깨기. Google Play와 App Store에 출시했다.
sourceHash: 5fef9b4cb83fd7e8
generatedAt: 2026-11-29
---

1인 개발로 Claude Code를 써서 바이브 코딩했고, 코드를 보면서 품질을 꾸준히 개선하는 일을 주로 했다. 구조 설계와 라이브러리 선택, 라이브러리 사이 통신 방식은 직접 정했다. 카드와 업그레이드를 계속 추가하는 게임이라 Claude Code가 GameScene(2,403줄) 곳곳에 흩어 놓은 퍽 22개를 파일 하나씩으로 나눴고, 이후 카드 헤비 볼·지뢰는 GameScene 수정 없이 추가했다.

## 신경 쓴 점

- 퍽 22개와 영구 업그레이드 11개를 Strategy 패턴으로 파일 하나씩 나누고, 레지스트리가 import.meta.glob으로 자동 등록하게 했다 → GameScene.js가 2,403줄에서 1,630줄로 줄었고, 헤비 볼·지뢰는 GameScene.js를 고치지 않고 들어갔다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- Phaser 캔버스로 그리던 메뉴·인게임 글자 UI를 Svelte 5·Tailwind CSS·GSAP으로 옮기고, DOM과 캔버스의 경계를 나눴다 → Phaser 씬이 14개에서 1개로 줄고, 메뉴 씬 12개(약 4,700줄)와 씬끼리 입력을 막던 가드를 지웠다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 저장은 localStorage를 기준으로 두고 Svelte 스토어는 캐시로만 썼다. 값이 바뀌면 game.events로 알리고 phaserBridge가 받아 스토어를 다시 읽게 했다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 문제가 보일 때마다 Claude Code가 다시 잡아내는 장치를 만들게 했다 → Playwright 요소 겹침 자동 검사로 강화 화면 겹침 버그 5건을 찾았고, 밸런스 봇 판정과 TDD 테스트 903개를 갖췄다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 옛 기획·설계 문서 57개를 지우고 코드를 단일 진실로 정했다 → Claude Code가 옛 기획 문서를 보고 코드를 바꾸는 일이 생겨서였다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)

## 추가 경험

- UI를 React로 옮기는 브랜치를 만들었지만 합치지 않았고, 2주 뒤 Svelte 5로 다시 옮겼다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 튜토리얼을 이틀 동안 커밋 50개 넘게 만들고 고치다가 통째로 지웠다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- App Store 심사에서 구매 복원 버튼 누락(3.1.1)과 ATT 팝업 미표시(2.1)로 거절돼, 둘 다 고쳐서 다시 냈다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- Android 2026.6.2가 실행 직후 꺼졌다. 빌드 캐시 문제로 AAB에서 MainActivity가 빠져 있었고, 클린 빌드로 2026.6.3을 다시 냈다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 스토어 업로드와 심사 제출은 Claude Code에 스크립트를 만들게 해 자동화했다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 아이콘 4종과 새 카드 블리자드 아이콘은 직접 스케치를 그려 Claude Code가 따라 그리게 했다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
