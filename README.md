# KEN's Atelier

공방 작업대에서 종이를 뒤지는 픽셀 게임 스타일 개인 페이지. 벽 선반의 물건(블로그 · 공부 · 취업 · 트렌드 분석)을 집으면 그것이 책상에 떨어지고, 삐져나온 견출지로 칸을 찾는다. 블로그는 판에 겹쳐 놓은 종이(누르면 맨 앞으로 올라온다), 공부는 펼친 책, 취업은 서류가방 위에 얹은 종이, 트렌드 분석은 재단 매트 위의 신문이다. 옆 뭉치는 화면 끝에 삐져나온 종이나 ← → 키, 스와이프로 끌어온다.

| 종이 | 하는 일 | 데이터 |
| --- | --- | --- |
| 블로그 (첫 화면, `/diary/`) | 기술 일기 게시판. 색 견출지(태그)를 고르면 그 태그의 글만 쓴 순서대로 1. 2. 3. … | `src/content/diary/*.md` |
| 공부 › 기술 독서 (`/reading/`) | 안 읽은 게임 회사 기술 글을 AI 가 하나 골라 요약, 이해됐는지 답하면 다음 글 + 내 감상문 | 추천은 `src/data/reading.json` (답할 때마다), 감상문은 `src/content/reading/*.md` |
| 공부 › 알고리즘 (`/algorithm/`) | 엣코더 기출에서 수준에 맞는 문제를 하나씩 + 엣코더 성장일기 (쓴 순서대로 번호) | 문제는 `src/data/algorithm.json` (답할 때마다), 일기는 `src/content/diary/*.md` 가운데 `알고리즘` 이나 `엣코더` 태그가 있는 글 |
| 공부 › 기획/그래픽 독서 (`/design-reading/`) | 기술 독서와 같은 방식으로 게임 기획 · 그래픽 글 | `src/data/reading-design.json`, 감상문은 `src/content/reading/*.md` (`shelf: design`) |
| 취업 › 포트폴리오 (`/portfolio/`) | 인적사항(고정) + 프로젝트 기술 태그를 모은 기술 스택 + AI 가 기술 노트로 만든 프로젝트 포폴, PDF 저장 | 노트가 바뀐 push 마다 |
| 취업 › 자소서 (`/cover-letter/`) | 회사마다 한 편씩 접어 두고, 손으로 쓴 그대로 (줄바꿈도 그대로 보인다). 문항은 `<details>` 로 접고, `<details 미완>` 이면 미완 표시. 그 아래에 특강 같은 메모 | `src/content/letters/*.md` (`title` 은 회사 이름), 메모는 `src/content/letters/notes/*.md` |
| 취업 › 채용 추천 (`/jobs/`) | 일본·해외 게임사 공고마다 **적합도(잘 맞음·검토·안 맞음)와 이유**, AI 가 적정·상향·관심 3곳 추천 | `src/data/jobs.json` (매일) |
| 취업 › 이력서 (`/resume/`) | 워드 · PDF 양식을 놓으면 AI 가 빈칸을 찾아 채운다. 고쳐서 같은 양식 그대로 내려받기 | 프로필 · 포폴 · 자소서 + 브라우저에만 저장하는 내 정보 |
| 트렌드 분석 › 게임 트렌드 (`/trends/`) | 스팀 신작 장르 분석·추정 매출·유튜브 화제성 + 전체 시장, AI 가 결론과 흐름의 원인(웹 검색 조사)을 쓰고 "만들어 볼 게임" 제안 | `src/data/trends.json` (`새로 분석하기` 돋보기를 누를 때) |
| 트렌드 분석 › 기술 트렌드 (`/tech/`) | 오늘의 GitHub 트렌딩 저장소와 AI 논문 카드 | `src/data/technews.json` (매일) |

여기에 `npm run export` 로 **포트폴리오·자소서(한국어 / 일본어 ES / 영어 커버레터)** 를 Markdown 으로 뽑는다.

