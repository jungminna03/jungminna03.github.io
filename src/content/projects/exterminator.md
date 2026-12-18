---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: Exterminator
summary: 전등이 비추는 정면 60도 안의 적만 보이는 Unity 탑다운 슈팅 게임
sourceHash: 6283385a0dd6ab97
generatedAt: 2026-12-18
---

3인 팀(기획 1, 프로그래밍 1, 그래픽 1)에서 프로그래밍을 맡아 탑다운 슈팅 게임을 만들었다. 프로그래밍도 이때 처음 해 봤다. 처음 만든 게임을 끝까지 완성해 Steam에 무료 출시했다.

## 신경 쓴 점

<article class="point">

### 전등 시야 60도 판정

![Exterminator](../diary/images/portfolio/exterminator.png)

- **목표** 보고 있는 방향 60도 안의 적만 보이게 해 다른 탑다운 슈팅 게임과 다르게 만들었다
- **방법**
  - 적과 나 사이의 각도를 내적으로 구했다
  - 구한 각도로 적이 60도 안에 있는지 판정했다

노트 · [Exterminator](/diary/2026-11-24-exterminator/)

</article>

## 추가 경험

- 2023년 2월 27일 Steam에 무료로 출시하며 무료 게임 출시 과정을 경험했다 — [Exterminator](/diary/2026-11-24-exterminator/)
- 씬 전환처럼 하나만 바꿔도 모든 클래스를 고쳐야 하는 스파게티 코드 문제를 처음 인지했다 — [Exterminator](/diary/2026-11-24-exterminator/)
