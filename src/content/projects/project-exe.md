---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: project.exe
summary: Unity로 만드는 PC 디펜스 게임(2인 팀, 진행 중). 콘텐츠보다 프레임워크를 먼저 잡아 Title · Ingame 데모 씬 두 개로 흐름을 확인한 단계다.
sourceHash: 432f196fd41fe5f3
generatedAt: 2026-12-02
---

2인 팀에서 프레임워크 프로그래밍을 맡아 씬 흐름, DI, UI, 입력, 사운드, 에셋 로드를 콘텐츠보다 먼저 잡았다. 구조와 원칙은 내가 정하고 구현은 Claude Code와 했다. 씬 단위 FSM과 씬마다 하나인 VContainer 스코프로 프레임워크를 잡아, 씬이 내려가면 UI·사운드·입력·에셋 캐시가 저절로 정리되고 새 씬은 CoreLoop 하나와 enum·switch 두 줄로 붙게 설계했다.

## 신경 쓴 점

- 씬 흐름을 MetaGame의 while + switch 씬 단위 FSM으로 만들고, 상태는 씬마다 하나인 CoreLoop, 전이는 CoreLoop가 반환하는 목적지 enum SceneResult로 했다 → 새 씬은 SceneScope 하나와 SceneResult 값 하나 · switch 한 줄 · CoreLoop 하나로 붙는다 — [project.exe](/diary/2026-12-02-project-exe/)
- CoreLoop.RunAsync가 씬 하나의 순서를 고정하고 준비는 로딩 화면 뒤에서 하게 했다 → 로딩 화면이 걷히는 순간 완성된 화면이 보인다 — [project.exe](/diary/2026-12-02-project-exe/)
- 앱 전체용은 RootLifetimeScope, 씬 전용 매니저 넷은 씬마다 놓는 SceneScope에 등록하고 정적 파사드 없이 타입 그대로 주입했다 → CoreLoop와 UI 스크립트에 씬 전환용 정리 코드가 없다 — [project.exe](/diary/2026-12-02-project-exe/)
- InputManager가 입력 액션 하나를 R3 스트림 하나로 바꾸고, 구독한 프레임의 입력은 버리고 씬이 내려가면 모든 스트림을 취소로 끝내게 했다 → Esc로 연 팝업이 같은 Esc에 바로 닫히는 것과 사라진 씬의 구독이 남는 것을 막았다 — [project.exe](/diary/2026-12-02-project-exe/)
- 풀로 돌아가는 팝업에 구독이 쌓이지 않도록 UIBase에 WhileOpen을 두고 닫힐 때 · 교체될 때 · 파괴될 때 프레임워크가 비우게 했다 → 쓰는 쪽 코드에는 구독 해제나 같은 프레임 입력을 거르는 코드가 없다 — [project.exe](/diary/2026-12-02-project-exe/)

## 추가 경험

- ResourceManager는 같은 키를 동시에 요청하면 로드를 한 번만 하고, 기다리던 쪽 하나가 취소해도 다른 쪽을 위한 로드는 계속되게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
- 에셋 백엔드를 부르는 곳을 함수 두 개로 모아 Addressables 등으로 바꿀 때 그 둘만 고치면 되게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
- 미리 로드하지 않은 팝업 · 효과음을 쓰면 에디터 · 개발 빌드에서 경고를 남겨 PrepareAsync에서 미리 로드하도록 유도했다 — [project.exe](/diary/2026-12-02-project-exe/)
- SoundManager를 BGM 하나 + SFX AudioSource 풀링으로 만들고, 로드가 늦게 끝난 옛 BGM 요청은 버리게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
- 로딩 화면에 최소 표시 시간을 둬서 로드가 빨라도 깜빡이지 않게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
- 확인 팝업을 열 때 지난번 마우스로 누른 버튼의 선택을 해제했다 → 남아 있으면 Enter에 바로 눌린다 — [project.exe](/diary/2026-12-02-project-exe/)
