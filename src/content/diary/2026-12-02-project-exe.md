---
title: project.exe
date: 2026-12-02
project: project.exe
summary: PC 디펜스 게임
period: 2026.11 – 진행 중
team: 2인 팀
role: 프레임워크 프로그래밍
skills: [Unity, C#, VContainer, UniTask, R3, Unity Input System]
highlight: 씬 단위 FSM과 씬마다 하나인 VContainer 스코프로 프레임워크를 잡아, 씬이 내려가면 UI·사운드·입력·에셋 캐시가 저절로 정리되고 새 씬은 CoreLoop 하나와 enum·switch 두 줄로 붙게 설계
links:
  GitHub: https://github.com/jungminna03/exe-unity-framework
---

Unity로 만드는 PC 디펜스 게임. 2인 팀에서 프레임워크 프로그래밍을 맡았다. 구조와 원칙은 내가 정하고 구현은 Claude Code와 했다. 콘텐츠를 올리기 전에 씬 흐름, DI, UI, 입력, 사운드, 에셋 로드를 먼저 잡았다. 지금은 Title · Ingame 데모 씬 두 개로 흐름을 확인한 단계다.

## 구조

![스코프 구조](./images/project-exe/scope-structure.svg)

- 인터페이스나 추상 계층은 실제로 필요할 때만 만든다.
- 정적 파사드나 `object` 로 데이터를 넘기는 꾸러미를 두지 않았다. 의존성은 VContainer로 타입 그대로 주입해서 누가 무엇을 쓰는지 따라갈 수 있게 했다.
- 비동기는 UniTask, 입력 · UI 이벤트는 R3 스트림, UI는 uGUI로 통일했다.

| 폴더 | 들어가는 것 |
| --- | --- |
| `Core` | 프레임워크: 흐름 · 스코프 · UI · 입력 · 사운드 · 리소스 |
| `Title`, `Ingame` | 씬마다 하나. 그 씬의 CoreLoop와 그 씬에서만 쓰는 UI 스크립트 |
| `Utils` | 여러 씬이 같이 쓰는 것 (`ConfirmPopup`) |

## 신경 쓴 점

### 씬 흐름을 얕은 FSM 하나로

게임이 어느 씬에서 어디로 가는지를 한곳에서 읽을 수 있고, 씬을 늘리는 비용이 작아야 했다.

`MetaGame`(순수 C#)이 `while` + `switch` 로 씬 단위 FSM을 돌린다. 상태는 씬마다 하나인 `CoreLoop`, 전이는 `CoreLoop` 가 끝나면서 반환하는 `SceneResult`(다음에 갈 곳)다. 씬마다 결과 enum을 따로 두지 않고 목적지 enum 하나를 같이 쓴다.

![씬 흐름](./images/project-exe/scene-fsm.svg)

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

어디로 갈지는 각 CoreLoop가 정한다. 타이틀은 입력 두 개를 목적지로 바꾼 뒤 먼저 눌린 쪽 하나를 반환한다.

```csharp
protected override async UniTask<SceneResult> OnRunAsync(CancellationToken ct)
{
    return await Observable.Merge(
        _input.Submit.Select(_ => SceneResult.Ingame),
        _input.Cancel.Select(_ => SceneResult.Quit)
    ).FirstAsync(ct);
}
```

#### CoreLoop 한 번의 순서

`CoreLoop.RunAsync` 가 씬 하나의 순서를 고정한다. 각 씬은 `PrepareAsync` 와 `OnRunAsync` 만 채운다.

![CoreLoop 순서](./images/project-exe/coreloop-steps.svg)

- 준비는 로딩 화면 뒤에서 한다. 씬 UI와 BGM을 띄우고, 이 씬에서 쓸 팝업 · 효과음을 미리 로드한다. 준비가 끝나야 로딩 화면이 걷히므로 걷히는 순간 완성된 화면이 보인다.
- 씬 안의 대기는 씬 수명에 묶인 토큰을 쓴다. 씬이 먼저 사라지면(플레이 중지 등) 같이 취소된다.

#### 결과

새 씬은 씬 파일에 `SceneScope` 를 하나 놓고, 코드로는 `SceneResult` 값 하나 · `switch` 한 줄 · `CoreLoop` 하나를 추가하면 붙는다.

Esc로 연 팝업이 같은 Esc에 바로 닫히는 문제는 AI 없이 MetaGame → 그 씬의 CoreLoop → 팝업 순서로 흐름을 따라가 몇 분 만에 찾았다.

### 씬과 수명을 같이하는 DI 스코프

씬을 바꿀 때 정리할 것을 쓰는 쪽이 챙기지 않게 하는 것이 목표였다.

VContainer를 표준 방식으로 썼다. `VContainerSettings` 의 Root로 지정한 `RootLifetimeScope` 에 앱 전체에서 쓰는 것을 등록하고, 씬마다 놓는 `SceneScope` 에 그 씬 전용 매니저 넷을 등록한다. `SceneScope` 의 부모는 자동으로 Root가 된다.

- UIManager · SoundManager는 캔버스와 AudioSource를 `SceneScope` 오브젝트 밑에 만든다. 씬이 내려가면 같이 사라진다.
- ResourceManager · InputManager는 `IDisposable` 이다. 씬이 내려가면 VContainer가 `Dispose` 를 부른다.
- CoreLoop는 순수 C#이라 MetaGame이 `new` 로 만들고, 씬을 연 뒤 그 씬의 컨테이너로 `[Inject]` 를 채운다. 씬 전용과 앱 전체 둘 다 여기서 들어온다.
- CoreLoop는 의존성을 `[Inject]` 가 붙은 `Construct` 함수 하나에서만 받는다. 그 씬이 무엇을 쓰는지는 이 함수 하나만 보면 된다. 주입은 `PrepareAsync` 보다 먼저 끝난다.
- UI도 그 씬의 컨테이너로 만든다. 비활성 오브젝트 밑에서 생성 · 주입한 뒤 활성화해서 `Awake` · `OnEnable` 보다 `[Inject]` 가 먼저 채워진다.

| 매니저 | 씬이 내려가면 |
| --- | --- |
| ResourceManager | 캐시를 비우고, 로드를 기다리던 쪽은 취소로 끝난다 |
| UIManager | 씬 UI · 팝업 · 캔버스가 씬과 같이 파괴된다 |
| SoundManager | 오디오 오브젝트가 씬과 같이 사라져 소리도 멈춘다 |
| InputManager | 모든 입력 스트림이 취소로 끝나고 남은 구독이 풀린다 |

#### 결과

CoreLoop와 UI 스크립트에 씬 전환용 정리 코드가 없다.

### 구독 수명을 프레임워크가 책임지기

쓰는 쪽은 R3를 그대로 쓰고, 입력 · UI에서 흔히 생기는 실수는 프레임워크가 막는 것이 목표였다.

#### 입력 이벤트 버스

`InputManager` 는 입력 액션 하나를 R3 스트림(`Observable<Unit>`) 하나로 바꿔 씬마다 제공한다. 키 할당은 Input System의 액션 에셋에서 하고, 마우스 · 터치로 UI를 누르는 건 uGUI에 맡겼다. 매 프레임 키를 polling하는 코드는 없다.

![입력 흐름](./images/project-exe/input-bus.svg)

| 보장 | 막는 것 |
| --- | --- |
| 구독한 그 프레임에 울린 입력은 버린다 | Esc로 연 팝업이 같은 Esc에 바로 닫히는 것 |
| 씬이 내려가면 모든 스트림을 취소로 끝낸다 (취소는 에러 로그에서 뺐다) | 사라진 씬의 구독이 남는 것, 토큰을 안 넘긴 `FirstAsync` 가 끝나지 않는 것 |
| 구독자 하나가 예외를 던져도 다른 구독자는 계속 받는다 (R3 기본 동작) | 한 곳의 버그가 입력 전체를 끊는 것 |

확인 팝업은 버튼 둘과 키 둘 중 먼저 온 답 하나를 기다린다. 답이 오면 `FirstAsync` 가 나머지 구독을 끊는다.

```csharp
return await Observable.Merge(
    yesButton.OnClickAsObservable().Select(_ => true),
    _input.Submit.Select(_ => true),
    noButton.OnClickAsObservable().Select(_ => false),
    _input.Cancel.Select(_ => false)
).FirstAsync(ct);
```

#### UI 구독 수명: WhileOpen

팝업은 닫히면 파괴되지 않고 풀로 돌아간다. R3 습관대로 `OnEnable` 에서 `.AddTo(this)` 를 쓰면 열 때마다 구독이 쌓인다. 그래서 모든 UI의 베이스 `UIBase` 에 `WhileOpen` 을 두고, 팝업이 닫힐 때 · 씬 UI가 교체될 때 · 파괴될 때 프레임워크가 비우게 했다. 쓰는 쪽은 `.AddTo(WhileOpen)` 만 붙인다.

```csharp
void OnEnable()
{
    _input.Cancel.Subscribe(_ => Close()).AddTo(WhileOpen);
}
```

#### UI 규칙

- UI 프리팹 루트에는 `UIScene` 또는 `UIPopup` 을 상속한 그 UI의 스크립트가 있어야 한다. 하는 일이 없어도 둔다. 없으면 UIManager가 만들지 않고 에러 로그를 남긴다. 둘 다 abstract라 그대로 붙일 수는 없다.
- 씬 UI는 씬당 하나, 팝업은 스택 + 풀링이다. 팝업 핸들은 캔버스 `sortingOrder` 그대로라서 나중에 연 팝업이 항상 위에 온다.

| 층 | sortingOrder |
| --- | --- |
| 씬 UI | 0 |
| 팝업 | 100부터 1씩 증가 (= 핸들) |
| 로딩 화면 | `short.MaxValue` |

#### 결과

쓰는 쪽 코드(TitleLoop · IngameLoop · ConfirmPopup)에는 구독 해제나 같은 프레임 입력을 거르는 코드가 없다.

## 추가 경험

- ResourceManager는 같은 키를 동시에 요청하면 로드를 한 번만 하고 같이 기다리게 했다. 기다리던 쪽 하나가 취소해도 다른 쪽을 위한 로드는 계속된다.
- 에셋 백엔드(지금은 Resources)를 부르는 곳을 함수 두 개로 모아, Addressables 등으로 바꿀 때 그 둘만 고치면 되게 했다.
- 미리 로드하지 않은 팝업 · 효과음을 쓰면 에디터 · 개발 빌드에서 경고를 남겨 `PrepareAsync` 에서 미리 로드하도록 유도했다.
- SoundManager는 BGM 하나 + SFX AudioSource 풀링으로 만들었다. SFX는 핸들로 멈추고, 로드가 늦게 끝난 옛 BGM 요청은 버린다.
- 로딩 화면에 최소 표시 시간을 둬서 로드가 빨라도 깜빡이지 않게 했다.
- 에디터에서 시작한 씬이 첫 목적지면 다시 로드하지 않고 그대로 쓴다.
- 확인 팝업을 열 때 지난번 마우스로 누른 버튼의 선택을 해제했다. 남아 있으면 Enter에 바로 눌린다.
