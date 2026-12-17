---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: "Deadlands : idle defense"
summary: Unity로 만든 디펜스 아이들 게임으로, Google Play에 출시해 3개월간 운영했다. 인게임은 강화 카드와 적 종류가 핵심 시스템이다.
sourceHash: f9b52405d76715a0
generatedAt: 2026-12-18
---

4인 팀에서 프로그래밍 전반을 맡아 디펜스 아이들 게임을 만들고 Google Play에 출시해 3개월간 운영했다. 라이브 서비스를 목표로 했기 때문에 후임이 새 콘텐츠를 쉽게 만들 수 있는 구조를 목표로 했다. SO·추상화로 코드를 다 몰라도 새 적·강화를 추가할 수 있게 설계했고, 인수인계를 간략하게만 받은 후임이 업데이트 2건을 무리 없이 진행했다.

## 신경 쓴 점

<article class="point">

### 강화 카드 Abstract 상속 구조

![강화 카드 구조](../diary/images/deadlands/card-structure.svg)

- **목표** 후임이 코드를 다 파악하지 않아도 새 강화 카드를 추가할 수 있게 하려 했다
- **방법**
  - 모양·상호작용은 같고 로직만 달라 Abstract 클래스를 뒀다
  - Abstract 프리팹에 그래픽과 상속 컴포넌트만 바꿔 추가한다
  - 부모가 스탯을 인자로 받아 인자 조정만으로 새 강화가 된다
- **결과** **인수인계를 간략히 받은 후임이 업데이트 2건을 무리 없이 진행했다**

노트 · [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)

</article>

<article class="point">

### 적 SO + 팩토리 구조

![적 구조](../diary/images/deadlands/enemy-structure.svg)

- **목표** 행동은 같고 이동 속도·모양만 다른 적을 쉽게 추가할 수 있게 하려 했다
- **방법**
  - 이동 속도·모양을 ScriptableObject로 분리했다
  - SO 하나 만들고 적 생성 팩토리만 손보면 새 적이 추가된다
- **결과** **후임은 무언가를 추가하려 하면 이미 준비되어 있어 할 게 없었다고 말했다**

노트 · [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)

</article>

## 추가 경험

- 카드마다 필요한 정보가 달라 데이터 컨테이너 생성 함수가 ArrowFactory·PlayerData를 인수로 받게 됐고, 새 정보가 필요할 때마다 호출하는 곳마다 null을 넣어야 했다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 아웃게임 정보를 CSV로 저장하고, 클래스를 CSV로 쓰고 읽어 인스턴스를 채우는 파서를 C#으로 직접 만들었다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 빌드에서 쓸 수 없는 코드를 정리하고 SDK를 두 번 고친 뒤 Google Play에 직접 출시했고, Unity Ads·IAP로 BM을 붙였다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 마일스톤을 정해 일정을 관리했다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
