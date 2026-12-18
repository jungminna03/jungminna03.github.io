---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: "STARSHIP : THE TRINITY"
summary: Steam 출시를 목표로 6인 팀이 Unity로 만든 턴제 로그라이크 게임
sourceHash: a80608ac5078d9ab
generatedAt: 2026-12-18
---

6인 팀의 리드 프로그래머로 스킬·상태이상·유닛 행동 시스템과 Service Locator를 만들었다. 내가 만든 도메인 시스템 위에 다른 프로그래머가 콘텐츠 로직을 구현해야 해서, 끼워 넣기 쉽고 읽기 쉬운 코드를 목표로 했다. 동료 프로그래머에게 "스킬 시스템을 그냥 막 찍어낼 수 있었다"는 평가를 받았다.

## 신경 쓴 점

<article class="point">

### 유닛 행동을 인터페이스 하나로 통합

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

- **목표** 기본 공격과 스킬의 실행 방식이 달라 새 행동을 넣을 때마다 전투 매니저도 고쳐야 했다
- **방법**
  - UnitAction과 IUnitAction을 IUnitAction 하나로 맞췄다
  - 실행은 UnitActionExecuter가 맡게 다시 짰다
  - 넘길 값은 UnitActionContext로 묶어 Execute로 넘겼다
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
  - Service Locator를 직접 만들어 씬이 서비스를 등록하게 했다
  - 부모 오브젝트, 씬, 전역 순으로 서비스를 찾는다

노트 · [STARSHIP : THE TRINITY](/diary/2026-11-24-starship-the-trinity/)

</article>

<article class="point">

### 팩토리로 만드는 상태이상

- **목표** 다른 프로그래머가 쓰기 쉽게 상태이상을 끼워 넣는 구조가 필요했다
- **방법**
  - ICrowdControl 인터페이스에 종류마다 클래스를 하나씩(다섯 종) 뒀다
  - CrowdControlFactory가 종류 값으로 상태이상을 만든다
- **결과** **기술적인 문제로 기획자와 타협하는 일은 없었다**

노트 · [STARSHIP : THE TRINITY](/diary/2026-11-24-starship-the-trinity/)

</article>

## 추가 경험

- DI를 눈에 보이게 하려고 직접 프레임워크를 만들었지만 실패했고, Service Locator로 의존성을 정리했다 — [STARSHIP : THE TRINITY](/diary/2026-11-24-starship-the-trinity/)
- DI 라이브러리 Init(args)를 VContainer와 비교해 시도했지만, 구조를 너무 많이 바꿔야 하고 팀원들도 쓰기 어려워해 넣지 않았다 — [STARSHIP : THE TRINITY](/diary/2026-11-24-starship-the-trinity/)
- R3로 ReactiveFSM을 시도했지만 최종 코드에는 들어가지 않았다 — [STARSHIP : THE TRINITY](/diary/2026-11-24-starship-the-trinity/)
- 전시회·공모전에 도전했고, 공모전에서 탈락한 뒤 2025.12에 하차했다 — [STARSHIP : THE TRINITY](/diary/2026-11-24-starship-the-trinity/)
