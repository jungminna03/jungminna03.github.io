# 포트폴리오 프로젝트를 AI 가 기술 노트로 만들기 — 설계

## 왜

포트폴리오에서 가장 중요한 건 프로젝트다. 읽는 사람(채용 담당자)은 프로젝트마다 **무엇을 했고 왜 했는지**를 먼저 알고 싶어 한다. 자세한 내용은 궁금할 때만 찾아본다.

지금 포트폴리오는 노트를 늘어놓기만 한다.

- 프로젝트 상세 종이가 그 프로젝트의 노트 본문을 **전부 이어 붙여** 보여 준다 (`src/components/papers/PortfolioPaper.astro` 의 `<template data-sheet-body>`). Project Arimu 는 노트 5개, 약 300줄이 종이 한 장에 들어가서 코드베이스 논문처럼 읽힌다.
- 프로젝트 소개는 가장 오래된 노트의 frontmatter 를 손으로 고쳐야 한다. 노트가 쌓여도 소개는 그대로다. 예를 들어 Arimu 의 summary 는 아직 "C++로 만들어 본 리듬 액션 게임"이다.
- 기술 스택은 일기 전체의 `skills` 에 `profile.skills` 를 더해서 모은다 (`buildPortfolio(entries, profile.skills)`). 프로젝트와 상관없는 노트나 프로필에만 적힌 기술도 섞인다.
- push 했을 때 도는 것은 배포(`deploy.yml`)뿐이다.

## 목표

1. **기술 노트와 프로젝트 포폴은 서로 다른 파일이다.** 기술 노트(`src/content/diary/`)는 사람이 쓰는 원본이고, 프로젝트 포폴(`src/content/projects/`)은 AI 가 노트를 읽고 만드는 결과물이다. 사람은 노트만 쓴다.
2. 기술 노트가 바뀐 채로 main 에 push 되면 GitHub Action 이 Claude API 로 **그 프로젝트의 포폴만** 다시 만들어 커밋하고 배포한다.
3. 프로젝트 포폴은 두괄식이다.
   - 소개 2~3문장: 무엇을 했고 왜 했는지, 대표 성과
   - `## 신경 쓴 점`: `-` 한 줄씩, 줄마다 자세한 기술 노트로 링크
   - `## 추가 경험`: `-` 한 줄씩, 줄마다 기술 노트로 링크
4. 포트폴리오 종이의 구성
   - 맨 위: 인적사항. 지금처럼 `config/profile.mjs` 에 고정한다 (바꾸지 않는다).
   - 기술 스택: 프로젝트의 기술 태그를 모아 분야별로 보여 준다.
   - 프로젝트 카드 → 상세 종이: 프로젝트 포폴 하나만 보여 준다. 노트 본문은 이어 붙이지 않는다.

## 하지 않는 것

- AI 는 기술 노트를 고치지 않는다. 노트를 옮기거나 쪼개지도 않는다. 지금 있는 "프로젝트 노트"(Deadlands·퐁퐁샷 등의 첫 노트)도 기술 노트로 그대로 둔다. 이 노트들은 링크 대상이 된다.
- 결과를 PR 로 받아 검토하는 흐름은 만들지 않는다. main 에 바로 커밋한다.
- 줄마다 기술 태그를 다는 것은 하지 않는다. 태그는 프로젝트 단위다.
- 일기 종이, 채용·트렌드 종이, 인적사항 카드는 바꾸지 않는다.

## 이러면 실패 (돌아가더라도)

- 프로젝트 포폴이 노트를 다시 요약한 긴 글이 된다. 소개가 길어지거나 한 줄이 문단이 되면 실패다.
- 노트에 없는 사실·수치·기술·기간이 들어간다. 이 글은 자소서의 근거다. 따로 적힌 두 사실을 "A 때문에 B" 로 이어 붙이는 것도 지어내는 것이다.
- 링크가 없는 노트를 가리킨다.
- Action 이 자기 커밋 때문에 다시 돌아서 끝없이 돈다.

## 정한 것

### 데이터: 무엇을 어디서 가져오나

