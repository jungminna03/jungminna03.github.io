---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: Project Arimu
summary: C++ · Siv3D로 만든 리듬 전투 수집형 RPG. 마왕을 무찌르러 가는 용사 파티 이야기로, 장마다 스토리 · 가챠 · 전투 세 코어 루프만 반복하고, 전투에서는 박자에 맞춰 D F J K를 눌러 최대 4명의 동료에게 명령한다.
sourceHash: 7e7e8f04906ab0f5
generatedAt: 2026-12-16
---

C++ · Siv3D로 리듬 전투 게임을 1인 개발하며 의존성 구조, 코어 루프 흐름, 인게임 상태 효과 구조를 정했고 구현은 Claude Code와 했다. C++에 UniTask 같은 비동기 라이브러리가 없어 R3 + UniTask의 C++판(R3Cpp)과 그 위의 프레임워크를 직접 만들어 공개하고, 코어 루프 전환을 콜백 버스에서 co_await 한 줄씩 읽히는 코루틴 흐름으로 바꿨다. 장 흐름 전체를 201초 자동 실행하는 동안 R3 객체 6,808개가 만들어졌고 끝날 때 살아 있는 객체는 0개였다.

## 신경 쓴 점

<article class="point">

### R3Cpp로 코루틴 게임 흐름

```cpp
co_await RunStoryAsync(chapter.arrival, ...);                 // 도착 스토리
if (const auto unitId = co_await RunGachaAsync(...)) { ... }  // 가챠 → 합류 스토리
...                                                           // 밀린 호감도 스토리 → 출발 스토리
while ((co_await RunBattleAsync(battle, ct)) != BattleResult::Victory) {} // 이길 때까지 전투
```

- **목표** 콜백 버스와 switch로 흩어진 코어 루프 전환을 위에서 아래로 읽히게 하려 했다
- **방법**
  - Cysharp/R3와 같은 인터페이스로 R3Cpp를 C++20 코루틴으로 만들었다
  - 장 하나의 전개를 co_await 순서대로 함수 하나에 적었다
  - 디버그 빌드에 누수 · 안전성 점검과 벤치마크 리포트를 넣었다
- **결과** **201초 자동 실행에서 R3 객체 6,808개가 생기고 끝날 때 남은 객체는 0개였다**

노트 · [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)

</article>

<article class="point">

### 코어 루프 단위 의존성 관리

![인게임 구조](../diary/images/arimu/ingame-structure.svg)

- **목표** 전역 객체 없이 C++에서 참조 전달 · 수명 · 생성 순서를 직접 관리해야 했다
- **방법**
  - 코어 루프 객체 하나가 부품을 소유하고 의존 순서대로 선언했다
  - 부품은 MVVM으로 나눠 서로를 모르게 하고 연결은 한 곳에 모았다
  - 컨테이너 라이브러리 없이 컨텍스트를 참조로 넘기고 복사를 막았다
- **결과** **8일간 코어 루프가 2개에서 21개로 늘 때 공통 헤더는 한 번(10줄)만 바뀌었다**

노트 · [씬 단위로 의존성 나누기](/diary/2026-11-29-scene-scoped-dependencies/) · [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)

</article>

<article class="point">

### 상태 효과를 유닛 태그로

- **목표** 효과마다 저장 자리 · 거는 함수 · 겹침 규칙이 달라 새 효과를 넣기 어려웠다
- **방법**
  - 상태 칸에 보이는 것만 태그로 정하고 거는 함수를 하나로 묶었다
  - 시스템은 태그마다가 아니라 하는 일마다 나눴다
  - 효과마다 클래스 하나를 두어 파일 이름으로 찾게 했다
- **결과** **거는 함수가 4개에서 1개가 됐고, 새 효과는 클래스 하나 + 목록 한 줄로 넣는다**

노트 · [상태 효과를 유닛에 붙는 태그로](/diary/2026-12-05-arimu-status-effect-tags/)

</article>

## 추가 경험

- 아웃게임이 컴팩트하지 않아 인게임 중심 브랜치를 main으로 채택하고 파일 344개를 걷어 냈으며, 옛 main은 보관 브랜치로 남겼다 — [인게임 중심 브랜치를 main으로 바꾸기](/diary/2026-12-02-arimu-ingame-core-main/)
- 코어 루프를 스토리 · 가챠 · 전투 셋으로 고정하고, 새 화면 대신 콘텐츠만 붙이는 규칙을 세웠다 — [코어 루프를 스토리 · 가챠 · 전투 셋으로 고정하기](/diary/2026-12-02-arimu-three-coreloops/)
- R3Cpp(v0.1.2)와 arimu-cpp-framework(v0.2.0)를 GitHub에 공개하고, 약 500줄의 최소 예제 exe-cpp-framework도 따로 공개했다 — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 타이머를 정렬 목록에서 최소 힙으로 바꿔 타이머 벤치마크가 약 10배 빨라졌다(29.4K/s에서 290K/s, 디버그 빌드) — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 누수 점검이 잡은 continuation 순환 참조를 고치고, 같은 상황을 자체 점검 시나리오로 추가했다 — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 스토리를 발사대와 스토리 하나 = 파일 하나(묶음 12개에서 77개)로 나누고, 유닛을 조종권 스택으로만 바꾸게 해 같은 사람이 둘 생기는 길을 구조에서 없앴다 — [스토리 매니저와 유닛 조종권 스택](/diary/2026-11-29-arimu-story-manager-unit-control/)
- 화면 끊김은 Claude Code가 찾은 원인대로 음악을 스트리밍으로 열고 글꼴을 매 프레임 4ms 안에서 미리 굽게 고쳤다 — [끊김 잡기와 씬마다 정하는 Esc](/diary/2026-11-29-arimu-hitch-pause/)
- 처음 짠 오버레이 코어 루프 스택 · 결과 큐가 게임 규모에 비해 과하다고 보고 481줄을 지우고 결과도 7종에서 2종으로 줄였다 — [씬 단위로 의존성 나누기](/diary/2026-11-29-scene-scoped-dependencies/)
