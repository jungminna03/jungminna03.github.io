---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: "Deadlands : idle defense"
summary: 강화 카드와 여러 적 종류가 핵심 시스템인 모바일 디펜스 아이들 게임으로, Google Play에서 3개월 서비스했고 지금은 App Store에 남아 있다.
sourceHash: a34fb1dd2702106e
generatedAt: 2026-12-03
---

Emotive Play Lab 학부연구생으로 4인 팀(기획 2, 프로그래머 1, 그래픽 1)에서 프로그래밍 전반을 맡아 Unity로 개발했고, Google Play에 출시해 3개월 운영했다. 라이브 서비스를 목표로 해서 SO·추상화로 코드를 다 몰라도 새 적·강화를 추가할 수 있게 설계했고, 인수인계 없이 넘겨받은 후임이 업데이트 2건을 무리 없이 진행했다.

## 신경 쓴 점

<article class="point">

### 강화 카드 Abstract 상속 구조

![강화 카드 구조](../diary/images/deadlands/card-structure.svg)

- **목표** 모양·상호작용은 같고 강화 로직만 다른 카드를 후임이 코드를 다 몰라도 추가하게 한다
- **방법**
  - 기본 Abstract 클래스와 프리팹 상속으로 구현했다
  - 프리팹 배치·그래픽 교체·상속 컴포넌트 부착으로 새 카드를 추가한다
  - 부모가 스탯을 인자로 받아 인자만 조정하면 새 강화가 된다
- **결과** **인수인계 없이 넘겨받은 후임이 업데이트 2건을 무리 없이 진행했다**

노트 · [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)

</article>

<article class="point">

### 적 데이터 SO + 팩토리

![적 구조](../diary/images/deadlands/enemy-structure.svg)

- **목표** 행동은 같고 이동 속도·모양만 다른 적을 쉽게 추가하게 한다
- **방법**
  - 적마다 다른 데이터를 ScriptableObject로 분리했다
  - SO 하나 만들고 적 생성 팩토리만 손보면 새 적이 추가된다
- **결과** **후임이 보자마자 어떻게 작성해야 할지 파악할 수 있었다고 말해 줬다**

노트 · [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)

</article>

## 추가 경험

- Google Play에 직접 출시했고, 빌드에서 쓸 수 없는 코드를 정리하고 SDK를 두 번 고친 뒤 올렸으며 Unity Ads·IAP로 BM을 붙였다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 아웃게임 정보는 CSV로 저장했고, 클래스를 CSV로 쓰고 읽어 인스턴스를 채우는 파서를 C#으로 직접 만들었다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 카드마다 필요한 정보가 달라 데이터 컨테이너 생성 함수가 ArrowFactory·PlayerData를 인수로 받게 됐고, 새 정보가 필요할 때마다 호출하는 곳마다 null을 넣어야 했다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 마일스톤을 정해서 일정을 관리했다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
