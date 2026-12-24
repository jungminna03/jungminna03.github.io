// 기술 독서: 기술 블로그에서 안 읽은 글을 하나 골라 요약 → src/data/reading.json
// 실행: npm run reading — 지금 글(picks[0])에 답했으면 다음 글을 고르고, 아직이면 글 목록만 갱신한다.
// 답은 reading.yml 이 이슈 제목·본문을 ANSWER_TITLE · ANSWER_BODY 로 넘긴다.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import profile from '../../config/profile.mjs';
import config from '../../config/reading.mjs';
import { articleKey, parseAnswer } from '../../src/lib/reading.mjs';
import { aiEnabled } from '../lib/ai.mjs';
import { loadDiary } from '../lib/diary.mjs';
import { kstDate, readJson, unique, warn, writeJson } from '../lib/util.mjs';
import { candidatesOf, chooseArticles, retryOf, summarize } from './recommend.mjs';
import { fetchBody, fetchNewArticles } from './sources.mjs';

const OUTPUT = 'src/data/reading.json';
const REVIEWS = 'src/content/reading';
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
const today = kstDate();

// 0) 버튼으로 답한 것 — 다음 글을 못 골라도 남도록 먼저 저장한다
const answer = parseAnswer(process.env.ANSWER_TITLE, process.env.ANSWER_BODY);
if (process.env.ANSWER_TITLE && !answer) warn('이슈에서 답을 읽지 못했습니다.');
if (answer) {
  const pick = data.picks.find((p) => articleKey(p.url) === articleKey(answer.url));
  if (pick) {
    Object.assign(pick, { understood: answer.understood, answered: today });
    await writeJson(OUTPUT, data);
    console.log(`· 답: ${pick.titleKo} — ${answer.understood ? '이해됨' : '다시 보기'}`);
  } else warn('추천한 적 없는 글에 대한 답이라 건너뜁니다.');
}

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

// 2) 오늘의 글 — 지금 글에 답했을 때만 다음으로
const current = data.picks[0];
if (current && current.understood === undefined) {
  console.log(`· 아직 답하지 않은 글이 있습니다: ${current.titleKo}`);
} else {
  const next = await nextPick();
  if (next) {
    data.picks = [{ ...next, date: today }, ...data.picks.filter((p) => articleKey(p.url) !== articleKey(next.url))];
    console.log(`✓ 오늘의 글: ${next.titleKo} (${sourceNames[next.source]})`);
  } else console.log('· 더 볼 글이 없습니다.');
}
await writeJson(OUTPUT, data);

async function nextPick() {
  const retry = retryOf(data.picks, config.retryAfter);
  if (retry) {
    // 요약은 이미 있으니 AI 를 부르지 않는다
    const { understood, answered, ...pick } = retry;
    return pick;
  }
  const candidates = candidatesOf({ articles: data.articles, picks: data.picks, readKeys: await loadReadKeys() });
  return candidates.length ? recommend(candidates) : undefined;
}

async function recommend(candidates) {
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
