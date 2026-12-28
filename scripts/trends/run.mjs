// 게임 트렌드 분석 → src/data/trends.json
// 실행: npm run trends   (개선사항을 반영하려면 TREND_NOTES="…" npm run trends)
//       npm run trends -- --charts   지금 리포트는 그대로 두고, 개선사항이 원하는 그래프만 새로 만든다
import config from '../../config/trends.mjs';
import profile from '../../config/profile.mjs';
import { aiEnabled } from '../lib/ai.mjs';
import { kstDate, readJson, warn, writeJson } from '../lib/util.mjs';
import { estimateRevenue, genreStats, marketSummary, normalizeGame, opportunities, rankEntry, ruleInsights, topGames } from './analyze.mjs';
import { aiCharts } from './charts.mjs';
import { appleTopGrossingJP, recentNews, steamSpyOwners, youtubeBuzz, youtubeEnabled } from './external.mjs';
import { aiInsights } from './insights.mjs';
import { majorReleases } from './majors.mjs';
import { cleanNotes } from './notes.mjs';
import { mostPlayed, pause, recentReleases, tagNames, weeklyTopSellers } from './steam.mjs';

const OUTPUT = 'src/data/trends.json';
const previous = await readJson(OUTPUT, null);
const notes = cleanNotes(process.env.TREND_NOTES);
const now = new Date();
let failed = false;

if (process.argv.includes('--charts')) {
  const wanted = notes || previous.notes;
  const charts = await aiCharts({ notes: wanted, insights: previous.insights, today: kstDate(now), model: config.model, ...config.charts });
  if (!charts.length) throw new Error('만든 그래프가 없습니다 (지난 리포트 유지)');
  await writeJson(OUTPUT, { ...previous, notes: wanted, charts });
  console.log(`✓ 그래프 ${charts.length}개: ${charts.map((chart) => chart.title).join(', ')}`);
  process.exit();
}

// 1) 태그 이름 (영어: 설정의 장르 이름 → id, 한국어: 화면 표시)
const [enTags, koTags] = await Promise.all([tagNames('english'), tagNames('koreana')]);
const idByName = new Map([...enTags].map(([id, name]) => [name.toLowerCase(), id]));
const genres = config.genres.flatMap((en) => {
  const id = idByName.get(en.toLowerCase());
  if (!id) warn(`장르 태그를 찾지 못함: ${en}`);
  return id ? [{ id, en, ko: koTags.get(id) }] : [];
});

// 2) 최근 신작 (실패하면 지난 리포트를 그대로 둔다)
console.log(`최근 ${config.windowDays}일 신작 수집…`);
const releases = await recentReleases(config.windowDays, { log: console.log });
const recent = releases.items.map((item) => normalizeGame(item, koTags));
const indie = recent.filter((game) => game.indie);
for (const game of indie) game.revenue = estimateRevenue(game, config);
// 중간에 막혔으면 실제로 모은 가장 오래된 출시일부터로 기간을 적는다
const oldest = recent.map((game) => game.released).filter(Boolean).sort()[0];
const windowFrom = releases.complete || !oldest ? kstDate(new Date(now.getTime() - config.windowDays * 86_400_000)) : oldest;
const windowDays = Math.round((now.getTime() - Date.parse(windowFrom)) / 86_400_000);
if (!releases.complete) warn(`신작 목록을 끝까지 못 가져와서 ${windowFrom} 이후 ${windowDays}일치로 분석합니다.`);
console.log(`✓ 신작 ${recent.length}개 (인디 ${indie.length}개)`);

// 3) 추정 매출 상위 + SteamSpy 보유자 + 유튜브 화제성
const top = topGames(indie, config.topGames);
for (const game of top) {
  try {
    game.owners = await steamSpyOwners(game.appid);
  } catch {
    // 보유자 추정은 없어도 된다
  }
  await pause(1100);
}
if (youtubeEnabled()) {
  for (const game of top.slice(0, config.youtube.games)) {
    try {
      game.youtube = await youtubeBuzz(game.name, game.released, config.youtube.videosPerGame);
    } catch (err) {
      warn(`유튜브 조회 실패 (${game.name}): ${err.message}`);
      if (err.quota) break;
    }
  }
  console.log(`✓ 유튜브 화제성 ${top.filter((game) => game.youtube).length}개`);
} else {
  console.log('YOUTUBE_API_KEY 가 없어서 유튜브 화제성은 건너뜁니다.');
}

