import assert from 'node:assert/strict';
import { test } from 'node:test';
import { firstSentence, introOf, linkedNoteIds } from '../../src/lib/projects.mjs';
import {
  buildProjectPrompt, collectVisuals, groupProjects, hashProject, longCards, MAX_CARD_CHARS, MAX_CODE_LINES, parseProjectFile, projectSlug, renderProjectFile, retryNote, unsupportedWords,
  validateResult,
} from './generate.mjs';

const note = (id, date, extra = {}) => ({ id, title: `제목 ${id}`, date: new Date(date), tags: [], skills: [], links: {}, body: `본문 ${id}`, project: '퐁퐁샷', ...extra });
const a = note('2026-11-24-pongpong-shot', '2026-11-24', { summary: '벽돌깨기', highlight: '퍽 22개 분리' });
const b = note('2026-11-29-perk-refactor', '2026-11-29', { skills: ['Phaser'] });
const other = note('2026-11-29-other', '2026-11-29', { project: undefined });

test('groupProjects: project 별로 오래된 순, project 없는 노트는 뺀다', () => {
  const groups = groupProjects([b, other, a]);
  assert.deepEqual([...groups.keys()], ['퐁퐁샷']);
  assert.deepEqual(groups.get('퐁퐁샷').map((e) => e.id), [a.id, b.id]);
});

test('projectSlug: 가장 오래된 노트 id 에서 날짜를 뗀다', () => {
  assert.equal(projectSlug([b, a]), 'pongpong-shot');
});

test('hashProject: 노트 순서와 무관하고 본문이 바뀌면 바뀐다', () => {
  assert.equal(hashProject([a, b]), hashProject([b, a]));
  assert.notEqual(hashProject([a, b]), hashProject([a, { ...b, body: '고친 본문' }]));
  assert.notEqual(hashProject([a, b]), hashProject([a]));
});

test('buildProjectPrompt: 노트 id·사실 값·본문을 넣고, 그림·코드에는 번호를 붙인다', () => {
  const { prompt } = buildProjectPrompt('퐁퐁샷', [{ ...a, body: '![커버](./x.png)\n본문\n\n```cs\nvar x = 1;\n```' }]);
  assert.match(prompt, /id: 2026-11-24-pongpong-shot\n날짜: 2026-11-24\n제목: 제목 2026-11-24-pongpong-shot\n개요\(summary\): 벽돌깨기\n성과\(highlight\): 퍽 22개 분리\n\n\[그림 V1: 커버\]\n본문\n\n\[코드 V2\]\n```cs\nvar x = 1;\n```/);
  assert.doesNotMatch(prompt, /x\.png/);
});

