// 개선사항에서 그래프로 보여 달라고 한 것을 만든다 (그림은 TrendChart.astro 가 그린다)
//   1단계 researchText: 무엇을 그릴지 정하고 숫자를 웹에서 찾는다. 그래프를 원하지 않으면 "없음" 한 단어로 끝난다
//   2단계 generateObject: 찾은 숫자를 그래프 데이터로 옮긴다
import { z } from 'zod';
import { generateObject, researchText } from '../lib/ai.mjs';

const MAX_SLICES = 6; // 원형은 이보다 많으면 색으로 구별되지 않는다
const ETC = '기타';

const ChartSchema = z.object({
  charts: z.array(
    z.object({
      title: z.string().describe('그래프 제목 (한국어 25자 이내)'),
      section: z.enum(['indie', 'market']).describe('놓을 곳. indie: 인디 시장, market: 전체 시장·플랫폼'),
      kind: z.enum(['pie', 'bar']).describe('pie: 전체를 나눈 비중. bar: 크기 비교, 또는 서로 겹쳐서 더하면 안 되는 것'),
      unit: z.string().describe('값의 단위 (예: 억 달러, 만 명, %)'),
      basis: z.string().describe('값의 기준 (예: 2026년 전망, 전 세계 이용자 지출)'),
      changeBasis: z.string().describe('변화율의 기준 (예: 2025년 대비). 변화율이 없으면 빈 문자열'),
      items: z.array(
        z.object({
          label: z.string().describe('항목 이름 (한국어 12자 이내)'),
          value: z.number().describe('값. unit 단위의 숫자'),
          change: z.number().nullable().describe('변화율(%). 줄었으면 음수, 자료에서 확인하지 못했으면 null'),
        }),
      ),
      note: z.string().describe('읽을 때 꼭 알아야 할 것 1~2문장: 항목마다 자료나 기준이 다르면 그 차이, 추정한 값이 있으면 어떤 것인지. 없으면 빈 문자열'),
      sources: z.array(z.string()).describe('숫자를 가져온 URL. 출처 목록에 있는 것만'),
    }),
  ),
});

const SYSTEM =
  '너는 게임 시장 데이터를 다루는 리서처다. 숫자는 자료에서 확인한 것만 쓰고, 어느 기관의 몇 년 자료인지 밝힌다. 없는 숫자를 짐작해서 채우지 않는다. 한국어로 쓴다.';

/** 지금 리포트의 글. 여기 있는 숫자를 그대로 써야 글과 그래프가 어긋나지 않고, 다시 검색하지 않아도 된다 */
function writtenText(insights) {
  const flows = [insights?.indie, insights?.market].flatMap((section) => section?.flows ?? []);
  if (!flows.length) return '';
  return `

## 지금 리포트의 글 (이미 확인한 숫자와 출처)
${flows.map((f) => `- ${f.title}: ${f.evidence} ${f.why} (출처: ${f.sources.join(' , ') || '없음'})`).join('\n')}`;
}

export function buildChartResearchPrompt({ notes, today, insights = null }) {
  return `오늘은 ${today} 이다. 게임 시장 리포트를 읽는 사람이 리포트에 이런 개선사항을 적었다.

## 개선사항
${notes}

## 리포트에 이미 있는 그래프와 표
- 스팀 인디 신작의 장르별 출시 수와 1개당 추정 매출 막대, 추정 매출 상위 표, 기회 장르
- 스팀 주간 매출 · 스팀 동시 접속 · 일본 App Store 매출 순위, 최근 대작의 점수와 시청자 수${writtenText(insights)}

## 할 일
개선사항에 새 그래프나 수치 비교를 보여 달라는 말이 있는지 본다. 없으면 검색하지 말고 "없음" 한 단어만 답한다.
있으면 그 그래프에 들어갈 숫자를 웹에서 찾아서 적는다.
- 지금 리포트의 글에 있는 숫자는 다시 찾지 말고 그대로 쓴다. 빠진 것만 찾는다.
- 항목들을 한 자료에서 같은 해, 같은 기준으로 가져오는 것이 가장 좋다. 가장 최근 자료를 쓴다.
- 한 자료에 없는 항목은 다른 자료에서 찾고, 기준(이용자 지출인지 기기까지 넣은 시장 규모인지, 연도, 통화)이 어떻게 다른지 적는다.
- 변화율(전년 대비 등)을 원하면 항목마다 찾는다. 자료에 없지만 같은 자료의 두 해 값이 있으면 계산하고, 그것도 없으면 "확인 못 함" 이라고 적는다.
- 항목마다 값 · 단위 · 연도 · 변화율 · 출처를 적는다.`;
}

