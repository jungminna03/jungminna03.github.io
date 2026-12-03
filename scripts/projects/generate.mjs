// 기술 노트 → 프로젝트 포폴 (순수 함수). 실행은 run.mjs
import { createHash } from 'node:crypto';
import { posix } from 'node:path';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import { z } from 'zod';

/** 규칙(프롬프트)을 바꾸면 올린다 → 모든 프로젝트의 해시가 바뀌어 다시 만들어진다 */
export const PROMPT_VERSION = 6;
/** 신경 쓴 점 카드 수. 카드 한 장이 한 화면이다 */
export const MAX_POINTS = 3;
/** 카드의 '방법' 줄 수 */
export const MAX_STEPS = 3;
/** 카드 한 장의 글 길이 한도 (목표 + 방법 + 결과, 글자 수). 넘으면 그림과 합쳐 한 화면을 넘기 쉽다 */
export const MAX_CARD_CHARS = 260;
export const MAX_NOTES_PER_LINE = 3;
/** 이보다 긴 코드 블록은 카드 그림 후보에서 뺀다 (카드가 한 화면을 넘지 않게) */
export const MAX_CODE_LINES = 15;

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

const IMAGE = /!\[([^\]]*)]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

/**
 * @typedef {{ kind: 'image', note: string, alt: string, src: string }} ImageVisual
 * @typedef {{ kind: 'code', note: string, lang: string, code: string }} CodeVisual
 * @typedef {ImageVisual | CodeVisual} Visual  카드에 넣을 그림 또는 코드 (노트에 있는 그대로)
 */

/**
 * 노트 본문의 그림과 짧은 코드 블록에 번호(V1, V2 …)를 붙인다.
 * 프롬프트는 번호가 붙은 본문을 보고, 결과 검증은 같은 번호로 노트의 그림·코드를 그대로 꺼낸다 (AI 가 코드를 옮겨 쓰지 않는다)
 * @param {{ id: string, body: string }[]} entries
 * @returns {{ bodies: string[], visuals: Map<string, Visual> }}
 */
