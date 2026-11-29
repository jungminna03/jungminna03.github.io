---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: 퐁퐁샷
summary: 끝없이 내려오는 브릭을 퍽 조합으로 막아 내는 로그라이트 벽돌깨기. Phaser와 Svelte를 조합해 만들었고 Google Play와 App Store에 출시했다.
sourceHash: 92ce6238fef35a5d
generatedAt: 2026-11-29
---

Claude Code로 바이브 코딩한 1인 개발 게임에서 코드를 보며 품질을 개선하는 일을 주로 했다. 구조 설계와 라이브러리 선택, 라이브러리 사이 통신 방식은 직접 정했다. 카드와 업그레이드를 계속 추가하는 게임이라 GameScene(2,403줄)에 흩어진 퍽 22개를 파일 하나씩으로 나눴고, 이후 카드 헤비 볼·지뢰는 GameScene 수정 없이 추가했다.

## 신경 쓴 점

- 퍽 22개와 영구 업그레이드 11개를 파일 하나씩으로 나누고 레지스트리가 폴더를 읽어 자동 등록하게 했다 → GameScene이 2,403줄에서 1,630줄로 줄었고, 새 카드는 퍽 파일과 메타데이터만 더해 넣게 됐다. — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- Phaser 캔버스에 그리던 메뉴와 인게임 글자 UI를 Svelte 5·Tailwind CSS·GSAP로 옮기고 Phaser는 게임 플레이와 이펙트만 맡겼다 → 씬이 14개에서 1개로 줄고 메뉴 씬 12개(약 4,700줄)와 씬 사이 입력 가드를 지웠다. — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 라이브러리 사이는 이벤트로 주고받게 했다 → localStorage를 저장 기준으로, Svelte 스토어는 캐시로만 두고 값이 바뀌면 브리지가 받아 화면을 갱신한다. — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 6개 이상 파일에 중복된 화면 흔들림·번쩍임·파티클 코드를 fx API 하나로 모았다 → 강도는 5단계 프리셋 한 파일에서 관리한다. — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 문제가 보이면 Claude Code가 다시 잡아내는 장치를 만들게 했다 → Playwright 겹침 검사로 강화 화면 버그 5건을 찾았고, 봇 밸런스 판정, 테스트 903개, 옛 문서 57개 삭제로 코드를 단일 진실로 뒀다. — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)

## 추가 경험

- UI를 React로 옮기는 브랜치를 만들었지만 합치지 않았고, 2주 뒤 Svelte 5로 다시 옮겼다. — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 튜토리얼을 이틀 동안 커밋 50개 넘게 만들고 고치다가 결국 통째로 지웠다. — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- App Store 심사에서 구매 복원 버튼 누락과 ATT 팝업 미표시로 거절돼 둘 다 고쳐 다시 냈다. — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- Android 2026.6.2가 실행하자마자 꺼졌다 → 빌드 캐시 문제로 AAB에서 MainActivity가 빠진 것을 찾아 클린 빌드로 2026.6.3을 다시 냈다. — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 스토어 업로드와 심사 제출은 Claude Code에 스크립트를 만들게 해 자동화했다. — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
- 아이콘 4종과 새 카드 아이콘은 직접 스케치를 그려 Claude Code가 따라 그리게 했다. — [퐁퐁샷](/diary/2026-11-24-pongpong-shot/)