function buildChartPrompt({ notes, research, insights }) {
  return `## 개선사항 (게임 시장 리포트를 읽는 사람이 적었다)
${notes}${writtenText(insights)}

## 조사 메모 (웹 검색)
${research.text}

## 출처 목록 (sources 에는 여기 있는 URL 만 쓸 것)
${research.sources.map((s) => `- ${s.title}: ${s.url}`).join('\n') || '(없음)'}

## 할 일
개선사항이 원하는 그래프를 조사 메모와 리포트 글의 숫자로 만든다. 개선사항이 원하지 않은 그래프는 만들지 않는다.
- 원형을 원했으면 pie 로 만든다. 조각은 서로 겹치지 않아야 하고 ${MAX_SLICES}개까지, 나머지는 "${ETC}" 로 묶는다.
- 한 그래프의 값은 모두 같은 단위로 맞춘다. 메모와 글에 없는 숫자는 쓰지 않는다. 변화율을 확인하지 못한 항목은 change 를 null 로 둔다.
- 자료나 기준이 다른 값을 한 그래프에 섞었으면 note 에 무엇이 다른지 쓴다.
- 쓸 만한 숫자를 찾지 못한 그래프는 만들지 않는다.`;
}

/** 근거를 확인할 수 없거나 그릴 수 없는 그래프는 버리고, 큰 것부터 놓는다 */
export function cleanCharts(charts, sources) {
  const titles = new Map(sources.map((s) => [s.url, s.title]));
  return charts.flatMap((chart) => {
    const known = [...new Set(chart.sources)].filter((url) => titles.has(url)).map((url) => ({ url, title: titles.get(url) }));
    const items = chart.items.filter((item) => item.value > 0).sort((a, b) => Number(a.label === ETC) - Number(b.label === ETC) || b.value - a.value);
    if (!known.length || items.length < 2) return [];
    return [{ ...chart, items: chart.kind === 'pie' ? foldSlices(items) : items, sources: known }];
  });
}

function foldSlices(items) {
  if (items.length <= MAX_SLICES) return items;
  const rest = items.slice(MAX_SLICES - 1);
  return [...items.slice(0, MAX_SLICES - 1), { label: ETC, value: rest.reduce((sum, item) => sum + item.value, 0), change: null }];
}

/**
 * @param {{ notes: string, insights?: object | null, today: string, model: string, maxSearches: number }} options insights: 그래프만 새로 만들 때 지금 리포트의 글
 * @returns {Promise<object[]>} 개선사항이 원한 그래프 (없으면 빈 배열)
 */
export async function aiCharts({ notes, insights = null, today, model, maxSearches }) {
  if (!notes) return [];
  const research = await researchText({ system: SYSTEM, prompt: buildChartResearchPrompt({ notes, today, insights }), model, maxSearches });
  if (/^["'“]?없음/.test(research.text)) return [];
  for (const [url, title] of Object.entries(insights?.sourceTitles ?? {})) research.sources.push({ url, title });
  const { charts } = await generateObject({ system: SYSTEM, prompt: buildChartPrompt({ notes, research, insights }), schema: ChartSchema, model });
  const generatedAt = new Date().toISOString();
  return cleanCharts(charts, research.sources).map((chart) => ({ ...chart, generatedAt }));
}
