---
title: 씬 단위로 의존성 나누기
date: 2026-11-29
project: Project Arimu
skills: [C++, Siv3D, MVVM, ReactivePlusPlus, Claude Code]
highlight: 첫 C++ 게임의 의존성을 씬 단위로 나눠 씬 객체 하나가 들고 잇게 설계. 문제가 생기면 어디를 볼지 바로 알 수 있고, 8일간 씬이 2개에서 21개로 느는 동안 씬 공통 헤더(GameScene.h)는 한 번(10줄)만 바뀜
---

C++로 게임을 만드는 건 처음이었다. 가장 신경 쓴 것은 C++에서 의존성을 어떻게 관리할지였다. MetaGame과 씬 구조, 인게임 구조는 직접 설계했고 구현은 Claude Code와 했다.

## 신경 쓴 점

### C++에서 의존성 관리하기

C++로 만들면서 네 가지가 걸렸다.

| 고민 | 내용 |
| --- | --- |
| 참조 전달 | Unity에서는 인스펙터로 꽂던 참조를 생성자 등으로 직접 넘겨야 한다 |
| 수명 · 생성 순서 | 객체를 누가 만들고 소유하며 언제 없앨지, 어떤 순서로 만들지 직접 정해야 한다 |
| 전역 객체 | 어디서나 접근하는 전역 객체에 기대지 않고 필요한 것만 넘겨주고 싶었다 |
| 부품끼리 얽힘 | 부품이 서로를 직접 알면 하나를 고칠 때 다른 것까지 고쳐야 한다 |

DI 컨테이너를 두는 방법도 저울질했다. 고른 것은 의존성을 씬별로 나누고, 씬 객체 하나가 그 씬의 의존성을 전부 드는 방식이다. 2D이고, 기획상 시스템이 복잡하지 않고, 씬 사이의 깊이도 얕은 소규모 게임이라 객체 하나로도 충분히 관리할 수 있다고 봤다.

#### 씬 사이: MetaGame과 GameScene

게임 흐름부터 잡았고, 클래스 두 종류로 짰다. 씬 하나는 클래스 하나가 맡고, 씬의 수명과 순서는 `MetaGame` 하나가 맡는다.

![MetaGame과 씬 구조](./images/arimu/scene-structure.svg)

- 씬은 `MetaGame` 을 모른다. 끝나면 결과(`SceneResult`)만 내보내고, 다음 씬은 `MetaGame` 의 `switch` 한 곳에서 정한다.
- 씬에 필요한 값은 `MetaGame` 이 씬을 만들 때 생성자로 넘긴다.

씬의 수명은 이 순서로 흐른다.

1. 로딩 화면이 다 덮이면 앞 씬을 없애고 다음 씬을 만든다.
2. 씬이 준비되면 로딩 화면을 걷는다.
3. 다 걷히면 `start()` 를 부른다. 씬은 여기서 입력과 프레임을 구독하므로, 로딩 중에는 입력이 씬에 가지 않는다.
4. 씬이 결과를 내보내면 `stop()` 으로 구독을 끊고, 화면이 덮인 뒤 없앤다.

#### 씬 안: IngameScene 하나가 들고 잇기

씬이 간단해서 인게임의 의존성은 전부 `IngameScene` 이 관리하게 했다.

리듬 버튼은 MVVM으로 나눴다. 버튼과 그 밖의 것 사이의 의존을 줄이는 데 집중했다.

| 부품 | 맡은 일 |
| --- | --- |
| Model (`RhythmButtonPanel`) | 박자와 판정 규칙. 입력, 유닛, 그리기는 모른다 |
| ViewModel | 번쩍임, 판정 글자 같은 화면 전용 상태. Model 과 버튼에 붙은 아군을 읽기만 한다 |
| View | ViewModel 만 보고 그린다 |

![인게임 구조](./images/arimu/ingame-structure.svg)

버튼은 유닛을 모르고 유닛도 버튼을 모른다. 둘을 잇는 것은 `IngameScene` 뿐이다. 전장, 콤보, 얼티밋 게이지, 카운트다운도 같은 모양으로 나눴다.

