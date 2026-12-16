---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: UNTAMED
summary: 오디세이아를 소재로 한 로우폴리 탑다운 지략 디펜스. 낮에 짓고, 밤은 플레이어가 부르고, 아침에 투자한다.
sourceHash: 3f96b0c23584392a
generatedAt: 2026-12-16
---

2인 팀에서 프로그래밍 전반을 맡아 Unity·C#으로 만들고 있다. 구조와 규칙은 직접 정해 CLAUDE.md에 적었고, 구현은 Claude Code와 했다. 계속 바뀌는 밸런스 수치를 전역·레벨 표 두 장과 밸런스 창으로 모으고 부팅 검사로 빠진 줄을 막아, 수치 조정이 코드 수정 없이 표 에셋 한 파일 커밋으로 끝나게 했다.

## 신경 쓴 점

<article class="point">

### 밸런스 수치를 표 두 장으로

![밸런스 수치의 길](../diary/images/untamed/balance-tables.svg)

- **목표** 계속 바뀌는 밸런스 수치를 코드를 고치지 않고 바꾸는 것이 목표였다
- **방법**
  - 공통 수치는 전역 밸런스, 레벨별 수치는 레벨 밸런스에 뒀다
  - 밸런스 창은 숫자를 모르고 표의 칸을 돌며 그린다
  - 부팅 검사 K12~K14로 빠진 줄을 Play 전에 막는다
- **결과** **전역 373칸을 대조해 옮겼고, 쿨 배수 조정 커밋은 표 한 파일 2줄이었다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

<article class="point">

### 위로만 의존하는 6계층 구조

![의존 방향](../diary/images/untamed/layer-structure.svg)

- **목표** 기능 이름만으로 코드에 닿고 흐름이 위에서 아래로 읽히게 하려 했다
- **방법**
  - Service부터 View까지 6계층, 의존은 위로만 한다
  - asmdef 참조라 InGame이 OutGame을 보면 컴파일이 안 된다
  - Update·코루틴 대신 R3·UniTask, 레벨 흐름은 await로 부른다
- **결과** **코루틴은 0곳이고, 구독 220여 곳이 RegisterTo로 수명에 묶였다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

<article class="point">

### 플레이를 명령으로 모는 검증 도구

```bash
unity-cli exec "return Aima.EditorTools.LevelCli.PlayLevel(\"level2\");"   # 레벨 하나를 곧장 Play
unity-cli exec "return Aima.EditorTools.PlayDriver.Pay(\"RB_East\");"      # 자리를 꾹 눌러 한 단계 짓기
unity-cli exec "return Aima.EditorTools.PlayDriver.CallNight();"           # 밤 부르기
unity-cli exec "return Aima.EditorTools.PlayDriver.Squads();"              # 부대 명부 보기
unity-cli exec "return Aima.EditorTools.FrameRecorder.Start(\"C:/tmp/frames\", 15);"   # 화면 녹화
```

- **목표** 빈 땅 시뮬레이션이 놓친 문제를 실제 플레이로 확인하려 했다
- **방법**
  - PlayDriver 명령 37개로 터미널에서 게임을 몬다
  - FrameRecorder는 PNG 굽기·쓰기를 스레드로 넘긴다
  - 판정 규칙은 유닛 테스트 396개로 본다
- **결과** **화살 통과 버그 수정 후 2레벨 밤 셋에서 발리스타 15발 명중을 확인했다**

노트 · [UNTAMED](/diary/2026-12-16-untamed/)

</article>

## 추가 경험

- 캠페인을 제목 화면부터 명령으로 몰아 17분 플레이를 무인으로 녹화했다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 출시를 앞두고 쓰임을 거슬러 재서 안 쓰는 에셋·코드와 패키지 7개(파일 4,122개·566MB)를 걷어 내고 옛 기획 폴더를 내려 작업 폴더가 19GB에서 9.4GB가 됐다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 2026.11에 유닛을 다시 짜 Model·ViewModel은 순수 C#으로 두고 게임 오브젝트에는 View 하나만 붙였다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 활·방패 콜라이더를 그림의 렌더러 경계에서 재서 크기 숫자도 코드에 적지 않았다 — [UNTAMED](/diary/2026-12-16-untamed/)
- 편집 모드 시험이 지운 오브젝트의 구독이 남아 예외 로그가 25만 번 나와, 주인이 사라지면 구독도 끝나는 FrameLoop.EveryFrame으로 바꿨다 — [UNTAMED](/diary/2026-12-16-untamed/)