| 항목 | 출처 | 누가 |
| --- | --- | --- |
| 프로젝트 묶음 | 노트 `project` (지금과 같음, 글자 하나까지 같아야 같은 프로젝트) | 사람 |
| `period` · `team` · `role` · `links` · `cover` | 노트 frontmatter. 지금 `buildPortfolio` 가 합치는 방식 그대로 | 사람 |
| `summary` (한 줄 정의: 무엇인지) | 프로젝트 포폴 frontmatter. 노트의 `summary` 는 AI 가 참고만 한다. 포폴 파일이 없을 때만 노트 값을 쓴다 | AI |
| 프로젝트 기술 태그 | 그 프로젝트 노트들의 `skills` 합집합 (빌드할 때 계산) | 사람 (AI 는 고르지 않음) |
| 소개 · 신경 쓴 점 · 추가 경험 | `src/content/projects/<slug>.md` | AI |

기간·팀·역할·링크처럼 틀리면 안 되는 값은 AI 를 거치지 않는다. AI 는 문장(summary·소개·목록)만 쓴다.

### 프로젝트 포폴 파일

`src/content/projects/<slug>.md` 에 프로젝트마다 하나씩 둔다. 새 content collection `projects` 를 만든다.

- `<slug>`: 그 프로젝트의 가장 오래된 노트 id 에서 앞의 날짜를 뗀 것. 예: `2026-11-24-pongpong-shot` → `pongpong-shot`. 한글 프로젝트 이름도 영문 파일 이름이 된다.
- 사람이 손으로 고쳐도 되지만, 그 프로젝트의 노트가 바뀌면 덮어쓴다. 파일 맨 위 주석에 그렇게 적는다.

```markdown
---
project: 'Deadlands : idle defense'
summary: …   # AI 가 쓴 한 줄 정의
sourceHash: 3f9c…            # 이 프로젝트 노트들(frontmatter+본문)의 해시. 바뀌었을 때만 다시 만든다
generatedAt: 2026-11-29
---

후임이 코드를 다 몰라도 콘텐츠를 늘릴 수 있게 SO·추상화로 설계했다. 인수인계 없이 넘겨받은 후임이 업데이트 2건을 진행했다. Google Play 에 출시해 3개월 운영했다.

## 신경 쓴 점

- 강화 카드는 Abstract 클래스 + 프리팹 상속으로 만들어, 새 카드가 기존 카드 시스템과 바로 맞물리게 했다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
- 적은 SO + 팩토리로 나눠, SO 하나로 새 적을 추가하게 했다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)

## 추가 경험

- Google Play 에 직접 출시하고 Unity Ads·IAP 로 BM 을 붙였다 — [Deadlands : idle defense](/diary/2026-11-24-deadlands-idle-defense/)
```

### 생성 스크립트: `npm run projects` (`scripts/projects/run.mjs`)

1. `loadDiary()` 로 노트를 읽어 `project` 별로 묶는다. draft 와 `project` 가 없는 노트는 뺀다.
2. 프로젝트마다 노트 전체로 `sourceHash` 를 계산한다. 기존 파일의 해시와 같으면 넘어간다. 그래서 git diff 를 보지 않아도 바뀐 프로젝트만 다시 만든다. 로컬에서 돌려도 똑같이 동작한다.
3. 다시 만들 프로젝트는 **매번 처음부터** 만든다. 이전 결과는 AI 에게 주지 않고 노트 전체만 준다.
4. AI 는 `generateObject` (`scripts/lib/ai.mjs`) 로 구조화된 결과를 돌려준다. 링크 마크다운은 AI 가 쓰지 않는다.
   ```
   { summary: string, intro: string, points: [{ text, note }], extras: [{ text, note }] }   // note = 노트 id
   ```
5. 스크립트가 검증한다. `note` 가 그 프로젝트의 노트 id 인지 보고, 아니면 그 줄을 버린다. summary 나 소개가 비었으면 그 프로젝트는 실패로 남기고 기존 파일을 그대로 둔다.
6. 검증한 결과로 마크다운을 직접 만들어 쓴다. 노트가 하나도 남지 않은 프로젝트(이름이 바뀐 경우 등)의 파일은 지운다.
7. 옵션: `--force` (해시를 무시하고 전부), `--project <이름>` (하나만).
8. API 키가 없으면 아무것도 바꾸지 않고 "키 없음" 만 찍고 끝난다 (다른 스크립트와 같음).