// 4) 전체 시장 (부분 실패는 지난 값으로)
let market = previous?.market ?? { sellers: [], mostPlayed: [], mobileJP: [], summary: marketSummary([]) };
try {
  const sellers = (await weeklyTopSellers(30)).map((rank) => rankEntry(rank, koTags, now.getTime()));
  const played = (await mostPlayed(15)).map((rank) => rankEntry(rank, koTags, now.getTime()));
  market = { ...market, sellers, mostPlayed: played, summary: marketSummary(sellers) };
  console.log(`✓ 주간 매출 TOP ${sellers.length} · 동접 TOP ${played.length}`);
} catch (err) {
  failed = true;
  warn(`스팀 순위 실패 — 이전 값 유지: ${err.message}`);
}
try {
  market.mobileJP = await appleTopGrossingJP(15);
  console.log(`✓ 일본 모바일 매출 TOP ${market.mobileJP.length}`);
} catch (err) {
  warn(`일본 모바일 순위 실패 — 이전 값 유지: ${err.message}`);
}

// 5) 리포트
const genreTable = genreStats(indie, genres, config);
const report = {
  generatedAt: now.toISOString(),
  window: { days: windowDays, from: windowFrom, to: kstDate(now), complete: releases.complete },
  method: { reviewMultiplier: config.reviewMultiplier, priceRealization: config.priceRealization, tractionReviews: config.tractionReviews },
  total: recent.length,
  indie: {
    releases: indie.length,
    paid: indie.filter((game) => !game.free).length,
    free: indie.filter((game) => game.free).length,
    withTraction: indie.filter((game) => game.reviews >= config.tractionReviews).length,
    genres: genreTable.slice(0, 30),
    opportunities: opportunities(genreTable, config),
    topGames: top.map(({ tagIds, indie: _indie, ...game }) => game),
  },
  market,
  insights: null,
  notes,
  majors: previous?.majors ?? null,
  charts: [],
  sources: { youtube: youtubeEnabled() },
};

// 6) 대작 출시·평가 — 웹 검색으로 조사 (실패하면 이전 값 유지). AI 분석이 이 결과도 읽는다
if (aiEnabled()) {
  try {
    report.majors = await majorReleases({ today: kstDate(now), model: config.model, notes, ...config.majors });
    console.log(`✓ 대작 현황 ${report.majors.games.length}개 · 출시 예정 ${report.majors.upcoming.length}개`);
  } catch (err) {
    failed = true;
    warn(`대작 현황 조사 실패 — 이전 값 유지: ${err.message}`);
  }
}

// 7) 개선사항이 원하는 그래프 (실패하면 이전 그래프 유지)
if (aiEnabled()) {
  try {
    report.charts = await aiCharts({ notes, today: kstDate(now), model: config.model, ...config.charts });
    if (report.charts.length) console.log(`✓ 그래프 ${report.charts.length}개`);
  } catch (err) {
    failed = true;
    report.charts = previous?.charts ?? [];
    warn(`그래프 만들기 실패 — 이전 그래프 유지: ${err.message}`);
  }
}

// 8) AI 분석 — 흐름의 원인을 웹 검색으로 조사한 뒤 결론 · 흐름 · 만들어 볼 게임을 쓴다.
//    실패하면 여기서 멈춘다: 버튼을 눌러야만 도니까, 저장하지 않고 지난 리포트를 그대로 둔다
if (aiEnabled()) {
  report.insights = await aiInsights({
    report,
    news: await recentNews(config.feeds, config.newsHours),
    profile,
    previous: previous?.insights?.by === 'ai' ? previous.insights : null,
    today: kstDate(now),
    model: config.model,
    notes,
    maxSearches: config.analysis.maxSearches,
  });
  console.log('✓ AI 분석 작성');
} else {
  report.insights = ruleInsights({ windowDays, indie: report.indie, market }, config);
  console.log('ANTHROPIC_API_KEY 가 없어서 규칙 요약만 씁니다.');
}

await writeJson(OUTPUT, report);
console.log(`저장: ${OUTPUT}`);
if (failed) process.exitCode = 1;