export function collectVisuals(entries) {
  /** @type {Map<string, Visual>} */
  const visuals = new Map();
  const nextId = () => `V${visuals.size + 1}`;
  const bodies = entries.map((entry) => {
    const lines = entry.body.split(/\r?\n/);
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      const open = lines[i].match(/^\s*(`{3,}|~{3,})\s*([^\s`]*)/);
      if (open) {
        const fence = open[1];
        let end = i + 1;
        while (end < lines.length && !(lines[end].trim().startsWith(fence) && /^([`~])\1*$/.test(lines[end].trim()))) end++;
        const code = lines.slice(i + 1, end);
        if (code.length <= MAX_CODE_LINES && code.some((line) => line.trim())) {
          const id = nextId();
          const indent = Math.min(...code.filter((line) => line.trim()).map((line) => line.match(/^\s*/)[0].length));
          visuals.set(id, { kind: 'code', note: entry.id, lang: open[2], code: code.map((line) => line.slice(indent)).join('\n') });
          out.push(`[코드 ${id}]`);
        }
        out.push(...lines.slice(i, end + 1));
        i = end;
        continue;
      }
      out.push(
        lines[i].replace(IMAGE, (_, alt, src) => {
          const id = nextId();
          visuals.set(id, { kind: 'image', note: entry.id, alt: alt.trim(), src });
          return `[그림 ${id}: ${alt.trim() || '설명 없음'}]`;
        }),
      );
    }
    return out.join('\n').trim();
  });
  return { bodies, visuals };
}

const Point = z.object({
  title: z.string().describe('카드 제목. 무엇을 했는지 짧게'),
  goal: z.string().describe('목표 또는 문제. 1~2문장'),
  steps: z.array(z.string()).describe(`고른 방법과 이유. 1~${MAX_STEPS}줄, 줄마다 한 문장`),
  result: z.string().describe('노트에 적힌 결과 한 문장. 노트에 결과가 없으면 빈 문자열'),
  visual: z.string().describe('카드에 넣을 그림 또는 코드 번호 (예: V3). 맞는 것이 없으면 빈 문자열'),
  notes: z.array(z.string()).describe('근거가 된 노트 id 1~3개'),
});

const Line = z.object({
  text: z.string().describe('한 줄. 한 일과 결과를 한 문장으로. 링크·노트 이름은 쓰지 않는다'),
  notes: z.array(z.string()).describe('근거가 된 노트 id 1~3개'),
});

export const ProjectSchema = z.object({
  summary: z.string().describe('한 줄 정의: 이 프로젝트가 무엇이고 다른 것과 무엇이 다른지. 내가 한 일은 쓰지 않는다'),
  intro: z.string().describe('2~3문장. 무엇을 했는지 → 왜 했는지·대표 성과'),
  points: z.array(Point).describe(`신경 쓴 점 카드. 주제 하나에 한 장, 중요한 순서로 최대 ${MAX_POINTS}장`),
  extras: z.array(Line).describe('추가 경험. 막혔던 점, 곁가지 작업(출시·저장·일정 등), 카드에 들지 못한 작업'),
});

const SYSTEM = `너는 게임 클라이언트 프로그래머 지망생의 포트폴리오 편집자다. 한 프로젝트의 기술 노트를 모두 읽고, 채용 담당자가 30초 안에 읽을 프로젝트 칸을 만든다.

## 형식
- summary: 한 줄 정의. 이 프로젝트가 무엇이고 다른 것과 무엇이 다른지 (장르·플랫폼·핵심 규칙). 내가 한 일은 쓰지 않는다. 노트의 summary 가 있으면 참고하되, 노트 전체에 비해 낡았으면 새로 쓴다.
- intro: 두괄식 2~3문장. 첫 문장은 무엇을 했는지, 그다음은 왜 했는지와 대표 성과. 대표 성과는 노트에 결과로 적힌 것(highlight, '결과' 문단, 수치)만 쓰고 highlight 를 1순위로 본다. 노트에 결과가 없으면 성과 문장을 만들지 말고 한 일과 이유만 쓴다.
- points (신경 쓴 점 카드): 노트의 '신경 쓴 점'과 작업 노트에서 한 일 중 보여 줄 만한 것. 중요한 순서로 최대 ${MAX_POINTS}장.
  - 카드 한 장은 주제 하나다. 노트 하나가 카드 한 장이 아니다. 여러 노트에 걸친 같은 주제는 카드 한 장으로 합치고, 노트 하나에 주제가 여럿이면 카드 여러 장으로 나눈다. 한 주제를 여러 카드로 쪼개지 않는다 (목표·방법·결과는 한 카드에).
  - 카드 한 장은 그림과 함께 한 화면에 들어와야 한다. 목표·방법·결과를 합쳐 ${MAX_CARD_CHARS}자를 넘지 않는다. 자세한 내용은 근거 노트에 있으니 카드에는 핵심만 쓴다.
  - title: 카드 제목. 무엇을 했는지 짧게 (20자 안팎).
  - goal: 목표 또는 풀려던 문제. 60자 이내.
  - steps: 고른 방법과 이유. 1~${MAX_STEPS}줄, 줄마다 45자 이내 한 문장. 기술 이름·수치처럼 보여 줄 것을 남기고 풀어 쓴 설명은 줄인다.
  - result: 노트에 결과로 적힌 것 한 문장, 60자 이내. 수치가 있으면 넣는다. 노트에 결과가 없으면 빈 문자열.
  - visual: 이 카드를 가장 잘 보여 주는 그림 또는 코드 하나의 번호. 노트 본문에 [그림 V1: 설명], [코드 V2] 로 표시돼 있다. 구조·관계는 그림이, 흐름·사용법은 코드가 잘 보여 주는 편이다. 둘 중 이 카드의 내용을 더 잘 보여 주는 것을 고른다. 이 카드의 근거 노트(notes)에 있는 것만 고르고, 한 번호는 카드 한 장에만 쓴다. 맞는 것이 없으면 빈 문자열.
- extras (추가 경험): 노트의 '추가 경험', 막혔던 점, 곁가지 작업(출시·저장·일정 관리 등), 카드에 들지 못한 보여 줄 만한 작업. 한 일과 결과를 한 문장으로 짧게 쓰고 화살표(→)는 쓰지 않는다. 없으면 빈 배열.
- 카드와 줄마다 근거가 된 노트 id 를 1~${MAX_NOTES_PER_LINE}개 단다. 여러 노트가 같은 주제면 근거 노트를 모두 단다.

## 고르기
- 모든 노트를 담지 않는다. 설계 판단, 측정한 결과, 출시·운영 경험처럼 포트폴리오로 보여 줄 만한 것만 고르고, 사소한 작업과 중복은 뺀다.
- 노트는 오래된 순서로 주어진다. **뒤에 나온 노트가 항상 이긴다.** 용어·이름·구조·수치가 어긋나면 뒤 노트를 따른다.
- 이름이 바뀐 용어는 summary · intro · 모든 줄에서 최신 이름 하나로 통일한다. 앞 노트의 highlight 나 문장을 쓸 때도 사실(수치·결과)은 그대로 두고 용어만 최신 이름으로 바꾼다. 예: 앞 노트의 "씬" 이 뒤 노트에서 "코어 루프" 로 바뀌었으면 "씬이 2개에서 21개로" 는 "코어 루프가 2개에서 21개로" 로 쓴다.

## 사실
- 노트에 적힌 것만 쓴다. 수치·기술·기간·역할을 더하지 않고, 따로 적힌 두 사실을 "A 때문에 B" 로 이어 붙이지 않는다.
- result 와 "→" 뒤에는 노트에 적힌 결과·이유만 쓴다. 노트에 결과가 없으면 result 는 빈 문자열로 두고, 줄에는 한 일만 쓴다. 노트에 없는 효과·대상(예: "팀이 함께 쓰는 기반", "유지보수가 쉬워졌다")을 붙이지 않는다.
- 노트보다 강한 말로 바꾸지 않는다 ("도입했다" 를 "해결했다" 로, "줄였다" 를 "크게 줄였다" 로 쓰지 않는다).
- 누가 정했고 누가 구현했는지(나 / 팀원 / Claude Code)는 노트 표현을 그대로 지킨다. 노트 표현을 지킬 때도 용어 이름은 최신 이름을 쓴다.
- 결과 동사(해결했다·개선했다·향상했다·최적화했다·성공했다·효율화했다)와 정도 부사(크게·대폭·획기적으로)는 노트에 같은 말이나 같은 결과가 적혀 있을 때만 쓴다. 노트가 "도입했다" 에서 끝나면 포폴도 "도입했다" 에서 끝낸다.
- 이 사실 규칙은 summary · intro · 카드 · 모든 줄에 똑같이 적용된다. 내기 전에 문장마다 근거 노트의 어느 문장인지 짚어 보고, 짚을 수 없는 말은 노트 표현으로 바꾸거나 지운다.
- 팀 프로젝트면 노트에 적힌 대로 내가 맡은 부분만 쓴다. AI 와 일을 나눈 노트는 그 표현을 지킨다 (예: "구조는 내가 정했고 구현은 Claude Code").

## 말투
- 기존 노트와 같은 '~했다' 평서문, 짧은 문장. 감상·다짐·홍보 문구는 쓰지 않는다.
- 카드와 줄 안에 링크, 노트 제목, 마크다운 강조, 그림·코드 번호(V1)를 넣지 않는다.`;

/** 프롬프트에 넣을 노트 (그림·코드 블록은 collectVisuals 가 번호를 붙인 본문) */
function noteForPrompt(entry, order, body) {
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
  return `<note>\n${facts}\n\n${body}\n</note>`;
}

/** @param {string} name @param {any[]} entries 오래된 순 */
export function buildProjectPrompt(name, entries) {
  const { bodies } = collectVisuals(entries);
  return {
    system: SYSTEM,
    prompt: `프로젝트: ${name}\n노트 ${entries.length}개 (오래된 순 — 뒤에 나온 노트가 최신이고 항상 이긴다)\n\n${entries.map((e, i) => noteForPrompt(e, i + 1, bodies[i])).join('\n\n')}`,
  };
}

/** 노트에 없으면 과장일 가능성이 큰 말 (어간). 결과에 있는데 노트에 없으면 다시 만든다 */
export const RESULT_WORDS = ['해결', '개선', '향상', '최적화', '성공', '효율화', '극대화', '크게', '대폭', '획기적', '완벽'];

/**
 * 결과(summary·intro·카드·줄)에 나오지만 그 프로젝트 노트 어디에도 없는 과장 후보 말
 * @param {{ summary: string, intro: string, points: { title: string, goal: string, steps: string[], result: string }[], extras: { text: string }[] }} result
 * @param {{ title: string, summary?: string, highlight?: string, body: string }[]} entries
 */
export function unsupportedWords(result, entries) {
  const out = [
    result.summary,
    result.intro,
    ...result.points.flatMap((p) => [p.title, p.goal, ...p.steps, p.result]),
    ...result.extras.map((l) => l.text),
  ].join('\n');
  const notes = entries.map((e) => [e.title, e.summary, e.highlight, e.body].filter(Boolean).join('\n')).join('\n');
  return RESULT_WORDS.filter((word) => out.includes(word) && !notes.includes(word));
}

/** 카드의 글 길이 (목표 + 방법 + 결과) */
export const cardLength = (point) => [point.goal, ...point.steps, point.result].join('').length;

/**
 * 글이 길어 한 화면을 넘기 쉬운 카드의 제목
 * @param {{ points: { title: string, goal: string, steps: string[], result: string }[] }} result
 */
export const longCards = (result) => result.points.filter((point) => cardLength(point) > MAX_CARD_CHARS).map((point) => point.title);

/**
 * 다시 만들 때 프롬프트 끝에 붙이는 말
 * @param {string[]} words 노트에 없는 표현 @param {string[]} [long] 너무 긴 카드 제목
 */
export const retryNote = (words, long = []) => {
  const lines = [];
  if (words.length) lines.push(`이전 결과에 노트에 없는 표현이 있었다: ${words.join(', ')}. 노트에 적힌 동사·결과까지만 쓰고, 이 말은 쓰지 않는다.`);
  if (long.length) lines.push(`이전 결과의 카드가 길어 한 화면을 넘었다: ${long.join(', ')}. 카드마다 목표·방법·결과를 합쳐 ${MAX_CARD_CHARS}자 안으로 줄인다.`);
  return `\n\n<검토>\n${lines.join('\n')}\n</검토>`;
};

/** 한 줄로 모으고 끝 마침표를 뗀다 */
const tidy = (text) => text.trim().replace(/\s+/g, ' ').replace(/[.。]$/, '');

/**
 * AI 결과 검증: 그 프로젝트 노트가 아닌 id 는 빼고, 근거가 없는 카드·줄은 버린다.
 * 카드의 visual 번호는 노트의 그림·코드로 바꾼다 (그 카드의 근거 노트에 있는 것만, 한 번호는 한 카드에만)
 * @param {z.infer<typeof ProjectSchema>} result
 * @param {{ id: string, body: string }[]} entries
 */
export function validateResult(result, entries) {
  const ids = new Set(entries.map((e) => e.id));
  const { visuals } = collectVisuals(entries);
  const used = new Set();
  const cleanNotes = (notes) => [...new Set(notes.map((id) => id.trim()))].filter((id) => ids.has(id)).slice(0, MAX_NOTES_PER_LINE);
  const pickVisual = (key, notes) => {
    const id = key.trim().toUpperCase().match(/V\d+/)?.[0];
    const visual = id ? visuals.get(id) : undefined;
    if (!visual || used.has(id) || !notes.includes(visual.note)) return null;
    used.add(id);
    return visual;
  };
  const points = result.points
    .map((point) => {
      const notes = cleanNotes(point.notes);
      return {
        title: tidy(point.title),
        goal: tidy(point.goal),
        steps: point.steps.map(tidy).filter(Boolean).slice(0, MAX_STEPS),
        result: tidy(point.result),
        visual: pickVisual(point.visual, notes),
        notes,
      };
    })
    .filter((point) => point.title && point.notes.length && (point.goal || point.steps.length))
    .slice(0, MAX_POINTS);
  const extras = result.extras
    .map((line) => ({ text: tidy(line.text), notes: cleanNotes(line.notes) }))
    .filter((line) => line.text && line.notes.length);
  const summary = result.summary.trim().replace(/\s+/g, ' ');
  const intro = result.intro.trim();
  if (!summary || !intro) throw new Error('summary 나 intro 가 비었습니다');
  return { summary, intro, points, extras };
}

/**
 * 카드의 그림·코드를 포폴 파일(src/content/projects)에서 쓸 마크다운으로.
 * 그림 경로는 노트(src/content/diary/<id>.md) 기준이라 포폴 파일 기준으로 바꾼다
 * @param {Visual} visual
 */
function renderVisual(visual) {
  if (visual.kind === 'image') {
    const external = /^([a-z]+:)?\/\//i.test(visual.src) || visual.src.startsWith('/');
    const src = external ? visual.src : posix.join('../diary', posix.dirname(visual.note), visual.src);
    return `![${visual.alt}](${src})`;
  }
  const longest = Math.max(2, ...[...visual.code.matchAll(/`+/g)].map((m) => m[0].length));
  const fence = '`'.repeat(longest + 1);
  return `${fence}${visual.lang}\n${visual.code}\n${fence}`;
}

/**
 * 프로젝트 포폴 마크다운. 신경 쓴 점은 카드(<article class="point">) 한 장에 제목 · 그림/코드 · 목표 · 방법 · 결과 · 근거 노트
 * @param {{ name: string, hash: string, date: string, result: ReturnType<typeof validateResult>, entries: { id: string, title: string }[] }} input
 */
export function renderProjectFile({ name, hash, date, result, entries }) {
  const titles = new Map(entries.map((e) => [e.id, e.title]));
  const links = (notes) => notes.map((id) => `[${titles.get(id)}](/diary/${id}/)`).join(' · ');
  const line = ({ text, notes }) => `- ${text} — ${links(notes)}`;
  const card = (point) => {
    const rows = [];
    if (point.goal) rows.push(`- **목표** ${point.goal}`);
    if (point.steps.length === 1) rows.push(`- **방법** ${point.steps[0]}`);
    else if (point.steps.length) rows.push('- **방법**', ...point.steps.map((step) => `  - ${step}`));
    if (point.result) rows.push(`- **결과** **${point.result}**`);
    return [
      '<article class="point">',
      '',
      `### ${point.title}`,
      '',
      ...(point.visual ? [renderVisual(point.visual), ''] : []),
      ...rows,
      '',
      `노트 · ${links(point.notes)}`,
      '',
      '</article>',
      '',
    ];
  };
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
  if (result.points.length) out.push('## 신경 쓴 점', '', ...result.points.flatMap(card));
  if (result.extras.length) out.push('## 추가 경험', '', ...result.extras.map(line), '');
  return out.join('\n');
}

/** @param {string} raw @returns {{ project?: string, sourceHash?: string }} */
export function parseProjectFile(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return (match && parseYaml(match[1])) || {};
}
