---
title: 콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기
date: 2026-12-03
project: Project Arimu
skills: [C++, Siv3D, Claude Code]
highlight: C++에 UniTask 같은 비동기 라이브러리가 없어 R3 + UniTask의 C++판(R3Cpp)과 그 위의 프레임워크를 직접 만들어 공개하고, 게임의 코어 루프 전환을 콜백 버스에서 co_await 한 줄씩 읽히는 코루틴 흐름으로 바꿨다
links:
  R3Cpp: https://github.com/jungminna03/R3Cpp
  arimu-cpp-framework: https://github.com/jungminna03/arimu-cpp-framework
  exe-cpp-framework: https://github.com/jungminna03/exe-cpp-framework
---

## 목표

게임은 ReactivePlusPlus(rpp)를 쓰고 있었지만, 실제로는 `event/` 폴더의 Subject를 콜백 버스로 쓰는 구조였다. 코어 루프가 끝나면 이벤트를 쏘고, MetaGame의 `onCoreLoopEnded` switch가 받아서 다음 코어 루프를 정했다. 사용자는 이것을 보고 "리액티브 프로그래밍이 전혀 아닌 것 같다"고 짚었다.

같은 사용자가 만든 유니티 프레임워크 [exe-unity-framework](https://github.com/jungminna03/exe-unity-framework)는 R3 스트림 + UniTask `await`로 게임 흐름을 위에서 아래로 읽히게 짠다. 두 구조를 그림으로 나란히 놓고 본 뒤 사용자는 exe 쪽이 훨씬 편하다고 판단했다. 문제는 C++에 UniTask 같은 게임용 비동기 라이브러리가 없다는 것이었다. 그래서 순서를 셋으로 정했다.

1. R3 + UniTask의 C++판 **R3Cpp**를 만들어 공개한다
2. 그 위에 exe-unity-framework를 본뜬 **arimu-cpp-framework**를 만든다 (의존성 주입은 컨테이너를 직접 넘김)
3. 게임을 옮기고 테스트한다

## 신경 쓴 점

### R3Cpp: 인터페이스는 R3와 똑같이, 내부는 측정하며 개선

사용자 규칙은 둘이었다. 인터페이스는 Cysharp/R3와 완전히 똑같이 만들고, 내부 구현은 벤치마크를 보며 속도와 안정성을 꾸준히 올린다. 게임 개발과 같이 진행한다.

- C#과 C++의 차이를 메우는 규칙을 문서(`docs/API_MAPPING.md`)로 고정했다. 정적 클래스는 `Observable<>::X` · `UniTask<>::X`, 프로퍼티는 `X()` / `X(v)`, `Exception`은 `std::exception_ptr`.
- UniTask는 C++20 코루틴으로 만들었다. 호출하면 바로 시작하고(hot start), 끝날 때 코루틴 프레임을 먼저 정리한 뒤 결과를 알려서 C#의 `using` · `finally` 순서와 같게 했다.
- 프레임 · 시간은 게임 루프가 돌린다. Siv3D에서는 `R3::Siv3D::Update()`를 매 프레임 한 번 부른다.
- 헤더 전용 CMake 패키지(`R3Cpp::R3Cpp`)로 만들고, README를 한국어 · 영어 · 일본어로 썼다.

### 벤치마크 · 안전성 점검을 라이브러리에 넣기

사용자는 점검 도구를 따로 두지 말고 R3Cpp에 넣자고 했다. 디버그 빌드에서는 켜지고 릴리즈에서는 꺼지며, 초기 옵션으로 바꿀 수 있다. 결과는 사람이 읽기 쉬운 txt로 남긴다.

| 리포트 항목 | 내용 |
| --- | --- |
| 자체 점검 | 시작할 때 시나리오 15개를 돌리고, 시나리오마다 R3 객체가 남지 않았는지 센다 |
| 벤치마크 | 8개 항목. 지난 실행 기록과 비교한 증감을 같이 적는다 |
| 메모리 | 종류별(옵저버 · 구독 · 타이머 · UniTask …) 지금 · 최대 개수와 바이트 |
| 속도 | 프레임 · 시간 진행에 걸린 시간 |
| 안전성 | 처리 안 된 예외, 아무도 받지 않은 UniTask 실패, Dispose된 객체 사용 |

게임을 디버그로 돌리고 끄면 `R3CppReport.txt`가 생긴다. 사용자는 이 점검과 빌드 확인만은 다른 테스트를 건너뛰어도 반드시 하라는 규칙을 게임과 라이브러리 양쪽 CLAUDE.md에 넣게 했다.

### 의존성 주입은 컨테이너를 참조로 넘기기

exe-unity-framework는 VContainer를 쓴다. 사용자는 C++에서는 컨테이너 라이브러리 없이, 큰 컨테이너를 만들어 참조로 넘기자고 했다. 전역 인스턴스가 복사되지 않게 주의하라는 조건이 붙었다.

| exe-unity-framework (Unity) | arimu-cpp-framework (C++) |
| --- | --- |
| `RootLifetimeScope` | `AppContext` (로딩 화면 · 씬 전환 · 입력 할당) |
| `SceneScope` + `[Inject]` | `SceneContext` (리소스 · 사운드 · 입력 · UI) + `Construct(SceneContext&)` |

두 컨테이너는 복사 생성자를 지워서, 실수로 값으로 받으면 컴파일이 안 된다. 게임 쪽은 그 위에 `GameContext`(AppContext 참조 + 게임 입력)를 하나 더 두고 MetaGame이 코어 루프에 참조로 넘긴다.

### 게임 흐름을 코루틴 하나로

`event/` · `utils/` 폴더를 지웠다. 입력은 `system/input/GameInput`의 R3 스트림이 됐고, 코어 루프는 결과를 `co_return`으로 돌려준다. 장 하나의 전개가 함수 하나에 코드 순서 그대로 적힌다.

```cpp
co_await RunStoryAsync(chapter.arrival, ...);                 // 도착 스토리
if (const auto unitId = co_await RunGachaAsync(...)) { ... }  // 가챠 → 합류 스토리
...                                                           // 밀린 호감도 스토리 → 출발 스토리
while ((co_await RunBattleAsync(battle, ct)) != BattleResult::Victory) {} // 이길 때까지 전투
```

### 코어 루프 안쪽도 await로

처음 이식에서는 코어 루프 안쪽을 옛 모양 그대로 두고 밑단만 R3Cpp로 바꿨다. `start()`에서 `on(스트림, 콜백)`으로 구독을 걸고, 끝나면 `emit(결과)`를 부르는 구조였다. 사용자는 "emit도 그대로고... on이나..."라고 짚었다. 그래서 코어 루프 셋(스토리 · 가챠 · 전투)을 exe-unity-framework처럼 `OnRunAsync` 하나에 흐름을 위에서 아래로 쓰는 모양으로 다시 짰다.

| 전 | 후 |
| --- | --- |
| `start()`에서 콜백을 걸고, 단계는 상태 변수로 나눔 | `OnRunAsync`에 단계 순서대로 `co_await` |
| 끝나면 `emit(결과)` | `co_return 결과` |
| 구독은 `on(…)`이 멤버 bag에 넣음 | 함수 안 지역 `DisposableBag` (함수가 끝나면 같이 풀림) |
| 일시 정지 · 물러나기는 Esc 콜백이 상태를 바꿈 | 전투 진행과 "Esc → 일시 정지 → 물러나기"를 `WhenAny`로 같이 기다리고, 진 쪽은 취소 |

```cpp
// 가챠
co_await decideOrClick().FirstAsync(ct);               // Space · 클릭: 뽑기
m_pickedIndex = Random<size_t>(0, candidates.size() - 1);
co_await R3::UniTask<>::Delay(RollSeconds, ct);       // 떨림 → 번쩍
co_await R3::UniTask<>::Delay(ContinueDelay, ct);     // 뽑을 때 누른 것으로 넘어가지 않게
co_await Merge(decideOrClick(), MenuBack()).FirstAsync(ct);
co_return result;
```

가챠의 `Phase` 분기 · `m_finished` 같은 상태 플래그가 흐름 쪽에서 빠졌다. 전투는 등장 → 카운트다운 → 전투 → 결과 화면이 함수 하나에 차례대로 보인다.

### 프레임워크는 얇게: 씬 사이만 정하기

옮기고 나서 보니 전투 코어 루프가 866줄로 가장 무거웠다. 줄을 나눠 보면 흐름과 연결은 260줄 정도였고, 나머지는 보스 경고 · 증원 표시 같은 그리기와 판정 → 게이지 같은 전투 규칙이었다. 유니티에서는 씬 안의 내용이 게임 오브젝트와 컴포넌트로 흩어지지만, 이 프레임워크는 씬과 씬 사이만 정해 두어서 갈 곳이 없는 코드가 코어 루프에 쌓인 것이었다.

씬 안 구조를 프레임워크에 넣을지 저울질했다. 사용자는 오히려 얇게 열어 둔 것이 장점인지 물었다. 아래 이유를 정리해 본 뒤 얇게 두기로 확정했다.

| 이유 | 내용 |
| --- | --- |
| 게임마다 씬 안 구조가 다름 | 리듬 전투, 유닛이 수백인 디펜스, 스토리 게임은 필요한 구조가 다르다. 하나로 강제하면 안 맞는 게임에서 프레임워크와 싸우게 된다 |
| 정한 부분은 모든 게임에 공통 | 씬 전환 · 로딩 · 수명 · 컨테이너 · 입력 보장 · 비동기 흐름 |
| 업데이트 순서가 보임 | 연결 함수 하나에 "시간 → 리듬 → 조종 → 전장 → 연출" 순서가 그대로 적힌다 |

대신 권장하는 나누는 법(기능 하나 = Model / ViewModel / View, 코어 루프는 흐름과 연결만)을 문서와 샘플로 두고, 씬 안 공통 장치는 게임 두 개에서 같은 패턴이 반복된 뒤에만 넣기로 했다. 이 방향을 보여 주는 최소 예제를 [exe-cpp-framework](https://github.com/jungminna03/exe-cpp-framework)로 따로 공개했다. 프레임워크 약 500줄과 샘플(타이틀 → 인게임, 일시 정지 창)로 이루어진다.

### 가독성이 메인: 함수 하나에 씬 전체

사용자는 이 구조의 메인 가치를 가독성으로 정했다. Rx로 짠 코드는 start 함수 하나만 보면 모든 흐름이 보이고, 스트림과 거기 등록한 함수로 기능 하나가 도는 주기를 나눠서 판단할 수 있다는 점이다. 이 기준으로 예제를 다시 보니 장점이 반만 드러나 있었다. 씬 사이(`MetaGame::RunAsync` · `CoreLoop::RunAsync`)는 함수 하나에 다 보였지만, 씬 안은 "흐름과 연결을 나눈다"는 규칙 때문에 구독 목록이 `Connect()`로 빠져 있었다. Space를 눌렀을 때 일어나는 일을 알려면 함수 세 개를 오가야 했다. README도 "얇게"를 앞세우고 구독 목록은 보여 주지 않았다.

| 전 | 후 |
| --- | --- |
| `OnRunAsync`에는 `Connect(bag);` 한 줄, 구독은 `Connect()`에 | `OnRunAsync` 위쪽에 주기 목록, 아래쪽에 흐름 |
| 핸들러 안 `if (!m_popup.IsOpen())` | `Submit().Where(notAsking).Subscribe(…)`: 한 줄이 "언제 · 어떤 때만 · 무엇을"로 읽힘 |
| `WhenAny(…).first` → `finished == 1` | 양쪽이 `PlayEnd` 값을 돌려주고 그 값으로 가름 |
| README 첫 절 "일부러 얇게" | README 첫 절 "함수 하나를 읽으면 씬 전체가 보임": 인게임 `OnRunAsync` 전체와 "Space를 누르면?" 줄 따라가기. "얇게"는 그 근거로 뒤에 둠 |

```cpp
// ---- 씬 내내 도는 주기: 한 줄 = 스트림 -> 할 일 ----
Scene().input.Submit().Where(notAsking).Subscribe([this] { m_counter.Add(); }).AddTo(whileRunning);
m_counter.Scored().Subscribe([this](int score) { m_counterViewModel.OnScored(score); }).AddTo(whileRunning);
R3::Observable<>::EveryUpdate().Subscribe([this] { m_counterViewModel.Advance(Scene::DeltaTime()); }).AddTo(whileRunning);

// ---- 흐름: 위에서 아래로 ----
```

목록이 길어져도 다른 함수로 빼지 않고 기능별로 빈 줄과 주석으로 묶는다는 규칙을 문서에 넣었다. 쪼개는 순간 함수 하나에 씬 전체가 보이는 장점이 사라지기 때문이다. Arimu의 전투 코어 루프는 아직 주기 목록이 `connectBattle()`(약 140줄)로 빠져 있어서, 같은 모양으로 맞추는 것이 다음 제안이다.

## 결과

- R3Cpp(v0.1.2)와 arimu-cpp-framework(v0.2.0)를 GitHub에 공개했다. 프레임워크 샘플은 `--autoplay`로 키를 스스로 눌러 타이틀 → 인게임 → 팝업 → 타이틀 → 종료까지 돈다.
- 게임은 경고 0으로 빌드되고, 첫 동료 전투 자동 플레이가 이긴다.
- 장 흐름 전체를 사람 없이 돌리는 디버그 실행(`--autoplay-flow`)을 만들었다. 결정 버튼을 계속 누르고 전투는 자동 플레이로 해서, 프롤로그부터 3장까지 도착 → 가챠 → 합류 → 호감도 → 출발 → 전투 순서가 `flow.txt`에 그대로 찍혔다.
- 이 201초 실행 동안 R3 객체가 6,808개 만들어졌고, 끝날 때 살아 있는 객체는 0개였다. 리포트는 자체 점검 15/15 통과, 안전성 정상, 누수 점검 정상이다.

## 추가 경험

- 게임에서 돌린 리포트의 누수 점검이 끝나지 않은 UniTask 2개와 기타 객체 3개를 잡았다. 원인은 이어 실행할 함수(continuation)가 자기를 들고 있는 작업을 강하게 잡아서 생긴 순환 참조였다. 고친 뒤 같은 상황을 자체 점검 시나리오로 추가했다.
- 타이머를 정렬 목록에서 최소 힙으로 바꿔 타이머 벤치마크가 약 10배 빨라졌다 (29.4K/s → 290K/s, 디버그 빌드).
- Subject가 완료되지 않고 사라질 때 연결된 연산자 체인이 남는 누수도 자체 점검으로 잡아 고쳤다.
- 흐름 자동 실행에서 3장 전투만 계속 졌다. 화면을 찍어 보니 얼티밋 턴이 끝나지 않고 있었다. 얼티밋은 호감도 Lv2에 열리는데 디버그 자동 플레이가 얼티밋이 없는 동료를 눌러서, 얼티밋 턴이 다음 박자로 계속 넘어간 것이었다. 얼티밋이 있는 동료만 고르게 고쳤다.
