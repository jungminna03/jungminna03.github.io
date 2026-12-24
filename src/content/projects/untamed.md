---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: UNTAMED
summary: 오디세이아를 소재로, 낮에 식량으로 건물과 부대를 세우고 플레이어가 부른 밤에 몰려오는 적을 막는 Unity 로우폴리 탑다운 디펜스
sourceHash: b3520aa39e5e5d04
generatedAt: 2026-12-25
---

2인 팀에서 구현을 맡아, Claude Code와 함께 유닛 · 레벨 흐름 · 가호를 한 방향으로만 의존하는 구조로 짰다. 구현을 맡긴 코드가 매번 다른 곳에 쓰이지 않고 내가 직접 읽고 유지할 수 있게 하려고 구조를 먼저 정했다. 유닛을 View → 제 ViewModel → 제 Model로만 흐르게 다시 짜서, 새 적(늑대 · 돼지)을 그래픽 교체와 34 ~ 42줄짜리 ViewModel 상속만으로 넣었다.

## 신경 쓴 점

<article class="point">

### 제 상태만 고치는 유닛 MVVM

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

- **목표** 때린 쪽이 상대 체력을 바로 빼던 유닛을 View, 제 ViewModel, 제 Model로만 흐르게 하는 것
- **방법**
  - Model · ViewModel은 순수 C#, 오브젝트엔 View만 붙였다
  - 맞으면 받은 피해 · 밀쳐지기 · 자리로 제 ViewModel이 반응한다
  - 이동 · 추격 · 공격 상태를 ViewModel의 두 조건으로 고른다
- **결과** **늑대(42줄) · 돼지(34줄)를 그래픽 교체와 ViewModel 상속만으로 넣었다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

<article class="point">

### 한 방향으로만 의존하는 계층

![의존 방향](../diary/images/untamed/layer-structure.svg)

- **목표** Claude Code가 쓴 코드가 매번 다른 곳에 놓이지 않게 둘 곳을 규칙으로 정하는 것
- **방법**
  - Service부터 View까지 여섯 계층, View 쪽이 Service 쪽만 본다
  - 같은 계층끼리 볼 공유 상태는 Blackboard로 올렸다
  - asmdef로 InGame이 OutGame을 참조하면 컴파일이 안 된다
- **결과** **코드를 파악하는 시간이 매우 빨라졌다**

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

- **목표** 가호 하나를 빼려면 파일 13개를 고쳐야 했던 것을 한 곳에서 끝내는 것
- **방법**
  - 가호마다 규칙 파일 하나, 레벨은 밤 · 새벽만 알린다
  - 아테나는 UnitBlackboard 배수를 올려 충원병도 함께 읽는다
  - 어떤 가호를 만들지는 PerkEffects 한 곳이 고른다
- **결과** **13개 파일에 흩어진 코드가 가호마다 74 ~ 77줄 규칙 파일 하나로 모였다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

## 추가 경험

- 이벤트 구독 뒤에 숨어 있던 레벨 흐름을 IngameCoreLoop.Run이 await로 이야기 · 낮 · 밤 · 아침 · 끝을 차례로 부르게 바꿔 한 함수에서 읽히게 했다 — [UNTAMED](/diary/2026-12-16-untamed/)
- Update와 코루틴 대신 R3 EveryUpdate와 UniTask를 써서 코루틴은 하나도 없고, 구독 220여 곳을 RegisterTo로 수명에 묶었으며 Update · LateUpdate는 3곳 남았다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 늑대 · 돼지를 넣으며 생긴 길찾기 · 끼임 문제는 길찾기가 ViewModel에만 있어 문제 위치를 금방 특정해 고쳤다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 구조에 맞지 않는 예외는 먼저 구현해 두고 나중에 리팩토링했고, 2레벨 재질 문제는 모든 레벨이 지나는 맵 굽기 단계에 넣어 새 레벨은 추가만 하면 되게 했다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 구현은 Claude Code와 했고, 나는 구조를 먼저 정해 주고 맞지 않는 코드는 되돌렸으며 의존 관계를 드러내는 C# 인터페이스는 직접 짰다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 레벨 넷까지 만들었고 Steam 출시를 준비하고 있다 — [UNTAMED](/diary/2026-12-16-untamed/)
