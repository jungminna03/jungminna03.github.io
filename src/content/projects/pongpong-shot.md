---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: 퐁퐁샷
summary: 끝없이 내려오는 브릭을 퍽 조합으로 막아 내는 로그라이트 벽돌깨기. Google Play와 App Store에 출시한 1인 개발 게임이다.
sourceHash: bcd222ccd2bffcc2
generatedAt: 2026-11-29
---

Claude Code로 바이브 코딩한 코드를 보면서 품질을 꾸준히 개선했고, 구조 설계와 라이브러리 선택, 라이브러리 사이 통신 방식은 직접 정했다. 카드(퍽)와 업그레이드를 계속 추가하는 게임이라 새 콘텐츠를 쉽게 넣을 수 있는 구조가 필요했다. GameScene(2,403줄) 곳곳에 흩어져 있던 퍽 22개를 파일 하나씩으로 나눠, 이후 카드 헤비 볼·지뢰는 GameScene 수정 없이 추가했다.

## 신경 쓴 점

- 퍽 22개와 영구 업그레이드 11개를 파일 하나씩으로 나누고(Strategy 패턴) 레지스트리가 import.meta.glob으로 자동 등록하게 했다 → GameScene.js가 2,403줄에서 1,630줄로 줄었고, 헤비 볼·지뢰는 GameScene.js를 고치지 않고 들어갔다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- Phaser 캔버스로 그리던 메뉴·인게임 글자 UI를 Svelte 5·Tailwind CSS·GSAP로 옮기고, 글자·레이아웃은 DOM, 파티클·실시간 그리기는 캔버스로 경계를 나눴다 → Phaser 씬이 14개에서 게임 씬 1개로 줄고, 메뉴 씬 12개(약 4,700줄)와 씬 간 입력 가드를 지웠다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 라이브러리 사이는 이벤트로 주고받게 했다. 저장은 localStorage를 기준으로 두고 Svelte 스토어는 캐시로만 쓰며, 값이 바뀌면 game.events와 phaserBridge로 스토어를 다시 읽게 했다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 문제가 보이면 짚어서 Claude Code가 다시 잡아내는 장치를 만들게 했다 → Playwright 요소 겹침 자동 검사(강화 화면 겹침 버그 5건 발견), 봇 플레이 밸런스 판정, 실기기 프레임 측정, TDD 테스트 903개 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 옛 기획·설계 문서 57개를 지우고 코드를 단일 진실로 정했다 → Claude Code가 옛 기획 문서를 보고 코드를 바꾸는 일이 생겨서 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)

## 추가 경험

- 6개 이상 파일에 중복된 화면 흔들림·번쩍임·파티클 코드를 fx API 하나로 모으고 강도를 5단계 프리셋으로 뒀다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- UI를 React로 옮기는 브랜치를 만들었지만 합치지 않았고, 2주 뒤 Svelte 5로 다시 옮겼다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 튜토리얼을 이틀 동안 커밋 50개 넘게 만들고 고치다가 결국 통째로 지웠다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- App Store 심사에서 구매 복원 버튼 누락(3.1.1)과 ATT 팝업 미표시(2.1)로 거절돼, 둘 다 고쳐서 다시 냈다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- Android 2026.6.2가 빌드 캐시 문제로 AAB에서 MainActivity가 빠져 실행 직후 꺼졌다 → 클린 빌드로 2026.6.3을 다시 냈다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 스토어 업로드와 심사 제출은 Claude Code에 스크립트를 만들게 해 자동화했다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 아이콘 5종은 직접 스케치를 그려 Claude Code가 따라 그리게 했다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