test('collectVisuals: 노트 순서대로 번호, 긴 코드 블록·빈 코드 블록은 뺀다, 들여쓴 코드는 들여쓰기를 걷는다', () => {
  const long = Array.from({ length: MAX_CODE_LINES + 1 }, (_, i) => `line ${i}`).join('\n');
  const { bodies, visuals } = collectVisuals([
    { id: 'n1', body: `![구조](./images/p/s.svg)\n\n\`\`\`cpp\n${long}\n\`\`\`` },
    { id: 'n2', body: '- 목록\n\n  ```cpp\n  co_await A();\n    B();\n  ```\n\n```\n```\n\n![](https://x.dev/y.png)' },
  ]);
  assert.deepEqual([...visuals.keys()], ['V1', 'V2', 'V3']);
  assert.deepEqual(visuals.get('V1'), { kind: 'image', note: 'n1', alt: '구조', src: './images/p/s.svg' });
  assert.deepEqual(visuals.get('V2'), { kind: 'code', note: 'n2', lang: 'cpp', code: 'co_await A();\n  B();' });
  assert.deepEqual(visuals.get('V3'), { kind: 'image', note: 'n2', alt: '', src: 'https://x.dev/y.png' });
  assert.doesNotMatch(bodies[0], /\[코드/);
  assert.match(bodies[0], /line 15/);
  assert.match(bodies[1], /\[그림 V3: 설명 없음\]/);
});

/** AI 결과 모양의 카드 */
const point = (title, notes, extra = {}) => ({ title, goal: '목표.', steps: ['방법'], result: '', visual: '', notes, ...extra });

test('validateResult: 남의 id 는 빼고, 근거 없는 카드·줄은 버리고, 카드는 3장 · 방법은 3줄까지', () => {
  const many = Array.from({ length: 5 }, (_, i) => point(`카드 ${i}`, [a.id]));
  const result = validateResult(
    {
      summary: ' 벽돌깨기\n로그라이트 ',
      intro: '퍽을 나눴다.',
      points: [
        point('없는 노트', ['nope']),
        point(' 합친 카드. ', [a.id, 'nope', b.id, a.id], { steps: ['하나.', ' ', '둘', '셋', '넷'], result: ' 22개. ' }),
        point('빈 카드', [a.id], { goal: '', steps: [] }),
        ...many,
      ],
      extras: [{ text: '', notes: [a.id] }, { text: ' 출시했다. ', notes: [b.id] }],
    },
    [a, b],
  );
  assert.equal(result.summary, '벽돌깨기 로그라이트');
  assert.deepEqual(result.points[0], { title: '합친 카드', goal: '목표', steps: ['하나', '둘', '셋'], result: '22개', visual: null, notes: [a.id, b.id] });
  assert.deepEqual(result.points.map((p) => p.title), ['합친 카드', '카드 0', '카드 1']);
  assert.deepEqual(result.extras, [{ text: '출시했다', notes: [b.id] }]);
  assert.throws(() => validateResult({ summary: '', intro: 'x', points: [], extras: [] }, [a]));
});

test('validateResult: visual 번호는 카드의 근거 노트에 있는 그림·코드로, 한 번호는 한 카드에만', () => {
  const withVisuals = [
    { ...a, body: '![구조](./images/p/s.svg)' },
    { ...b, body: '```cpp\nco_await A();\n```' },
  ];
  const { points } = validateResult(
    {
      summary: 's',
      intro: 'i',
      points: [
        point('그림', [a.id], { visual: 'v1' }),
        point('같은 번호', [a.id], { visual: 'V1' }),
        point('남의 노트 코드', [a.id], { visual: 'V2' }),
      ],
      extras: [],
    },
    withVisuals,
  );
  assert.deepEqual(points.map((p) => p.visual), [{ kind: 'image', note: a.id, alt: '구조', src: './images/p/s.svg' }, null, null]);
});

test('renderProjectFile → parseProjectFile · linkedNoteIds · introOf 왕복', () => {
  const md = renderProjectFile({
    name: '퐁퐁샷',
    hash: 'abc',
    date: '2026-11-29',
    entries: [a, b],
    result: {
      summary: '벽돌깨기: 로그라이트',
      intro: '퍽을 파일로 나눴다. 두 번째 문장.',
      points: [
        {
          title: '퍽 분리',
          goal: '퍽을 쉽게 늘린다',
          steps: ['파일 하나에 퍽 하나', '목록은 자동으로'],
          result: '퍽 22개',
          visual: { kind: 'image', note: b.id, alt: '퍽 구조', src: './images/p/perk.svg' },
          notes: [b.id, a.id],
        },
        { title: '코드 카드', goal: '', steps: ['한 줄 방법'], result: '', visual: { kind: 'code', note: a.id, lang: 'md', code: '```\nx\n```' }, notes: [a.id] },
      ],
      extras: [{ text: '출시했다', notes: [a.id] }],
    },
  });
  assert.deepEqual(parseProjectFile(md), { project: '퐁퐁샷', summary: '벽돌깨기: 로그라이트', sourceHash: 'abc', generatedAt: '2026-11-29' });
  const [, firstCard, secondCard] = md.split('<article class="point">');
  assert.equal(
    firstCard,
    [
      '',
      '',
      '### 퍽 분리',
      '',
      '![퍽 구조](../diary/images/p/perk.svg)',
      '',
      '- **목표** 퍽을 쉽게 늘린다',
      '- **방법**',
      '  - 파일 하나에 퍽 하나',
      '  - 목록은 자동으로',
      '- **결과** **퍽 22개**',
      '',
      '노트 · [제목 2026-11-29-perk-refactor](/diary/2026-11-29-perk-refactor/) · [제목 2026-11-24-pongpong-shot](/diary/2026-11-24-pongpong-shot/)',
      '',
      '</article>',
      '',
      '',
    ].join('\n'),
  );
  assert.match(secondCard, /\n````md\n```\nx\n```\n````\n\n- \*\*방법\*\* 한 줄 방법\n\n노트/);
  assert.match(md, /## 추가 경험\n\n- 출시했다 — \[제목 2026-11-24-pongpong-shot\]\(\/diary\/2026-11-24-pongpong-shot\/\)\n/);
  const body = md.replace(/^---[\s\S]*?\n---\n/, '');
  assert.deepEqual(linkedNoteIds(body), [b.id, a.id]);
  assert.equal(introOf(body), '퍽을 파일로 나눴다. 두 번째 문장.');
  assert.equal(firstSentence(introOf(body)), '퍽을 파일로 나눴다.');
});

test('unsupportedWords: 결과에 있고 노트에 없는 과장 후보만 (카드의 모든 칸을 본다)', () => {
  const notes = [{ ...a, body: 'DI 라이브러리를 찾아 도입했다. 프레임 드랍을 해결했다.' }];
  const result = {
    summary: '슈팅',
    intro: 'DI 누락 문제를 해결했다. 로딩을 크게 개선했다.',
    points: [point('대폭 줄였다', [a.id], { result: '획기적' })],
    extras: [],
  };
  assert.deepEqual(unsupportedWords(result, notes), ['개선', '크게', '대폭', '획기적']);
  assert.deepEqual(unsupportedWords({ ...result, intro: '도입했다.', points: [] }, notes), []);
});

test('longCards · retryNote: 목표·방법·결과를 합쳐 한도를 넘는 카드만 짚는다', () => {
  const short = point('짧은 카드', [a.id]);
  const long = point('긴 카드', [a.id], { steps: ['가'.repeat(MAX_CARD_CHARS)] });
  assert.deepEqual(longCards({ points: [short, long] }), ['긴 카드']);
  assert.match(retryNote([], ['긴 카드']), /^\n\n<검토>\n이전 결과의 카드가 길어 한 화면을 넘었다: 긴 카드\. .*\n<\/검토>$/);
  assert.match(retryNote(['개선'], ['긴 카드']), /노트에 없는 표현이 있었다: 개선[\s\S]*카드가 길어/);
  assert.doesNotMatch(retryNote(['개선']), /카드가 길어/);
});

test('groupProjects: 같은 날이면 git 에 먼저 들어온 노트가 앞, 해시는 addedAt 과 무관', () => {
  const early = note('2026-11-29-z-scene', '2026-11-29', { addedAt: 100 });
  const late = note('2026-11-29-a-coreloop', '2026-11-29', { addedAt: 200 });
  assert.deepEqual(groupProjects([late, early]).get('퐁퐁샷').map((e) => e.id), [early.id, late.id]);
  assert.equal(hashProject([early, late]), hashProject([{ ...early, addedAt: undefined }, { ...late, addedAt: 999 }]));
  assert.match(buildProjectPrompt('퐁퐁샷', [early, late]).prompt, /순서: 1\nid: 2026-11-29-z-scene[\s\S]*순서: 2\nid: 2026-11-29-a-coreloop/);
});
