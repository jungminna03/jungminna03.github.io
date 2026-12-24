// 기술 독서: 기술 블로그에서 안 읽은 글을 하나 골라 요약 → src/data/reading.json
// 실행: npm run reading               (오늘 추천이 이미 있으면 글 목록만 갱신)
//       npm run reading -- --again    (오늘 추천이 있어도 하나 더)
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import profile from '../../config/profile.mjs';
import config from '../../config/reading.mjs';
import { articleKey } from '../../src/lib/reading.mjs';
import { aiEnabled } from '../lib/ai.mjs';
import { loadDiary } from '../lib/diary.mjs';
import { kstDate, readJson, unique, warn, writeJson } from '../lib/util.mjs';
import { candidatesOf, chooseArticles, summarize } from './recommend.mjs';
import { fetchBody, fetchNewArticles } from './sources.mjs';

const OUTPUT = 'src/data/reading.json';
const REVIEWS = 'src/content/reading';
const again = process.argv.includes('--again');
const sourceNames = Object.fromEntries(config.sources.map((s) => [s.key, s.name]));

/** 감상문이 있는 글 = 읽은 글 */
async function loadReadKeys() {
  const files = (await readdir(REVIEWS).catch(() => [])).filter((file) => file.endsWith('.md'));
  const keys = await Promise.all(
    files.map(async (file) => {
      const frontmatter = (await readFile(join(REVIEWS, file), 'utf8')).match(/^---\r?\n([\s\S]*?)\r?\n---/);
      try {
        return articleKey(parseYaml(frontmatter[1]).url);
      } catch {
        warn(`${file} 의 url 을 읽지 못했습니다.`);
        return undefined;
      }
    }),
  );
  return new Set(keys.filter(Boolean));
}

const data = await readJson(OUTPUT, { picks: [], articles: [] });

// 1) 글 목록 갱신 — 한 곳이 실패해도 받아 둔 목록으로 계속한다
const known = new Set(data.articles.map((a) => articleKey(a.url)));
for (const { key, name } of config.sources) {
  try {
    const found = await fetchNewArticles(key, known);
    data.articles.push(...found);
    console.log(`· ${name}: 새 글 ${found.length}편`);
  } catch (err) {
    warn(`${name} 글 목록을 못 가져옴: ${err.message}`);
  }
}
if (!data.articles.length) throw new Error('글 목록이 비어 있습니다.');
data.articles.sort((a, b) => b.date.localeCompare(a.date) || a.url.localeCompare(b.url));

// 2) 오늘 읽을 글
const today = kstDate();
const candidates = candidatesOf({ articles: data.articles, picks: data.picks, readKeys: await loadReadKeys() });
if (data.picks[0]?.date === today && !again) {
  console.log(`· 오늘 추천은 이미 있습니다: ${data.picks[0].titleKo}`);
} else if (!candidates.length) {
  console.log('· 안 읽은 글이 없습니다.');
} else {
  data.picks.unshift({ date: today, ...(await recommend()) });
  // 다시 추천한 글이면 예전 기록은 지운다
  data.picks = data.picks.filter((p, i) => i === 0 || articleKey(p.url) !== articleKey(data.picks[0].url));
  console.log(`✓ 오늘의 글: ${data.picks[0].titleKo} (${sourceNames[data.picks[0].source]})`);
}
await writeJson(OUTPUT, data);

async function recommend() {
  const pickOf = ({ source, title, url, date }) => ({ source, title, url, published: date });
  if (!aiEnabled()) {
    warn('ANTHROPIC_API_KEY 가 없어서 요약 없이 최신 글을 추천합니다.');
    return { ...pickOf(candidates[0]), titleKo: candidates[0].title, summary: '', points: [], why: '' };
  }
  const skills = unique([...profile.skills, ...(await loadDiary()).flatMap((entry) => entry.skills)]);
  const chosen = await chooseArticles({ profile, skills, candidates, recent: data.picks.slice(0, 10), sourceNames }, config);
  for (const article of chosen) {
    let body;
    try {
      body = await fetchBody(article);
    } catch (err) {
      warn(`${article.title}: ${err.message}`);
      continue; // 다음 순위 글로
    }
    return { ...pickOf(article), ...(await summarize({ profile, skills, article, body, sourceName: sourceNames[article.source] }, config)) };
  }
  throw new Error('고른 글의 본문을 하나도 가져오지 못했습니다.');
}