주소마다 자기 종이만 HTML 에 담고 나머지는 화면이 뜬 뒤 가져온다. AI·검색 엔진용으로 `/llms.txt`(페이지 주소 + 프로젝트 포폴 전문 + 일기 목록) · `/sitemap.xml` · `/robots.txt` 를 빌드 때 만든다.

## 시작하기

```bash
npm install
npm run dev        # http://localhost:4321
```

내 정보는 [`config/profile.mjs`](config/profile.mjs) — 이름, 희망 직무, 경력, 언어, 기술, 관심 기업. 공고 적합도와 AI 추천·자소서가 모두 이 값을 기준으로 한다.
이 파일은 공개 레포에 그대로 보이니 공개해도 되는 정보만 적는다.

## 배포 · 자동화

- `main` 에 push 하면 [`deploy.yml`](.github/workflows/deploy.yml) 이 GitHub Pages 에 배포한다 (Settings → Pages → Source: GitHub Actions).
- [`daily.yml`](.github/workflows/daily.yml) 이 매일 07:00 (KST) 에 `npm run jobs` → `npm run technews` 를 돌리고, 바뀐 데이터를 커밋한 뒤 배포한다.
- 게임 트렌드는 자동으로 돌지 않는다. 리포트 옆 돋보기를 누르면 [`trends.yml`](.github/workflows/trends.yml) 이 돈다.
- 한 단계가 실패해도 다른 단계는 계속 돌고, 워크플로는 실패로 표시돼서 GitHub 가 메일로 알려준다.

**Settings → Secrets and variables → Actions** (전부 선택. 없으면 그 기능만 빠지고 나머지는 돈다)

