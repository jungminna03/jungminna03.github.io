import assert from 'node:assert/strict';
import { test } from 'node:test';
import { firstSentence, introOf, linkedNoteIds } from '../../src/lib/projects.mjs';
import { buildProjectPrompt, groupProjects, hashProject, parseProjectFile, projectSlug, renderProjectFile, unsupportedWords, validateResult } from './generate.mjs';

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

test('buildProjectPrompt: 노트 id·사실 값·본문을 넣고 이미지는 뺀다', () => {
  const { prompt } = buildProjectPrompt('퐁퐁샷', [{ ...a, body: '![커버](./x.png)\n본문' }]);
  assert.match(prompt, /id: 2026-11-24-pongpong-shot\n날짜: 2026-11-24\n제목: 제목 2026-11-24-pongpong-shot\n개요\(summary\): 벽돌깨기\n성과\(highlight\): 퍽 22개 분리\n\n본문/);
  assert.doesNotMatch(prompt, /x\.png/);
});

test('validateResult: 남의 id 는 빼고, 근거 없는 줄은 버리고, 신경 쓴 점은 5줄까지', () => {
  const points = Array.from({ length: 7 }, (_, i) => ({ text: `줄 ${i}`, notes: [a.id] }));
  const result = validateResult(
    {
      summary: ' 벽돌깨기\n로그라이트 ',
      intro: '퍽을 나눴다.',
      points: [{ text: '없는 노트', notes: ['nope'] }, { text: ' 합친 줄. ', notes: [a.id, 'nope', b.id, a.id] }, ...points],
      extras: [{ text: '', notes: [a.id] }],
    },
    [a, b],
  );
  assert.equal(result.summary, '벽돌깨기 로그라이트');
  assert.deepEqual(result.points[0], { text: '합친 줄', notes: [a.id, b.id] });
  assert.equal(result.points.length, 5);
  assert.deepEqual(result.extras, []);
  assert.throws(() => validateResult({ summary: '', intro: 'x', points: [], extras: [] }, [a]));
});

test('renderProjectFile → parseProjectFile · linkedNoteIds · introOf 왕복', () => {
  const md = renderProjectFile({
    name: '퐁퐁샷',
    hash: 'abc',
    date: '2026-11-29',
    entries: [a, b],
    result: { summary: '벽돌깨기: 로그라이트', intro: '퍽을 파일로 나눴다. 두 번째 문장.', points: [{ text: '퍽 분리', notes: [b.id, a.id] }], extras: [] },
  });
  assert.deepEqual(parseProjectFile(md), { project: '퐁퐁샷', summary: '벽돌깨기: 로그라이트', sourceHash: 'abc', generatedAt: '2026-11-29' });
  assert.match(md, /\n- 퍽 분리 — \[제목 2026-11-29-perk-refactor\]\(\/diary\/2026-11-29-perk-refactor\/\) · \[제목 2026-11-24-pongpong-shot\]\(\/diary\/2026-11-24-pongpong-shot\/\)\n/);
  assert.doesNotMatch(md, /## 추가 경험/);
  const body = md.replace(/^---[\s\S]*?\n---\n/, '');
  assert.deepEqual(linkedNoteIds(body), [b.id, a.id]);
  assert.equal(introOf(body), '퍽을 파일로 나눴다. 두 번째 문장.');
  assert.equal(firstSentence(introOf(body)), '퍽을 파일로 나눴다.');
});

test('unsupportedWords: 결과에 있고 노트에 없는 과장 후보만', () => {
  const notes = [{ ...a, body: 'DI 라이브러리를 찾아 도입했다. 프레임 드랍을 해결했다.' }];
  const result = { summary: '슈팅', intro: 'DI 누락 문제를 해결했다. 로딩을 크게 개선했다.', points: [{ text: '대폭 줄였다' }], extras: [] };
  assert.deepEqual(unsupportedWords(result, notes), ['개선', '크게', '대폭']);
  assert.deepEqual(unsupportedWords({ ...result, intro: '도입했다.', points: [] }, notes), []);
});

test('groupProjects: 같은 날이면 git 에 먼저 들어온 노트가 앞, 해시는 addedAt 과 무관', () => {
  const early = note('2026-11-29-z-scene', '2026-11-29', { addedAt: 100 });
  const late = note('2026-11-29-a-coreloop', '2026-11-29', { addedAt: 200 });
  assert.deepEqual(groupProjects([late, early]).get('퐁퐁샷').map((e) => e.id), [early.id, late.id]);
  assert.equal(hashProject([early, late]), hashProject([{ ...early, addedAt: undefined }, { ...late, addedAt: 999 }]));
  assert.match(buildProjectPrompt('퐁퐁샷', [early, late]).prompt, /순서: 1\nid: 2026-11-29-z-scene[\s\S]*순서: 2\nid: 2026-11-29-a-coreloop/);
});
