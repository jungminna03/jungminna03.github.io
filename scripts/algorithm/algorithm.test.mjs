import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { colorOf, PROBLEMS, problemName, withPosts } from '../../src/lib/algorithm.mjs';
import { answerUrl, parseAnswer } from '../../src/lib/reading.mjs';
import { buildHintPrompt, chooseProblem, levelOf, parseEditorial, parseEditorialLink, parseProblems, parseStatement, retryOf, shownDifficulty } from './problems.mjs';

const problem = (id, difficulty = 300) => ({ id, title: id, url: `https://atcoder.jp/contests/${id.split('_')[0]}/tasks/${id}`, difficulty });
const config = { start: 200, step: 60 };

test('parseProblems: 문제 id 로 ABC 를 가리고, 옛 대회 · 난이도 없는 문제는 뺀다', () => {
  const list = ['abc400_c', 'abc100_c', 'arc190_a', 'abc401_g', 'abc401_ex'].map((id) => ({ id, contest_id: 'adt_all_1', name: `문제 ${id}` }));
  const models = { abc400_c: { difficulty: 700.4 }, abc100_c: { difficulty: 10 }, arc190_a: { difficulty: 10 }, abc401_g: {} };
  assert.deepEqual(parseProblems(list, models, 212), [{ id: 'abc400_c', title: '문제 abc400_c', url: 'https://atcoder.jp/contests/abc400/tasks/abc400_c', difficulty: 700 }]);
});

test('shownDifficulty: 400 아래는 음수가 되지 않게 누른다', () => {
  assert.equal(shownDifficulty(400), 400);
  assert.equal(shownDifficulty(1234.4), 1234);
  assert.ok(shownDifficulty(-1000) >= 0 && shownDifficulty(-1000) < 20);
});

test('levelOf: 풀면 어려워지고 못 풀면 쉬워진다. 0 아래로는 안 내려간다', () => {
  assert.equal(levelOf([], config), 200);
  assert.equal(levelOf([{}, { solved: true }, { solved: true }, { solved: false }], config), 260);
  assert.equal(levelOf(Array(9).fill({ solved: false }), config), 0);
});

test('chooseProblem: 안 낸 문제 가운데 난이도가 가까운 것, 비슷하면 최근 대회', () => {
  const list = [problem('abc300_c', 210), problem('abc450_c', 230), problem('abc460_d', 900), problem('abc455_c', 205)];
  assert.equal(chooseProblem(list, [], 200).id, 'abc455_c');
  assert.equal(chooseProblem(list, [{ id: 'abc455_c' }], 200).id, 'abc450_c');
  assert.equal(chooseProblem(list, [], 1500).id, 'abc460_d');
  assert.equal(chooseProblem([], [], 200), undefined);
});

test('retryOf: 못 푼 문제는 다른 문제를 몇 개 본 뒤에 오래된 것부터', () => {
  const picks = [{ id: 1 }, { id: 2, solved: false }, { id: 3, solved: false }, { id: 4, solved: false }, { id: 5, solved: true }];
  assert.equal(retryOf(picks, 2).id, 4);
  assert.equal(retryOf(picks, 4), undefined);
});

test('엣코더 쪽에서 문제 · 해설 읽기', () => {
  const page = '<div id="task-statement"><span class="lang"><span class="lang-ja"><p>配点 : <var>350</var></p><p>良い整数 A &lt; B</p></span><span class="lang-en"><p>Score</p></span></span></div>';
  assert.equal(parseStatement(page), '配点 : 350\n良い整数 A < B');
  assert.equal(parseEditorialLink('<a href="https://youtu.be/x">解説</a><a href="/contests/abc400/editorial/12629/print">x</a><a href="/contests/abc400/editorial/12629">解説</a>'), '/contests/abc400/editorial/12629');
  assert.equal(parseEditorialLink('<p>아직 없음</p>'), undefined);
  assert.equal(parseEditorial('머리<h2 class="mt-1">C</h2><p>풀이</p><p>投稿日時 : 2025</p>'), 'C\n풀이');
  assert.match(buildHintPrompt(problem('abc400_c'), { statement: '글', editorial: '' }), /ABC400 C - [\s\S]*직접 풀어서/);
});

test('답: 도장이 여는 이슈를 다시 읽을 수 있고, reading.yml 이 받는 제목이다', async () => {
  const { url } = problem('abc400_c');
  for (const solved of [true, false]) {
    const { searchParams } = new URL(answerUrl('https://github.com/me/site', { url }, solved, PROBLEMS.label, PROBLEMS.answers));
    assert.deepEqual(parseAnswer({ algorithm: PROBLEMS }, searchParams.get('title'), searchParams.get('body')), { shelf: 'algorithm', url, understood: solved });
  }
  assert.equal(parseAnswer({ algorithm: PROBLEMS }, '[알고리즘] 이해됐어요', url), undefined);
  const workflow = await readFile('.github/workflows/reading.yml', 'utf8');
  assert.ok(workflow.includes(`'[${PROBLEMS.label}]')`) && workflow.includes(`'[${PROBLEMS.label}]'*) npm run algorithm`));
});

test('withPosts: 본문에 문제 주소가 있는 글이 그 문제의 풀이', () => {
  const posts = [{ id: 'a', body: '[문제](https://atcoder.jp/contests/abc400/tasks/abc400_c)' }, { id: 'b', body: undefined }];
  assert.deepEqual(withPosts([problem('abc400_c'), problem('abc400_d')], posts).map((p) => p.post?.id), ['a', undefined]);
  assert.equal(problemName({ id: 'abc400_c' }), 'ABC400 C');
  assert.deepEqual([0, 399, 400, 3000].map((d) => colorOf(d).name), ['회색', '회색', '갈색', '빨간색']);
});
