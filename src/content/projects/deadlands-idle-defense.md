---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: "Deadlands : idle defense"
summary: Unity로 만든 디펜스 아이들류 모바일 게임으로, 강화 카드와 적 종류가 인게임 핵심 시스템이며 Google Play에 출시해 3개월간 서비스했다.
sourceHash: 4d54f3d9d6657ef4
generatedAt: 2026-12-03
---

4인 팀(기획 2, 프로그래머 1, 그래픽 1)에서 프로그래밍 전반을 맡아 Google Play에 출시하고 3개월간 운영했다. 라이브 서비스를 목표로 해서 후임이 코드를 다 몰라도 새 적·강화를 추가할 수 있게 ScriptableObject와 추상화로 설계했다. 인수인계 없이 넘겨받은 후임이 업데이트 2건을 무리 없이 진행했다.

## 신경 쓴 점

<article class="point">

### 후임이 콘텐츠를 추가하는 구조

![강화 카드 구조](../diary/images/deadlands/card-structure.svg)

- **목표** 라이브 서비스를 목표로 해서, 후임이 코드를 다 파악하지 않아도 새 강화 카드와 적을 추가할 수 있게 하려 했다
- **방법**
  - 강화 카드는 모양·상호작용이 같고 로직만 달라서 Abstract 클래스와 프리팹 상속으로 만들고, 부모가 스탯을 인자로 받아 인자만 조정하면 새 강화가 되게 했다
  - 적은 행동이 같고 이동 속도·모양만 달라서 ScriptableObject로 분리하고, SO 하나와 생성 팩토리만 손보면 추가되게 했다
  - 아웃게임도 인게임 강화 카드와 같은 방법으로 만들었다
- **결과** **군입대로 인수인계를 못 했지만 후임이 업데이트 2건을 무리 없이 진행했고, 보자마자 작성법을 파악할 수 있었다고 했다**

노트 · [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)

</article>

## 추가 경험

- Google Play에 직접 출시했고, 빌드에서 쓸 수 없는 코드를 정리하고 SDK를 두 번 고친 뒤 올렸으며 Unity Ads·IAP로 BM을 붙였다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 아웃게임 정보를 CSV로 저장하고, 클래스를 CSV로 쓰고 읽어 인스턴스를 채우는 파서를 C#으로 직접 만들었다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 카드마다 필요한 정보가 달라 데이터 컨테이너 생성 함수가 ArrowFactory·PlayerData를 인수로 받게 됐고, 새 정보가 필요할 때마다 호출부마다 null을 넣어야 했다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 마일스톤을 정해서 일정을 관리했다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
