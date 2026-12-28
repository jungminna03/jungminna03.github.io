import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pieSlices } from '../../src/lib/pie.mjs';
import { setClient } from '../lib/ai.mjs';
import { aiCharts, buildChartResearchPrompt, cleanCharts } from './charts.mjs';
import { notesBlock } from './notes.mjs';

const KNOWN = [{ url: 'https://newzoo.com/a', title: 'Newzoo' }];
const chart = (over = {}) => ({
  title: '플랫폼별 매출', section: 'market', kind: 'pie', unit: '억 달러', basis: '2026년', changeBasis: '2025년 대비', note: '',
  items: [{ label: 'PC', value: 400, change: 10.4 }, { label: '모바일', value: 1000, change: 7.7 }], sources: ['https://newzoo.com/a'], ...over,
});

test('cleanCharts: 큰 것부터 놓고, 모르는 출처와 근거 없는 그래프는 버린다', () => {
  const [one, ...rest] = cleanCharts(
    [
      chart({ sources: ['https://newzoo.com/a', 'https://made.up/x'] }),
      chart({ title: '출처 없음', sources: ['https://made.up/x'] }),
      chart({ title: '한 조각', items: [{ label: 'PC', value: 1, change: null }] }),
      chart({ title: '값이 없음', items: [{ label: 'PC', value: 5, change: null }, { label: '콘솔', value: 0, change: null }] }),
    ],
    KNOWN,
  );
  assert.deepEqual(rest, []);
  assert.deepEqual(one.items.map((i) => i.label), ['모바일', 'PC']);
  assert.deepEqual(one.sources, [{ url: 'https://newzoo.com/a', title: 'Newzoo' }]);
});

test('cleanCharts: 원형은 여섯 조각까지, 나머지는 기타로 합치고 기타는 맨 뒤', () => {
  const items = [10, 9, 8, 7, 6, 5, 4].map((value, i) => ({ label: `P${i}`, value, change: 1 }));
  const [pie] = cleanCharts([chart({ items: [{ label: '기타', value: 50, change: 2 }, ...items] })], KNOWN);
  assert.deepEqual(pie.items.map((i) => [i.label, i.value, i.change]), [['P0', 10, 1], ['P1', 9, 1], ['P2', 8, 1], ['P3', 7, 1], ['P4', 6, 1], ['기타', 59, null]]);
  const [bar] = cleanCharts([chart({ kind: 'bar', items })], KNOWN);
  assert.equal(bar.items.length, 7);
  const [small] = cleanCharts([chart({ items: [{ label: '기타', value: 50, change: 2 }, { label: 'PC', value: 5, change: 1 }] })], KNOWN);
  assert.deepEqual(small.items.map((i) => [i.label, i.change]), [['PC', 1], ['기타', 2]]);
});

test('pieSlices: 비율과 각도의 합이 한 바퀴, 열두 시에서 시작', () => {
  const slices = pieSlices([1, 1, 2], 100);
  assert.deepEqual(slices.map((s) => s.share), [0.25, 0.25, 0.5]);
  assert.match(slices[0].path, /^M100 100L100 0A100 100 0 0 1 200 100Z$/);
  assert.match(slices[2].path, /^M100 100L100 200A100 100 0 0 1 100 0Z$/);
  assert.match(pieSlices([3, 1], 100)[0].path, /A100 100 0 1 1 /); // 반 바퀴보다 크면 큰 호
});

test('aiCharts: 개선사항이 그래프를 원하지 않으면 한 번만 묻고 끝낸다', async () => {
  const calls = [];
  const answer = (text, extra = []) => ({ model: 'm', stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [...extra, { type: 'text', text }] });
  const search = { type: 'web_search_tool_result', content: [{ type: 'web_search_result', url: 'https://newzoo.com/a', title: 'Newzoo' }] };
  const client = (replies) => setClient({ beta: { messages: { stream: (params) => (calls.push(params), { finalMessage: async () => replies.shift() }) } } });
  const ask = { notes: '원형 그래프로 보여줘', today: '2026-12-29', model: 'claude-opus-5-6', maxSearches: 3 };
  try {
    client([answer('없음')]);
    assert.deepEqual(await aiCharts(ask), []);
    assert.equal(calls.length, 1);
    assert.match(calls[0].messages[0].content, /원형 그래프로 보여줘/);

    client([answer('메모', [search]), answer(JSON.stringify({ charts: [chart()] }))]);
    const [made] = await aiCharts(ask);
    assert.equal(made.title, '플랫폼별 매출');
    assert.equal(made.generatedAt.length, 24);
    assert.ok(calls.every((c) => c.model === 'claude-opus-5-6'));

    calls.length = 0;
    assert.deepEqual(await aiCharts({ ...ask, notes: '' }), []);
    assert.equal(calls.length, 0);
  } finally {
    setClient(undefined);
  }
});

test('aiCharts: 지금 리포트의 글에서 확인한 숫자와 출처를 이어서 쓴다', async () => {
  const insights = { by: 'ai', indie: { flows: [] }, market: { flows: [{ title: '모바일이 절반', evidence: '모바일 52.9%', why: '', confirmed: true, sources: ['https://old.com/r'] }] }, sourceTitles: { 'https://old.com/r': 'Old' } };
  const calls = [];
  const reply = (text) => ({ model: 'm', stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text }] });
  const replies = [reply('메모'), reply(JSON.stringify({ charts: [chart({ sources: ['https://old.com/r'] })] }))];
  setClient({ beta: { messages: { stream: (params) => (calls.push(params), { finalMessage: async () => replies.shift() }) } } });
  try {
    const [made] = await aiCharts({ notes: '원형 그래프', insights, today: '2026-12-29', model: 'm', maxSearches: 3 });
    assert.deepEqual(made.sources, [{ url: 'https://old.com/r', title: 'Old' }]);
    assert.match(calls[0].messages[0].content, /모바일 52\.9%/);
    assert.match(calls[1].messages[0].content, /모바일 52\.9%[\s\S]*- Old: https:\/\/old\.com\/r/);
  } finally {
    setClient(undefined);
  }
});

test('그래프 요청은 글로 대신하지 않게 하고, 조사 프롬프트는 같은 기준의 숫자를 찾게 한다', () => {
  assert.match(notesBlock('원형 그래프'), /그래프.*따로 만든다/);
  assert.match(buildChartResearchPrompt({ notes: 'N', today: '2026-12-29' }), /없음/);
});