### AI 에게 주는 규칙 (system prompt)

- 노트에 적힌 것만 쓴다. 수치·기술·기간·인과를 더하지 않는다.
- summary 는 한 줄로, 이 프로젝트가 무엇이고 다른 것과 무엇이 다른지 쓴다 (장르·플랫폼·핵심 규칙). 내가 한 일은 쓰지 않는다. 노트 `summary` 가 있으면 참고하되, 노트 전체에 비해 낡았으면 새로 쓴다.
- 소개는 2~3문장. 첫 문장은 무엇을 했는지, 그다음은 왜 했는지·대표 성과. 노트의 `highlight` 를 대표 성과의 1순위 근거로 본다.
- 신경 쓴 점: 노트의 `## 신경 쓴 점` 과 작업 노트에서 한 일을 고른다. 한 줄은 "무엇을 → 왜 또는 결과". 중요한 순서로 최대 5줄 (상한은 구현하면서 조정해도 된다).
- 추가 경험: 노트의 `## 추가 경험`, 막혔던 점, 곁가지 작업(출시·저장·일정 등). 한 줄씩.
- 팀 프로젝트면 노트에 적힌 대로 내가 맡은 부분만 쓴다. AI 와 구현을 나눈 노트는 노트의 표현("구조는 내가 정했고 구현은 Claude Code") 을 지킨다.
- 말투는 기존 노트와 같은 `~했다` 평서문, 짧은 문장. 감상·다짐은 쓰지 않는다.
- 줄마다 근거가 된 노트 id 를 하나 단다.

### 포트폴리오 종이 (`PortfolioPaper.astro`)

- 인적사항 카드: 그대로 둔다.
- 기술 스택: 모든 프로젝트 기술 태그의 합집합을 `profile.skillGroups` 로 분야별로 나눈다. 프로젝트에 없는 기술은 보이지 않는다. 지금 `profile.skills` 에만 있는 R3 · Unity Test Framework · EnTT 는 사라진다 (사용자 확인). 그 기술을 쓴 노트가 생기면 다시 나온다. `profile.skills` 는 진하게 강조하는 데에만 쓴다 (지금은 집계에도 더한다).
- 프로젝트 카드: 커버, 이름, 기간·팀·역할, summary (무엇인지), 프로젝트 포폴 소개의 첫 문장 (무엇을 했는지), 기술 태그, 링크. 지금 카드에 뜨는 "첫 highlight" 는 소개로 바꾼다.
- 상세 종이: 머리(기간·이름·summary·태그·링크) + 프로젝트 포폴 본문. 노트 본문과 "핵심 성과" 상자는 넣지 않는다.
- 프로젝트 포폴 파일이 아직 없으면 (키가 없을 때, 생성이 실패했을 때) 상세 종이에 그 프로젝트의 노트 제목 목록을 링크로 보여 준다.
- 정렬은 지금과 같다 (진행 중 → 끝난 시점 최신순).

### GitHub Action: `.github/workflows/portfolio.yml`

```
on:
  push: { branches: [main], paths: ['src/content/diary/**'] }
  workflow_dispatch: { inputs: { force: boolean } }
concurrency: { group: portfolio, cancel-in-progress: false }
permissions: contents: write, actions: write
steps:
  checkout → setup-node 24 → npm ci
  npm run projects (-- --force)
  src/content/projects 가 바뀌었으면 커밋 "chore: 포트폴리오 갱신 — <프로젝트들>" → pull --rebase → push
  (항상) gh workflow run deploy.yml
```

