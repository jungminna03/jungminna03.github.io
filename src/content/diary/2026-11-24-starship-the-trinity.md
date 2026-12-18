---
title: 'STARSHIP : THE TRINITY'
date: 2026-11-24
project: 'STARSHIP : THE TRINITY'
summary: 턴제 로그라이크 게임
period: 2025.07 – 2025.12
team: 6인 팀
role: 리드 프로그래머 · SO 기반 프레임워크 · 시스템 개발
cover: ./images/portfolio/starship.png
skills: [Unity, C#, ScriptableObject, UniTask]
highlight: '6인 팀 리드로 스킬·상태이상·유닛 행동 시스템을 만들어 넘겨, 동료 프로그래머에게 "스킬 시스템을 그냥 막 찍어낼 수 있었다"는 평가를 받음'
---

![STARSHIP : THE TRINITY](./images/portfolio/starship.png)

대학 선배의 초대로 참여한 턴제 로그라이크 게임. 기획자 1명, 프로그래머 3명, 그래픽 2명이 협업했다. Steam 출시가 목표였고 전시회·공모전에도 도전했다. 공모전에서 탈락한 뒤 2025.12에 하차했다.

## 맡은 일

- 리드 프로그래머
- SO 기반 프레임워크 개발
- 시스템 개발: 스킬·상태이상·유닛 행동, Service Locator

## 신경 쓴 점

### 다른 프로그래머가 올려 쓰는 전투 시스템

스킬·유닛·상태이상 같은 콘텐츠의 도메인 시스템을 내가 만들어 넘기면, 다른 프로그래머가 그 위에 콘텐츠 로직을 구현했다. 내가 만든 시스템을 다른 사람이 써야 해서, 끼워 넣기 쉽고 읽기 쉬운 코드가 목표였다.

- 상태이상은 `ICrowdControl` 인터페이스 하나에 종류마다 클래스를 하나씩(`BurnCC`, `ConfusionCC` 등 다섯 종) 두고, `CrowdControlFactory` 가 종류 값으로 만들어 준다.
- 공격·스킬·버프는 모두 유닛 행동이다. 기본 공격은 추상 클래스 `UnitAction`, 스킬은 인터페이스 `IUnitAction` 을 따라 실행 방식이 달랐다. 그래서 새 행동을 넣을 때마다 전투 매니저도 같이 고쳐야 했고, 공통 처리도 행동마다 직접 썼다. 이것을 `IUnitAction` 하나로 맞추고, 실행은 `UnitActionExecuter` 가 맡게 다시 짰다.
- 행동에 넘길 값(시전자, `UnitManager`)은 `UnitActionContext` 하나로 묶어 `Execute(context)` 로 넘긴다. 값을 함수 인수로 하나씩 넘기다가, 새 정보가 생길 때마다 쓰는 곳마다 `null` 을 넣어야 했던 경험이 있어서 이렇게 했다.
- 스킬은 `SkillAttackAction` 을 상속해 `Execute` 만 덮어쓰도록 열어 두었다.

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

#### 결과

동료 프로그래머에게 "스킬 시스템을 그냥 막 찍어낼 수 있었다"는 말을 들었다. 기술적인 문제로 기획자와 타협하는 일은 없었다.

### 의존성 정리: UML과 Service Locator

끼워 넣기 쉬운 구조를 만들려면 의존성을 관리해야 했다.

- UML 클래스 다이어그램으로 의존성을 그려, 순환 의존과 신 클래스를 찾아 나눴다.
- Service Locator를 직접 만들었다. 씬(`GameScene`)이 자기 서비스를 `ForSceneOf(this).Register(...)` 로 등록하고, 쓰는 쪽은 `For(this)` 로 찾는다. 찾는 순서는 부모 오브젝트 → 씬 → 전역이다.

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

## 배운 것

객체지향에서 DI 관리는 컴파일만큼 까다롭다. 컴파일 에러는 언어가 잡아 주지만, DI가 빠진 건 아무도 알려 주지 않는다. 이걸 더 편하고 눈에 보이게 하려고 직접 프레임워크를 만들었지만 실패했고, 결국 Service Locator를 직접 만들어 의존성을 정리했다. 다만 Service Locator로는 어떤 클래스가 무엇에 의존하는지가 코드에 드러나지 않았다.

## 추가 경험

- DI 라이브러리 Init(args)를 VContainer와 비교해 시도했지만 넣지 않았다. 진행 중인 프로젝트라 구조를 너무 많이 바꿔야 했고, 팀원들도 쓰기 어려워했다.
- R3로 ReactiveFSM도 시도했지만 최종 코드에는 들어가지 않았다.
