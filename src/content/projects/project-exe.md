---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: project.exe
summary: Unity로 만드는 PC 디펜스 게임이다. 지금은 Title·Ingame 데모 씬 두 개로 흐름을 확인한 단계다.
sourceHash: 61ee578b1a3ca3ae
generatedAt: 2026-12-02
---

2인 팀에서 프레임워크 프로그래밍을 맡아, 콘텐츠를 올리기 전에 씬 흐름·DI·UI·입력·사운드·에셋 로드를 먼저 잡았다. 구조와 원칙은 내가 정하고 구현은 Claude Code와 했다. 씬 단위 FSM과 씬마다 하나인 VContainer 스코프로 프레임워크를 잡아, 씬이 내려가면 UI·사운드·입력·에셋 캐시가 저절로 정리되고 새 씬은 CoreLoop 하나와 enum·switch 두 줄로 붙게 설계했다.

## 신경 쓴 점

- 씬 흐름을 MetaGame의 while + switch 씬 단위 FSM 하나로 돌리고, CoreLoop가 끝나면서 다음 목적지 SceneResult를 반환하게 했다 → 새 씬은 SceneScope 하나와 SceneResult 값 하나·switch 한 줄·CoreLoop 하나로 붙는다 — [project.exe](/diary/2026-12-02-project-exe/)
- 씬마다 놓는 SceneScope에 씬 전용 매니저 넷을 등록하고, 정적 파사드 없이 VContainer로 타입 그대로 주입했다 → CoreLoop와 UI 스크립트에 씬 전환용 정리 코드가 없다 — [project.exe](/diary/2026-12-02-project-exe/)
- CoreLoop.RunAsync가 씬 하나의 순서를 고정하고, UI·BGM·팝업·효과음 준비를 로딩 화면 뒤에서 하게 했다 → 로딩 화면이 걷히는 순간 완성된 화면이 보인다 — [project.exe](/diary/2026-12-02-project-exe/)
- InputManager가 입력 액션 하나를 R3 스트림 하나로 바꿔 제공하고, 구독한 프레임의 입력은 버리고 씬이 내려가면 스트림을 취소로 끝냈다 → Esc로 연 팝업이 같은 Esc에 바로 닫히는 것과 사라진 씬의 구독이 남는 것을 막는다 — [project.exe](/diary/2026-12-02-project-exe/)
- 풀로 돌아가는 팝업에 구독이 쌓이지 않도록 UIBase에 WhileOpen을 두고 닫힘·교체·파괴 때 프레임워크가 비우게 했다 → 쓰는 쪽 코드에는 구독 해제나 같은 프레임 입력을 거르는 코드가 없다 — [project.exe](/diary/2026-12-02-project-exe/)

## 추가 경험

- ResourceManager는 같은 키를 동시에 요청하면 로드를 한 번만 하고 같이 기다리게 했다. 기다리던 쪽 하나가 취소해도 다른 쪽을 위한 로드는 계속된다 — [project.exe](/diary/2026-12-02-project-exe/)
- 에셋 백엔드(지금은 Resources)를 부르는 곳을 함수 두 개로 모아, Addressables 등으로 바꿀 때 그 둘만 고치면 되게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
- 미리 로드하지 않은 팝업·효과음을 쓰면 에디터·개발 빌드에서 경고를 남겨 PrepareAsync에서 미리 로드하도록 유도했다 — [project.exe](/diary/2026-12-02-project-exe/)
- SoundManager는 BGM 하나와 SFX AudioSource 풀링으로 만들고, 로드가 늦게 끝난 옛 BGM 요청은 버렸다 — [project.exe](/diary/2026-12-02-project-exe/)
- 확인 팝업을 열 때 지난번 마우스로 누른 버튼의 선택을 해제했다 → 남아 있으면 Enter에 바로 눌린다 — [project.exe](/diary/2026-12-02-project-exe/)
