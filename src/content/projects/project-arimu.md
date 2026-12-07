---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: Project Arimu
summary: C++ · Siv3D로 만든 1인 개발 리듬 전투 수집형 RPG. 마왕을 무찌르러 가는 용사 파티 이야기로, 파티원 최대 4명에 붙은 리듬 버튼(D F J K)을 박자에 맞춰 눌러 싸우고, 장마다 스토리 · 가챠 · 전투 세 코어 루프만 반복한다.
sourceHash: 24218a78d5bcb69d
generatedAt: 2026-12-07
---

첫 C++ 게임에서 의존성 구조와 게임 흐름을 직접 설계했고, 구현은 Claude Code와 했다. C++에 UniTask 같은 게임용 비동기 라이브러리가 없어 R3 + UniTask의 C++판(R3Cpp)과 그 위의 프레임워크를 직접 만들어 공개하고, 코어 루프 전환을 콜백 버스에서 co_await 한 줄씩 읽히는 코루틴 흐름으로 바꿨다. 상태 효과는 유닛에 붙는 태그로 묶어 거는 함수 4개를 1개로 줄였다.

## 신경 쓴 점

<article class="point">

### R3Cpp와 코루틴 게임 흐름

```cpp
co_await RunStoryAsync(chapter.arrival, ...);                 // 도착 스토리
if (const auto unitId = co_await RunGachaAsync(...)) { ... }  // 가챠 → 합류 스토리
...                                                           // 밀린 호감도 스토리 → 출발 스토리
while ((co_await RunBattleAsync(battle, ct)) != BattleResult::Victory) {} // 이길 때까지 전투
```

- **목표** C++에 UniTask 같은 비동기 라이브러리가 없어, 콜백 버스로 짠 흐름을 위에서 아래로 읽히게 하려 했다
- **방법**
  - 인터페이스는 R3와 같게, UniTask는 C++20 코루틴으로 만들었다
  - 누수 · 벤치마크 · 안전성 리포트를 디버그 빌드에 넣었다
  - 코어 루프 흐름을 OnRunAsync의 co_await 순서로 썼다
- **결과** **201초 자동 실행에서 R3 객체 6,808개가 만들어졌고 끝날 때 남은 객체는 0개였다**

노트 · [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)

</article>

<article class="point">

### 코어 루프 단위 의존성 관리

![인게임 구조](../diary/images/arimu/ingame-structure.svg)

- **목표** Unity 인스펙터 없이 참조 전달 · 수명 · 생성 순서를 직접 정해야 했다
- **방법**
  - DI 컨테이너 대신 코어 루프 객체 하나가 의존성을 소유한다
  - 부품은 MVVM으로 나누고 연결은 코어 루프 한 곳에 모았다
  - 멤버를 의존 순서로 선언해 생성 · 파괴 순서를 정했다
- **결과** **8일간 코어 루프가 2개에서 21개로 느는 동안 공통 헤더는 한 번(10줄)만 바뀌었다**

노트 · [씬 단위로 의존성 나누기](/diary/2026-11-29-scene-scoped-dependencies/)

</article>

<article class="point">

### 상태 효과를 태그로 통합

- **목표** 버프 · 기절 · 실드 · 도발의 저장 자리 · 거는 함수 · 겹침 규칙이 제각각이었다
- **방법**
  - HP바 아래 상태 칸에 보이는 것만 유닛에 붙는 태그로 정했다
  - 시스템은 태그마다가 아니라 하는 일마다 나눴다
  - 효과마다 클래스 하나를 두고 자기 일만 덮어쓰게 했다
- **결과** **거는 함수 4개를 1개로 줄였고, 새 효과는 클래스 하나 + 목록 한 줄로 넣는다**

노트 · [상태 효과를 유닛에 붙는 태그로](/diary/2026-12-05-arimu-status-effect-tags/)

</article>

## 추가 경험

- 105 BPM 원곡의 박 격자를 Python으로 샘플 단위로 재고, 오디오 스레드가 구간을 잇는 스트림으로 로비 루프가 끝나는 자리에서 런 구간이 이어지게 했다 — [루프 곡이 끝나는 샘플에 출발하기](/diary/2026-12-07-arimu-beat-synced-departure/)
- 판이 박자보다 밀려 들리는 원인이 WASAPI 버퍼 출력 지연임을 재서 찾고, 판의 기준을 들리는 자리로 바꿨다 — [루프 곡이 끝나는 샘플에 출발하기](/diary/2026-12-07-arimu-beat-synced-departure/)
- R3Cpp 리포트의 누수 점검으로 continuation 순환 참조를 잡아 고치고, 같은 상황을 자체 점검 시나리오로 추가했다 — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 타이머를 정렬 목록에서 최소 힙으로 바꿔 타이머 벤치마크가 약 10배 빨라졌다(29.4K/s에서 290K/s, 디버그 빌드) — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- R3Cpp(v0.1.2)와 arimu-cpp-framework(v0.2.0)를 GitHub에 공개하고, 씬 사이만 정하는 약 500줄 프레임워크 예제를 따로 공개했다 — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 아웃게임이 무겁고 컴팩트하지 않아 인게임 중심 브랜치를 main으로 채택하고, 코어 루프를 스토리 · 가챠 · 전투 셋으로 고정했다 — [인게임 중심 브랜치를 main으로 바꾸기](/diary/2026-12-02-arimu-ingame-core-main/) · [코어 루프를 스토리 · 가챠 · 전투 셋으로 고정하기](/diary/2026-12-02-arimu-three-coreloops/)
- 옛 아웃게임에서 스토리를 묶음 12개에서 파일 77개로 나누고, 유닛 조종권 스택으로 같은 사람이 둘 생기는 길을 구조에서 없앴다 — [스토리 매니저와 유닛 조종권 스택](/diary/2026-11-29-arimu-story-manager-unit-control/)
- 처음 짠 오버레이 씬 스택 · 결과 큐가 게임 규모에 비해 과하다고 보고 481줄을 지웠다 — [씬 단위로 의존성 나누기](/diary/2026-11-29-scene-scoped-dependencies/)
