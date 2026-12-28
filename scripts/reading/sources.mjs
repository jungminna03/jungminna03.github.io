// 기술 블로그의 글 목록과 본문. 목록은 하루 한 번, 새 글이 나오지 않을 때까지만 넘긴다 (페이지 사이 1초 쉼).
import { articleKey } from '../../src/lib/reading.mjs';
import { decodeEntities, fetchJson, fetchText, htmlToText, kstDate } from '../lib/util.mjs';

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const between = (html, start, end) => {
  const from = html.search(start);
  if (from < 0) return '';
  const rest = html.slice(from);
  const to = rest.search(end);
  return to < 0 ? rest : rest.slice(0, to);
};

/** @typedef {{ title: string, url: string, date: string, chars?: number }} Article */

/** @type {Record<string, { page: (n: number) => Promise<Article[]>, body: (html: string) => string }>} */
const ADAPTERS = {
  qualiarts: {
    page: async (n) => parseQualiarts(await fetchText(`https://technote.qualiarts.jp/${n > 1 ? `page/${n}` : ''}`)),
    body: (html) => between(html, /<div class="article-content/, /<div class="article-share/),
  },
  bns: {
    page: async (n) => parseBandaiNamco(await fetchText(`https://www.bandainamcostudios.com/behind-the-game${n > 1 ? `/page/${n}` : ''}`)),
    body: (html) => between(html, /<section class="grid single episode">/, /<div class="group_sns/),
  },
  // 목록 페이지가 브라우저에서 부르는 공개 API. 본문도 들어 있어서 길이를 같이 적어 둔다
  cygames: {
    page: async (n) => parseCygames(await fetchJson(`https://cyenblog.g.kuroco.app/rcms-api/3/post/list?cnt=50&pageID=${n}&data_format=json`)),
    body: (html) => between(html, /<div class="entry-content">/, /<footer class="entry-meta/),
  },
  // 게임 만드는 법을 다루는 매체. 기획 · 그래픽에 가까운 분야의 RSS 를 읽는다
  gamemakers: {
    page: async (n) => {
      const pages = [];
      for (const category of GAMEMAKERS) {
        if (pages.length) await pause(1000);
        try {
          pages.push(await fetchText(`https://gamemakers.jp/category/${category}/feed/${n > 1 ? `?paged=${n}` : ''}`));
        } catch (err) {
          if (n === 1 || !err.message.startsWith('HTTP 404')) throw err; // 분야마다 마지막 페이지가 다르다
          pages.push('');
        }
      }
      return pages.flatMap(parseGamemakers);
    },
    body: (html) => between(html, /<section class='l-article-body-inner-section'>/, /<div class="l-article-body-inner-section-recommend/),
  },
};

const GAMEMAKERS = ['game-create/rules', 'game-create/visual', 'behind/seminar_report', 'behind/interview'];
const TOPICS = ['ゲームデザイン', 'ルールをつくる', '見た目を良くする', 'レベルデザイン', 'UI', 'アニメーション', 'エフェクト', 'ライティング', 'シェーダー', '3DCG', 'モデリング', '2D・イラスト', '映像制作・カットシーン'];
// 짧은 소식, 영상·슬라이드 링크뿐인 글, 도구 사용법
const SKIP = ['ニュース', 'ゲームメーカーズからのお知らせ', '公開資料まとめ', 'ツール紹介', 'チュートリアル', 'クリエイティブモード'];

export function parseGamemakers(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].flatMap(([, item]) => {
    const text = (tag) => item.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`))?.[1].trim() ?? '';
    const tags = [...item.matchAll(/<category><!\[CDATA\[(.*?)\]\]>/g)].map(([, tag]) => decodeEntities(tag));
    const [title, url, date] = [decodeEntities(text('title')), text('link'), new Date(text('pubDate'))];
    if (!title || !url || Number.isNaN(date.getTime())) return [];
    if (!tags.some((tag) => TOPICS.includes(tag)) || tags.some((tag) => SKIP.includes(tag))) return [];
    return [{ title, url, date: kstDate(date) }];
  });
}

export function parseQualiarts(html) {
  return html.split('<article class="ArticleCard').slice(1).flatMap((card) => {
    const path = card.match(/data-href="(\/article\/\d+)"/)?.[1];
    const title = card.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)?.[1];
    const date = card.match(/<time datetime="([^"]+)"/)?.[1];
    if (!path || !title || !date) return [];
    return [{ title: htmlToText(title), url: `https://technote.qualiarts.jp${path}`, date: kstDate(new Date(date)) }];
  });
}

export function parseBandaiNamco(html) {
  const cards = html.matchAll(/<a href="([^"]+\/behind-the-game\/\d+)" title="([^"]*)"[\s\S]*?class="date">\s*(\d{4})\.(\d{2})\.(\d{2})/g);
  return [...cards].map(([, url, title, y, m, d]) => ({ title: decodeEntities(title).trim(), url, date: `${y}-${m}-${d}` }));
}

export function parseCygames(data) {
  return (data.list ?? [])
    .filter((post) => post.contents_type_slug === 'technology-information' && /\d+$/.test(post.slug)) // 'お知らせ'(행사·채용 공지)는 뺀다
    .map((post) => ({
      title: decodeEntities(post.subject).trim(),
      url: `https://tech.cygames.co.jp/archives/${post.slug.match(/\d+$/)[0]}/`,
      date: post.ymd,
      chars: htmlToText(post.edit_area).length,
    }));
}

/**
 * 아직 모르는 글만 가져온다. 모르는 글이 하나도 없는 페이지가 나오면 멈춘다.
 * @param {string} key @param {Set<string>} known articleKey 모음 @param {(n: number) => Promise<Article[]>} [loadPage]
 */
export async function fetchNewArticles(key, known, loadPage = ADAPTERS[key].page) {
  const seen = new Set(known);
  const found = [];
  for (let page = 1; page <= 30; page += 1) {
    if (page > 1) await pause(1000);
    let articles;
    try {
      articles = await loadPage(page);
    } catch (err) {
      if (page > 1 && err.message.startsWith('HTTP 404')) break; // 마지막 페이지를 지났다
      throw err;
    }
    if (page === 1 && !articles.length) throw new Error('글 목록이 비어 있습니다 (페이지 구조가 바뀐 듯)');
    const fresh = articles.filter((a, i) => !seen.has(articleKey(a.url)) && articles.findIndex((b) => articleKey(b.url) === articleKey(a.url)) === i);
    if (!fresh.length) break;
    for (const article of fresh) seen.add(articleKey(article.url));
    found.push(...fresh.map((article) => ({ source: key, ...article })));
  }
  return found;
}

/** 코드 블록 옆의 줄 번호(숫자만 있는 줄이 이어지는 곳)를 뺀다 */
export const dropLineNumbers = (text) => text.replace(/^(?:\d+\n){2,}/gm, '');

/** 글 본문을 평문으로 */
export async function fetchBody({ source, url }) {
  const text = dropLineNumbers(htmlToText(ADAPTERS[source].body(await fetchText(url))));
  if (text.length < 200) throw new Error(`본문을 찾지 못했습니다 — ${url}`);
  return text;
}