부품이 서로 독립적이면 그 사이를 누가 이을지가 문제가 된다. 이것을 `IngameScene` 하나가 맡는다.

- **소유**: 부품은 전부 `IngameScene` 의 멤버다. 씬과 같이 만들어지고 같이 없어진다.
- **생성 순서**: 헤더에 의존하는 순서대로 선언했다. C++은 멤버를 선언 순서대로 만들고 반대 순서로 없앤다. ViewModel 은 자기가 참조하는 Model 보다 뒤에 둔다.
- **참조 전달**: 부품이 다른 부품을 읽어야 하면 `IngameScene` 생성자에서 참조로 넘긴다.
- **연결**: 부품 사이의 이벤트 연결은 전부 `start()` 안의 `on(언제, 무엇)` 목록에 모았다. Model 이 내보내는 이벤트를 ReactivePlusPlus 로 구독한다.

```cpp
// IngameScene.h (발췌): 의존하는 순서대로 선언한다
Battlefield m_battlefield;                   // Model
BattlefieldViewModel m_battlefieldViewModel; // m_battlefield를 참조하므로 뒤에 둠

RhythmButtonPanel m_panel;                   // Model
// m_panel과 m_battlefield의 아군을 참조하므로 둘보다 뒤에 둠
RhythmButtonPanelViewModel m_panelViewModel;
RhythmButtonPanelView m_panelView;           // View

// IngameScene.cpp (발췌): 필요한 참조는 생성자에서 넘긴다
IngameScene::IngameScene(IngameSetupArgs args)
    : m_args{ std::move(args) }
    // ...
    , m_battlefield{ m_args.party, m_args.enemies, m_battleLog }
    , m_battlefieldViewModel{ m_battlefield }
    // ...
    , m_panel{ m_args.song.bpm, static_cast<int32>(m_args.party.size()) }
    , m_panelViewModel{ m_panel, alliesInRhythmSlotOrder() }
    // ...
```

```cpp
// IngameScene::start() (발췌)

// 판정 결과 → 연출과 아군 유닛이 각자 받음
on(m_panel.pressed(), [this](const RhythmButtonResult& result)
    { m_panelViewModel.onPressed(result); });
on(m_panel.pressed(), [this](const RhythmButtonResult& result)
    { commandAlly(result); });

// 아군 사망 → 그 아군이 붙은 리듬 버튼을 끔
for (int32 slot = 0; slot < m_panel.slotCount(); ++slot)
{
    on(m_battlefield.ally(allyIndexOfRhythmSlot(slot)).died(),
        [this, slot] { m_panel.setSlotEnabled(slot, false); });
}

// 한쪽 전멸 → 멈추고 결과 화면을 띄움
on(m_battlefield.finished(),
    [this](BattleResult result) { onBattleFinished(result); });
```

#### 결과

클래스 하나의 로직은 복잡해졌지만 책임은 분명하다. 문제가 생기면 어디를 봐야 할지 바로 알 수 있다. 인게임 부품 사이의 문제는 `IngameScene` 을, 씬이 넘어가는 순서의 문제는 `MetaGame` 의 `switch` 를 보면 된다.

지금 구조로 정리한 11월 21일부터 8일 동안 씬이 2개에서 21개로 늘었다. 그동안 씬 공통 클래스의 헤더 `GameScene.h` 는 한 번, 10줄만 바뀌었다.

씬이 늘면서 `MetaGame.cpp` 는 약 1,470줄이 됐고, 다음 씬을 정하는 `switch` 도 결과 33종에 320줄쯤 된다. 그래도 어느 씬에서 어디로 가는지는 이 `switch` 한 곳만 보면 된다.

## 추가 경험

- 처음에는 오버레이 씬 스택, 스토리 끼어들기, 결과 큐까지 넣어 더 크게 짰다. 게임 규모에 비해 과하다고 보고 481줄을 지웠고, 씬 결과도 7종에서 2종으로 줄였다.
