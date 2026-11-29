---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: "Deadlands : idle defense"
summary: 강화 카드와 적 종류를 핵심 시스템으로 하는 Unity 디펜스 아이들 게임. Google Play에서 3개월 서비스했고 지금은 App Store에 남아 있다.
sourceHash: 5b6037bd5fdf969f
generatedAt: 2026-11-29
---

4인 팀(기획 2, 프로그래밍 1, 그래픽 1)에서 프로그래밍 전반을 맡아 디펜스 아이들 게임을 만들고 Google Play에 출시해 3개월 운영했다. 라이브 서비스를 목표로 해서 후임이 코드를 다 파악하지 않아도 새 적·강화를 추가할 수 있게 SO와 추상화로 설계했다. 군입대로 인수인계를 하지 못했지만 넘겨받은 후임이 업데이트 2건을 무리 없이 진행했다.

## 신경 쓴 점

- 강화 카드를 Abstract 클래스와 프리팹 상속으로 설계했다 → 프리팹을 놓고 그래픽을 갈아 끼운 뒤 상속 컴포넌트만 붙이면 기존 카드 시스템과 상호작용한다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 부모 강화 카드가 강화에 필요한 스탯(체력, 공격력 등)을 인자로 받게 했다 → 상속해서 인자만 조정하면 새 강화가 된다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 행동은 같고 이동 속도·모양만 다른 적을 SO와 팩토리로 분리했다 → SO 하나 만들고 적 생성 팩토리만 손보면 새 적이 추가된다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 아웃게임도 인게임 강화 카드와 같은 방법으로 만들었다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 인수인계 없이 넘겨받은 후임이 업데이트 2건을 진행했다 → 보자마자 어떻게 작성해야 할지 파악할 수 있었다고 말해 줬다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)

## 추가 경험

- Google Play에 직접 출시했다. 빌드에서 쓸 수 없는 코드를 정리하고 SDK를 두 번 고친 뒤 올렸고, Unity Ads·IAP로 BM을 붙였다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 아웃게임 정보를 CSV로 저장했다. 클래스를 CSV로 쓰고 CSV를 읽어 인스턴스를 채우는 파서를 C#으로 직접 만들었다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 카드마다 필요한 정보가 달라 데이터 컨테이너 생성 함수가 ArrowFactory·PlayerData를 인수로 받게 됐고, 새 정보가 필요할 때마다 호출하는 곳마다 null을 넣어야 했다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 마일스톤을 정해서 일정을 관리했다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
