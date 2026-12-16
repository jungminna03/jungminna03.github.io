---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: UNTAMED
summary: 오디세이아를 소재로, 낮에 짓고 밤은 플레이어가 부르고 아침에 투자하는 로우폴리 탑다운 지략 디펜스
sourceHash: 52ec4cf6be32f9df
generatedAt: 2026-12-16
---

2인 팀에서 Unity · C#으로 프로그래밍 전반을 맡았고, 구조와 규칙은 직접 정하고 구현은 Claude Code와 했다. 코드를 직접 읽고 유지하려고 의존을 위로만 두는 여섯 계층과 어셈블리 참조로 구조를 잡고 레벨 흐름을 await로 위에서 아래로 읽히게 했다. 그 결과 게임 코드에 코루틴 없이 구독 220여 곳을 주인의 수명에 묶었다.

## 신경 쓴 점

<article class="point">

### 위로만 의존하는 6계층 구조

![의존 방향](../diary/images/untamed/layer-structure.svg)

- **목표** 기능 이름만으로 폴더를 따라가면 한 길로 코드에 닿게 하려 했다
- **방법**
  - Service부터 View까지 6계층, 의존은 위로만 둔다
  - asmdef 참조로 InGame이 OutGame을 보면 컴파일이 안 된다
  - Update·코루틴 대신 R3·UniTask, 구독은 RegisterTo로 묶는다
- **결과** **게임 코드에 코루틴은 없고 구독 220여 곳이 RegisterTo로 수명에 묶였다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

<article class="point">

### await로 읽히는 레벨 흐름

```csharp
while (!Finished) {
    await StoryEvent(ct);      // 1. 이야기
    if (Finished) break;

    await Day(firstDay, ct);   // 2. 낮
    if (Finished) break;
    firstDay = false;

    await Night(ct);           // 3. 밤
    if (Finished) break;

    await Dawn(ct);            // 4. 아침
}

return Result();               // 5. 끝
```

- **목표** 이벤트 구독 뒤에 숨은 레벨 흐름을 위에서 아래로 읽히게 하려 했다
- **방법**
  - IngameCoreLoop.Run이 단계를 await로 차례대로 부른다
  - 플래그만 세우지 않고 그 자리에서 일을 한다
  - 뎁스는 얕게, 함수는 부르는 차례대로 놓았다
- **결과** **레벨 하나가 Run 한 함수에서 이야기·낮·밤·아침·끝으로 읽힌다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

<article class="point">

### 맞는 쪽이 반응하는 유닛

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

- **목표** 남의 ViewModel을 직접 고치던 유닛을 제 View·ViewModel·Model 안의 수직 흐름으로 바꾸려 했다
- **방법**
  - Model·ViewModel은 순수 C#, 오브젝트엔 View 하나만 붙인다
  - 맞으면 넘겨받은 피해·밀쳐지기로 제 ViewModel이 반응한다
  - 이동·추격·공격 상태를 ViewModel의 두 조건으로 고른다
- **결과** **건물만 치는 적은 34줄, 걷는 상대만 노리는 적은 42줄의 ViewModel 상속으로 더했다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

## 추가 경험

- 가호마다 규칙 파일 하나를 두고 레벨은 밤과 새벽만 알리게 해, 넣고 빼는 곳을 규칙 파일과 PerkEffects 두 곳으로 모았고 지금 가호 셋의 규칙 파일은 각각 74~77줄이다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 구조와 규칙은 직접 정해 CLAUDE.md에 적고 구현은 Claude Code와 했으며, 지금 레벨 넷, 스크립트 227개, 3.2만 줄이다 — [UNTAMED](/diary/2026-12-16-untamed/)
