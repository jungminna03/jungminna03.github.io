---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: 퐁퐁샷
summary: 끝없이 내려오는 브릭을 퍽 조합으로 막아 내는 로그라이트 벽돌깨기. Google Play와 App Store에 출시한 1인 개발 게임이다.
sourceHash: aa921512e8377f2e
generatedAt: 2026-11-29
---

Claude Code로 바이브 코딩한 1인 개발 게임에서 코드 리뷰와 품질 개선을 맡았고, 구조 설계·라이브러리 선택·라이브러리 사이 통신 방식은 직접 정했다. 카드와 업그레이드를 계속 추가하는 게임이라 새 콘텐츠를 쉽게 넣을 구조가 필요했다. GameScene(2,403줄) 곳곳에 흩어진 퍽 22개를 파일 하나씩으로 나눠, 이후 카드 헤비 볼·지뢰는 GameScene 수정 없이 추가했다.

## 신경 쓴 점

- 퍽 22개와 영구 업그레이드 11개를 파일 하나씩으로 나누고(Strategy 패턴) 레지스트리가 import.meta.glob으로 자동 등록하게 했으며, 6개 이상 파일에 중복된 이펙트는 fx API 하나로 모았다 → GameScene.js 2,403줄에서 1,630줄, 헤비 볼·지뢰는 GameScene.js 수정 없이 추가 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- Phaser 캔버스로 그리던 메뉴·UI를 DOM과 캔버스로 경계를 나눠 Svelte 5·Tailwind CSS·GSAP로 옮겼다 → Phaser 씬 14개에서 1개, 메뉴 씬 12개(약 4,700줄)와 씬 간 입력 가드 삭제 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 라이브러리 사이를 이벤트로 연결했다 → localStorage를 저장 기준으로, Svelte 스토어는 캐시로만 두고 game.events와 phaserBridge로 값과 입력을 주고받음 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 문제를 짚어 Claude Code가 다시 잡아내는 검증 장치를 만들게 했다 → Playwright 겹침 검사로 강화 화면 버그 5건 발견, 봇 플레이 밸런스 판정, 프레임 측정, TDD 테스트 903개 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 옛 기획·설계 문서 57개를 지우고 코드를 단일 진실로 정했다 → Claude Code가 옛 기획 문서를 보고 코드를 바꾸는 일이 생겨서 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)

## 추가 경험

- App Store 심사에서 구매 복원 버튼 누락(3.1.1)과 ATT 팝업 미표시(2.1)로 거절돼 둘 다 고쳐 다시 냈다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- Android 2026.6.2가 실행 직후 꺼졌다. 빌드 캐시 문제로 AAB에서 MainActivity가 빠져 있었고, 클린 빌드로 2026.6.3을 다시 냈다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 스토어 업로드와 심사 제출은 Claude Code에 스크립트를 만들게 해 자동화했다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- UI를 React로 옮기는 브랜치를 만들었지만 합치지 않았고, 2주 뒤 Svelte 5로 다시 옮겼다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 튜토리얼을 이틀 동안 커밋 50개 넘게 만들고 고치다가 통째로 지웠다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 아이콘 4종과 새 카드 블리자드 아이콘은 직접 스케치를 그려 Claude Code가 따라 그리게 했다 — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
