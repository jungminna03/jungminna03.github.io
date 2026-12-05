---
title: 상태 효과를 유닛에 붙는 태그로
date: 2026-12-05
project: Project Arimu
skills: [C++, Siv3D, Claude Code]
highlight: 따로 놀던 버프 · 디버프 · 기절 · 실드 · 도발을 유닛에 붙는 태그와 효과마다 클래스 하나로 묶어, 거는 함수 4개를 1개로 줄이고 새 상태 효과를 클래스 하나 + 목록 한 줄로 넣게 했다
---

새 상태 효과를 넣기 쉽게 인게임 상태 효과를 다시 묶었다. 구조와 원칙은 내가 정했고, 구현은 Claude Code가 했다.

## 신경 쓴 점

### 상태 효과는 유닛에 붙는 태그

전에는 효과마다 따로였다. 저장하는 자리, 거는 함수, 겹칠 때 규칙이 다 달랐다.

| 효과 | 전 |
| --- | --- |
| 공↑ · 방↑ · 방↓ · 속↑ | 수치 배열 하나에 섞임. 버프인지 디버프인지는 코드에 없음 |
| 기절 | 남은 턴 수 하나 |
| 실드 | 막는 양 + 남은 턴 |
| 도발 | 카드 장수 + 줄어드는 간격 |
| 넉백 | 저장 없이 바로 위치를 옮김 |

거는 함수도 `applyStatModifier` · `applyShield` · `addTauntCards` · `applyStun` 넷이었다.

기준부터 정했다. HP바 아래 상태 칸에 보이는 것만 태그다. 넉백은 자주 쓰는 스킬일 뿐 태그가 아니다. 스킬은 대상에게 태그를 붙이기만 한다. 거는 함수는 `UnitStatusEffects::apply` 하나가 됐다.

### 시스템은 태그마다가 아니라 하는 일마다

처음에는 ECS처럼 하려 했다. 유닛에는 태그만 붙이고, 태그마다 시스템이 유닛 쿼리로 유닛을 가져와 각자 로직을 돌리는 안이었다.

그런데 공↑ · 기절 같은 태그는 스스로 하는 일이 없다. 효과는 남이 읽어 갈 때 난다. 공↑는 공격력을 계산할 때, 기절은 행진 · 시전을 할 때, 도발은 대상을 고를 때다. 태그마다 시스템을 두면 할 일 없는 시스템이 생긴다. 그래서 하는 일마다 나눴다.

| 하는 일 | 처리하는 곳 |
| --- | --- |
| 시간 | `StatusEffectTurnSystem`: 박자마다 `UnitQuery`로 태그가 붙은 유닛을 가져와 턴을 줄이고 다 된 태그를 뗌 |
| 수치 | `Unit::attackPower` · `defense` · 시전 속도 |
| 행동 막기 | `Unit::advance` |
| 데미지 무시 | `Unit::takeDamage` |
| 대상 끌어오기 | `UnitSkillCast` (도발 카드 뽑기) |

데미지를 받을지는 `takeDamage` 하나가 정하게 했다. 실드도 거기서 "붙어 있으면 전부 막는다" 한 줄로 끝난다.

### 효과마다 클래스 하나

정리하고 보니 상태 효과가 스스로 하는 일은 턴이 닳는 것뿐이었다. 나머지는 바깥에서 붙어 있냐 없냐만 물었다. 그래서 버프 · 디버프 · CC 분류도 뺐다. 분류로 묻는 규칙이 하나도 없었다.

클래스가 거의 비는데도 효과마다 클래스를 하나씩 뒀다. 어떤 효과가 무슨 일을 하는지 파일 이름으로 바로 찾으려고다.

- `IStatusEffect`가 기본 규칙을 든다. 다시 걸리면 크기는 큰 쪽, 남은 턴은 긴 쪽으로 합치고, 박자마다 1턴 준다. 하는 일은 기본이 "없음"이다.
- 클래스는 규칙만 들고 종류마다 하나만 만들어 모든 유닛이 같이 쓴다. 크기 · 남은 턴은 유닛의 값(`StatusEffect`)에 있다.
- 각 클래스는 자기 일만 덮어쓴다. 기절은 행동 막기, 실드는 데미지 무시만 덮어쓴다. 도발만 장수가 쌓이고 2턴마다 1장 주는 규칙과 "n장" 표시를 덮어쓴다.

```cpp
// status_effect/IStatusEffect.h (발췌)
class IStatusEffect
{
public:
	virtual StatusEffectId id() const = 0;
	virtual StringView label() const = 0; // 상태 칸 글자
	virtual ColorF color() const = 0;

	// ---- 거는 것 · 시간 (기본: 큰 쪽 · 긴 쪽으로 합치고 박자마다 1턴) ----
	virtual void merge(StatusEffect& current, double amount, int32 turns) const;
	virtual void passTurn(StatusEffect& effect) const;

	// ---- 하는 일 (기본: 아무것도 안 함) ----
	virtual double statBonus(const StatusEffect& effect, StatusEffectStat stat) const;
	virtual bool blocksAction() const;
	virtual bool blocksDamage() const;
	virtual int32 tauntCards(const StatusEffect& effect) const;
};

// status_effect/effect/StunStatusEffect.cpp (발췌)
bool StunStatusEffect::blocksAction() const
{
	return true;
}
```

새 상태 효과는 `effect/`에 클래스 하나 + 종류 한 줄 + 목록 한 줄로 넣는다. 상태 칸은 목록을 그대로 돌아서 따로 손댈 곳이 없다. 게임에서 실드 · 상태 칸 · 도발이 도는 것까지 확인했다.

## 추가 경험

- 실드를 흡수형(시전자 공격력만큼 막고, 다 깎이거나 턴이 다 되면 사라짐)에서 N턴 동안 데미지를 전부 무시하는 것으로 바꿨다. 크기가 없어져서 판정 · 콤보 배수가 안 붙고, HP바 끝 실드 막대도 뺐다.
- 처음에는 상태 효과 정의를 데이터 목록 한 줄씩(하는 일은 참 · 거짓 표시)으로 짰다가, 같은 날 효과마다 클래스로 바꿨다.
- 바뀐 파일은 53개, 새 파일은 22개였다.
