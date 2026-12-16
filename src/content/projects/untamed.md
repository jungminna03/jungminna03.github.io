---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: UNTAMED
summary: 오디세이아를 소재로, 낮에 식량으로 건물과 부대를 세우고 플레이어가 밤을 부르면 몰려오는 적을 막는 Unity 로우폴리 탑다운 디펜스
sourceHash: e68592d355e5a40a
generatedAt: 2026-12-16
---

2인 팀에서 구조 설계와 프로그래밍을 맡아, 내가 구조를 먼저 정하고 Claude Code와 구현했다. 무엇을 어디에 둘지 정해 두지 않으면 코드가 매번 다른 곳에 쓰여서, 계층과 의존 방향을 규칙으로 정하고 구조에 맞지 않는 코드는 되돌렸다. 유닛을 View → 제 ViewModel → 제 Model로만 흐르게 다시 짜서, 새 적(늑대 · 돼지)을 그래픽 교체와 34 ~ 42줄짜리 ViewModel 상속만으로 넣었다.

## 신경 쓴 점

<article class="point">

### 제 ViewModel로만 흐르는 유닛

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

- **목표** 때린 쪽이 상대 체력을 바로 빼던 유닛을 View → 제 ViewModel → 제 Model로만 흐르게 한다
- **방법**
  - Model·ViewModel은 순수 C#, 오브젝트엔 View만 붙였다
  - 맞으면 넘겨받은 피해·밀쳐지기 값으로 제 VM이 반응한다
  - 이동·추격·공격 상태를 VM의 두 조건으로 고른다
- **결과** **늑대·돼지를 그래픽 교체와 34~42줄 ViewModel 상속만으로 넣었다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

<article class="point">

### 한 방향으로만 의존하는 계층

![의존 방향](../diary/images/untamed/layer-structure.svg)

- **목표** Claude Code가 매번 다른 곳에 쓰던 코드를 둘 곳이 규칙으로 정해진 구조로 모은다
- **방법**
  - Service~View 여섯 계층, View 쪽이 Service 쪽만 본다
  - 공유 정보는 Blackboard로 올려 Model 간 의존을 막았다
  - InGame이 OutGame을 참조하지 않게 asmdef로 강제했다
- **결과** **코드를 파악하는 시간이 매우 빨라졌고, Claude Code 코드도 볼 곳을 바로 안다**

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

- **목표** 이벤트 구독 뒤에 숨고 뎁스가 두세 겹이던 레벨 흐름을 위에서 아래로 읽히게 한다
- **방법**
  - IngameCoreLoop.Run이 이야기·낮·밤·아침을 await로 부른다
  - 매 프레임은 R3 EveryUpdate, 기다림은 UniTask로 썼다
  - 모든 구독은 RegisterTo로 주인 수명에 묶었다
- **결과** **코루틴 0개, 구독 220여 곳이 수명에 묶였고 Update류는 3곳 남았다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

## 추가 경험

- 파일 열세 개에 흩어져 있던 가호 코드를 가호마다 규칙 파일 하나로 모아, 아테나·키르케·아르세키아 셋을 각각 74~77줄로 정리했고 화면 연출을 묶는 리팩토링은 남아 있다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 구조에 맞지 않는 예외는 먼저 구현하고 나중에 리팩토링했고, 2레벨 재질 문제는 모든 레벨이 지나는 맵 굽기 단계에 넣어 새 레벨은 추가만 하면 되게 했다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 새 적의 길찾기·끼임 문제는 길찾기가 ViewModel에만 있어 문제 위치를 금방 특정해 고쳤다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 기획 문서를 쓰는 팀원과 무엇을 만들지 이야기하며 진행했고, 의존 관계를 드러내는 C# 인터페이스는 직접 짰다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 레벨 넷까지 만들었고 Steam 출시를 준비하고 있다 — [UNTAMED](/diary/2026-12-16-untamed/)
