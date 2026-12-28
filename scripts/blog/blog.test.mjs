import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse as parseYaml } from 'yaml';
import { ALL, buildBoard, newPostUrl } from '../../src/lib/blog.mjs';

const diary = (id, date, data = {}) => ({ id, data: { title: id, date: new Date(date), tags: [], ...data } });

test('buildBoard: 일기 · 엣코더 · 독서를 한 목록에 최신순으로, 글마다 태그를 단다', () => {
  const { posts, tags } = buildBoard(
    [
      diary('arimu-1', '2026-12-01', { project: 'Project Arimu' }),
      diary('arimu-2', '2026-12-02', { project: 'Project Arimu' }),
      diary('untamed', '2026-12-03', { project: 'UNTAMED' }),
      diary('abc', '2026-12-29', { tags: ['엣코더', 'DP'] }),
    ],
    [{ date: '2026-12-26', pick: { titleKo: '한국어 제목', url: 'https://a.dev/1' }, review: { title: '原題', url: 'https://a.dev/1' } }],
  );
  assert.deepEqual(posts.map((p) => [p.date, p.title, p.tags]), [
    ['2026-12-29', 'abc', ['엣코더', 'DP']],
    ['2026-12-26', '한국어 제목', ['기술 독서']],
    ['2026-12-03', 'untamed', ['기술 일기', 'UNTAMED']],
    ['2026-12-02', 'arimu-2', ['기술 일기', 'Project Arimu']],
    ['2026-12-01', 'arimu-1', ['기술 일기', 'Project Arimu']],
  ]);
  // 글 종류는 글이 없어도 버튼이 있고, 프로젝트는 글이 둘 이상일 때만, 직접 적은 태그는 하나여도 나온다
  assert.deepEqual(tags.map((t) => [t.name, t.count]), [[ALL, 5], ['기술 일기', 3], ['기술 독서', 1], ['엣코더', 1], ['Project Arimu', 2], ['DP', 1]]);
  assert.equal(tags.find((t) => t.name === 'Project Arimu').project, true);
  assert.deepEqual(buildBoard([], []).tags.map((t) => [t.name, t.count]), [[ALL, 0], ['기술 일기', 0], ['기술 독서', 0], ['엣코더', 0]]);
});

test('buildBoard: 같은 날 쓴 글은 파일 이름(시각)으로 순서를 가린다', () => {
  const { posts } = buildBoard([diary('2026-12-29-0900', '2026-12-29'), diary('2026-12-29-2130', '2026-12-29'), diary('2026-12-28-2300', '2026-12-28')], []);
  assert.deepEqual(posts.map((p) => p.title), ['2026-12-29-2130', '2026-12-29-0900', '2026-12-28-2300']);
});

test('newPostUrl: 고른 태그가 채워진 GitHub 새 글 화면 (한국 시간)', () => {
  const now = new Date('2026-12-28T18:05:00Z'); // KST 12-29 03:05
  const open = (tag) => {
    const { pathname, searchParams } = new URL(newPostUrl('https://github.com/me/site', tag, now));
    const front = searchParams.get('value').match(/^---\n([\s\S]*?)\n---\n\n$/)[1];
    return { pathname, file: searchParams.get('filename'), front: parseYaml(front) };
  };
  const base = { title: '', date: '2026-12-29' };
  const diaryDir = '/me/site/new/main/src/content/diary';
  assert.deepEqual(open({ name: ALL }), { pathname: diaryDir, file: '2026-12-29-0305.md', front: base });
  assert.deepEqual(open({ name: '기술 일기' }).front, base);
  assert.deepEqual(open({ name: '엣코더' }).front, { ...base, tags: ['엣코더'] });
  assert.deepEqual(open({ name: 'STARSHIP : THE TRINITY', project: true }).front, { ...base, project: 'STARSHIP : THE TRINITY' });
  assert.deepEqual(open({ name: '기술 독서' }), { pathname: '/me/site/new/main/src/content/reading', file: '2026-12-29-0305.md', front: { title: '', url: '', date: '2026-12-29' } });
});
