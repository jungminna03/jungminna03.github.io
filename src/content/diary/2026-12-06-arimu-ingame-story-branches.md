---
title: 인게임만 있는 브랜치와 스토리 붙인 브랜치로 나누기
date: 2026-12-06
project: Project Arimu
skills: [C++, Siv3D, Git, Claude Code]
---

## 목표

브랜치를 둘로 나누기로 했다. 하나는 인게임만 있는 것, 다른 하나는 거기에 스토리를 붙인 것이다.

- `ingame`: 스토리 없이 캐릭터를 처음부터 다 해금하고, 편성 → 전투 → 편성 → 전투만 되풀이한다 (새 브랜치).
- `main`: 그 사이에 스토리가 들어가고, 캐릭터가 하나씩 해금된다 (지금 그대로).

## 신경 쓴 점

### 머지는 한 방향으로만

`main`에는 이미 스토리가 들어 있어서, `ingame`은 `main`에서 갈라져 스토리를 빼는 커밋으로 시작한다. 이 커밋을 그대로 `main`에 머지하면 스토리가 지워진다. 그래서 그 커밋만 `main`에 `git merge -s ours`로 머지했다. 내용은 `main` 것을 그대로 두고 "이미 합쳤다"는 기록만 남는다.

```
*   main    ingame 브랜치를 가름 (-s ours: 내용은 main 그대로)
|\
| * ingame  인게임만 남김 (스토리 · 가챠 삭제)
|/
*   브랜치 규칙 문서
*   용사 유닛 ID를 인게임 쪽에 둠
```

| | 규칙 |
| --- | --- |
| 인게임 작업 (유닛 · 스킬 · 전투 · 리듬 · 레벨 규칙) | `ingame`에서 하고 `main`에서 `git merge ingame` |
| 스토리 작업 (대본 · 장 · 가챠 · 스토리 화면) | `main`에서만 |
| `main` → `ingame` | 머지하지 않는다 (스토리가 딸려 들어온다) |

결과: 저장소를 건드리지 않는 모의 머지(`git merge-tree`)로 확인했다. `ingame`에 유닛 파일 하나를 고친 커밋을 가정해 `main`에 머지하면 충돌 없이 그 변경만 들어오고, `main`의 아웃게임 폴더 파일 45개와 `MetaGame`은 그대로 남는다.

### 나누기 전에 레벨 규칙을 스토리에서 떼기

레벨 규칙(`outgame/bond`)은 두 브랜치에 다 필요한데, 용사 ID 하나 때문에 스토리 정의 헤더를 끌어오고 있었다. 이대로 나누면 레벨 규칙 파일이 두 브랜치에서 달라지고, 수치를 고칠 때마다 머지에서 부딪힐 수 있다.

```cpp
// 유닛 명단 (인게임)
namespace Arimu::UnitRoster
{
	inline constexpr StringView LeaderId = U"leader";
}

// 스토리 (main에만 있음)
inline constexpr StringView StoryLeaderId = UnitRoster::LeaderId;
```

용사 ID를 유닛 명단으로 옮기고 스토리 쪽이 그것을 가리키게 했다. 이 커밋은 나누기 전 `main`에 넣어서 두 브랜치가 같이 가진다.

결과: 두 브랜치에서 내용이 다른 파일은 `MetaGame.h` · `MetaGame.cpp` · `CoreLoopResult.h` 셋과 `ingame`에서 지운 스토리 · 가챠 파일 39개뿐이다.

### 인게임만 남긴 MetaGame: 편성 → 전투

`ingame`의 `MetaGame`은 처음에 동료를 다 합류시키고 전투 목록을 차례로 돈다. 스토리판의 장 전개(도착 스토리 → 가챠 → 출발 스토리 → 전투)에서 전투만 남긴 모양이다. 아래는 디버그 기록 줄을 빼고 옮긴 것이다.

```cpp
R3::UniTask<> MetaGame::RunStageAsync(R3::CancellationToken cancellationToken)
{
	// 편성 → 전투. 지거나 물러나면 다시 (다시 할 때도 편성부터)
	const BattleDefinition battle = currentBattle();
	while ((co_await RunBattleAsync(battle, cancellationToken)) != BattleResult::Victory)
	{
	}
	logStageTime(battle);
	countBondBattle(battlePartyUnitIds(battle)); // 레벨
	m_battleIndex = (m_battleIndex + 1) % static_cast<int32>(m_battleDefinitionRegistry.all().size());
}
```

