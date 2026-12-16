---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: UNTAMED
summary: 오디세이아를 소재로, 낮에 식량으로 건물과 부대를 세우고 플레이어가 밤을 부르면 몰려오는 적을 막는 로우폴리 탑다운 디펜스 (Unity, Steam 출시 준비 중)
sourceHash: 5dac951e177349e5
generatedAt: 2026-12-16
---

2인 팀에서 구현을 맡아 구조를 먼저 정하고 Claude Code와 함께 구현했다. 무엇을 어디에 둘지 정해 두지 않으면 코드가 매번 다른 곳에 쓰여서, 계층과 의존 방향을 규칙으로 정했다. 유닛을 View → 제 ViewModel → 제 Model로만 흐르게 다시 짜서, 새 적(늑대 · 돼지)을 그래픽 교체와 34~42줄짜리 ViewModel 상속만으로 넣었다.

## 신경 쓴 점

<article class="point">

### 스스로 반응하는 유닛 MVVM

```csharp
// 무기에 맞음 (상대 무기가 넘겨준 피해 · 밀쳐지기 · 자리) —— 내 VM 이 반응함
public void OnHit(float damage, float push, Vector3 from, BaseUnitView attacker = null, bool pierce = false)
{
    if (Entering) return;
    if (damage > 0f) OnAttackedBy(attacker);
    float previousLife = Life;
    _hitBack = HitFromBack(from - transform.position);
    _vm.TakeHit(damage, push, from, transform.position, Time.time, pierce);
    _hitBack = null;
    ShowDamage(previousLife, transform.position - from);
}
```

- **목표** 때린 쪽이 상대 체력을 바로 빼던 흐름을 View → 제 ViewModel → 제 Model로만 가게 하려 했다
- **방법**
  - Model·ViewModel은 순수 C#, 게임 오브젝트엔 View만 붙였다
  - 맞으면 넘겨받은 피해·밀쳐지기·자리로 제 ViewModel이 반응한다
  - 이동·추격·공격 상태는 ViewModel의 두 조건으로 고른다
- **결과** **새 적 늑대(42줄)·돼지(34줄)를 그래픽 교체와 ViewModel 상속만으로 넣었다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

<article class="point">

### 한 방향으로만 의존하는 구조

![의존 방향](../diary/images/untamed/layer-structure.svg)

- **목표** Claude Code와 구현하며 코드가 매번 다른 곳에 쓰여, 둘 곳을 규칙으로 정하려 했다
- **방법**
  - Service~View 여섯 계층, View 쪽만 Service 쪽을 본다
  - 공유 상태는 Blackboard로 올려 Model끼리 의존하지 않게 했다
  - asmdef로 InGame이 OutGame을 참조하면 컴파일이 안 된다
- **결과** **코드 파악 시간이 매우 빨라졌고, Claude Code가 쓴 코드도 어디를 볼지 바로 안다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

<article class="point">

### 한 곳에서 넣고 빼는 가호

```csharp
// 고른 퍽의 규칙 하나. 레벨(IngameCoreLoop)은 어떤 퍽인지 모르고 밤 · 새벽만 알림
public interface IPerkEffect {
    void NightBegan();
    void Dawn();
}
```

- **목표** 가호 하나를 빼려면 파일 13개를 고쳐야 해서, 넣고 빼는 일을 한 곳에서 끝내려 했다
- **방법**
  - 가호마다 IPerkEffect 규칙 파일 하나, 레벨은 밤·새벽만 알린다
  - 아테나는 UnitBlackboard 배수를 올려 충원 병사도 함께 빨라진다
  - 만들 가호는 PerkEffects 한 곳이 고른다
- **결과** **13개 파일에 흩어진 코드가 가호별 규칙 파일 하나(74~77줄)로 모였다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

## 추가 경험

- 이벤트 구독 뒤에 숨어 있던 레벨 흐름을 IngameCoreLoop.Run이 await로 차례대로 부르게 바꿔, 이야기·낮·밤·아침·끝이 한 함수에서 읽히게 했다 — [UNTAMED](/diary/2026-12-16-untamed/)
- Update와 코루틴 대신 R3와 UniTask를 쓰고 구독은 RegisterTo로 묶어, 게임 코드에 코루틴은 없고 구독 220여 곳이 수명에 묶여 있다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 늑대·돼지를 넣으며 생긴 길찾기 문제는 길찾기가 ViewModel에만 있어서 문제가 되는 곳을 금방 특정해 고쳤다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 구조에 맞지 않는 예외는 먼저 구현해 두고 나중에 리팩토링했고, 2레벨 재질 문제는 맵 굽기 단계에 넣어 새 레벨은 추가만 하면 되게 했다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 구조는 내가 정하고 구현은 Claude Code와 했으며, 나온 코드를 읽고 구조에 맞지 않으면 되돌렸다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 레벨 넷까지 만들었고 Steam 출시를 준비하고 있다 — [UNTAMED](/diary/2026-12-16-untamed/)
