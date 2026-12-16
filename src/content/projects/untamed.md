---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: UNTAMED
summary: 오디세이아를 소재로, 낮에 짓고 밤은 플레이어가 부르고 아침에 투자하는 로우폴리 탑다운 지략 디펜스
sourceHash: 3f96b0c23584392a
generatedAt: 2026-12-16
---

2인 팀에서 프로그래밍 전반을 맡아 구조와 규칙은 직접 정하고 구현은 Claude Code와 했다. 밸런스 수치가 계속 바뀌므로 수치를 바꿀 때 코드를 고치지 않는 것이 목표였다. 수치를 전역·레벨 표 두 장과 밸런스 창으로 모으고 부팅 검사로 빠진 줄을 막아, 수치 조정이 코드 수정 없이 표 에셋 한 파일 커밋으로 끝나게 했다.

## 신경 쓴 점

<article class="point">

### 밸런스 수치를 표 두 장으로 모으기

![밸런스 수치의 길](../diary/images/untamed/balance-tables.svg)

- **목표** 밸런스 수치는 계속 바뀐다. 수치를 바꿀 때 코드를 고치지 않는 것이 목표였다
- **방법**
  - 공통 수치는 전역 밸런스, 레벨마다 다른 수치는 레벨 밸런스에 뒀다
  - 밸런스 창 하나에서 표 두 장을 고치게 했다
  - 부팅 검사 K12~K14로 빠진 줄을 막았다
- **결과** **옮길 때 전역 373칸을 대조했고, 공격 쿨 배수를 고친 커밋은 표 에셋 한 파일 2줄이었다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

<article class="point">

### 위로만 의존하는 여섯 계층 구조

![의존 방향](../diary/images/untamed/layer-structure.svg)

- **목표** 폴더를 따라 한 길로 코드에 닿고, 흐름이 위에서 아래로 한 번에 읽히게 하려 했다
- **방법**
  - 여섯 계층은 위로만 의존하고 InGame은 OutGame을 참조하지 않는다
  - Update·코루틴 대신 R3·UniTask를 쓰고 구독은 수명에 묶었다
  - 레벨 순서는 IngameCoreLoop.Run이 await로 부르게 했다
- **결과** **게임 코드에 코루틴은 하나도 없고, 구독 220여 곳이 RegisterTo로 수명에 묶여 있다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

<article class="point">

### 실제 플레이를 명령으로 모는 검증 도구

```bash
unity-cli exec "return Aima.EditorTools.LevelCli.PlayLevel(\"level2\");"   # 레벨 하나를 곧장 Play
unity-cli exec "return Aima.EditorTools.PlayDriver.Pay(\"RB_East\");"      # 자리를 꾹 눌러 한 단계 짓기
unity-cli exec "return Aima.EditorTools.PlayDriver.CallNight();"           # 밤 부르기
unity-cli exec "return Aima.EditorTools.PlayDriver.Squads();"              # 부대 명부 보기
unity-cli exec "return Aima.EditorTools.FrameRecorder.Start(\"C:/tmp/frames\", 15);"   # 화면 녹화
```

- **목표** 고친 것은 빈 땅 시뮬레이션이 아니라 실제 플레이로 확인하는 것이 목표였다
- **방법**
  - PlayDriver 명령 37개로 플레이 중인 게임을 터미널에서 몰았다
  - LevelCli로 레벨을 곧장 열고 FrameRecorder로 화면을 떴다
  - 판정 규칙은 유닛 테스트 78파일 396개로 봤다
- **결과** **2레벨 밤 셋에서 발리스타 15발이 모두 맞는 것을 확인했고, 17분 플레이를 무인으로 녹화했다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

## 추가 경험

- 출시를 앞두고 쓰임을 재서 안 쓰는 에셋·코드와 패키지 7개를 걷어 내고 옛 기획 폴더를 저장소에서 내려 작업 폴더가 19GB에서 9.4GB가 됐다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 편집 모드 시험이 지운 오브젝트의 매 프레임 구독이 남아 에디터 프레임마다 예외를 내서(로그 25만 번), 주인이 사라지면 구독도 끝나는 FrameLoop.EveryFrame으로 바꿨다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 2026.11에 유닛을 다시 짜 Model·ViewModel은 순수 C#으로 두고 게임 오브젝트에는 View 하나만 붙였다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 활·방패의 콜라이더 크기는 코드에 적지 않고 그림의 렌더러 경계에서 재게 했다 — [UNTAMED](/diary/2026-12-16-untamed/)
