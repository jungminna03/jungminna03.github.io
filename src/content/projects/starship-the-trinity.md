---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: "STARSHIP : THE TRINITY"
summary: 6인 팀이 Steam 출시를 목표로 Unity로 만든 턴제 로그라이크 게임
sourceHash: c91ad0462ef8c1ef
generatedAt: 2026-12-18
---

6인 팀의 리드 프로그래머로 SO 기반 프레임워크와 스킬·상태이상·유닛 행동 시스템, Service Locator를 개발했다. 내가 만든 시스템 위에 다른 프로그래머가 콘텐츠 로직을 구현해야 해서 끼워 넣기 쉽고 읽기 쉬운 코드를 목표로 했다. 동료 프로그래머에게 "스킬 시스템을 그냥 막 찍어낼 수 있었다"는 평가를 받았고, 기술적인 문제로 기획자와 타협하는 일은 없었다.

## 신경 쓴 점

<article class="point">

### 다른 프로그래머가 올려 쓰는 전투 시스템

```csharp
public interface IUnitAction
{
    public UniTask Execute(IUnitActionContext context);
}

public class SkillAttackAction : IUnitAction
{
    // 필드 · 생성자 생략
    public virtual async UniTask Execute(IUnitActionContext context)
    {
        _caster.combatInfo.isFinishedAction = false;
        _caster.attachments.GetSpriteRenderer().sortingLayerName = "Actor";
        await UniTask.WaitUntil(() => _caster.combatInfo.isFinishedAction);
    }
}
```

- **목표** 다른 프로그래머가 콘텐츠 로직을 올려 쓰도록 끼워 넣기 쉽고 읽기 쉬운 코드가 목표였다
- **방법**
  - 상태이상 다섯 종을 ICrowdControl과 CrowdControlFactory로 짰다
  - 섞여 있던 UnitAction·IUnitAction을 IUnitAction 하나로 맞췄다
  - 스킬은 SkillAttackAction을 상속해 Execute만 덮어쓰게 했다
- **결과** **동료에게 "스킬 시스템을 그냥 막 찍어낼 수 있었다"는 말을 들었다**

노트 · [STARSHIP : THE TRINITY](/diary/2026-11-24-starship-the-trinity/)

</article>

<article class="point">

### UML과 Service Locator로 의존성 정리

```csharp
public static ServiceLocator For(MonoBehaviour mono)
{
    var locator = mono.GetComponentInParent<ServiceLocator>();
    if (locator == null)
    {
        locator = ForSceneOf(mono);

        if (locator == null)
        {
            return Global;
        }
    }

    return locator;
}
```

- **목표** 끼워 넣기 쉬운 구조를 만들려면 의존성을 관리해야 했다
- **방법**
  - UML 클래스 다이어그램으로 순환 의존과 신 클래스를 찾아 나눴다
  - Service Locator를 직접 만들었다
  - 서비스를 부모 오브젝트, 씬, 전역 순으로 찾게 했다

노트 · [STARSHIP : THE TRINITY](/diary/2026-11-24-starship-the-trinity/)

</article>

## 추가 경험

- DI를 더 편하고 눈에 보이게 하려고 프레임워크를 직접 만들었지만 실패했고, 결국 Service Locator를 직접 만들어 의존성을 정리했다 — [STARSHIP : THE TRINITY](/diary/2026-11-24-starship-the-trinity/)
- DI 라이브러리 Init(args)를 VContainer와 비교해 시도했고 R3로 ReactiveFSM도 시도했지만, 둘 다 최종 코드에는 들어가지 않았다 — [STARSHIP : THE TRINITY](/diary/2026-11-24-starship-the-trinity/)
- Steam 출시를 목표로 전시회·공모전에 도전했고, 공모전에서 탈락한 뒤 2025.12에 하차했다 — [STARSHIP : THE TRINITY](/diary/2026-11-24-starship-the-trinity/)
