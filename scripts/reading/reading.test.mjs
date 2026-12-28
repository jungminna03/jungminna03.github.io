import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { answerUrl, articleKey, buildReading, newReviewUrl, parseAnswer, reviewFile } from '../../src/lib/reading.mjs';
import config from '../../config/reading.mjs';
import { buildChoicePrompt, candidatesOf, chosenArticles, retryOf } from './recommend.mjs';
import { dropLineNumbers, fetchNewArticles, parseBandaiNamco, parseCygames, parseGamemakers, parseQualiarts } from './sources.mjs';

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
  // 이해된 글은 다시 나오지 않고, 이해 안 된 글은 감상문이 있어도 나온다
  const answered = [{ ...article(3), understood: false }, { ...article(2), understood: true }, article(1)];
  assert.deepEqual(candidatesOf({ articles, picks: answered, readKeys: new Set([articleKey(`${QA}1`), articleKey(`${QA}3`)]) }).map((a) => a.title), ['글 3']);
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
    recent: [], sourceNames: { qualiarts: 'QualiArts' }, wants: '재미있는 글',
  });
  assert.match(prompt, /\[1\] QualiArts · 2026 · 글 7 \(본문 900자\)/);
  assert.match(prompt, /- 재미있는 글/);
});

test('newReviewUrl: 파일 이름과 frontmatter 를 채운 GitHub 주소', () => {
  const a = article(113, { title: '제목: "따옴표"' });
  assert.equal(reviewFile({ source: 'cygames', url: 'https://tech.cygames.co.jp/archives/3417/' }), 'cygames-3417.md');
  const url = new URL(newReviewUrl('https://github.com/me/site', a, '2026-12-24'));
  assert.equal(url.pathname, '/me/site/new/main/src/content/reading');
  assert.equal(url.searchParams.get('filename'), 'qualiarts-113.md');
  assert.equal(url.searchParams.get('value'), `---\ntitle: "제목: \\"따옴표\\""\nurl: ${QA}113\ndate: 2026-12-24\n---\n\n`);
  assert.match(newReviewUrl('https://github.com/me/site', a, '2026-12-24', 'design'), /shelf%3A%20design/);
});

test('retryOf: 다른 글을 after 편 본 뒤 가장 오래된 이해 안 된 글', () => {
  const picks = [article(5, { understood: true }), article(4, { understood: false }), article(3, { understood: false }), article(2, { understood: true })];
  assert.equal(retryOf(picks, 1).title, '글 3');
  assert.equal(retryOf(picks, 2).title, '글 3');
  assert.equal(retryOf(picks, 3), undefined);
});

test('answerUrl → parseAnswer: 버튼이 연 이슈에서 책장과 답을 읽는다', () => {
  for (const [shelf, { label }] of Object.entries(config.shelves)) {
    for (const understood of [true, false]) {
      const { searchParams } = new URL(answerUrl('https://github.com/me/site', article(113), understood, label));
      assert.deepEqual(parseAnswer(config.shelves, searchParams.get('title'), searchParams.get('body')), { shelf, url: `${QA}113`, understood });
    }
  }
  assert.equal(parseAnswer(config.shelves, '[기술 독서] 다른 말', `${QA}113`), undefined);
  assert.equal(parseAnswer(config.shelves, '[기술 독서] 이해됐어요', '주소 없음'), undefined);
  assert.equal(parseAnswer(config.shelves, undefined, undefined), undefined);
});

test('reading.yml 은 모든 책장의 버튼을 받고, 모든 책장의 기록을 커밋한다', async () => {
  const workflow = await readFile('.github/workflows/reading.yml', 'utf8');
  for (const { label, data } of Object.values(config.shelves)) {
    assert.ok(workflow.includes(`'[${label}]'`), label);
    assert.ok(workflow.includes(data), data);
  }
});

test('parseGamemakers: 기획 · 그래픽 글만, 소식과 자료 공개 글은 뺀다', () => {
  const item = (title, tags) => `<item><title>${title}</title><link>https://gamemakers.jp/article/${title}/</link>
    <pubDate>Thu, 24 Dec 2026 16:00:00 +0000</pubDate>${tags.map((t) => `<category><![CDATA[${t}]]></category>`).join('')}</item>`;
  const xml = `<channel><title>ゲームメーカーズ</title>${item('A&#038;B', ['講演レポート', 'ゲームデザイン'])}${item('n', ['ニュース', 'UI'])}${item('p', ['プログラム'])}</channel>`;
  assert.deepEqual(parseGamemakers(xml).map((a) => [a.title, a.date]), [['A&B', '2026-12-25']]);
  assert.deepEqual(parseGamemakers(''), []);
});

test('buildReading: 맨 앞이 오늘의 글, 나머지와 직접 찾아 읽은 글은 지난 글', () => {
  const pick = (n, date) => article(n, { date });
  const picks = [pick(5, '2026-12-24'), pick(4, '2026-12-20'), pick(2, '2026-11-30')];
  const reviews = [
    { url: `${QA}2/`, date: '2026-12-02' },
    { url: `${QA}99`, date: '2026-12-22' }, // 추천받지 않은 글
  ];
  const { today, past } = buildReading(picks, reviews);
  assert.equal(today.pick.title, '글 5');
  assert.equal(today.review, undefined);
  assert.deepEqual(past.map((e) => [e.date, e.pick?.title, Boolean(e.review)]), [
    ['2026-12-22', undefined, true],
    ['2026-12-20', '글 4', false],
    ['2026-11-30', '글 2', true],
  ]);
  assert.deepEqual(buildReading([], []), { today: undefined, past: [] });
});
