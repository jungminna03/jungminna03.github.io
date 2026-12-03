---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: project.exe
summary: Unity로 만드는 2인 팀 PC 디펜스 게임으로, 콘텐츠를 올리기 전에 씬 흐름·DI·UI·입력·사운드·에셋 로드 프레임워크를 먼저 잡고 Title·Ingame 데모 씬으로 흐름을 확인한 단계다.
sourceHash: c4990ffe03acd7f0
generatedAt: 2026-12-03
---

2인 팀에서 프레임워크 프로그래밍을 맡아 구조와 원칙은 내가 정하고 구현은 Claude Code와 했다. 씬 단위 FSM과 씬마다 하나인 VContainer 스코프로 프레임워크를 잡아, 씬이 내려가면 UI·사운드·입력·에셋 캐시가 저절로 정리되고 새 씬은 CoreLoop 하나와 enum·switch 두 줄로 붙게 설계했다.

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

- **목표** 씬 이동을 한곳에서 읽을 수 있고 씬을 늘리는 비용이 작아야 했다
- **방법**
  - MetaGame이 while + switch로 씬 단위 FSM을 돌린다
  - 상태는 씬마다 하나인 CoreLoop, 전이는 반환값 SceneResult다
  - CoreLoop.RunAsync가 준비·실행 순서를 고정한다
- **결과** **새 씬은 SceneScope 하나, SceneResult 값·switch 한 줄·CoreLoop 하나로 붙는다**

노트 · [project.exe](/diary/2026-12-02-project-exe/)

</article>

<article class="point">

### 씬과 수명을 같이하는 DI 스코프

![스코프 구조](../diary/images/project-exe/scope-structure.svg)

- **목표** 씬을 바꿀 때 정리할 것을 쓰는 쪽이 챙기지 않게 하는 것이 목표였다
- **방법**
  - Root 스코프에 앱 전체, SceneScope에 씬 전용 매니저 넷을 등록했다
  - 캔버스·AudioSource는 씬과 함께 사라지고 나머지는 Dispose된다
  - CoreLoop와 UI는 그 씬의 컨테이너로 [Inject]를 채운다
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

- **목표** R3를 그대로 쓰면서 입력·UI에서 흔한 실수를 프레임워크가 막는 것이 목표였다
- **방법**
  - 입력 액션 하나를 R3 스트림 하나로 바꿔 씬마다 제공했다
  - 구독한 프레임의 입력은 버려 같은 Esc에 팝업이 닫히지 않게 했다
  - UIBase의 WhileOpen을 닫힐 때 비워 풀링 팝업 구독이 쌓이지 않게 했다
- **결과** **쓰는 쪽 코드에 구독 해제나 같은 프레임 입력을 거르는 코드가 없다**

노트 · [project.exe](/diary/2026-12-02-project-exe/)

</article>

## 추가 경험

- ResourceManager는 같은 키를 동시에 요청하면 로드를 한 번만 하고, 기다리던 쪽 하나가 취소해도 로드는 계속되게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
- 에셋 백엔드를 부르는 곳을 함수 두 개로 모아 Addressables 등으로 바꿀 때 그 둘만 고치면 되게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
- 미리 로드하지 않은 팝업·효과음을 쓰면 에디터·개발 빌드에서 경고를 남겨 PrepareAsync에서 미리 로드하도록 유도했다 — [project.exe](/diary/2026-12-02-project-exe/)
- SoundManager는 BGM 하나와 SFX AudioSource 풀링으로 만들고, 로드가 늦게 끝난 옛 BGM 요청은 버리게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
- 팝업은 스택과 풀링으로, 캔버스 sortingOrder를 핸들로 써서 나중에 연 팝업이 항상 위에 오게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
- 로딩 화면에 최소 표시 시간을 둬서 로드가 빨라도 깜빡이지 않게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
- 확인 팝업을 열 때 지난번 마우스로 누른 버튼의 선택을 해제해 Enter에 바로 눌리지 않게 했다 — [project.exe](/diary/2026-12-02-project-exe/)
