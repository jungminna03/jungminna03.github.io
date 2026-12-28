// 트렌드 데이터 → AI 분석: 결론과 흐름, 그리고 왜 그렇게 됐는지
//   1단계 researchText: 데이터에서 눈에 띄는 흐름을 골라 원인을 웹 검색으로 조사한다 (출처 URL 이 남는다)
//   2단계 generateObject: 데이터 + 조사 메모 + 지난 분석으로 결론 · 흐름(근거 → 왜) · 만들어 볼 게임을 쓴다
import { z } from 'zod';
import { generateObject, researchText } from '../lib/ai.mjs';
import { usd } from './analyze.mjs';
import { notesBlock } from './notes.mjs';

const Flow = z.object({
  title: z.string().describe('흐름 한 줄: 무엇이 어디로 가고 있는지 (한국어 40자 이내)'),
  evidence: z.string().describe('데이터 근거 1~2문장. 숫자를 인용한다 (한국어)'),
  why: z.string().describe('왜 이렇게 됐는지 2~4문장. 조사로 확인한 원인은 무엇에서 확인했는지 밝히고, 데이터로만 짐작한 것은 "추정" 이라고 쓴다 (한국어)'),
  confirmed: z.boolean().describe('원인을 조사 메모의 웹 자료로 확인했으면 true, 데이터로 짐작했으면 false'),
  sources: z.array(z.string()).describe('원인 근거 URL 0~3개. 출처 목록에 있는 URL 만'),
});

const Section = z.object({
  headline: z.string().describe('결론 한 줄. 사실 나열이 아니라 "그래서 무엇인지" (한국어 40자 이내)'),
  conclusion: z.string().describe('결론 2~3문장: 아래 흐름들이 합쳐서 무엇을 뜻하는지, 1인 개발자에게 무엇을 말하는지 (한국어)'),
  flows: z.array(Flow).describe('흐름 3~4개, 중요한 순서'),
});

const InsightSchema = z.object({
  verdict: z.object({
    headline: z.string().describe('이번 리포트 전체의 결론 한 줄 (한국어 40자 이내)'),
    body: z.string().describe('결론 3~4문장: 시장이 어디로 가고 있고 왜 그런지, 그래서 이 사람은 지금 무엇을 해야 하는지 (한국어)'),
  }),
  indie: Section,
  market: Section,
  ideas: z
    .array(
      z.object({
        title: z.string().describe('만들어 볼 게임 방향 한 줄 (한국어)'),
        genres: z.array(z.string()).describe('장르 태그 2~4개'),
        why: z.string().describe('왜 지금 이 방향인지 — 위 흐름과 그 원인에 기대어, 출시 수(경쟁)·1개당 매출·화제성 숫자를 인용 (한국어 2~3문장)'),
        scope: z.string().describe('Unity 1인 개발 기준 첫 버전(데모/얼리 액세스) 범위와 예상 기간 (한국어 1~2문장)'),
        references: z.array(z.string()).describe('데이터에 나온 참고 게임 이름 1~3개'),
        risks: z.string().describe('주의할 점 한 문장. 흐름이 바뀔 수 있는 조건이 있으면 그것 (한국어)'),
      }),
    )
    .describe('만들어 볼 만한 게임 방향 3개'),
});

const SYSTEM =
  '너는 스팀·모바일 게임 시장을 해석하는 인디 게임 프로듀서다. 숫자를 늘어놓는 데서 멈추지 않고, 그 숫자가 왜 그렇게 나왔는지와 그래서 무엇을 해야 하는지까지 쓴다. ' +
  '숫자는 주어진 데이터에 있는 것만 쓰고 만들지 않는다. 원인은 조사 메모에서 확인한 것과 데이터로 짐작한 것을 구분한다. ' +
  '매출은 리뷰 수 기반 추정치라는 한계를 알고 해석한다. 모든 글은 한국어로 짧고 구체적으로 쓴다.';

const RESEARCH_SYSTEM =
  '너는 게임 시장 애널리스트다. 데이터에 나타난 흐름의 원인을 웹 검색으로 조사한다. 확인한 사실만 쓰고, 사실마다 어디서 확인했는지 밝힌다. ' +
  '원인을 찾지 못했으면 찾지 못했다고 쓰고 지어내지 않는다.';

const pct = (n) => (n == null ? '-' : `${n}%`);
const num = (n) => (n ? n.toLocaleString('en-US') : '0');

