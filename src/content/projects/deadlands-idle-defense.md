---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: "Deadlands : idle defense"
summary: 강화 카드와 여러 적 종류를 핵심 시스템으로 한 디펜스 아이들류 모바일 게임. Google Play에 출시해 3개월간 서비스했다.
sourceHash: 8969be6f50c81c4a
generatedAt: 2026-11-29
---

4인 팀에서 프로그래밍 전반을 맡아, 코드를 다 파악하지 않아도 새 적과 강화를 추가할 수 있는 구조를 설계했다. 라이브 서비스를 목표로 한 프로젝트라 후임이 새 콘텐츠를 쉽게 만들 수 있게 하려 했다. Google Play 출시 후 3개월 운영했고, 인수인계 없이 넘겨받은 후임이 업데이트 2건을 무리 없이 진행했다.

## 신경 쓴 점

- 강화 카드를 Abstract 클래스와 프리팹 상속으로 구현했다 → Abstract 프리팹을 놓고 그래픽을 갈아 끼운 뒤 상속 컴포넌트를 붙이면 기존 카드 시스템과 상호작용한다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 부모 강화 카드가 체력·공격력 등 강화에 필요한 스탯을 인자로 받게 했다 → 상속해서 인자만 조정하면 새 강화가 된다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 행동은 같고 이동 속도·모양만 다른 적을 ScriptableObject와 팩토리로 분리했다 → SO 하나를 만들고 적 생성 팩토리만 손보면 새 적이 추가된다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 아웃게임도 인게임 강화 카드와 같은 방법으로 만들었다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 군입대로 인수인계를 하지 못했다 → 후임은 업데이트 2건을 무리 없이 진행했고, 보자마자 어떻게 작성할지 파악할 수 있었다고 말해 줬다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)

## 추가 경험

- Google Play에 직접 출시했다. 빌드에서 쓸 수 없는 코드를 정리하고 SDK를 두 번 고친 뒤에야 올릴 수 있었고, Unity Ads·IAP로 BM을 붙였다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 아웃게임 정보는 CSV로 저장했다. 클래스를 CSV로 쓰고 CSV를 읽어 인스턴스를 채우는 파서를 C#으로 직접 만들었다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 카드마다 필요한 정보가 달라 데이터 컨테이너 생성 함수가 ArrowFactory·PlayerData를 인수로 받게 됐고, 새 정보가 필요할 때마다 호출하는 곳마다 null을 넣어야 했다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 마일스톤을 정해서 일정을 관리했다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
