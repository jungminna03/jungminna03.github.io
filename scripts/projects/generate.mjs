// 기술 노트 → 프로젝트 포폴 (순수 함수). 실행은 run.mjs
import { createHash } from 'node:crypto';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import { z } from 'zod';

/** 규칙(프롬프트)을 바꾸면 올린다 → 모든 프로젝트의 해시가 바뀌어 다시 만들어진다 */
export const PROMPT_VERSION = 4;
export const MAX_POINTS = 5;
export const MAX_NOTES_PER_LINE = 3;

const ymd = (date) => date.toISOString().slice(0, 10);

/** 오래된 순: 날짜 → 같은 날이면 git 에 처음 들어온 시각(addedAt, 초) → id */
const byAge = (a, b) => a.date - b.date || (a.addedAt ?? 0) - (b.addedAt ?? 0) || a.id.localeCompare(b.id);

/**
 * project 별로 묶는다 (오래된 노트 순). project 가 없는 노트는 뺀다
 * @param {{ id: string, project?: string, date: Date, addedAt?: number }[]} entries
 */
export function groupProjects(entries) {
  /** @type {Map<string, any[]>} */
  const groups = new Map();
  for (const entry of entries) {
    if (entry.project) groups.set(entry.project, [...(groups.get(entry.project) ?? []), entry]);
  }
  for (const list of groups.values()) list.sort(byAge);
  return groups;
}

/** 가장 오래된 노트 id 에서 앞의 날짜를 뗀 것: 2026-11-24-pongpong-shot → pongpong-shot */
export function projectSlug(entries) {
  const first = [...entries].sort(byAge)[0];
  return first.id.split('/').pop().replace(/^\d{4}-\d{2}-\d{2}-/, '');
}

/** 이 프로젝트 노트들(frontmatter+본문)과 규칙 버전의 해시. 노트 순서·git 기록(addedAt)과는 상관없다 */
export function hashProject(entries) {
  const sorted = [...entries].sort((a, b) => a.id.localeCompare(b.id));
  const payload = JSON.stringify({ v: PROMPT_VERSION, notes: sorted.map(({ addedAt, ...e }) => ({ ...e, date: ymd(e.date) })) });
  return createHash('sha256').update(payload).digest('hex').slice(0, 16);
}

const Line = z.object({
  text: z.string().describe('한 줄. 무엇을 → 왜 또는 결과. 링크·노트 이름은 쓰지 않는다'),
  notes: z.array(z.string()).describe('근거가 된 노트 id 1~3개'),
});

export const ProjectSchema = z.object({
  summary: z.string().describe('한 줄 정의: 이 프로젝트가 무엇이고 다른 것과 무엇이 다른지. 내가 한 일은 쓰지 않는다'),
  intro: z.string().describe('2~3문장. 무엇을 했는지 → 왜 했는지·대표 성과'),
  points: z.array(Line).describe(`신경 쓴 점. 중요한 순서로 최대 ${MAX_POINTS}줄`),
  extras: z.array(Line).describe('추가 경험. 막혔던 점, 곁가지 작업(출시·저장·일정 등)'),
});

