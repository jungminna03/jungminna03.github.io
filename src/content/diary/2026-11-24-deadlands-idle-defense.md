---
title: 'Deadlands : idle defense'
date: 2026-11-24
project: 'Deadlands : idle defense'
summary: 디펜스 아이들류 게임
period: 2023.03 – 2023.12
team: 4인 팀
role: 프로그래밍 전반
cover: ./images/portfolio/deadlands.png
skills: [Unity, C#, ScriptableObject, Unity Ads, Unity IAP]
highlight: Google Play 출시 후 3개월 운영. SO·추상화로 코드를 다 몰라도 새 적·강화를 추가할 수 있게 설계해, 인수인계를 간략하게만 받은 후임이 업데이트 2건을 무리 없이 진행
links:
  App Store: https://apps.apple.com/kr/app/deadlands-idle-defense/id6479624100
---

![Deadlands : idle defense](./images/portfolio/deadlands.png)

Emotive Play Lab 학부연구생으로 들어가 처음 시작한 프로젝트. 기획자 2명, 프로그래머 1명, 그래픽 1명이 작업했고, 프로그래밍 전반을 맡았다. 추상화와 패턴을 적극적으로 쓴 프로젝트다.

Google Play에 출시해 3개월간 서비스했다. 지금은 Google Play에서 내려갔고 App Store에만 남아 있다.

## 신경 쓴 점

### 후임이 콘텐츠를 추가할 수 있는 구조

라이브 서비스를 목표로 한 프로젝트라서, 뒤를 이을 후임이 새 콘텐츠를 쉽게 만들 수 있게 하는 것이 목표였다. SOLID 원칙을 공부하고, 코드를 다 파악하지 않아도 기획 요구사항을 구현할 수 있게 만들었다.

인게임의 핵심 시스템은 강화 카드와 적 종류였고, 서로 다른 방법을 썼다. 아웃게임도 인게임 강화 카드와 똑같은 방법으로 만들었다.

#### 강화 카드: Abstract 클래스 + 프리팹 상속

모양·상호작용은 같고 강화 로직만 다르다. 기본 Abstract 클래스를 만들고 프리팹 상속으로 구현하게 했다.

![강화 카드 구조](./images/deadlands/card-structure.svg)

새 카드는 이렇게 추가한다.

1. Abstract 프리팹을 놓는다.
2. 엔진에서 그래픽을 갈아 끼운다.
3. Abstract 컴포넌트를 상속받은 컴포넌트를 붙인다.

이렇게만 하면 기존 카드 시스템과 완벽하게 상호작용한다. 부모 강화 카드가 강화에 필요한 스탯(체력, 공격력 등)을 인자로 받게 해서, 상속해서 인자만 조정하면 새 강화가 된다.

#### 적: SO + 팩토리

행동은 모두 같고 이동 속도·모양만 다르다. 그래서 SO로 분리했다. SO 하나 만들고 적 생성 팩토리만 손보면 새 적이 추가된다.

![적 구조](./images/deadlands/enemy-structure.svg)

#### 결과

군입대 때문에 인수인계는 간략하게만 했다. 그래도 후임은 업데이트 2건을 무리 없이 진행했고, 무언가를 추가하려고 하면 이미 준비되어 있어서 할 게 없었다고 말해 줬다.

## 추가 경험

- 카드마다 필요한 정보가 달라서, 데이터 컨테이너를 만드는 함수가 `ArrowFactory`·`PlayerData` 를 인수로 받게 됐고 새 정보가 필요할 때마다 그 함수를 쓰는 곳마다 `null` 을 넣어야 했다.
- 마일스톤을 정해서 일정을 관리했다.
- 아웃게임 정보는 CSV로 저장했다. 클래스를 CSV로 쓰고, CSV를 읽어 인스턴스를 채우는 파서를 C#으로 직접 만들었다.
- Google Play에 직접 출시했다. 빌드에서 쓸 수 없는 코드를 정리하고 SDK를 두 번 고친 뒤에야 올릴 수 있었고, Unity Ads·IAP로 BM을 붙였다.
