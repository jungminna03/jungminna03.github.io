# 포트폴리오 프로젝트 AI 생성 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 기술 노트가 바뀐 push 마다 Action 이 Claude 로 프로젝트별 포폴(`src/content/projects/<slug>.md`)을 다시 만들고, 포트폴리오 종이는 그 포폴만 보여 준다.

**Architecture:** 순수 함수(`src/lib/projects.mjs`: 링크·소개 파싱, `scripts/projects/generate.mjs`: 묶기·해시·프롬프트·검증·렌더링) + CLI(`scripts/projects/run.mjs`) + Astro 컬렉션 `projects` + 워크플로 `portfolio.yml`.

**Tech Stack:** Astro 7 content collections, Node 24 (`node --test`), `@anthropic-ai/sdk` via `scripts/lib/ai.mjs` `generateObject`, zod 4, yaml, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-11-29-portfolio-projects-design.md`

## Global Constraints

- AI 는 문장(summary·intro·points·extras)만 쓴다. period·team·role·links·cover 는 노트 frontmatter 값.
- 줄마다 근거 노트 id 1~3개, 그 프로젝트의 노트만. 신경 쓴 점 최대 5줄.
- 매번 처음부터 생성 (이전 결과를 프롬프트에 넣지 않음). 해시가 같으면 건너뜀.
- 키가 없으면 아무것도 바꾸지 않는다. 생성 실패한 프로젝트는 기존 파일 유지.
- 화면에 제목 아래 설명 문구를 추가하지 않는다.

## Review Focus

- 프로젝트 이름이 바뀌어 노트가 없는 포폴 파일 → 지워진다 (Task 2 테스트 `orphanFiles`).
- AI 가 없는 노트 id 만 단 줄 → 그 줄이 빠진다 (Task 1 `validateResult`).
- 포폴 파일이 아직 없는 프로젝트 → 카드·상세가 노트 값과 노트 목록으로 그려진다 (Task 3 빌드).
- 프로젝트 포폴이 있을 때 기술 태그는 링크된 노트 skills 만 (Task 3 `buildPortfolio` 테스트).
- 프롬프트 규칙을 바꾸면 해시가 바뀌어 다시 생성된다 (`PROMPT_VERSION` 포함, Task 1 테스트).

---

### Task 1: 순수 함수 — `src/lib/projects.mjs`, `scripts/projects/generate.mjs`

**Produces:**
- `linkedNoteIds(markdown: string): string[]` — `/diary/<id>/` 링크의 id (중복 제거, 순서 유지)
- `introOf(markdown: string): string` — 첫 `##` 앞 문단
- `firstSentence(text: string): string`
- `groupProjects(entries): Map<string, Entry[]>` (오래된 순), `projectSlug(entries): string`, `hashProject(entries): string`
- `ProjectSchema` (zod), `buildProjectPrompt(name, entries): { system, prompt }`
- `validateResult(result, entries): { summary, intro, points, extras }` (빈 summary/intro 면 throw)
- `renderProjectFile({ name, hash, date, result, entries }): string`, `parseProjectFile(raw): { project?, sourceHash? }`

- [ ] 테스트 `scripts/projects/projects.test.mjs`: slug(`2026-11-24-pongpong-shot`→`pongpong-shot`), 해시가 본문 변경에 바뀌고 순서에 안 바뀜, validate 가 남의 id 제거·빈 줄 제거·5줄 자르기, render→parse 왕복, linkedNoteIds/introOf.
- [ ] 구현 → `npm test` 통과 → 커밋

### Task 2: CLI `npm run projects`

- [ ] `scripts/projects/run.mjs`: `--force`, `--project <이름>`. 해시 비교 → 생성 → 검증 → 쓰기, 노트 없는 파일 삭제, 키 없으면 종료, 실패 시 exit 1. `package.json` 에 `projects` 스크립트.
- [ ] 키 없이 실행해 "키 없음" 으로 끝나는지 확인 → 커밋

### Task 3: 사이트·export

- [ ] `content.config.ts` 에 `projects` 컬렉션 (`project`, `summary`, `sourceHash`, `generatedAt`).
- [ ] `buildPortfolio(entries, extraSkills, docs)` — `docs[name] = { summary, intro, linked }`. 포폴이 있으면 skills 는 linked 노트만, summary 는 포폴 것. 반환에 `projectSkills` 추가 (`skills` 는 기존대로: jobs 적합도용).
- [ ] `PortfolioPaper.astro`: 기술 스택 = `projectSkills`, 카드 = summary + 소개 첫 문장, 상세 = 머리 + 포폴 본문 (없으면 노트 목록). 노트 본문·핵심 성과 상자 제거.
- [ ] `renderBasePortfolio`: 포폴이 있으면 소개·목록 사용. 테스트 추가.
- [ ] `npm test`, `npm run build` → 커밋

### Task 4: 워크플로·문서 → 배포·트리거

- [ ] `.github/workflows/portfolio.yml` (push paths diary + dispatch force), `deploy.yml` 에 `paths-ignore`.
- [ ] `CLAUDE.md` 일기 규칙, `README.md` 반영.
- [ ] push → `gh workflow run portfolio.yml -f force=true` → 결과 커밋·토큰 로그 확인 → 생성 결과 검토.