/** 리포트 데이터 요약 (조사 · 분석 프롬프트가 같이 쓴다) */
export function dataDigest({ report, news = [] }) {
  const { indie, market, window } = report;
  const genres = indie.genres
    .slice(0, 25)
    .map((g) => `- ${g.name}(${g.en}): ${g.releases} / ${g.traction} / ${usd(g.revenue)} / ${usd(g.perRelease)} / ${usd(g.median)} / ${pct(g.positive)} / ${num(g.youtube)}`)
    .join('\n');
  const games = indie.topGames
    .map(
      (g, i) =>
        `${i + 1}. ${g.name} (${g.tags.join(', ')}) — 출시 ${g.released}, $${g.price}, 리뷰 ${num(g.reviews)} (긍정 ${pct(g.positive)}), 추정 ${usd(g.revenue)}` +
        `${g.owners ? `, 보유자 ${g.owners}` : ''}${g.youtube ? `, 유튜브 상위 영상 조회수 합 ${num(g.youtube.views)}` : ''}`,
    )
    .join('\n');
  const flags = (s) => [s.isNew && '신작', s.free && '무료', s.indie && '인디', s.earlyAccess && '얼리액세스'].filter(Boolean).join('·');
  const sellers = market.sellers.map((s) => `${s.rank}. ${s.name} [${flags(s) || '-'}] ${s.tags.join(', ')} (출시 ${s.released ?? '-'})`).join('\n');
  const played = market.mostPlayed.map((s) => `${s.rank}. ${s.name} — 최고 동접 ${num(s.peak)}`).join('\n');
  const mobile = market.mobileJP.map((m) => `${m.rank}. ${m.name} (${m.publisher})`).join('\n');
  const headlines = news.map((n) => `- [${n.feed}] ${n.title}`).join('\n');
  const majors = report.majors?.games?.length
    ? `${report.majors.headline}\n${report.majors.games.map((g) => `- ${g.name} (${g.released}, ${g.platforms.join('·')}): ${g.summary}${g.sales ? ` / ${g.sales}` : ''}`).join('\n')}`
    : '(없음)';

  const charts = (report.charts ?? [])
    .map((c) => `- ${c.title} (${c.basis}, ${c.unit}): ${c.items.map((i) => `${i.label} ${i.value}${i.change == null ? '' : ` (${c.changeBasis} ${i.change}%)`}`).join(', ')}`)
    .join('\n');

  return `## 스팀 인디 신작 (최근 ${window.days}일: ${window.from} ~ ${window.to})
총 ${num(indie.releases)}개 (유료 ${num(indie.paid)} · 무료 ${num(indie.free)}), 리뷰 ${report.method.tractionReviews}개 이상 ${num(indie.withTraction)}개
추정 매출 = 리뷰 수 × ${report.method.reviewMultiplier} × 출시가 × ${report.method.priceRealization}

### 장르별: 출시 수 / 리뷰${report.method.tractionReviews}+ / 추정 매출 합 / 출시 1개당 / 중앙값 / 평균 긍정률 / 유튜브 조회수(상위 게임만)
${genres}

### 추정 매출 상위 인디 신작
${games || '(없음)'}

## 스팀 전체 시장
### 주간 매출 TOP (전 세계)
${sellers}

### 동시 접속 TOP
${played}

## 일본 App Store 게임 매출 TOP
${mobile || '(없음)'}

## 최근 대작 출시 · 평가 (웹 조사)
${majors}
${charts ? `\n## 개선사항으로 넣은 그래프 (같은 것을 말할 때는 이 숫자를 쓴다)\n${charts}\n` : ''}
## 최근 업계 기사 제목 (참고용)
${headlines || '(없음)'}`;
}

/** 1단계: 흐름의 원인 조사 프롬프트 */
export function buildResearchPrompt({ report, news, today, notes = '' }) {
  return `오늘은 ${today} 이다. 아래는 스팀 인디 신작과 전체 게임 시장 데이터다.

${dataDigest({ report, news })}

## 할 일
이 데이터에서 눈에 띄는 흐름을 5~6개 고른다 (인디 신작 3~4개, 전체 시장·플랫폼 2개 정도). 그리고 흐름마다 "왜 그렇게 됐는지" 원인을 웹에서 조사한다.
- 히트작이 왜 떴는지: 스트리머·유튜브·틱톡 바이럴, 스팀 이벤트·할인·페스티벌·추천, 먼저 뜬 히트작의 영향(장르 붐·비슷한 게임), 가격, 퍼블리셔·마케팅, 데모·얼리 액세스 전략
- 장르가 왜 몰리거나 돈을 버는지: 최근 히트작, 개발 도구·에셋, 플랫폼 정책, 계절, 대작 출시 일정
- 전체 시장: 대작 출시·할인·정책·업계 이슈가 매출·동접 순위에 준 영향
- 상위 히트작은 게임 이름으로 직접 검색해서 출시 전후에 무슨 일이 있었는지 확인한다

흐름마다 이렇게 적는다.
1. 흐름: 데이터에서 본 것 (숫자 인용)
2. 확인한 원인: 무엇을 어디서 확인했는지 (출처 붙임)
3. 확인 못 한 것: 찾았지만 근거가 없던 것, 데이터로만 짐작되는 것${notesBlock(notes)}`;
}

/** 지난 분석 때의 숫자 (다음 분석이 무엇이 바뀌었는지 볼 수 있게 저장한다) */
export function basisOf(report) {
  return {
    date: report.window.to,
    genres: report.indie.genres.slice(0, 20).map((g) => ({ en: g.en, name: g.name, releases: g.releases, perRelease: g.perRelease })),
    topGames: report.indie.topGames.slice(0, 10).map((g) => ({ name: g.name, revenue: g.revenue, reviews: g.reviews })),
    sellers: report.market.sellers.slice(0, 10).map((s) => s.name),
  };
}

/** 지난 분석과 지금의 숫자 비교 (지난 분석이 없으면 빈 문자열) */
export function compareWithPrevious(previous, report) {
  const basis = previous?.basis;
  if (!basis) return '';
  const before = new Map(basis.genres.map((g) => [g.en, g]));
  const genres = report.indie.genres
    .slice(0, 20)
    .filter((g) => before.has(g.en))
    .map((g) => {
      const b = before.get(g.en);
      return `- ${g.name}: 출시 ${b.releases} → ${g.releases}, 1개당 ${usd(b.perRelease)} → ${usd(g.perRelease)}`;
    });
  const oldGames = new Set(basis.topGames.map((g) => g.name));
  const newGames = report.indie.topGames.slice(0, 10).filter((g) => !oldGames.has(g.name)).map((g) => g.name);
  const oldSellers = new Set(basis.sellers);
  const newSellers = report.market.sellers.slice(0, 10).filter((s) => !oldSellers.has(s.name)).map((s) => s.name);
  const flows = [previous.indie, previous.market].flatMap((section) => section?.flows ?? []).map((f) => `- ${f.title}`);
  return `## 지난 분석 (${basis.date}) 대비
지난 결론: ${previous.verdict?.headline ?? previous.indie?.headline ?? '-'}
${flows.length ? `지난 흐름:\n${flows.join('\n')}\n` : ''}
### 장르 숫자 변화 (최근 ${report.window.days}일 창이라 기간이 겹친다)
${genres.join('\n') || '(비교할 장르 없음)'}

### 새로 매출 상위 10에 든 인디 신작
${newGames.join(', ') || '(없음)'}

### 새로 스팀 주간 매출 TOP 10에 든 게임
${newSellers.join(', ') || '(없음)'}`;
}

/** 개선사항은 지난 글을 읽고 적은 것이라, 무엇을 고치라는 말인지 알 수 있게 전문을 준다 */
function previousText(previous) {
  if (!previous) return '';
  const { verdict, indie, market, ideas } = previous;
  return `

## 지난 글 전문 (아래 개선사항은 이 글이나 그 전 글을 읽고 적은 것이다. 이미 반영된 점은 유지하고, 아직 안 된 점을 고친다)
${JSON.stringify({ verdict, indie, market, ideas })}`;
}

/** 2단계: 분석 프롬프트 */
export function buildTrendsPrompt({ report, news, profile, research = null, previous = null, notes = '' }) {
  const sourceList = research?.sources?.length ? research.sources.map((s) => `- ${s.title}: ${s.url}`).join('\n') : '(없음)';
  const comparison = compareWithPrevious(previous, report);
  return `## 게임을 만들 사람
- ${profile.targetRoles.join(', ')} / 경력: ${profile.experience} / 기술: ${profile.skills.join(', ')}
- 언어: ${profile.languages.map((l) => `${l.name} ${l.level}`).join(', ')} — 일본 시장에도 관심이 있다
- 혼자 또는 소규모로 '어떤 게임을 만들기 시작해야 할지' 정하려고 한다

${dataDigest({ report, news })}
${comparison ? `\n${comparison}\n` : ''}
## 원인 조사 메모 (웹 검색)
${research?.text || '(조사 없음 — 원인은 모두 데이터로 짐작한 "추정"이다)'}

## 출처 목록 (sources 에는 여기 있는 URL 만 쓸 것)
${sourceList}

## 할 일
숫자를 늘어놓지 말고, 숫자가 왜 그렇게 나왔는지와 그래서 무엇을 뜻하는지를 쓴다. 결론이 가장 중요하다.
1. verdict: 리포트 전체의 결론. 시장이 어디로 가고 있고 왜 그런지, 그래서 이 사람이 지금 무엇을 해야 하는지.
2. indie: 인디 신작 시장. 결론(headline · conclusion)을 먼저 쓰고, 그 결론을 받치는 흐름 3~4개를 쓴다.
   흐름마다 evidence 에 데이터 숫자를, why 에 원인을 쓴다. 무엇이 많이 나오는지(경쟁), 무엇이 돈을 벌었는지, 화제성과 매출이 일치하는지, 왜 그런지.
3. market: 전체 시장·플랫폼·대작. 같은 형식. 매출 상위의 신작·무료·라이브 서비스 비중, 동접 상위, 일본 모바일, 대작 출시와 업계 이슈가 준 영향.
4. ideas: 이 사람이 지금 만들기 시작하면 좋을 게임 방향 3개. 위 흐름과 그 원인에 기대어 "왜 지금"을 설명한다.
   경쟁(출시 수)은 적당하고 1개당 매출·화제성은 높은 장르 조합을 우선하고, Unity 1인 개발로 6~12개월 안에 첫 버전을 낼 수 있는 범위로 제안한다. 근거 숫자를 반드시 인용한다.

## 원인(why)을 쓰는 법
- 조사 메모에서 확인한 원인은 무엇에서 확인했는지 밝히고(예: "개발사 인터뷰에 따르면"), confirmed 를 true 로, sources 에 그 URL 을 단다.
- 조사 메모에 없고 데이터로만 짐작한 원인은 문장에 "추정" 이라고 쓰고 confirmed 를 false 로 둔다.
- 원인 하나로 단정하지 말고, 여러 원인이 겹쳤으면 무엇이 먼저였는지까지 쓴다.
${comparison ? '- 지난 분석과 비교해 바뀐 것이 있으면 무엇이 바뀌었고 왜인지 쓴다. 지난 흐름이 이어졌는지 꺾였는지도 쓴다.\n' : ''}- 데이터와 조사 메모에 없는 숫자는 쓰지 않는다.${notes ? previousText(previous) : ''}${notesBlock(notes)}`;
}

/**
 * 분석 결과 정리: 출처는 실제 검색에서 나온 URL 로만, 출처가 없는 '확인'은 '추정'으로 낮춘다
 * @param {z.infer<typeof InsightSchema>} output
 * @param {{ url: string, title: string }[]} sources
 */
export function cleanInsights(output, sources) {
  const known = new Map(sources.map((s) => [s.url, s.title]));
  const used = new Set();
  const section = (s) => ({
    headline: s.headline.trim(),
    conclusion: s.conclusion.trim(),
    flows: s.flows.map((flow) => {
      const urls = [...new Set(flow.sources)].filter((url) => known.has(url)).slice(0, 3);
      urls.forEach((url) => used.add(url));
      return { title: flow.title.trim(), evidence: flow.evidence.trim(), why: flow.why.trim(), confirmed: flow.confirmed && urls.length > 0, sources: urls };
    }),
  });
  const indie = section(output.indie);
  const market = section(output.market);
  return {
    verdict: { headline: output.verdict.headline.trim(), body: output.verdict.body.trim() },
    indie,
    market,
    ideas: output.ideas,
    sourceTitles: Object.fromEntries([...used].map((url) => [url, known.get(url)])),
  };
}

/**
 * @param {{ report: any, news: any[], profile: any, previous?: any, today: string, model: string, notes?: string, maxSearches?: number, log?: (msg: string) => void }} input
 */
export async function aiInsights({ report, news, profile, previous = null, today, model, notes = '', maxSearches = 20, log = console.log }) {
  let research = null;
  try {
    research = await researchText({ system: RESEARCH_SYSTEM, prompt: buildResearchPrompt({ report, news, today, notes }), maxSearches, effort: 'high', model });
    log(`✓ 흐름 원인 조사 (출처 ${research.sources.length}개)`);
  } catch (err) {
    log(`원인 조사 실패 — 데이터만으로 분석합니다: ${err.message}`);
  }
  const output = await generateObject({
    system: SYSTEM,
    prompt: buildTrendsPrompt({ report, news, profile, research, previous, notes }),
    schema: InsightSchema,
    effort: 'high',
    maxTokens: 64_000,
    model,
  });
  return {
    by: 'ai',
    generatedAt: new Date().toISOString(),
    model,
    ...cleanInsights(output, research?.sources ?? []),
    basis: basisOf(report),
  };
}
