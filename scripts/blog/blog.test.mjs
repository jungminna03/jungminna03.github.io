import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse as parseYaml } from 'yaml';
import { ALL, BOARDS, boardOf, buildBoard, newPostUrl } from '../../src/lib/blog.mjs';

const diary = (id, date, data = {}) => ({ id, data: { title: id, date: new Date(date), tags: [], ...data } });
const entries = [
  diary('arimu-1', '2026-12-01', { project: 'Project Arimu' }),
  diary('arimu-2', '2026-12-02', { project: 'Project Arimu' }),
  diary('untamed', '2026-12-03', { project: 'UNTAMED' }),
  diary('camp', '2026-12-04', { tags: ['취업'] }),
  diary('abc-1', '2026-12-05', { tags: ['알고리즘', '엣코더'] }),
  diary('abc-2', '2026-12-06', { tags: ['엣코더'] }),
];

test('boardOf: 알고리즘이나 엣코더 태그가 있으면 알고리즘, 나머지는 블로그', () => {
  assert.deepEqual(entries.map(boardOf), ['blog', 'blog', 'blog', 'blog', 'algorithm', 'algorithm']);
});

test('buildBoard: 블로그는 최신순. 프로젝트 태그는 글이 둘 이상일 때, 직접 적은 태그는 하나여도', () => {
  const { posts, tags } = buildBoard(entries, 'blog');
  assert.deepEqual(posts.map((p) => [p.date, p.title, p.tags]), [
    ['2026-12-04', 'camp', ['취업']],
    ['2026-12-03', 'untamed', ['UNTAMED']],
    ['2026-12-02', 'arimu-2', ['Project Arimu']],
    ['2026-12-01', 'arimu-1', ['Project Arimu']],
  ]);
  assert.deepEqual(tags.map((t) => [t.name, t.count]), [[ALL, 4], ['Project Arimu', 2], ['취업', 1]]);
  assert.equal(tags.find((t) => t.name === 'Project Arimu').project, true);
  assert.deepEqual(buildBoard([], 'blog').tags, [{ name: ALL, count: 0, project: false }]);
});

test('buildBoard: 알고리즘 칸에서는 알고리즘 태그를 또 보여 주지 않는다', () => {
  const { posts, tags } = buildBoard(entries, 'algorithm');
  assert.deepEqual(posts.map((p) => [p.title, p.tags]), [['abc-2', ['엣코더']], ['abc-1', ['엣코더']]]);
  assert.deepEqual(tags.map((t) => [t.name, t.count]), [[ALL, 2], ['엣코더', 2]]);
});

test('buildBoard: 같은 날 쓴 글은 파일 이름(시각)으로 순서를 가린다', () => {
  const { posts } = buildBoard([diary('2026-12-29-0900', '2026-12-29'), diary('2026-12-29-2130', '2026-12-29'), diary('2026-12-28-2300', '2026-12-28')], 'blog');
  assert.deepEqual(posts.map((p) => p.title), ['2026-12-29-2130', '2026-12-29-0900', '2026-12-28-2300']);
});

test('newPostUrl: 고른 태그가 채워진 GitHub 새 글 화면 (한국 시간)', () => {
  const now = new Date('2026-12-28T18:05:00Z'); // KST 12-29 03:05
  const open = (board, tag) => {
    const { pathname, searchParams } = new URL(newPostUrl('https://github.com/me/site', board, tag, undefined, now));
    assert.equal(pathname, '/me/site/new/main/src/content/diary');
    assert.equal(searchParams.get('filename'), '2026-12-29-0305.md');
    return parseYaml(searchParams.get('value').match(/^---\n([\s\S]*?)\n---\n\n$/)[1]);
  };
  const base = { title: '', date: '2026-12-29' };
  assert.deepEqual(open('blog', { name: ALL }), base);
  assert.deepEqual(open('blog', { name: '취업' }), { ...base, tags: ['취업'] });
  assert.deepEqual(open('blog', { name: 'STARSHIP : THE TRINITY', project: true }), { ...base, project: 'STARSHIP : THE TRINITY' });
  assert.deepEqual(open('algorithm', { name: ALL }), { ...base, tags: ['알고리즘', '엣코더'] });
  assert.deepEqual(open('algorithm', { name: 'DP' }), { ...base, tags: ['알고리즘', 'DP'] });
  for (const board of Object.keys(BOARDS)) assert.equal(boardOf({ data: { tags: [], ...open(board, { name: ALL }) } }), board);
});

test('newPostUrl: 문제의 풀이는 제목과 문제 링크가 채워진다', () => {
  const problem = { name: 'ABC400 C - 2^a b^2', url: 'https://atcoder.jp/contests/abc400/tasks/abc400_c' };
  const value = new URL(newPostUrl('https://github.com/me/site', 'algorithm', { name: ALL }, problem)).searchParams.get('value');
  assert.match(value, /^---\ntitle: "ABC400 C - 2\^a b\^2"\n/);
  assert.ok(value.endsWith(`---\n\n[${problem.name}](${problem.url})\n\n`));
});
