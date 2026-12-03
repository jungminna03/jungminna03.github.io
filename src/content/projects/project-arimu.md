---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: Project Arimu
summary: C++ · Siv3D로 만든 1인 개발 리듬 액션 수집형 RPG. 마왕을 무찌르러 가는 용사 파티 이야기를 장마다 스토리 · 가챠 · 리듬 전투로 이어 가고, 전투에서는 박자에 맞춰 동료마다 붙은 리듬 버튼을 누른다.
sourceHash: 9f0b05a4fd37b3d4
generatedAt: 2026-12-03
---

첫 C++ 게임의 의존성 구조를 직접 설계하고, R3 + UniTask의 C++판(R3Cpp)과 그 위의 프레임워크를 직접 만들어 공개했다. C++에 UniTask 같은 비동기 라이브러리가 없어서였고, 게임의 코어 루프 전환을 콜백 버스에서 co_await 한 줄씩 읽히는 코루틴 흐름으로 바꿨다. 의존성 구조를 정리한 뒤 8일간 코어 루프가 2개에서 21개로 느는 동안 공통 헤더는 한 번(10줄)만 바뀌었다.

## 신경 쓴 점

<article class="point">

### 코루틴으로 읽히는 게임 흐름

```cpp
co_await RunStoryAsync(chapter.arrival, ...);                 // 도착 스토리
if (const auto unitId = co_await RunGachaAsync(...)) { ... }  // 가챠 → 합류 스토리
...                                                           // 밀린 호감도 스토리 → 출발 스토리
while ((co_await RunBattleAsync(battle, ct)) != BattleResult::Victory) {} // 이길 때까지 전투
```

- **목표** 코어 루프가 끝나면 이벤트를 쏘고 switch가 받는 콜백 버스 구조라 흐름이 흩어져 있었다
- **방법**
  - R3 + UniTask의 C++판 R3Cpp를 C++20 코루틴으로 만들었다
  - 장 전개를 co_await 순서대로 함수 하나에 적었다
  - 코어 루프 안쪽도 OnRunAsync에 co_await로 쓰고 co_return했다
- **결과** **경고 0으로 빌드되고 프롤로그부터 3장까지 자동 실행 흐름이 순서대로 찍혔다**

노트 · [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)

</article>

<article class="point">

### 라이브러리에 넣은 자체 점검

- **목표** 점검 도구를 따로 두지 않고 R3Cpp 안에서 디버그 빌드일 때 켜지게 했다
- **방법**
  - 시나리오 15개 자체 점검과 벤치마크 8개 항목을 txt로 남겼다
  - 메모리 · 처리 안 된 예외 · Dispose 후 사용을 같이 센다
  - 누수 점검이 잡은 순환 참조를 고치고 시나리오로 추가했다
- **결과** **201초 실행에서 R3 객체 6,808개가 만들어졌고 끝날 때 살아 있는 객체는 0개였다**

노트 · [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)

</article>

<article class="point">

### 코어 루프 단위 의존성 관리

![인게임 구조](../diary/images/arimu/ingame-structure.svg)

- **목표** C++에서 참조 전달 · 수명 · 생성 순서를 인스펙터 없이 직접 정해야 했다
- **방법**
  - DI 컨테이너 대신 인게임 코어 루프 하나가 부품을 소유하고 잇는다
  - 멤버 선언 순서로 생성 순서를 정하고 생성자로 참조를 넘겼다
  - 컨텍스트는 복사 생성자를 지워 참조로만 넘기게 했다
- **결과** **8일간 코어 루프가 2개에서 21개로 느는 동안 공통 헤더는 한 번(10줄)만 바뀌었다**

노트 · [씬 단위로 의존성 나누기](/diary/2026-11-29-scene-scoped-dependencies/) · [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)

</article>

## 추가 경험

- 스타듀밸리식 아웃게임이 컴팩트하지 않아 인게임 중심 브랜치를 main으로 채택하고, 코어 루프를 스토리 · 가챠 · 전투 셋으로 고정했다 — [인게임 중심 브랜치를 main으로 바꾸기](/diary/2026-12-02-arimu-ingame-core-main/) · [코어 루프를 스토리 · 가챠 · 전투 셋으로 고정하기](/diary/2026-12-02-arimu-three-coreloops/)
- R3Cpp 타이머를 정렬 목록에서 최소 힙으로 바꿔 타이머 벤치마크가 약 10배 빨라졌다(디버그 빌드 29.4K/s에서 290K/s) — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 프레임워크는 씬 사이만 정하는 얇은 구조로 두기로 하고, 약 500줄의 최소 예제를 exe-cpp-framework로 따로 공개했다 — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 흐름 자동 실행에서 3장 전투만 지는 원인을 얼티밋이 없는 동료를 누르는 자동 플레이로 찾아, 얼티밋이 있는 동료만 고르게 고쳤다 — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 옛 월드 버전에서 유닛을 팩토리 한 곳에서만 만들고 디스포저 조종권 스택으로만 바꾸게 해 같은 사람이 둘 생기는 길을 구조에서 없앴다(구조는 내가 정했고 구현은 Claude Code) — [스토리 매니저와 유닛 조종권 스택](/diary/2026-11-29-arimu-story-manager-unit-control/)
- 처음 넣은 오버레이 스택 · 결과 큐가 게임 규모에 과하다고 보고 481줄을 지우고 코어 루프 결과를 7종에서 2종으로 줄였다 — [씬 단위로 의존성 나누기](/diary/2026-11-29-scene-scoped-dependencies/)
