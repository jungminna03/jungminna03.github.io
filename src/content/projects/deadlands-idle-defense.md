---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: "Deadlands : idle defense"
summary: Unity로 만든 모바일 디펜스 아이들 게임으로, 강화 카드와 여러 종류의 적이 인게임 핵심 시스템이다. Google Play에 출시했고 지금은 App Store에 남아 있다.
sourceHash: 3a5ec46eb4ba0b1a
generatedAt: 2026-12-18
---

Emotive Play Lab 4인 팀(기획 2, 프로그래머 1, 그래픽 1)에서 프로그래밍 전반을 맡아 Google Play에 출시하고 3개월 운영했다. 신설 연구실의 첫 프로젝트라 후임이 새 콘텐츠를 쉽게 만들 수 있도록, SO와 추상화로 코드를 다 몰라도 새 적·강화를 추가할 수 있게 설계했다. 인수인계를 간략하게만 받은 후임이 업데이트 2건을 무리 없이 진행했다.

## 신경 쓴 점

<article class="point">

### 강화 카드 Abstract 상속 구조

![강화 카드 구조](../diary/images/deadlands/card-structure.svg)

- **목표** 코드를 다 파악하지 않아도 새 강화 카드를 추가할 수 있게 한다
- **방법**
  - 카드 시스템은 Abstract 원형에만 의존하게 했다
  - 프리팹 배치·그래픽 교체·상속 컴포넌트 부착으로 새 카드를 만든다
  - 부모가 스탯을 인자로 받아 상속 후 인자만 조정한다
- **결과** **인수인계를 간략하게만 받은 후임이 업데이트 2건을 무리 없이 진행했다**

노트 · [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)

</article>

<article class="point">

### 적 SO + 팩토리

![적 구조](../diary/images/deadlands/enemy-structure.svg)

- **목표** 행동은 같고 이동 속도·모양만 다른 적을 쉽게 추가하고 조정한다
- **방법**
  - 이동 속도·모양을 SO로 분리했다
  - SO 생성과 적 생성 팩토리 수정만으로 새 적을 추가한다
  - 밸런스는 SO 값만 고쳐 조정한다

노트 · [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)

</article>

## 추가 경험

- 적 시스템은 의존성 주입이 어려워 기획자와 상의해 닫았다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 카드마다 필요한 정보가 달라 데이터 컨테이너 생성 함수가 인수를 계속 늘려 받게 됐고, 새 정보가 생길 때마다 호출하는 곳마다 null을 넣어야 했다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 아웃게임 정보를 CSV로 저장하고, CSV를 읽어 인스턴스를 채우는 파서를 C#으로 직접 만들었다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 빌드에서 쓸 수 없는 코드를 정리하고 SDK를 두 번 고친 뒤 Google Play에 직접 출시했고, Unity Ads·IAP로 BM을 붙였다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 마일스톤을 정해 일정을 관리했다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