| 이름 | 종류 | 켜지는 것 |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Secret | AI 공고 추천·공고별 적합도 설명, 트렌드 인사이트·게임 아이디어 ([키 발급](https://platform.claude.com/)) |
| `YOUTUBE_API_KEY` | Secret | 트렌드의 유튜브 화제성 ([Google Cloud 콘솔](https://console.cloud.google.com/)에서 YouTube Data API v3 사용 설정 → API 키, 무료 쿼터로 충분) |
| `CLAUDE_MODEL` | Variable | 모델 변경 (비워두면 `claude-opus-5-5`). 게임 트렌드 · 기술 독서 · 알고리즘은 각자 설정 파일의 `model` |

로컬에서 AI·유튜브를 쓰려면 `.env.example` 을 `.env` 로 복사해서 키를 넣는다 (`.env` 는 커밋되지 않음).

## 글쓰기 (잉크병)

블로그와 알고리즘 옆의 잉크병(**글쓰기**)이 GitHub 의 새 파일 화면을 frontmatter 를 채운 채로 연다. 제목과 본문만 쓰고 커밋하면 몇 분 뒤 올라온다. 글은 모두 `src/content/diary/` 에 들어가고, 파일 이름은 쓴 시각(`2026-12-29-1530.md`)으로 채워진다. 이것이 주소가 된다.

| 누른 곳 | 채워지는 것 |
| --- | --- |
| 블로그 | `title` · `date`. 프로젝트 태그를 고른 채면 + `project` (포폴에 반영된다), 다른 태그면 + `tags` |
| 알고리즘 | + `tags: ["알고리즘","엣코더"]`. 다른 태그를 고른 채면 엣코더 대신 그 태그. 오늘의 문제나 지난 문제 옆이면 제목과 문제 링크까지 |

- 색 견출지는 저절로 생긴다: `tags` 에 적은 태그는 글이 하나만 있어도, 프로젝트는 글이 둘 이상일 때.
- 규칙: [`src/lib/blog.mjs`](src/lib/blog.mjs)

## 기술 일기 → 포트폴리오 · 자소서

`src/content/diary/` 에 `2026-11-24-object-pooling.md` 처럼 만든다 (예시: [`2026-11-24-diary-guide.md`](src/content/diary/2026-11-24-diary-guide.md), `draft: true` 라 배포본엔 안 나옴).

```markdown
---
title: 오브젝트 풀링으로 GC 스파이크 잡기
date: 2026-11-24
project: 탄막 슈팅 개인 프로젝트   # 포트폴리오에서 프로젝트별로 묶임
skills: [Unity, C#, Profiler]     # 기술 스택 집계 · 공고 적합도
highlight: 풀링 도입으로 GC Alloc 2.1KB → 0B, 프레임 드랍 해결   # '핵심 성과' · 자소서 근거
---

문제 → 시도 → 결과 순서로 쓰면 자소서로 잘 바뀐다.
```

프로젝트의 첫 노트에는 프로젝트의 사실 값도 함께 적는다. 포트폴리오의 프로젝트 카드에 그대로 나온다 (모두 선택).

```yaml
summary: 탄막을 스치면 점수가 오르는 2D 슈팅 게임   # 한 줄 정의 (AI 가 포폴 정의를 쓸 때 참고)
period: 2026.09 – 진행 중
team: 1인 개발                                     # 팀 규모
role: 프로그래밍 전반                               # 내가 맡은 일
cover: ./images/shooting/cover.png                 # 카드 이미지
links:                                             # 결과물 링크 (카드와 상세 종이에 테이프로)
  Steam: https://store.steampowered.com/app/…
  영상: https://youtu.be/…
```

### 프로젝트 포폴 (AI)

노트가 바뀐 채로 `main` 에 push 하면 [`portfolio.yml`](.github/workflows/portfolio.yml) 이 `npm run projects` 로 **그 프로젝트의 포폴** `src/content/projects/<slug>.md` 를 다시 만들어 커밋하고 배포한다. 노트만 바뀐 push 는 `deploy.yml` 이 건너뛰고, 포폴을 만든 뒤 한 번 배포한다. 생성 규칙(`scripts/projects`)이 바뀐 push 도 portfolio.yml 을 돌린다.

- AI 는 그 프로젝트의 노트를 모두 읽고 **보여 줄 만한 것만 골라** 한 줄 정의, 두괄식 소개 2~3문장, `신경 쓴 점` 카드(최대 3장)·`추가 경험` 목록을 쓴다. 카드와 줄마다 근거 노트 1~3개로 링크한다. 뽑히지 않은 노트는 기술 일기에만 남는다.
- 신경 쓴 점 카드는 한 장이 한 화면에 들어온다: 제목 · 그림 또는 코드 · 목표 · 방법(3줄까지) · 결과. 카드는 주제 단위라 여러 노트를 합치거나 노트 하나를 여러 장으로 나눈다. 그림·코드는 노트 본문의 그림과 15줄 이내 코드 블록에 붙인 번호(V1, V2 …)로 AI 가 고르고, 내용은 노트에서 그대로 가져온다 (AI 가 코드를 옮겨 쓰지 않는다).
- 기간·팀·역할·링크·커버는 AI 를 거치지 않고 노트 frontmatter 값을 쓴다. 프로젝트 기술 태그는 포폴에 링크된 노트들의 `skills` 를 합친 것이고, 포트폴리오의 기술 스택은 그 태그를 `skillGroups` 분야별로 모은 것이다.
- 노트(frontmatter+본문)의 해시가 바뀐 프로젝트만, 매번 처음부터 다시 만든다. 포폴 파일은 손으로 고쳐도 다음 생성 때 덮어쓴다.
- 지금 전부 다시: Actions → Portfolio → Run workflow 에서 `force`. 로컬: `npm run projects -- --force` 또는 `--project <이름>` (`.env` 에 키 필요).
- 비용: 프로젝트 하나에 한 번 호출. 실제 토큰은 Actions 로그의 `[AI] … 입력 / 출력 토큰` 줄.

- 이미지는 `src/content/diary/images/<프로젝트>/` 에 넣고 `![설명](./images/<프로젝트>/파일.png)` 로 쓴다. 빌드할 때 WebP 로 줄어든다.
- 포트폴리오 종이의 `PDF로 저장` 은 브라우저 인쇄를 쓴다 (보이는 종이만 인쇄됨).
- `npm run export` 결과는 `exports/` 에 생기고, 이 폴더는 커밋되지 않는다.

| 명령 | 결과 |
| --- | --- |
| `npm run export` | `portfolio.md` (AI 없이) + `portfolio.ko.md` · `cover-letter.ko.md` |
| `npm run export -- --lang ja` | 일본어 포트폴리오 + ES (志望動機 · 自己PR · ガクチカ) |
| `npm run export -- --lang en` | 영어 포트폴리오 + 커버레터 |
| `npm run export -- --rec reach` | 오늘 추천된 '상향 지원' 공고에 맞춰서 (`match` · `reach` · `interest`) |
| `npm run export -- --job <id>` | 특정 공고에 맞춰서 (id 는 `src/data/jobs.json`) |
| `npm run export -- --questions q.txt` | 문항 직접 지정 (한 줄에 하나, 예: `지원 동기 (1000자)`) |

AI 에게는 일기에 없는 경력·수치를 지어내지 말고 근거가 부족하면 `[확인 필요]` 로 표시하라고 지시해 두었다. 제출 전에 사실관계와 글자 수(문항마다 표시됨)는 직접 확인할 것.

## 채용 추천

설정: [`config/jobs.mjs`](config/jobs.mjs)

- **적합도**는 공고마다 매긴다. 기준은 `config/profile.mjs` 의 희망 직무(1순위)·경력·기술과 기술 일기의 `skills`.
  - 시니어·리드는 신입에게 '안 맞음', 아트·비개발 직군도 '안 맞음'.
  - 희망 직무가 아니어도 툴·엔진·서버처럼 포트폴리오 근거(기술 일치)가 있으면 '검토'.
  - 직무명에 다른 엔진(예: 언리얼)이 박혀 있으면 감점.
  - `ANTHROPIC_API_KEY` 가 있으면 AI 가 공고 본문까지 읽고 다시 매기며 이유를 한 줄로 쓴다 (목록에 `AI` 표시).
- **링크드인·마이나비는 자동으로 긁지 않는다.** 링크드인 이용약관과 [마이나비 사이트 정책](https://job.mynavi.jp/sitepolicy/index.html) 모두 크롤러로 게재 정보를 가져가는 걸 금지한다.
  두 사이트의 '새 공고 알림 메일'을 켜두고, 괜찮은 공고를 `manual` 에 옮겨 적으면 추천·적합도 대상이 된다.
  일본 게임사의 신졸(新卒) 채용은 대부분 공식 API 가 없어서 이 방법이 가장 확실하다.
- **자동 수집**은 회사가 채용 페이지용으로 공개한 공식 API(Greenhouse · Lever · SmartRecruiters · Ashby)와 HRMOS 공개 채용 페이지를 쓴다.
  회사 추가: 채용 페이지 주소의 ID 를 `companies` 에 넣는다 (`boards.greenhouse.io/<id>` 등).
- 필터: `locations` (기본은 일본 지명), `roles` (개발·기술직 + 인턴/신졸), `exclude`. 해외 전체를 보려면 `locations: []`.

## 이력서

1. **내 정보** 를 펼쳐 생년월일 · 주소 · 증명사진 같은 값과 Claude API 키를 한 번 적는다. 공개 저장소에 둘 수 없는 값이라 이 브라우저(localStorage)에만 남는다. 다른 컴퓨터에서는 다시 적는다.
2. **양식 넣기** (끌어다 놓아도 된다) → 잉크병 **채우기** → 칸마다 `채움` · `초안` · `비어 있음` 도장을 보고 고친다 → 봉투 **내려받기**.

- API 키는 [Console](https://platform.claude.com/) 에서 이력서용으로 따로 만들고 한도를 걸어 둔다. 이 페이지에서 `api.anthropic.com` 으로 바로 보내는 데만 쓴다.
- AI 에 보내는 것: 양식의 글(PDF 는 쪽 그림도), 이미 공개된 프로필 · 포폴 · 자소서 (`/resume-facts.json`), 파일 이름. 내 정보는 보내지 않는다. AI 는 `{birth.y}年` 같은 자리표시만 쓰고 실제 값은 브라우저에서 넣는다 (`src/lib/resume/mine.mjs`). 양식에 이미 적혀 있던 글은 그대로 가니 빈 양식을 넣는다.
- 자료에 없는 것(취미, 좋아하는 게임 등)은 지어내지 않고 비워 둔다. 새로 쓴 글에는 `초안` 도장이 찍힌다.
- 워드는 칸의 글만 바꾸고 글꼴 · 표는 그대로 둔다. 입력칸이 있는 PDF 는 거기에 적고, 없으면 그려진 표와 밑줄을 찾아 글을 얹는다. 얹은 글은 미리보기에서 잡아끌어 옮긴다. 칸이나 밑줄이 없는 자리(`年 月 日現在` 등)는 채우지 못한다.
- `.doc` · `.hwp` 는 `.docx` 나 PDF 로 저장해서 넣는다.

## 게임 트렌드

설정: [`config/trends.mjs`](config/trends.mjs) — 기간(기본 30일), 분석할 장르 태그, 추정 매출 계수, AI 모델 (`claude-opus-5-6`).

- **새로 분석하기**: 돋보기를 누르면 메모지에 적은 개선사항을 담은 GitHub 이슈 화면이 열린다. 올리면 [`trends.yml`](.github/workflows/trends.yml) 이 숫자를 새로 모으고 개선사항을 반영해 글을 쓴 뒤 배포하고 이슈를 닫는다 (저장소 주인이 연 이슈만 받는다, 약 15분). 도는 동안 돋보기가 `분석 중…` 이 되고, 배포되면 화면이 새 리포트로 바뀐다.
  개선사항은 리포트에 저장돼서 다음에도 칸에 들어 있다. 이어서 고치거나 지우면 된다. 이슈와 리포트 파일 모두 공개된다. AI 가 쓰는 글에 반영되고, 그래프로 보여 달라고 하면 숫자를 찾아 원형·막대 그래프를 결론 아래에 넣는다 ([`charts.mjs`](scripts/trends/charts.mjs)). 있던 표나 화면 배치는 바뀌지 않는다.
  글은 그대로 두고 그래프만 새로 만들려면 Actions → Trends → Run workflow 에서 `charts_only` 를 켠다.
- 분석에 실패하면 지난 리포트를 그대로 둔다. Actions → Trends 의 실패한 실행을 Re-run 하면 같은 개선사항으로 다시 분석한다.

- **대작 출시 · 평가**: Claude 가 웹 검색으로 최근 45일 안에 나온 대작(GTA6 같은 AAA·화제작)의 평론가/유저 점수, 스팀 평가, 방송 최고 동시 시청자 수, 판매 발표를 조사하고 출처 링크와 함께 정리한다. 곧 나올 대작도 함께.
  숫자는 기사·집계 사이트 기준이라 출처마다 다를 수 있고, 출처 링크는 실제 검색 결과에 나온 URL 만 남긴다. `ANTHROPIC_API_KEY` 가 없으면 이 칸은 나오지 않는다.
- **인디 시장**: 최근 30일 스팀 신작(하루 150~200개) 중 Indie 태그 게임을 장르별로 집계한다.
  출시 수(경쟁), 리뷰 10개 이상 받은 비율, 추정 매출 합·중앙값, **출시 1개당 추정 매출(수요)**, 유튜브 화제성, 대표작.
  '기회 장르'는 표본이 너무 작은 장르를 빼고 1개당 추정 매출이 높은 순이다.
- **전체 시장**: 스팀 주간 매출 TOP(전 세계)·동시 접속 TOP(신작·무료·인디 비중, 상위 장르), 일본 App Store 게임 매출 TOP.
- **결론 · 흐름과 원인**: 두 단계로 만든다.
  1. 원인 조사: AI 가 데이터에서 눈에 띄는 흐름 5~6개를 골라, 왜 그렇게 됐는지(히트작이 뜬 계기, 장르가 몰린 이유, 대작·정책의 영향)를 웹 검색으로 조사한다 (검색 최대 20회, `analysis.maxSearches`).
  2. 분석: 데이터 + 조사 메모 + 대작 현황 + 지난 분석과의 숫자 비교로 리포트 전체 결론, 인디·전체 시장의 결론과 흐름(근거 숫자 → 왜)을 쓴다. 원인마다 웹 자료로 **확인**했는지 데이터로 **추정**했는지 표시하고, 확인한 원인에는 출처 링크를 단다 (실제 검색에 나온 URL 만).
- **만들어 볼 게임**: 위 흐름과 원인 + 내 프로필로 'Unity 1인 개발로 6~12개월 안에 첫 버전을 낼 수 있는' 방향 3개를 근거 숫자와 함께 제안한다.
  키가 없으면 데이터상 기회 장르를 보여준다.
- **추정 매출 = 리뷰 수 × 30 × 출시가 × 0.7** (Boxleiter 방식). 실제 매출은 공개되지 않으므로 장르·게임 간 비교용으로만 본다. 보유자 수는 SteamSpy 추정.
- 데이터: Steam 공식 API(키 불필요), 출시일 순 신작 목록만 스토어 검색 페이지 사용(요청 사이 2초 쉬고, 막히면 기다렸다 재시도), SteamSpy, Apple RSS, YouTube Data API.
- 로컬에서: `TREND_NOTES="개선사항" npm run trends`.

## 기술 트렌드

설정: [`config/technews.mjs`](config/technews.mjs) — 원본 카드뉴스 서버 주소, 보여줄 날짜 수(기본 7일).

- 매일 아침 `npm run technews` 가 원본 카드뉴스 서버의 `data/dates.json` · `data/<날짜>.json` 을 가져와 `src/data/technews.json` 으로 저장한다 (README·초록 원문 같은 큰 필드는 버림).
- GitHub 트렌딩 저장소 · 오늘의 논문 · 주목받는 논문을 날짜별로 보여주고, 카드를 누르면 상세 종이가 올라온다.
- 원본 서버가 꺼져 있으면 어제 데이터를 그대로 둔다. 받아 둔 파일로 만들기: `npm run technews -- --from <폴더>`.

## 기술 독서 · 기획/그래픽 독서

둘은 같은 방식으로 돌고 기록만 따로다. 설정: [`config/reading.mjs`](config/reading.mjs) — 책장(`shelves`)마다 출처와 고르는 기준, 모델, 이해 안 된 글을 다시 보여 줄 간격(기본 5편).

- 글 옆 고무도장 **이해됐어요 · 이해 안 됐어요** 가 내용을 채운 GitHub 이슈 화면을 연다. 올리면 [`reading.yml`](.github/workflows/reading.yml) 이 답을 적고 다음 글을 골라 배포한 뒤 이슈를 닫는다 (저장소 주인이 연 이슈만 받는다). 답하기 전에는 다음 글로 넘어가지 않는다.
- 이해된 글은 다시 나오지 않는다. 이해 안 된 글은 다른 글을 5편 본 뒤 다시 나온다. 지난 글에서도 답을 바꿀 수 있다.
- 다음 글을 고를 때 `npm run reading` 이 [QualiArts](https://technote.qualiarts.jp/) · [Bandai Namco Studios 개발 비화](https://www.bandainamcostudios.com/behind-the-game) · [Cygames](https://tech.cygames.co.jp/) (기획/그래픽은 [ゲームメーカーズ](https://gamemakers.jp/) 의 기획 · 그래픽 분야 RSS) 의 새 글을 목록(`articles`)에 더하고, **안 읽었고 추천한 적도 없는 글** 하나를 골라 본문을 읽고 요약한다. 다 떨어지면 이해됐다고 답하지 않은 글을 오래된 것부터 다시 추천한다.
- **감상문이 있으면 읽은 글이다.** 글 옆 잉크병(`감상문 쓰기`)이 GitHub 의 새 파일 화면을 frontmatter 를 채운 채로 연다. 본문만 쓰고 커밋하면 배포되고 `읽음` 도장이 찍힌다.
- 추천받지 않은 글도 같은 형식으로 쓰면 지난 글에 들어가고 추천에서 빠진다.

```markdown
---
title: "글 제목"
url: https://tech.cygames.co.jp/archives/3417/
date: 2026-12-24   # 읽은 날
shelf: design      # 기획/그래픽 독서일 때만
---

감상문
```

- 다음 글을 못 골랐을 때: Actions → Reading 의 실패한 실행을 Re-run.
- 출처 추가: `scripts/reading/sources.mjs` 에 목록·본문 어댑터를 만들고 `config/reading.mjs` 의 책장 `sources` 에 넣는다.

## 알고리즘 (오늘의 문제)

설정: [`config/algorithm.mjs`](config/algorithm.mjs) — 시작 난이도, 오르내리는 폭, 못 푼 문제를 다시 낼 간격, 모델.

- 문제는 엣코더 ABC 기출(212회부터)에서 [AtCoder Problems](https://kenkoooo.com/atcoder/) 의 난이도를 보고 고른다. 문제 글은 옮기지 않고 링크하며, 무엇을 구하는지 한두 문장만 적는다.
- 고무도장 **풀었어요 · 못 풀었어요** 가 기술 독서와 같은 방식으로 이슈를 연다 (`reading.yml`). 풀면 다음 문제가 60 어려워지고, 못 풀면 60 쉬워진다. 못 푼 문제는 다른 문제를 5개 본 뒤에 다시 나온다.
- **실마리** 셋은 AI 가 공식 해설을 읽고 쓴다: 먼저 눈여겨볼 것 → 거기서 떠올릴 생각 → 풀이의 핵심. 접혀 있어서 막힐 때 하나씩 편다.
- 본문에 문제 주소가 있는 일기는 그 문제의 **내 풀이** 로 이어진다. 잉크병이 링크를 채워 준다.

## 비용 (Claude API)

기본 모델 `claude-opus-5-5` ($4 / $20 per 1M tokens) 기준 대략적인 예상치:

- 공고 추천·적합도: 후보·프로필·일기가 바뀐 날만 호출 — 한 번에 $0.1~0.3
- 게임 트렌드: 새로 분석할 때마다, Opus 5.6 ($4 / $20) — 한 번에 약 $10 (2026-12-28 실행의 토큰 수로 계산: 입력 약 225만 · 출력 약 6만). 검색한 만큼 읽는 양이 달라져서 실행마다 차이가 크다
  - 원인 조사(웹 검색 최대 20회 + 검색 결과 읽기)와 분석: 약 $4.9 (입력 약 104만 · 출력 2.8만 토큰)
  - 대작 출시·평가 조사: 약 $5.4 (웹 검색 최대 15회 + 빈칸 채우기, 입력 약 121만 · 출력 2.9만 토큰). 웹 검색은 $10 / 1,000회
  - 개선사항이 원하는 그래프: 약 $1 (웹 검색 최대 6회). 그래프를 원하지 않으면 거의 0
- 기술 독서 · 기획/그래픽 독서: 답할 때마다(다시 보는 글은 0), Sonnet 5.5 — 글 고르기(제목 약 250개)와 요약 두 번 호출, 한 번에 약 $0.07. 첫 실행(2026-12-24)은 입력 3.2만 · 출력 0.1만 토큰이었다
- 알고리즘: 답할 때마다(다시 푸는 문제는 0), Opus 5.6 — 실마리 한 번 호출
- 이력서 채우기: 한 번에 약 $0.2~0.4, Opus 5.6 ($4 / $20) — 입력 약 3만 토큰으로 어림한 값이고 내 API 키로 나간다
- `npm run export` 1회: 일기 양에 따라 $0.2~1

실제 사용량은 Actions 로그의 `[AI] … 입력 / 출력 토큰` 줄에서 확인할 수 있다.
줄이려면 `CLAUDE_MODEL` 을 `claude-sonnet-5-5` ($2 / $10) 나 `claude-haiku-5-5` ($0.10 / $0.50) 로 바꾼다.
안전 분류기가 요청을 거절하면 서버가 대체 모델로 자동 재시도하도록(`fallbacks: "default"`) 설정되어 있다.

## 디자인

- 제목·이름표: [Galmuri11](https://github.com/quiple/galmuri) (픽셀 폰트, SIL OFL — `src/assets/fonts/Galmuri-OFL.md`), 본문: 마비노기 클래식체
- 나무 책상 · 벽 · 종이 결 · 목장갑 커서: `src/assets/desk/*.png`. 선반의 물건과 도구는 `src/lib/sprites.ts` 의 글자 그림
- 이력서 PDF 에 적는 글꼴: [IBM Plex Sans JP · KR](https://github.com/IBM/plex) (SIL OFL — `public/fonts/IBMPlexSans-OFL.txt`). 쓴 글자만 PDF 에 담는다
- 소품·아이콘: [`src/lib/sprites.ts`](src/lib/sprites.ts) 에 글자 격자로 그린 픽셀 아트 (`Sprite.astro` 가 SVG 로 그림)
- 움직임: `src/lib/bench.ts` (OS 의 '동작 줄이기' 설정이면 꺼짐)

## 명령어

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 (초안 일기도 보임) |
| `npm run build` / `preview` | 배포용 빌드 / 빌드 결과 미리보기 |
| `npm run check` | 타입 검사 |
| `npm test` | 스크립트 테스트 |
| `npm run jobs` | 공고 수집 + 적합도 + AI 추천 |
| `npm run trends` | 게임 트렌드 분석 (평소엔 사이트에서) |
| `npm run reading` | 답한 뒤 다음에 읽을 기술 글 추천 + 요약 |
| `npm run algorithm` | 답한 뒤 다음에 풀 엣코더 문제 + 실마리 |
| `npm run projects` | 기술 노트 → 프로젝트 포폴 (AI) |
| `npm run export` | 포트폴리오 · 자소서 |

## 구조

```
config/                  ← 직접 고치는 설정
  profile.mjs              나에 대한 정보 (적합도·추천·자소서 기준)
  jobs.mjs                 채용 공고 소스 · 필터 · 직접 추가한 공고
  trends.mjs               트렌드 분석 기간 · 장르 · 계수
  reading.mjs              기술 독서 · 기획/그래픽 독서 출처 · 고르는 기준 · 모델
  algorithm.mjs            알고리즘 시작 난이도 · 오르내리는 폭 · 모델
src/
  content/diary/           기술 일기 (.md)
  content/projects/        프로젝트 포폴 (AI 가 만듦, 손으로 쓰지 않음)
  content/reading/         독서 감상문 (.md)
  data/jobs.json           공고 + 적합도 + 추천 (매일 생성)
  data/trends.json         트렌드 리포트 (새로 분석할 때마다 생성)
  data/reading*.json       독서 추천 기록 · 답 + 글 목록 (답할 때마다 생성). -design 이 기획/그래픽
  components/PaperStack    선반 + 종이 뭉치 네 개 + 견출지로 고르는 칸
  lib/bench.ts · hand.ts   종이의 움직임(떨어뜨리기 · 넘기기 · 뽑기) · 손(끌기 · 잉크 · 도장)
  lib/resume/              이력서: 워드(docx) · PDF(pdf · layout) 칸 찾기와 채우기, AI 에게 묻기(ask), 내 정보(mine), 화면(desk)
  styles/bench.css         선반 · 뭉치와 그 밑에 놓인 것(책 · 가방 · 매트) · 도구 (종이에 적힌 내용은 global.css)
  components/papers/       게시판(블로그 · 알고리즘) · 독서 · 포트폴리오 · 자소서 · 채용 추천 · 이력서 · 게임 트렌드 · 기술 트렌드
  layouts/Desk.astro       공방 (벽 · 명패 · 소품)
scripts/
  jobs/                    공고 수집 · 적합도(fit) · 병합 · AI 추천
  trends/                  스팀·SteamSpy·Apple·YouTube 수집 · 분석 · AI 인사이트
  reading/                 기술 블로그 글 목록 · 추천 · 요약
  algorithm/               엣코더 문제 고르기 · 실마리
  projects/                기술 노트 → 프로젝트 포폴 (AI)
  export/                  포트폴리오 · 자소서
  resume/                  이력서 테스트
  lib/                     Claude 호출, 일기 읽기, RSS, 유틸
.github/workflows/
  deploy.yml               push 하면 배포
  daily.yml                매일 07:00 KST 자동화
  portfolio.yml            노트가 바뀐 push → 프로젝트 포폴 생성 → 배포
```
