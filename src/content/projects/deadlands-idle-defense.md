---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: "Deadlands : idle defense"
summary: 강화 카드와 여러 종류의 적으로 구성된 Unity 모바일 디펜스 아이들 게임. Google Play에 출시해 3개월간 서비스했다.
sourceHash: 467cd15f627e5afb
generatedAt: 2026-11-29
---

4인 팀에서 프로그래밍 전반을 맡아 Google Play에 출시하고 3개월 운영했다. 라이브 서비스가 목표여서 후임이 코드를 다 몰라도 새 적과 강화를 추가할 수 있게 ScriptableObject와 추상화로 설계했다. 군입대로 인수인계를 하지 못했지만 후임이 업데이트 2건을 무리 없이 진행했다.

## 신경 쓴 점

- 강화 카드를 Abstract 클래스와 프리팹 상속으로 구현했다 → 프리팹을 놓고 그래픽을 바꾼 뒤 상속 컴포넌트만 붙이면 기존 카드 시스템과 상호작용한다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 부모 강화 카드가 체력·공격력 같은 스탯을 인자로 받게 했다 → 상속해서 인자만 조정하면 새 강화가 된다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 행동은 같고 이동 속도·모양만 다른 적을 ScriptableObject로 분리했다 → SO 하나 만들고 팩토리만 손보면 새 적이 추가된다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 아웃게임도 인게임 강화 카드와 같은 방식으로 만들었다 → 콘텐츠 추가 방법을 하나로 맞췄다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 인수인계 없이 넘겼지만 후임이 업데이트 2건을 무리 없이 진행했다 → 보자마자 작성 방법을 파악할 수 있었다고 했다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)

## 추가 경험

- Google Play에 직접 출시했다. 빌드에서 쓸 수 없는 코드를 정리하고 SDK를 두 번 고친 뒤에야 올렸고, Unity Ads·IAP로 BM을 붙였다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 카드마다 필요한 정보가 달라 데이터 컨테이너 생성 함수가 ArrowFactory·PlayerData를 인수로 받게 됐고, 새 정보가 필요할 때마다 호출하는 곳마다 null을 넣어야 했다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 아웃게임 정보를 CSV로 저장했다. 클래스를 CSV로 쓰고 다시 읽어 인스턴스를 채우는 파서를 C#으로 직접 만들었다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 마일스톤을 정해 일정을 관리했다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
