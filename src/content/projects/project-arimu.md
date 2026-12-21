---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: Project Arimu
summary: C++ · Siv3D로 만든 1인 개발 리듬 액션 수집형 RPG. 동료마다 붙은 리듬 버튼(D F J K)을 박자에 맞춰 누르면 판정 배수와 콤보 보너스로 스킬 세기가 정해지고, 스토리 · 가챠 · 전투 세 코어 루프로 마왕을 무찌르러 가는 용사 파티의 이야기를 진행한다.
sourceHash: 41c78b6259bb19b4
generatedAt: 2026-12-21
---

C++로 처음 만드는 게임에서 의존성 관리를 가장 신경 썼고, MetaGame과 코어 루프 구조, 인게임 구조는 직접 설계하고 구현은 Claude Code와 했다. 의존성을 코어 루프 단위로 나눈 뒤 8일간 코어 루프가 2개에서 21개로 느는 동안 공통 헤더는 한 번(10줄)만 바뀌었다. C++에 UniTask 같은 비동기 라이브러리가 없어 R3 + UniTask의 C++판 R3Cpp와 그 위의 프레임워크를 만들어 공개하고, 코어 루프 전환을 콜백 버스에서 co_await 코루틴 흐름으로 바꿨다.

## 신경 쓴 점

<article class="point">

### R3Cpp와 코루틴 게임 흐름

```cpp
co_await RunStoryAsync(chapter.arrival, ...);                 // 도착 스토리
if (const auto unitId = co_await RunGachaAsync(...)) { ... }  // 가챠 → 합류 스토리
...                                                           // 밀린 호감도 스토리 → 출발 스토리
while ((co_await RunBattleAsync(battle, ct)) != BattleResult::Victory) {} // 이길 때까지 전투
```

- **목표** 콜백 버스로 흩어진 흐름을 위에서 아래로 읽히게 하려 했지만 C++에 UniTask 같은 라이브러리가 없었다
- **방법**
  - R3와 같은 인터페이스, UniTask는 C++20 코루틴으로 구현
  - 디버그 빌드에 자체 점검 15개 · 벤치마크 · 누수 리포트를 넣음
  - 코어 루프 전환과 안쪽 흐름을 co_await 순서대로 작성
- **결과** **201초 자동 실행에서 R3 객체 6,808개가 만들어지고 끝날 때 0개 남았다**

노트 · [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)

</article>

<article class="point">

### 코어 루프 단위 의존성 관리

![MetaGame과 씬 구조](../diary/images/arimu/scene-structure.svg)

- **목표** 인스펙터 없는 C++에서 참조 전달 · 수명 · 생성 순서를 전역 객체 없이 관리하려 했다
- **방법**
  - DI 컨테이너 대신 코어 루프 객체 하나가 의존성을 전부 든다
  - MetaGame이 수명 · 순서를 맡고 다음 코어 루프는 switch 한 곳
  - 인게임 부품은 MVVM, 멤버 선언 순서로 생성 순서를 정함
- **결과** **8일간 코어 루프가 2개에서 21개로 느는 동안 공통 헤더는 한 번, 10줄만 바뀌었다**

노트 · [씬 단위로 의존성 나누기](/diary/2026-11-29-scene-scoped-dependencies/)

</article>

<article class="point">

### 상태 효과를 유닛 태그로

- **목표** 버프 · 기절 · 실드 · 도발마다 저장 자리, 거는 함수, 겹칠 때 규칙이 달랐다
- **방법**
  - HP바 상태 칸에 보이는 것만 태그로 정하고 거는 함수를 하나로
  - 태그마다가 아니라 하는 일(시간 · 수치 · 행동 막기)마다 처리
  - 효과마다 클래스 하나, 기본 규칙은 IStatusEffect가 든다
- **결과** **거는 함수 4개를 1개로 줄이고 새 효과는 클래스 하나 + 목록 한 줄로 넣게 했다**

노트 · [상태 효과를 유닛에 붙는 태그로](/diary/2026-12-05-arimu-status-effect-tags/)

</article>

## 추가 경험

- 원곡의 박 격자를 Python으로 샘플 단위로 재고 오디오 스레드가 구간을 잇는 스트림을 만들어, 로비 루프에서 곡을 새로 틀지 않고 런 구간으로 이어 박자를 맞춘 것을 로그로 확인했다 — [루프 곡이 끝나는 샘플에 출발하기](/diary/2026-12-07-arimu-beat-synced-departure/)
- 박자가 밀린다는 피드백을 재 보니 원인이 WASAPI 버퍼의 출력 지연(약 85~93ms)이어서, 판의 기준을 들리는 자리(섞은 자리 − 0.1초)로 바꿨다 — [루프 곡이 끝나는 샘플에 출발하기](/diary/2026-12-07-arimu-beat-synced-departure/)
- R3Cpp 타이머를 정렬 목록에서 최소 힙으로 바꿔 타이머 벤치마크가 약 10배 빨라졌다(29.4K/s에서 290K/s, 디버그 빌드) — [콜백 버스를 R3Cpp 코루틴 흐름으로 옮기기](/diary/2026-12-03-arimu-r3cpp-coroutine-flow/)
- 게임 입력과 프레임워크 입력으로 나뉜 것을 하나로 합치고 코어 루프가 쓸 입력을 직접 정의하게 해 GameInput · GameContext를 지웠고, 자동 실행 리포트에서 오류 0 · 누수 0을 확인했다 — [입력을 하나로, 씬이 정의하게](/diary/2026-12-04-arimu-one-input-scene-defined/)
- 인게임만 있는 브랜치와 스토리를 붙인 브랜치를 git merge -s ours로 한 방향 머지하게 나눴고, 두 브랜치에서 다른 파일은 MetaGame 등 3개와 지운 스토리 · 가챠 파일 39개뿐이었다 — [인게임만 있는 브랜치와 스토리 붙인 브랜치로 나누기](/diary/2026-12-06-arimu-ingame-story-branches/)
- 아웃게임이 컴팩트하지 않아 인게임 중심으로 다시 잡으며 파일 344개를 걷어 낸 브랜치를 main으로 채택하고 옛 main은 보관 브랜치로 남겼다 — [인게임 중심 브랜치를 main으로 바꾸기](/diary/2026-12-02-arimu-ingame-core-main/) · [코어 루프를 스토리 · 가챠 · 전투 셋으로 고정하기](/diary/2026-12-02-arimu-three-coreloops/)
- 플레이 중 끊김의 원인을 WAV 통째 읽기와 MSDF 글자 즉석 생성으로 찾아, 스트리밍 재생과 매 프레임 4ms 안의 글자 미리 굽기로 바꿨다 — [끊김 잡기와 씬마다 정하는 Esc](/diary/2026-11-29-arimu-hitch-pause/)
- 처음 짠 오버레이 스택 · 결과 큐 구조가 게임 규모에 과하다고 보고 481줄을 지우고 코어 루프 결과를 7종에서 2종으로 줄였다 — [씬 단위로 의존성 나누기](/diary/2026-11-29-scene-scoped-dependencies/)
