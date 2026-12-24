import assert from 'node:assert/strict';
import { test } from 'node:test';
import { articleKey, buildReading, newReviewUrl, reviewFile } from '../../src/lib/reading.mjs';
import { buildChoicePrompt, candidatesOf, chosenArticles } from './recommend.mjs';
import { dropLineNumbers, fetchNewArticles, parseBandaiNamco, parseCygames, parseQualiarts } from './sources.mjs';

const QA = 'https://technote.qualiarts.jp/article/';
const article = (n, extra = {}) => ({ source: 'qualiarts', title: `글 ${n}`, url: `${QA}${n}`, date: '2026-01-01', ...extra });

test('articleKey: 끝의 / 와 ?·# 는 무시', () => {
  assert.equal(articleKey(`${QA}113/`), articleKey(`${QA}113?utm=x#top`));
  assert.notEqual(articleKey(`${QA}113`), articleKey(`${QA}11`));
});

test('parseQualiarts: 카드에서 제목·주소·날짜(한국 시간)', () => {
  const html = `<article class="ArticleCard card" data-href="/article/113"> <h2 class="card-title"> <a href="/article/113"> A &amp; B </a> </h2>
    <time datetime="2026-12-02T16:00:00.000Z">2026/12/3</time></article><article class="ArticleCard card">깨진 카드</article>`;
  assert.deepEqual(parseQualiarts(html), [{ title: 'A & B', url: `${QA}113`, date: '2026-12-03' }]);
});

test('parseBandaiNamco: 카드에서 제목·주소·날짜', () => {
  const html = `<a href="https://www.bandainamcostudios.com/behind-the-game/18299" title="『Hirogami』の裏側" class="bordered"><li>
    <div class="date">
      2025.08.22 </div></li></a>`;
  assert.deepEqual(parseBandaiNamco(html), [
    { title: '『Hirogami』の裏側', url: 'https://www.bandainamcostudios.com/behind-the-game/18299', date: '2025-08-22' },
  ]);
});

test('parseCygames: 기술 글만, 번호로 주소를 만든다', () => {
  const list = [
    { slug: 'post-3417', subject: 'UniTask v2', ymd: '2020-06-04', contents_type_slug: 'technology-information', edit_area: '<p>본문</p>' },
    { slug: 'post-2946', subject: '採用セミナー', ymd: '2016-10-06', contents_type_slug: 'news', edit_area: '' },
  ];
  assert.deepEqual(parseCygames({ list }), [
    { title: 'UniTask v2', url: 'https://tech.cygames.co.jp/archives/3417/', date: '2020-06-04', chars: 2 },
  ]);
});

test('dropLineNumbers: 이어지는 줄 번호만 빼고 본문의 숫자는 둔다', () => {
  assert.equal(dropLineNumbers('앞\n1\n2\n3\nvar x = 1;\n2020\n뒤 10\n'), '앞\nvar x = 1;\n2020\n뒤 10\n');
});

test('fetchNewArticles: 아는 글만 있는 페이지에서 멈추고 새 글만 돌려준다', async () => {
  const pages = [[article(3), article(2)], [article(1)], [article(0)]];
  const asked = [];
  const load = async (n) => (asked.push(n), pages[n - 1]);
  const found = await fetchNewArticles('qualiarts', new Set([articleKey(`${QA}2/`), articleKey(`${QA}1`)]), load);
  assert.deepEqual(found.map((a) => a.title), ['글 3']);
  assert.deepEqual(asked, [1, 2]);
});

test('fetchNewArticles: 마지막 페이지 뒤의 404 는 끝, 첫 페이지가 비면 오류', async () => {
  const load = async (n) => {
    if (n > 1) throw new Error('HTTP 404 — x');
    return [article(1)];
  };
  assert.equal((await fetchNewArticles('qualiarts', new Set(), load)).length, 1);
  await assert.rejects(fetchNewArticles('qualiarts', new Set(), async () => []), /비어/);
});

test('candidatesOf: 읽은 글·추천한 글은 빼고, 다 떨어지면 가장 오래된 안 읽은 추천', () => {
  const articles = [article(1), article(2), article(3)];
  const readKeys = new Set([articleKey(`${QA}1`)]);
  assert.deepEqual(candidatesOf({ articles, picks: [article(2)], readKeys }).map((a) => a.title), ['글 3']);
  assert.deepEqual(candidatesOf({ articles, picks: [article(3), article(2), article(1)], readKeys }).map((a) => a.title), ['글 2']);
  const all = new Set(articles.map((a) => articleKey(a.url)));
  assert.deepEqual(candidatesOf({ articles, picks: articles, readKeys: all }), []);
});

test('chosenArticles: 후보에 없는 번호·중복은 버리고, 없으면 첫 후보', () => {
  const candidates = [article(1), article(2)];
  assert.deepEqual(chosenArticles([2, 2, 9, 0], candidates).map((a) => a.title), ['글 2']);
  assert.deepEqual(chosenArticles([], candidates).map((a) => a.title), ['글 1']);
});

test('buildChoicePrompt: 후보 번호는 1부터', () => {
  const prompt = buildChoicePrompt({
    profile: { targetRoles: ['클라이언트'], experience: '신입' }, skills: ['Unity'], candidates: [article(7, { chars: 900 })],
    recent: [], sourceNames: { qualiarts: 'QualiArts' },
  });
  assert.match(prompt, /\[1\] QualiArts · 2026 · 글 7 \(본문 900자\)/);
});

test('newReviewUrl: 파일 이름과 frontmatter 를 채운 GitHub 주소', () => {
  const a = article(113, { title: '제목: "따옴표"' });
  assert.equal(reviewFile({ source: 'cygames', url: 'https://tech.cygames.co.jp/archives/3417/' }), 'cygames-3417.md');
  const url = new URL(newReviewUrl('https://github.com/me/site', a, '2026-12-24'));
  assert.equal(url.pathname, '/me/site/new/main/src/content/reading');
  assert.equal(url.searchParams.get('filename'), 'qualiarts-113.md');
  assert.equal(url.searchParams.get('value'), `---\ntitle: "제목: \\"따옴표\\""\nurl: ${QA}113\ndate: 2026-12-24\n---\n\n`);
});

test('buildReading: 맨 앞이 오늘, 오래된 안 읽은 추천은 숨기고 읽은 글은 남긴다', () => {
  const pick = (n, date) => article(n, { date });
  const picks = [pick(5, '2026-12-24'), pick(4, '2026-12-20'), pick(3, '2026-12-01'), pick(2, '2026-11-30')];
  const reviews = [
    { url: `${QA}2/`, date: '2026-12-02' },
    { url: `${QA}99`, date: '2026-12-22' }, // 추천받지 않은 글
  ];
  const { today, past } = buildReading(picks, reviews, 14);
  assert.equal(today.pick.title, '글 5');
  assert.equal(today.review, undefined);
  assert.deepEqual(past.map((e) => [e.date, e.pick?.title, Boolean(e.review)]), [
    ['2026-12-22', undefined, true],
    ['2026-12-20', '글 4', false],
    ['2026-11-30', '글 2', true],
  ]);
  assert.deepEqual(buildReading([], [], 14), { today: undefined, past: [] });
});
