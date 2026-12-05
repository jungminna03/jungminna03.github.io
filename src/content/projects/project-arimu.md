---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: Project Arimu
summary: C++ · Siv3D로 만든 리듬 액션 수집형 RPG. 리듬 버튼 판정으로 최대 4명 파티를 움직이는 전투와 스토리 · 가챠 세 코어 루프로, 마왕을 무찌르러 가는 용사 파티 이야기를 진행한다.
sourceHash: d3cadfce615c35e0
generatedAt: 2026-12-05
---

1인 개발로 C++ 첫 게임의 의존성 구조, R3Cpp 기반 코루틴 게임 흐름, 인게임 상태 효과 구조를 설계했다. 구조는 내가 정했고 구현은 Claude Code와 했다. C++에 UniTask 같은 비동기 라이브러리가 없어 R3 + UniTask의 C++판 R3Cpp와 그 위의 프레임워크를 직접 만들어 공개했고, 코어 루프 전환을 콜백 버스에서 co_await 한 줄씩 읽히는 코루틴 흐름으로 바꿨다.

## 신경 쓴 점

<article class="point">

### R3Cpp로 게임 흐름을 코루틴화

```cpp
co_await RunStoryAsync(chapter.arrival, ...);                 // 도착 스토리
if (const auto unitId = co_await RunGachaAsync(...)) { ... }  // 가챠 → 합류 스토리
...                                                           // 밀린 호감도 스토리 → 출발 스토리
while ((co_await RunBattleAsync(battle, ct)) != BattleResult::Victory) {} // 이길 때까지 전투
```

- **목표** 코어 루프 전환이 콜백 버스와 switch에 흩어져 흐름이 위에서 아래로 읽히지 않았다
- **방법**
  - R3 + UniTask의 C++판 R3Cpp를 만들어 공개했다
  - 인터페이스는 R3와 같게, UniTask는 C++20 코루틴으로 만들었다
  - 코어 루프는 co_await로 단계를 쓰고 co_return으로 결과를 낸다
- **결과** **R3Cpp(v0.1.2)와 arimu-cpp-framework(v0.2.0)를 GitHub에 공개했다**

노트 · [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)

</article>

<article class="point">

### 코어 루프 단위 의존성 관리

![인게임 구조](../diary/images/arimu/ingame-structure.svg)

- **목표** 인스펙터 없이 참조 전달 · 수명 · 생성 순서를 C++에서 직접 정해야 했다
- **방법**
  - DI 컨테이너 대신 코어 루프 객체 하나가 의존성을 전부 든다
  - 멤버를 의존하는 순서로 선언해 생성 순서를 정했다
  - 공용 컨테이너는 복사 생성자를 지워 참조로만 넘긴다
- **결과** **8일간 코어 루프가 2개에서 21개로 느는 동안 공통 헤더는 한 번(10줄)만 바뀌었다**

노트 · [씬 단위로 의존성 나누기](/diary/2026-11-29-scene-scoped-dependencies/) · [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)

</article>

<article class="point">

### 상태 효과를 유닛 태그로

- **목표** 버프 · 기절 · 실드 · 도발마다 저장 자리, 거는 함수, 겹칠 때 규칙이 달랐다
- **방법**
  - HP바 아래 상태 칸에 보이는 것만 태그로 정했다
  - 시스템은 태그마다가 아니라 하는 일마다 나눴다
  - 효과마다 클래스 하나, 기본 규칙은 IStatusEffect가 든다
- **결과** **거는 함수가 4개에서 1개가 됐고, 새 효과는 클래스 하나 + 목록 한 줄로 넣는다**

노트 · [상태 효과를 유닛에 붙는 태그로](/diary/2026-12-05-arimu-status-effect-tags/)

</article>

## 추가 경험

- R3Cpp에 디버그 빌드에서 켜지는 자체 점검 · 벤치마크 · 누수 리포트를 넣었고, 201초 흐름 자동 실행에서 만든 R3 객체 6,808개가 끝날 때 0개 남았다 — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 리포트가 continuation의 순환 참조로 남은 UniTask 2개와 객체 3개를 잡아 고치고, 같은 상황을 자체 점검 시나리오로 추가했다 — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 타이머를 정렬 목록에서 최소 힙으로 바꿔 타이머 벤치마크가 29.4K/s에서 290K/s로 약 10배 빨라졌다(디버그 빌드) — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 장 흐름 전체를 사람 없이 도는 디버그 실행을 만들어, 3장 전투가 얼티밋 없는 동료를 눌러 계속 지던 문제를 찾아 고쳤다 — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 씬 안 구조는 프레임워크에 넣지 않고 얇게 두기로 정하고, 약 500줄의 최소 예제 exe-cpp-framework를 따로 공개했다 — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 아웃게임이 컴팩트하지 않아 인게임 중심 브랜치를 main으로 채택하고 파일 344개를 걷어 냈으며, 옛 main은 보관 브랜치에 남겼다 — [인게임 중심 브랜치를 main으로 바꾸기](/diary/2026-12-02-arimu-ingame-core-main/)
- 코어 루프를 스토리 · 가챠 · 전투 셋으로 고정해 새 화면 대신 콘텐츠만 붙이게 하고, 30분 프로토타입을 초 단위로 레벨 디자인했다 — [코어 루프를 스토리 · 가챠 · 전투 셋으로 고정하기](/diary/2026-12-02-arimu-three-coreloops/) · [인게임 중심 브랜치를 main으로 바꾸기](/diary/2026-12-02-arimu-ingame-core-main/)
- 화면 끊김 원인을 WAV 통째 로드와 MSDF 글자 생성으로 찾아, 음악은 스트리밍으로 열고 글꼴은 프레임당 4ms 안에서 미리 굽게 했다 — [끊김 잡기와 씬마다 정하는 Esc](/diary/2026-11-29-arimu-hitch-pause/)
- 처음 넣은 오버레이 코어 루프 스택 · 결과 큐가 게임 규모에 비해 과하다고 보고 481줄을 지우고 결과를 7종에서 2종으로 줄였다 — [씬 단위로 의존성 나누기](/diary/2026-11-29-scene-scoped-dependencies/)