const SYSTEM = `너는 게임 클라이언트 프로그래머 지망생의 포트폴리오 편집자다. 한 프로젝트의 기술 노트를 모두 읽고, 채용 담당자가 30초 안에 읽을 프로젝트 칸을 만든다.

## 형식
- summary: 한 줄 정의. 이 프로젝트가 무엇이고 다른 것과 무엇이 다른지 (장르·플랫폼·핵심 규칙). 내가 한 일은 쓰지 않는다. 노트의 summary 가 있으면 참고하되, 노트 전체에 비해 낡았으면 새로 쓴다.
- intro: 두괄식 2~3문장. 첫 문장은 무엇을 했는지, 그다음은 왜 했는지와 대표 성과. 대표 성과는 노트에 결과로 적힌 것(highlight, '결과' 문단, 수치)만 쓰고 highlight 를 1순위로 본다. 노트에 결과가 없으면 성과 문장을 만들지 말고 한 일과 이유만 쓴다.
- points (신경 쓴 점): 노트의 '신경 쓴 점'과 작업 노트에서 한 일 중 보여 줄 만한 것. 한 줄은 "무엇을 → 왜 또는 결과". 중요한 순서로 최대 ${MAX_POINTS}줄.
- extras (추가 경험): 노트의 '추가 경험', 막혔던 점, 곁가지 작업(출시·저장·일정 관리 등). 한 줄씩. 없으면 빈 배열.
- 줄마다 근거가 된 노트 id 를 1~${MAX_NOTES_PER_LINE}개 단다. 여러 노트가 같은 주제면 한 줄로 합치고 근거 노트를 모두 단다.

## 고르기
- 모든 노트를 담지 않는다. 설계 판단, 측정한 결과, 출시·운영 경험처럼 포트폴리오로 보여 줄 만한 것만 고르고, 사소한 작업과 중복은 뺀다.
- 노트는 오래된 순서로 주어진다. **뒤에 나온 노트가 항상 이긴다.** 용어·이름·구조·수치가 어긋나면 뒤 노트를 따른다.
- 이름이 바뀐 용어는 summary · intro · 모든 줄에서 최신 이름 하나로 통일한다. 앞 노트의 highlight 나 문장을 쓸 때도 사실(수치·결과)은 그대로 두고 용어만 최신 이름으로 바꾼다. 예: 앞 노트의 "씬" 이 뒤 노트에서 "코어 루프" 로 바뀌었으면 "씬이 2개에서 21개로" 는 "코어 루프가 2개에서 21개로" 로 쓴다.

## 사실
- 노트에 적힌 것만 쓴다. 수치·기술·기간·역할을 더하지 않고, 따로 적힌 두 사실을 "A 때문에 B" 로 이어 붙이지 않는다.
- "→" 뒤에는 노트에 적힌 결과·이유만 쓴다. 노트에 결과가 없으면 "→" 없이 한 일만 쓴다. 노트에 없는 효과·대상(예: "팀이 함께 쓰는 기반", "유지보수가 쉬워졌다")을 붙이지 않는다.
- 노트보다 강한 말로 바꾸지 않는다 ("도입했다" 를 "해결했다" 로, "줄였다" 를 "크게 줄였다" 로 쓰지 않는다).
- 누가 정했고 누가 구현했는지(나 / 팀원 / Claude Code)는 노트 표현을 그대로 지킨다. 노트 표현을 지킬 때도 용어 이름은 최신 이름을 쓴다.
- 결과 동사(해결했다·개선했다·향상했다·최적화했다·성공했다·효율화했다)와 정도 부사(크게·대폭·획기적으로)는 노트에 같은 말이나 같은 결과가 적혀 있을 때만 쓴다. 노트가 "도입했다" 에서 끝나면 포폴도 "도입했다" 에서 끝낸다.
- 이 사실 규칙은 summary · intro · 모든 줄에 똑같이 적용된다. 내기 전에 문장마다 근거 노트의 어느 문장인지 짚어 보고, 짚을 수 없는 말은 노트 표현으로 바꾸거나 지운다.
- 팀 프로젝트면 노트에 적힌 대로 내가 맡은 부분만 쓴다. AI 와 일을 나눈 노트는 그 표현을 지킨다 (예: "구조는 내가 정했고 구현은 Claude Code").

## 말투
- 기존 노트와 같은 '~했다' 평서문, 짧은 문장. 감상·다짐·홍보 문구는 쓰지 않는다.
- 줄 안에 링크, 노트 제목, 마크다운 강조를 넣지 않는다.`;

/** 프롬프트에 넣을 노트 (이미지는 뺀다) */
function noteForPrompt(entry, order) {
  const facts = [
    ['순서', order],
    ['id', entry.id],
    ['날짜', ymd(entry.date)],
    ['제목', entry.title],
    ['개요(summary)', entry.summary],
    ['기간', entry.period],
    ['팀', entry.team],
    ['역할', entry.role],
    ['기술', entry.skills?.length ? entry.skills.join(', ') : undefined],
    ['성과(highlight)', entry.highlight],
  ]
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n');
  const body = entry.body.replace(/!\[[^\]]*]\([^)]*\)\n?/g, '').trim();
  return `<note>\n${facts}\n\n${body}\n</note>`;
}

