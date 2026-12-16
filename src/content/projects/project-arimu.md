---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: Project Arimu
summary: C++ · Siv3D로 만든 1인 개발 리듬 액션 수집형 RPG로, 마왕을 무찌르러 가는 용사 파티 이야기 속에서 박자에 맞춰 파티원의 리듬 버튼을 눌러 싸우고, 장마다 스토리 · 가챠 · 전투 세 코어 루프만 반복한다.
sourceHash: d3cadfce615c35e0
generatedAt: 2026-12-16
---

처음 만드는 C++ 게임에서 코어 루프 단위 의존성 구조, 코루틴 기반 게임 흐름, 인게임 상태 효과 구조를 설계했고 구현은 Claude Code와 했다. C++에 UniTask 같은 비동기 라이브러리가 없어 R3 + UniTask의 C++판(R3Cpp)과 그 위의 프레임워크를 직접 만들어 공개하고, 코어 루프 전환을 콜백 버스에서 co_await 한 줄씩 읽히는 코루틴 흐름으로 바꿨다.

## 신경 쓴 점

<article class="point">

### 코어 루프 흐름을 코루틴으로

```cpp
co_await RunStoryAsync(chapter.arrival, ...);                 // 도착 스토리
if (const auto unitId = co_await RunGachaAsync(...)) { ... }  // 가챠 → 합류 스토리
...                                                           // 밀린 호감도 스토리 → 출발 스토리
while ((co_await RunBattleAsync(battle, ct)) != BattleResult::Victory) {} // 이길 때까지 전투
```

- **목표** Subject를 콜백 버스로 쓰고 switch로 다음 코어 루프를 정해, 흐름이 위에서 아래로 읽히지 않았다
- **방법**
  - C++20 코루틴으로 R3 + UniTask의 C++판 R3Cpp를 만들었다
  - 인터페이스는 Cysharp/R3와 같게 하고 차이는 문서로 고정했다
  - 장 전개와 코어 루프 셋을 co_await 순서대로 다시 썼다
- **결과** **R3Cpp(v0.1.2)와 프레임워크(v0.2.0)를 공개했고, 게임은 경고 0으로 빌드된다**

노트 · [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)

</article>

<article class="point">

### 코어 루프 단위 의존성 관리

![MetaGame과 씬 구조](../diary/images/arimu/scene-structure.svg)

- **목표** 인스펙터 없는 C++에서 참조 전달 · 수명 · 생성 순서를 직접 정해야 했다
- **방법**
  - DI 컨테이너 대신 코어 루프 객체 하나가 의존성을 전부 든다
  - 멤버를 의존 순서대로 선언해 생성 · 파괴 순서를 맞췄다
  - 컨테이너는 참조로 넘기고 복사 생성자를 지웠다
- **결과** **8일간 코어 루프가 2개에서 21개로 느는 동안 공통 헤더는 한 번(10줄)만 바뀌었다**

노트 · [씬 단위로 의존성 나누기](/diary/2026-11-29-scene-scoped-dependencies/) · [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)

</article>

<article class="point">

### 상태 효과를 유닛 태그로

- **목표** 버프 · 기절 · 실드 · 도발이 저장 자리, 거는 함수, 겹칠 때 규칙이 다 달랐다
- **방법**
  - HP바 아래 상태 칸에 보이는 것만 태그로 정했다
  - 시스템은 태그마다가 아니라 하는 일마다 나눴다
  - 효과마다 클래스 하나, 기본 규칙은 IStatusEffect가 든다
- **결과** **거는 함수 4개를 1개로 줄이고, 새 효과는 클래스 하나 + 목록 한 줄로 넣게 했다**

노트 · [상태 효과를 유닛에 붙는 태그로](/diary/2026-12-05-arimu-status-effect-tags/)

</article>

## 추가 경험

- 아웃게임이 무거워 파일 344개를 걷어 낸 인게임 중심 브랜치를 main으로 채택하고, 옛 main은 보관 브랜치로 남겼다 — [인게임 중심 브랜치를 main으로 바꾸기](/diary/2026-12-02-arimu-ingame-core-main/)
- 코어 루프를 스토리 · 가챠 · 전투 셋으로 고정하고 파티 편성 코어 루프를 지웠다 — [코어 루프를 스토리 · 가챠 · 전투 셋으로 고정하기](/diary/2026-12-02-arimu-three-coreloops/)
- R3Cpp에 자체 점검 · 벤치마크 · 누수 리포트를 넣었고, 201초 흐름 자동 실행 동안 만든 R3 객체 6,808개 중 끝날 때 남은 객체는 0개였다 — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 누수 점검이 continuation의 순환 참조로 끝나지 않은 UniTask 2개를 잡아 고쳤고, 같은 상황을 자체 점검 시나리오로 추가했다 — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 타이머를 정렬 목록에서 최소 힙으로 바꿔 타이머 벤치마크가 약 10배 빨라졌다(29.4K/s에서 290K/s, 디버그 빌드) — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 프레임워크는 코어 루프 사이만 정하는 얇은 구조로 두고, 약 500줄의 최소 예제 exe-cpp-framework를 따로 공개했다 — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 처음 짠 오버레이 스택 · 결과 큐 구조가 게임 규모에 비해 과하다고 보고 481줄을 지우고 결과를 7종에서 2종으로 줄였다 — [씬 단위로 의존성 나누기](/diary/2026-11-29-scene-scoped-dependencies/)
- 화면 끊김의 원인 두 가지(WAV 통째 읽기, MSDF 글자 즉석 생성)를 찾아 스트리밍과 프레임당 4ms 안의 글자 미리 굽기로 바꿨다 — [끊김 잡기와 씬마다 정하는 Esc](/diary/2026-11-29-arimu-hitch-pause/)
