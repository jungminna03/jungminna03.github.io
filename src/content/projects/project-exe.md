---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: project.exe
summary: Unity로 만드는 PC 디펜스 게임으로, 2인 팀이 콘텐츠보다 씬 흐름·DI·UI·입력·사운드·에셋 로드 프레임워크를 먼저 잡고 Title·Ingame 데모 씬으로 흐름을 확인한 단계다.
sourceHash: c040eb03a085e2c5
generatedAt: 2026-12-03
---

2인 팀에서 프레임워크 프로그래밍을 맡아, 구조와 원칙은 내가 정하고 구현은 Claude Code와 했다. 콘텐츠를 올리기 전에 씬 흐름, DI, UI, 입력, 사운드, 에셋 로드를 먼저 잡았다. 씬 단위 FSM과 씬마다 하나인 VContainer 스코프로, 씬이 내려가면 UI·사운드·입력·에셋 캐시가 저절로 정리되고 새 씬은 CoreLoop 하나와 enum·switch 두 줄로 붙게 설계했다.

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

- **목표** 어느 씬에서 어디로 가는지 한곳에서 읽을 수 있고, 씬을 늘리는 비용이 작아야 했다
- **방법**
  - 순수 C# MetaGame이 while과 switch로 씬 단위 FSM을 돌리고, 상태는 씬마다 하나인 CoreLoop, 전이는 CoreLoop가 반환하는 SceneResult로 했다
  - 씬마다 결과 enum을 두지 않고 목적지 enum 하나를 같이 쓰며, 어디로 갈지는 각 CoreLoop가 정한다
  - CoreLoop.RunAsync가 씬 하나의 순서를 고정하고, 준비는 로딩 화면 뒤에서 해서 화면이 걷히는 순간 완성된 화면이 보이게 했다
- **결과** **새 씬은 SceneScope 하나를 놓고 SceneResult 값 하나, switch 한 줄, CoreLoop 하나를 추가하면 붙는다**

노트 · [project.exe](/diary/2026-12-02-project-exe/)

</article>

<article class="point">

### 씬과 수명을 같이하는 DI 스코프

![스코프 구조](../diary/images/project-exe/scope-structure.svg)

- **목표** 씬을 바꿀 때 정리할 것을 쓰는 쪽이 챙기지 않게 하는 것이 목표였다
- **방법**
  - RootLifetimeScope에 앱 전체에서 쓰는 것을, 씬마다 놓는 SceneScope에 그 씬 전용 매니저 넷을 등록했다
  - UIManager·SoundManager는 오브젝트를 SceneScope 밑에 만들고, ResourceManager·InputManager는 IDisposable로 두어 씬이 내려가면 함께 정리되게 했다
  - UI는 비활성 오브젝트 밑에서 생성·주입한 뒤 활성화해서 Awake·OnEnable보다 [Inject]가 먼저 채워지게 했다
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

- **목표** 쓰는 쪽은 R3를 그대로 쓰고, 입력·UI에서 흔히 생기는 실수는 프레임워크가 막는 것이 목표였다
- **방법**
  - InputManager가 입력 액션 하나를 R3 스트림 하나로 바꿔 제공하고, 구독한 프레임의 입력은 버리며 씬이 내려가면 모든 스트림을 취소로 끝내게 했다
  - 풀로 돌아가는 팝업에 구독이 쌓이지 않도록 UIBase에 WhileOpen을 두고, 닫힘·교체·파괴 때 프레임워크가 비우게 했다
  - 쓰는 쪽은 .AddTo(WhileOpen)만 붙인다
- **결과** **쓰는 쪽 코드(TitleLoop·IngameLoop·ConfirmPopup)에는 구독 해제나 같은 프레임 입력을 거르는 코드가 없다**

노트 · [project.exe](/diary/2026-12-02-project-exe/)

</article>

## 추가 경험

- ResourceManager는 같은 키를 동시에 요청하면 로드를 한 번만 하고 같이 기다리게 했고, 기다리던 쪽 하나가 취소해도 다른 쪽을 위한 로드는 계속된다 — [project.exe](/diary/2026-12-02-project-exe/)
- 에셋 백엔드를 부르는 곳을 함수 두 개로 모아 Addressables 등으로 바꿀 때 그 둘만 고치면 되게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
- 미리 로드하지 않은 팝업·효과음을 쓰면 에디터·개발 빌드에서 경고를 남겨 PrepareAsync에서 미리 로드하도록 유도했다 — [project.exe](/diary/2026-12-02-project-exe/)
- 씬 UI는 씬당 하나, 팝업은 스택과 풀링으로 두고 팝업 핸들을 캔버스 sortingOrder 그대로 써서 나중에 연 팝업이 항상 위에 오게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
- SoundManager는 BGM 하나와 SFX AudioSource 풀링으로 만들고, 로드가 늦게 끝난 옛 BGM 요청은 버리게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
- 확인 팝업을 열 때 지난번 마우스로 누른 버튼의 선택을 해제해 Enter에 바로 눌리지 않게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