- 레벨 규칙은 스토리판과 같다. 스토리가 없어서 레벨이 오른 것은 로그와 개발 표시(F2)에만 보인다.

### 편성은 새 코어 루프가 아니라 전투 코어 루프의 첫 단계

코어 루프는 스토리 · 가챠 · 전투 셋으로 고정하고, 편성이 다시 필요하면 전투 코어 루프 안의 한 단계로 넣는다는 규칙이 이미 있었다. 그래서 편성 → 등장 → 카운트다운 → 전투를 전투 코어 루프 하나의 `OnRunAsync`에 위에서 아래로 썼다.

```cpp
R3::UniTask<CoreLoopResult> IngameCoreLoop::OnRunAsync(R3::CancellationToken cancellationToken)
{
	// 1) 편성 (고를 동료가 있을 때만): 출전하면 고른 파티로 전장 · 리듬 버튼을 세움
	if (m_formation)
	{
		buildBattle(co_await formAsync(cancellationToken));
		m_formation.reset();
	}
	// 2) 등장 → 카운트다운 → 전투 …
	// 3) 결과 화면 → 승패 + 싸운 파티를 돌려줌
}
```

- 전장 · 리듬 버튼 · 얼티밋 게이지는 생성자에서 파티로 만들고 있었다. 파티가 편성이 끝나야 정해지므로 `Optional`로 바꾸고 `buildBattle(party)`에서 세웠다. 편성이 없는 전투(정해진 파티인 훈련)는 생성자에서 바로 세운다.
- 편성 화면은 Model(`PartyFormation`: 칸 넷 · 커서 · 명부에서 고르기)과 View(`PartyFormationView`)로 나눴다. 1선은 용사 고정, 2~4선에 동료를 넣는다. 사이에 빈 칸이 생기면 뒤 사람을 앞으로 당긴다 (칸 순서 = 전장 순서 = 리듬 버튼이라서).
- 고른 파티는 결과(`CoreLoopResult::partyUnitIds`)로 `MetaGame`에 돌아가 다음 편성의 처음 파티가 된다. 두 브랜치의 차이는 편성 후보뿐이다: `ingame`은 동료 전부, `main`은 가챠로 합류한 동료.

결과: 두 브랜치 모두 경고 없이 빌드됐다. 사람 없이 돌리는 자동 플레이에서 `ingame`은 전투 다섯 판(편성 없는 훈련 한 판 · 편성 → 전투 네 판)을, `main`은 프롤로그부터 다섯 장을 끝까지 돌았고, R3Cpp 리포트는 둘 다 자체 점검 15개 통과 · 오류 0 · 누수 0이었다. `main`에는 `git merge ingame`으로 올렸고, 손으로 맞춘 파일은 미리 짚어 둔 `MetaGame` · `CoreLoopResult` 둘뿐이었다.

## 추가 경험

- 확인용 빌드 폴더가 헤더 의존성을 기록하지 못하고 있었다. 빌드 폴더를 구성할 때 잡힌 컴파일러의 "포함 파일" 안내 문구(한국어)와 지금 컴파일러가 내는 문구(영어)가 달라서, Ninja가 어느 파일이 어느 헤더를 쓰는지 읽지 못했다. 헤더만 고치면 그 헤더를 쓰는 파일이 다시 컴파일되지 않았다. 빌드 폴더를 새로 구성하고 전체를 다시 빌드해서 확인했다.
- R3Cpp의 `UniTask`는 완료되는 그 자리에서 기다리던 코루틴을 바로 이어 돌린다. 편성 Model이 "출전"을 `OnNext`로 알리면, 그 `OnNext`가 끝나기 전에 전투 코어 루프가 이어 달려 편성 Model(그 `Subject`를 가진 객체)을 지우게 된다. 출전을 받은 뒤 `UniTask<>::Yield`로 한 프레임 넘기고 돌아가게 해서 막았다. 일시 정지 창 메뉴는 결정할 때 항목을 복사해 두는 식으로 같은 문제를 이미 막고 있었다.
