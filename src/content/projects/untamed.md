---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: UNTAMED
summary: 오디세이아를 소재로 한 Unity 로우폴리 탑다운 디펜스로, 낮에 식량으로 건물과 부대를 세우고 플레이어가 밤을 부르면 적이 몰려오며 아침에 식량을 거둬 다시 투자한다.
sourceHash: 124fcc7a9e62dbdd
generatedAt: 2026-12-16
---

2인 팀에서 구현을 맡아 구조와 규칙을 직접 정했고, 구현은 Claude Code와 했다. Claude Code와 구현하며 둘 곳을 정해 두지 않으면 코드가 매번 다른 곳에 쓰였고 그 코드를 내가 직접 읽고 유지하기 때문에, 한 방향으로만 의존하는 구조를 세웠다. 가호 하나를 빼는 데 파일 열세 개를 고치던 코드를, 가호마다 규칙 파일 하나를 두고 레벨은 밤과 새벽만 알리는 구조로 바꿔 효과별 분기를 한 곳으로 모았다.

## 신경 쓴 점

<article class="point">

### 가호마다 규칙 파일 하나

```csharp
// 고른 퍽의 규칙 하나. 레벨(IngameCoreLoop)은 어떤 퍽인지 모르고 밤 · 새벽만 알림
public interface IPerkEffect {
    void NightBegan();
    void Dawn();
}
```

- **목표** 가호 하나를 빼는 데 파일 13개를 고쳐야 해서, 넣고 빼는 일을 한 곳에서 끝내려 했다
- **방법**
  - 가호마다 규칙 파일을 두고 레벨은 밤과 새벽만 알린다
  - 아테나 가호는 칠판의 아군 배수를 올리고 아군 무기가 읽는다
  - 어떤 가호를 만들지는 PerkEffects 한 곳이 고른다
- **결과** **13개 파일에 흩어진 가호 코드가 가호마다 규칙 파일 하나(74~77줄)로 모였다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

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

- **목표** 때린 쪽이 상대 체력을 직접 빼던 흐름을 View, 제 ViewModel, 제 Model로만 가게 하려 했다
- **방법**
  - Model·ViewModel은 순수 C#, 오브젝트엔 View만 붙인다
  - 맞으면 넘겨받은 값으로 제 ViewModel이 체력을 뺀다
  - 이동·추격·공격 상태를 두 조건으로 상태 기계가 고른다
- **결과** **새 적은 ViewModel만 상속해 늑대 42줄, 돼지 34줄로 넣었다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

<article class="point">

### 한 방향으로만 의존하는 구조

![의존 방향](../diary/images/untamed/layer-structure.svg)

- **목표** Claude Code와 구현하며 코드가 매번 다른 곳에 쓰여, 둘 곳을 규칙으로 정하려 했다
- **방법**
  - 6계층에서 View 쪽만 Service 쪽을 보게 했다
  - asmdef 참조로 InGame이 OutGame을 보면 컴파일이 안 된다
  - Update·코루틴 대신 R3·UniTask, 구독은 RegisterTo로 묶는다
- **결과** **코루틴은 0개, 구독 220여 곳이 RegisterTo로 묶였고 Update류는 3곳 남았다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

## 추가 경험

- 이벤트 구독 뒤에 숨어 뎁스가 두세 겹이던 레벨 흐름을 IngameCoreLoop.Run이 await로 차례대로 부르게 바꿔, 한 함수에서 이야기·낮·밤·아침·끝 순서로 읽히게 했다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 늑대와 돼지를 넣으며 길을 이상하게 찾거나 끼이는 문제가 있었고, 길찾기가 ViewModel에만 있어서 문제가 되는 곳을 금방 특정해 고쳤다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 구조에 맞지 않는 예외는 임시방편 대신 그 경우를 상정한 코드로 고쳤고, 일정에 차질이 없도록 먼저 구현해 두고 나중에 리팩토링했다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 2레벨의 재질 문제는 그 레벨만 고치지 않고 모든 레벨이 지나는 맵 굽기 단계에 넣어, 새 레벨은 추가만 하면 되게 했다 — [UNTAMED](/diary/2026-12-16-untamed/)