/** @param {string} name @param {any[]} entries 오래된 순 */
export function buildProjectPrompt(name, entries) {
  return {
    system: SYSTEM,
    prompt: `프로젝트: ${name}\n노트 ${entries.length}개 (오래된 순 — 뒤에 나온 노트가 최신이고 항상 이긴다)\n\n${entries.map((e, i) => noteForPrompt(e, i + 1)).join('\n\n')}`,
  };
}

/** 노트에 없으면 과장일 가능성이 큰 말 (어간). 결과에 있는데 노트에 없으면 다시 만든다 */
export const RESULT_WORDS = ['해결', '개선', '향상', '최적화', '성공', '효율화', '극대화', '크게', '대폭', '획기적', '완벽'];

/**
 * 결과(summary·intro·줄)에 나오지만 그 프로젝트 노트 어디에도 없는 과장 후보 말
 * @param {{ summary: string, intro: string, points: { text: string }[], extras: { text: string }[] }} result
 * @param {{ title: string, summary?: string, highlight?: string, body: string }[]} entries
 */
export function unsupportedWords(result, entries) {
  const out = [result.summary, result.intro, ...result.points.map((l) => l.text), ...result.extras.map((l) => l.text)].join('\n');
  const notes = entries.map((e) => [e.title, e.summary, e.highlight, e.body].filter(Boolean).join('\n')).join('\n');
  return RESULT_WORDS.filter((word) => out.includes(word) && !notes.includes(word));
}

/** 다시 만들 때 프롬프트 끝에 붙이는 말 */
export const retryNote = (words) =>
  `\n\n<검토>\n이전 결과에 노트에 없는 표현이 있었다: ${words.join(', ')}. 노트에 적힌 동사·결과까지만 쓰고, 이 말은 쓰지 않는다.\n</검토>`;

/**
 * AI 결과 검증: 그 프로젝트 노트가 아닌 id 는 빼고, 근거가 없는 줄은 버린다
 * @param {z.infer<typeof ProjectSchema>} result
 * @param {{ id: string }[]} entries
 */
export function validateResult(result, entries) {
  const ids = new Set(entries.map((e) => e.id));
  const clean = (lines, max = Infinity) =>
    lines
      .map((line) => ({
        text: line.text.trim().replace(/\s+/g, ' ').replace(/[.。]$/, ''),
        notes: [...new Set(line.notes.map((id) => id.trim()))].filter((id) => ids.has(id)).slice(0, MAX_NOTES_PER_LINE),
      }))
      .filter((line) => line.text && line.notes.length)
      .slice(0, max);
  const summary = result.summary.trim().replace(/\s+/g, ' ');
  const intro = result.intro.trim();
  if (!summary || !intro) throw new Error('summary 나 intro 가 비었습니다');
  return { summary, intro, points: clean(result.points, MAX_POINTS), extras: clean(result.extras) };
}

/**
 * 프로젝트 포폴 마크다운
 * @param {{ name: string, hash: string, date: string, result: ReturnType<typeof validateResult>, entries: { id: string, title: string }[] }} input
 */
export function renderProjectFile({ name, hash, date, result, entries }) {
  const titles = new Map(entries.map((e) => [e.id, e.title]));
  const line = ({ text, notes }) => `- ${text} — ${notes.map((id) => `[${titles.get(id)}](/diary/${id}/)`).join(' · ')}`;
  const front = stringifyYaml({ project: name, summary: result.summary, sourceHash: hash, generatedAt: date }, { lineWidth: 0 });
  const out = [
    '---',
    '# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.',
    front.trim(),
    '---',
    '',
    result.intro,
    '',
  ];
  if (result.points.length) out.push('## 신경 쓴 점', '', ...result.points.map(line), '');
  if (result.extras.length) out.push('## 추가 경험', '', ...result.extras.map(line), '');
  return out.join('\n');
}

/** @param {string} raw @returns {{ project?: string, sourceHash?: string }} */
export function parseProjectFile(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return (match && parseYaml(match[1])) || {};
}
