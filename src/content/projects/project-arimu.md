---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: Project Arimu
summary: C++ · Siv3D로 만든 리듬 전투 수집형 RPG. 마왕을 무찌르러 가는 용사 파티 이야기로, 장마다 스토리 · 가챠 · 전투 세 코어 루프만 반복하고 리듬 판정 배수와 콤보 보너스로 스킬 배수가 정해진다.
sourceHash: 04622e3c58759b10
generatedAt: 2026-12-03
---

처음 만든 C++ 게임을 1인 개발하며 코어 루프 단위로 의존성 구조를 설계하고, 인게임 중심으로 다시 잡은 뒤 게임 흐름을 코루틴으로 옮겼다. C++에 UniTask 같은 비동기 라이브러리가 없어 R3 + UniTask의 C++판(R3Cpp)과 그 위의 프레임워크를 직접 만들어 공개하고, 코어 루프 전환을 콜백 버스에서 co_await 한 줄씩 읽히는 코루틴 흐름으로 바꿨다.

## 신경 쓴 점

<article class="point">

### R3Cpp로 게임 흐름을 코루틴으로

```cpp
co_await RunStoryAsync(chapter.arrival, ...);                 // 도착 스토리
if (const auto unitId = co_await RunGachaAsync(...)) { ... }  // 가챠 → 합류 스토리
...                                                           // 밀린 호감도 스토리 → 출발 스토리
while ((co_await RunBattleAsync(battle, ct)) != BattleResult::Victory) {} // 이길 때까지 전투
```

- **목표** Subject 콜백 버스로 흐르던 코어 루프 전환을 위에서 아래로 읽히게 하려 했다
- **방법**
  - C++에 UniTask가 없어 R3 + UniTask의 C++판 R3Cpp를 만들었다
  - 인터페이스는 R3와 같게, UniTask는 C++20 코루틴으로 만들었다
  - 코어 루프는 co_return으로 결과를 내고, 장 전개는 co_await 순서로 적었다
- **결과** **R3Cpp v0.1.2를 공개했고, 201초 자동 실행에서 만든 R3 객체 6,808개 중 끝날 때 살아 있는 것은 0개였다**

노트 · [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)

</article>

<article class="point">

### 점검 리포트를 라이브러리에 내장

- **목표** R3Cpp 내부를 벤치마크로 재며 속도와 안정성을 올리려 했다
- **방법**
  - 디버그 빌드에서 자체 점검 15개 · 벤치마크 8개를 돌려 txt로 남긴다
  - 메모리 · 속도 · 처리 안 된 예외 · Dispose 후 사용을 같이 적는다
  - 누수 점검으로 잡은 순환 참조를 고치고 점검 시나리오로 추가했다
- **결과** **타이머를 최소 힙으로 바꿔 타이머 벤치마크가 약 10배 빨라졌다 (29.4K/s → 290K/s)**

노트 · [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)

</article>

<article class="point">

### 코어 루프 단위 의존성 관리

![MetaGame과 씬 구조](../diary/images/arimu/scene-structure.svg)

- **목표** C++에서 참조 전달 · 수명 · 생성 순서를 전역 객체 없이 관리하려 했다
- **방법**
  - DI 컨테이너 대신 코어 루프 객체 하나가 그 의존성을 전부 소유한다
  - 전환 순서는 MetaGame의 switch, 부품 연결은 인게임 코어 루프가 맡는다
  - 구조는 직접 설계했고 구현은 Claude Code와 했다
- **결과** **8일간 코어 루프가 2개에서 21개로 느는 동안 공통 헤더는 한 번(10줄)만 바뀌었다**

노트 · [씬 단위로 의존성 나누기](/diary/2026-11-29-scene-scoped-dependencies/) · [맵은 늘 켜 두고, 코어 루프는 카메라와 UI만](/diary/2026-11-29-arimu-persistent-map-coreloop/)

</article>

## 추가 경험

- 처음 설계에 넣은 오버레이 스택 · 결과 큐가 규모에 비해 과하다고 보고 481줄을 지우고 결과 종류를 7종에서 2종으로 줄였다 — [씬 단위로 의존성 나누기](/diary/2026-11-29-scene-scoped-dependencies/)
- 스토리를 파일 하나당 하나로 나누고(12개에서 77개) 유닛은 팩토리 한 곳에서만 만들고 조종권 스택(디스포저)으로만 바꾸게 해서, 같은 사람이 둘 생기는 길을 구조에서 없앴다. 구조는 내가 정했고 구현은 Claude Code가 했다 — [스토리 매니저와 유닛 조종권 스택](/diary/2026-11-29-arimu-story-manager-unit-control/)
- 화면 끊김 원인을 동기 로드로 보고 음악은 스트리밍으로, MSDF 글자는 프레임당 4ms 안에서 미리 굽게 바꿨다 — [끊김 잡기와 씬마다 정하는 Esc](/diary/2026-11-29-arimu-hitch-pause/)
- 아웃게임이 무거워 파일 344개를 걷어 낸 인게임 중심 브랜치를 main으로 채택하고, 코어 루프를 스토리 · 가챠 · 전투 셋으로 고정했다 — [인게임 중심 브랜치를 main으로 바꾸기](/diary/2026-12-02-arimu-ingame-core-main/) · [코어 루프를 스토리 · 가챠 · 전투 셋으로 고정하기](/diary/2026-12-02-arimu-three-coreloops/)
- 씬 사이만 정하는 얇은 구조를 보여 주는 약 500줄 프레임워크와 샘플을 exe-cpp-framework로 따로 공개했다 — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 장 흐름을 사람 없이 돌리는 디버그 실행을 만들어 프롤로그부터 3장까지 흐름을 기록했고, 여기서 3장 전투가 계속 지던 얼티밋 턴 버그를 찾아 고쳤다 — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