- `GITHUB_TOKEN` 으로 한 push 는 다른 워크플로를 실행하지 않는다. 그래서 자기 커밋 때문에 다시 돌지 않고, 배포는 마지막 단계에서 직접 부른다 (`daily.yml` 과 같은 방식).
- `deploy.yml` 에 `paths-ignore: ['src/content/diary/**']` 를 더한다. 노트만 바뀐 push 는 portfolio.yml 이 끝난 뒤 한 번만 배포한다. 갱신 전 포트폴리오가 잠깐 배포되는 일이 없다. 코드와 노트가 함께 바뀐 push 는 두 번 배포되는데, 괜찮다.
- 생성이 실패해도 배포는 부른다. 노트 자체는 올라가야 한다. 워크플로는 실패로 표시해서 메일이 오게 한다.
- 비밀값은 기존 `ANTHROPIC_API_KEY`, 모델은 `CLAUDE_MODEL` 을 그대로 쓴다. 비용은 프로젝트 하나에 입력 약 1만~2만 토큰, 기본 Opus 5.5 기준 한 번에 $0.1 안팎이다.

### 같이 바꾸는 것

- `src/lib/portfolio.mjs`: `buildPortfolio` 의 기술 집계를 프로젝트 기준으로 바꾼다. `jobs` 의 적합도는 지금처럼 `profile.skills` 를 더한 목록을 계속 쓴다 (화면 집계와 나눈다).
- `npm run export` 의 `portfolio.md` (`renderBasePortfolio`): 프로젝트 포폴 파일이 있으면 그 소개·목록을 쓴다.
- `CLAUDE.md`·`README.md`: "프로젝트 노트가 곧 포트폴리오 칸" 이라는 설명을 바꾼다. 4번의 '쓰기 전에 묻기' 항목에서 summary·highlight 를 꼭 채울 칸으로 다루지 않는다 (summary 는 AI 가 쓰고, highlight 는 있으면 대표 성과의 근거가 된다). 노트는 지금처럼 쓰고 포폴은 push 하면 AI 가 만든다고 적는다. `src/content/projects/` 는 손으로 쓰지 않는다고 적는다. 노트를 쓴 세션이 끝날 때 `npm run projects` 를 로컬에서 돌리지는 않는다 (Action 이 한다).
- 처음 배포할 때 `workflow_dispatch` 를 `force` 로 한 번 돌려 모든 프로젝트의 포폴을 만든다.

## 방식 비교

| 방식 | 장점 | 단점 | 결정 |
| --- | --- | --- | --- |
| 프로젝트별 마크다운 (`src/content/projects/*.md`) | git 에서 읽기 쉽고, 급하면 손으로 고칠 수 있다 | 링크 검증을 따로 해야 한다 → 스크립트가 AI 결과를 구조화된 형태로 받아 검증한 뒤 마크다운을 만든다 | **채택** (사용자 선택) |
| 프로젝트 JSON (`src/data/projects.json`) | 칸별로 나뉘어 렌더링·검증이 쉽다 | 손으로 고치기 불편하고 diff 를 읽기 어렵다 | 제외 |
| 기존 프로젝트 노트를 AI 가 고침 | 파일이 늘지 않는다 | 사람이 쓴 노트를 AI 가 덮어쓴다. 기술 노트와 포폴이 섞인다 | 제외 (사용자: 둘은 아예 별개) |
| 빌드할 때마다 AI 호출 | 커밋이 필요 없다 | 배포마다 비용이 들고 결과가 흔들린다. 키가 없으면 빌드가 깨진다 | 제외 |

갱신 방식: **매번 처음부터 다시 쓴다** (사용자 선택). 이전 결과를 주고 바뀐 줄만 고치게 하는 방식은 diff 가 작지만, 노트 전체와 어긋난 문장이 남을 수 있어서 택하지 않았다.

## 만드는 사람에게 맡기는 것

- 해시 계산 방식, 프롬프트 문구, 줄 수 상한의 정확한 값
- 상세 종이·카드의 CSS (기존 `prose`·`chips`·`highlight` 스타일을 재사용한다. 제목 아래 설명 문구는 넣지 않는다)
- 테스트: 묶기·해시·검증·마크다운 렌더링은 `node --test` 로, AI 는 `setClient` 로 가짜 클라이언트를 넣는다
- 프로젝트 포폴 파일이 가리키는 노트 id 가 없으면 빌드를 실패시킬지, 경고만 할지
