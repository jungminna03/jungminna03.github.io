---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: project.exe
summary: Unity로 만드는 PC 디펜스 게임으로, 2인 팀이 진행 중이다.
sourceHash: 4887a54fc87e99a2
generatedAt: 2026-12-18
---

2인 팀에서 프레임워크 프로그래밍을 맡아, 콘텐츠를 올리기 전에 씬 흐름, DI, UI, 입력, 사운드, 에셋 로드를 먼저 잡았다. 구조와 원칙은 내가 정하고 구현은 Claude Code와 했다. 씬 단위 FSM과 씬마다 하나인 VContainer 스코프로 프레임워크를 잡아, 씬이 내려가면 UI·사운드·입력·에셋 캐시가 저절로 정리되고 새 씬은 CoreLoop 하나와 enum·switch 두 줄로 붙게 설계했다.

## 신경 쓴 점

<article class="point">

### 씬 흐름을 얕은 FSM 하나로

```csharp
var next = SceneResult.Title; // 첫 씬
while (next != SceneResult.Quit)
{
    next = next switch
    {
        SceneResult.Title  => await new TitleLoop().RunAsync(_scenes, ct),
        SceneResult.Ingame => await new IngameLoop().RunAsync(_scenes, ct),
        _ => throw new ArgumentOutOfRangeException(nameof(next), next, "MetaGame에 연결 안 된 목적지"),
    };
}
```

- **목표** 씬 전이를 한곳에서 읽을 수 있고, 씬을 늘리는 비용이 작아야 했다
- **방법**
  - 순수 C# MetaGame이 while + switch로 씬 단위 FSM을 돌린다
  - 상태는 씬마다 하나인 CoreLoop, 전이는 반환값 SceneResult다
  - CoreLoop.RunAsync가 순서를 고정하고 씬은 두 함수만 채운다
- **결과** **새 씬은 SceneScope 하나와 SceneResult 값, switch 한 줄, CoreLoop 하나로 붙는다**

노트 · [project.exe](/diary/2026-12-02-project-exe/)

</article>

<article class="point">

### 씬과 수명을 같이하는 DI 스코프

![스코프 구조](../diary/images/project-exe/scope-structure.svg)

- **목표** 씬을 바꿀 때 정리할 것을 쓰는 쪽이 챙기지 않게 하는 것이 목표였다
- **방법**
  - 앱 전체는 RootLifetimeScope, 씬 전용 매니저 넷은 SceneScope에 등록했다
  - UI·사운드는 SceneScope 밑에 만들고, 리소스·입력은 IDisposable이다
  - CoreLoop는 [Inject] Construct 하나에서만 의존성을 받는다
- **결과** **CoreLoop와 UI 스크립트에 씬 전환용 정리 코드가 없다**

노트 · [project.exe](/diary/2026-12-02-project-exe/)

</article>

<article class="point">

### 구독 수명을 프레임워크가 책임

```csharp
void OnEnable()
{
    _input.Cancel.Subscribe(_ => Close()).AddTo(WhileOpen);
}
```

- **목표** 쓰는 쪽은 R3를 그대로 쓰고, 입력·UI의 흔한 실수는 프레임워크가 막게 했다
- **방법**
  - 입력 액션 하나를 R3 스트림 하나로 바꾸고 구독한 프레임 입력은 버린다
  - 씬이 내려가면 모든 입력 스트림을 취소로 끝낸다
  - 풀링되는 팝업용 WhileOpen을 두고 닫힐 때 프레임워크가 비운다
- **결과** **쓰는 쪽 코드에 구독 해제나 같은 프레임 입력을 거르는 코드가 없다**

노트 · [project.exe](/diary/2026-12-02-project-exe/)

</article>

## 추가 경험

- ResourceManager는 같은 키 동시 요청을 한 번만 로드하고, 한쪽이 취소해도 다른 쪽 로드는 계속되게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
- 에셋 백엔드를 부르는 곳을 함수 두 개로 모아 Addressables 등으로 바꿀 때 그 둘만 고치면 되게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
- 미리 로드하지 않은 팝업·효과음을 쓰면 에디터·개발 빌드에서 경고를 남겨 미리 로드하도록 유도했다 — [project.exe](/diary/2026-12-02-project-exe/)
- SoundManager를 BGM 하나와 SFX AudioSource 풀링으로 만들고, 늦게 끝난 옛 BGM 요청은 버리게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
- 확인 팝업을 열 때 지난번 마우스로 누른 버튼의 선택을 해제해 Enter에 바로 눌리지 않게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
