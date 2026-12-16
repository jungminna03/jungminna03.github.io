---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: UNTAMED
summary: 오디세이아를 소재로, 낮에 식량으로 건물과 부대를 세우고 플레이어가 부른 밤에 몰려오는 적을 막는 로우폴리 탑다운 디펜스
sourceHash: b78d7d183d2f2d79
generatedAt: 2026-12-16
---

2인 팀에서 코드를 맡아 구조와 규칙을 직접 정했고, 구현은 Claude Code와 했다. 코드를 직접 읽고 유지하기 때문에 기능 이름만으로 코드에 닿고 흐름이 위에서 아래로 읽히는 구조를 목표로 했다. 가호 하나를 빼는 데 파일 열세 개를 고치던 코드를, 가호마다 규칙 파일 하나를 두고 레벨은 밤과 새벽만 알리는 구조로 바꿔 효과별 분기를 한 곳으로 모았다.

## 신경 쓴 점

<article class="point">

### 한 곳에서 넣고 빼는 가호

```csharp
// 고른 퍽의 규칙 하나. 레벨(IngameCoreLoop)은 어떤 퍽인지 모르고 밤 · 새벽만 알림
public interface IPerkEffect {
    void NightBegan();
    void Dawn();
}
```

- **목표** 가호 하나를 빼는 데 파일 13개를 고쳐야 했다. 넣고 빼는 일을 한 곳에서 끝내려 했다
- **방법**
  - 가호마다 규칙 파일 하나, 레벨은 밤·새벽만 알린다
  - 아테나는 UnitBlackboard 아군 배수를 올리고 무기가 읽는다
  - 어떤 가호를 만들지는 PerkEffects 한 곳이 고른다
- **결과** **13개 파일에 흩어진 가호 코드가 가호마다 규칙 파일 하나(74~77줄)로 모였다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

<article class="point">

### 맞는 쪽이 스스로 반응하는 유닛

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

- **목표** 때린 쪽이 상대 체력을 바로 빼던 코드를 View → 제 ViewModel → 제 Model 흐름으로 바꾸려 했다
- **방법**
  - Model·ViewModel은 순수 C#, 오브젝트엔 View만 붙였다
  - 맞으면 넘겨받은 피해·밀쳐지기로 제 ViewModel이 반응한다
  - 이동·추격·공격 세 상태를 두 조건으로 상태 기계가 고른다
- **결과** **행동이 다른 적은 ViewModel 상속으로 더한다(공성 34줄, 사냥 42줄)**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

<article class="point">

### 한 방향 의존과 읽히는 레벨 흐름

![의존 방향](../diary/images/untamed/layer-structure.svg)

- **목표** 기능 이름만으로 한 길로 코드에 닿고, 흐름이 위에서 아래로 한 번에 읽히게 하려 했다
- **방법**
  - 6계층 한 방향 의존, 어기면 asmdef로 컴파일이 안 된다
  - Update·코루틴 대신 R3·UniTask, 구독은 RegisterTo로 묶는다
  - 레벨 순서를 IngameCoreLoop.Run이 await로 차례대로 부른다
- **결과** **레벨이 Run 한 함수에서 읽히고, 코루틴 0개·구독 220여 곳이 수명에 묶였다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>
