import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DOMParser, XMLSerializer } from '@xmldom/xmldom';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { openDocx } from '../../src/lib/resume/docx.mjs';
import { ask } from '../../src/lib/resume/ask.mjs';
import { findCells, findLines, fit, freeArea, wrap } from '../../src/lib/resume/layout.mjs';
import { expand, TOKENS } from '../../src/lib/resume/mine.mjs';

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const p = (text = '', rPr = '') => `<w:p><w:pPr><w:jc w:val="left"/></w:pPr><w:r><w:rPr>${rPr}</w:rPr>${text && `<w:t>${text}</w:t>`}</w:r></w:p>`;
const tc = (inner) => `<w:tc><w:tcPr><w:tcW w:w="1700"/></w:tcPr>${inner}</w:tc>`;
const docx = (body) =>
  zipSync({
    '[Content_Types].xml': strToU8('<Types xmlns="x"><Default Extension="xml" ContentType="application/xml"/></Types>'),
    'word/_rels/document.xml.rels': strToU8('<Relationships xmlns="y"></Relationships>'),
    'word/document.xml': strToU8(`<?xml version="1.0"?><w:document ${NS}><w:body>${body}<w:sectPr/></w:body></w:document>`),
  });
const xml = { DOMParser, XMLSerializer };
const documentOf = (bytes) => strFromU8(unzipSync(bytes)['word/document.xml']);
const FORM = docx(
  p('エントリーシート') + p() + p() +
  `<w:tbl><w:tr><w:trPr><w:trHeight w:val="400" w:hRule="exact"/></w:trPr>${tc(`<w:sdt><w:sdtContent>${p('学校名')}</w:sdtContent></w:sdt>`)}${tc(p('', '<w:sz w:val="22"/>'))}</w:tr>
   <w:tr>${tc(p('（例）アクション', '<w:color w:val="999999"/><w:sz w:val="18"/>') + p('二行目'))}${tc(`<w:tbl><w:tr>${tc(p('안쪽'))}</w:tr></w:tbl>${p()}`)}</w:tr></w:tbl>`,
);

test('openDocx: 문단과 표의 칸마다 번호를 붙여 글로 옮긴다', () => {
  const { outline, targets } = openDocx(FORM, xml);
  assert.equal(outline, ['p1: "エントリーシート"', 'p2: ""', '[표]', '| c3: "学校名" | c4: "" |', '| c5: "（例）アクション\\n二行目" | (안쪽 표) |', '[표]', '| c6: "안쪽" |', '[표 끝]', 'p7: ""', '[표 끝]'].join('\n'));
  assert.equal(targets.get('c5').text, '（例）アクション\n二行目');
});

test('fill: 칸의 글만 바꾸고 글꼴 크기는 물려받는다. 보기 글의 회색과 못 박은 높이는 풀어 준다', () => {
  const filled = openDocx(FORM, xml).fill(new Map([['c4', '湖西大学校 & <情報>'], ['c5', '한 줄\n두 줄']]));
  const again = openDocx(filled, xml);
  assert.equal(again.targets.get('c4').text, '湖西大学校 & <情報>');
  assert.equal(again.targets.get('c5').text, '한 줄\n두 줄');
  assert.equal(again.targets.get('c3').text, '学校名');
  const body = documentOf(filled);
  assert.match(body, /<w:sz w:val="22"\/><\/w:rPr><w:t xml:space="preserve">湖西/);
  assert.match(body, /<w:sz w:val="18"\/><\/w:rPr><w:t xml:space="preserve">한 줄/);
  assert.doesNotMatch(body, /999999|w:hRule="exact"/);
  assert.match(body, /<w:sectPr\/>/);
});

test('fill: 사진은 칸 안에 그림으로 들어가고, 파일 · 관계 · 형식이 함께 등록된다', () => {
  const filled = openDocx(FORM, xml).fill(new Map(), new Map([['c4', { bytes: new Uint8Array([1, 2, 3]), width: 300, height: 400 }]]));
  const files = unzipSync(filled);
  assert.deepEqual([...files['word/media/photo1.jpg']], [1, 2, 3]);
  assert.match(strFromU8(files['word/_rels/document.xml.rels']), /Id="rIdPhoto1"[^>]*Target="media\/photo1.jpg"/);
  assert.match(strFromU8(files['[Content_Types].xml']), /Extension="jpg"/);
  assert.match(documentOf(filled), /r:embed="rIdPhoto1"/);
  const [, cx, cy] = documentOf(filled).match(/<wp:extent cx="(\d+)" cy="(\d+)"/);
  assert.ok(Math.abs(cy / cx - 4 / 3) < 0.01 && cx <= 30 * 36_000);
});

test('expand: 자리표시를 내 정보로 바꾸고, 없는 값은 이름을 알려 준다', () => {
  const mine = { birth: '2001-03-05', address: '서울' };
  assert.deepEqual(expand('{birth.y}年{birth.m}月{birth.d}日（満{age}歳）', mine, '2026-03-04'), { text: '2001年3月5日（満24歳）', missing: [], photo: false });
  assert.equal(expand('{birth.era}年 {age}', mine, '2026-03-05').text, '平成13年 25');
  assert.equal(expand('{birth.era}年', { birth: '2019-05-01' }, '2026-01-01').text, '令和元年');
  assert.deepEqual(expand('〒{postal} {address}', mine, '2026-01-01'), { text: '〒 서울', missing: ['우편번호'], photo: false });
  assert.deepEqual(expand('{photo}', mine, '2026-01-01'), { text: '', missing: [], photo: true });
  assert.equal(expand('{birth.y}年{birth.m}月{birth.d}日', {}, '2026-01-01').text, ''); // 틀만 남기지 않는다
  assert.equal(expand('{name.ja}', { nameKana: 'ナ', nameHanja: '羅' }, '2026-01-01').text, '羅');
  assert.equal(expand('{unknown} {}', mine, '2026-01-01').text, '{unknown} {}');
});

/** 글로 그린 표 → 픽셀 (한 칸을 20×16 픽셀로) */
function bitmap(rows) {
  const [sx, sy] = [20, 16];
  const [w, h] = [rows[0].length * sx, rows.length * sy];
  const px = new Uint8Array(w * h);
  rows.forEach((row, r) => [...row].forEach((ch, c) => {
    const [x0, y0] = [c * sx, r * sy];
    if ('-+'.includes(ch)) for (let x = ch === '+' && c === 0 ? 0 : x0; x < x0 + sx; x += 1) px[(y0 + 8) * w + x] = 1;
    if ('|+'.includes(ch)) for (let y = y0; y < y0 + sy; y += 1) px[y * w + x0 + 10] = 1;
    if (ch === 'x') for (let x = x0 + 2; x < x0 + 14; x += 1) px[(y0 + 8) * w + x] = 1; // 글자 획
  }));
  return [(x, y) => px[y * w + x] === 1, w, h];
}

test('findCells: 선으로 둘러싸인 칸만 찾고 글자와 바깥은 세지 않는다', () => {
  const cells = findCells(...bitmap(['          ', ' +---+---+', ' |xx |   |', ' |   |   |', ' +---+---+', ' |       |', ' |  x    |', ' +---+---+', '          ', '   x x    ']), 1);
  assert.equal(cells.length, 3);
  const [a, b, wide] = cells;
  assert.ok(a.x < b.x && Math.abs(a.y - b.y) < 3 && wide.y > a.y);
  assert.ok(Math.abs(wide.w - 159) < 6, String(wide.w));
});

test('findLines: 칸 밖의 긴 가로줄 위를 적는 곳으로 본다', () => {
  const [ink, w, h] = bitmap(['       ', ' ----- ', '       ', '   x   ', ' +---+ ', ' |   | ', ' +---+ ']);
  const lines = findLines(ink, w, h, findCells(ink, w, h, 1), 1);
  assert.equal(lines.length, 1);
  assert.ok(lines[0].w === 100 && lines[0].y + lines[0].h === 24, JSON.stringify(lines[0]));
});

test('freeArea: 칸 안의 인쇄된 글을 피해 넓은 쪽을 쓴다', () => {
  const rect = { x: 0, y: 0, w: 200, h: 30 };
  const right = freeArea(rect, [{ x: 4, y: 8, w: 40, h: 12 }]);
  assert.ok(right.x >= 44 && right.w > 140);
  const below = freeArea({ x: 0, y: 0, w: 200, h: 120 }, [{ x: 4, y: 4, w: 180, h: 12 }, { x: 999, y: 4, w: 10, h: 10 }]);
  assert.ok(below.y >= 16 && below.h > 90 && below.w > 180);
});

test('wrap · fit: 칸을 넘지 않게 줄을 나누고 글자를 줄인다', () => {
  const measure = (text, size = 10) => [...text].reduce((sum, ch) => sum + (ch.charCodeAt(0) < 0x250 ? size / 2 : size), 0);
  assert.deepEqual(wrap('가나다라 Unity 6', 50, measure), ['가나다라 ', 'Unity 6']);
  assert.deepEqual(wrap('a\n\nb', 50, measure), ['a', '', 'b']);
  assert.deepEqual(fit('짧은 글', { w: 200, h: 20 }, measure).size, 10.5);
  const long = fit('가'.repeat(60), { w: 100, h: 60 }, measure);
  assert.ok(long.size < 10.5 && !long.overflow && long.lines.every((line) => measure(line, long.size) <= 100));
  assert.equal(fit('가'.repeat(900), { w: 50, h: 20 }, measure).overflow, true);
});

test('ask: 양식의 언어에 맞는 자소서만 보내고, 스키마를 못 지킨 답은 다시 받는다', async () => {
  const answer = { fileName: '湖西大学校_{name.ja}', blanks: [{ id: 'c4', label: '학교명', source: 'fact', value: '湖西大学校' }] };
  const sent = [];
  const replies = [{ stop_reason: 'schema_enforcement_failed', content: [{ type: 'text', text: '{"bl' }] }, { stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(answer) }] }];
  const client = { beta: { messages: { stream: (body) => (sent.push(body), { finalMessage: async () => replies.shift() }) } } };
  const facts = { text: '공개 자료', letters: [{ lang: 'ko', text: '한국어 자소서' }, { lang: 'ja', text: '日本語の自己PR' }] };
  const form = { name: 'ES', outline: 'c3: "学校名を入力してください"', images: ['AAAA'], facts, today: '2026-12-29' };
  assert.deepEqual(await ask(client, form), answer);
  assert.equal(sent.length, 2);
  const [{ system, messages }] = sent;
  const body = JSON.stringify(messages);
  assert.match(body, /日本語の自己PR/);
  assert.doesNotMatch(body, /한국어 자소서/);
  assert.match(body, /"media_type":"image\/jpeg","data":"AAAA"/);
  for (const [token] of TOKENS) assert.ok(system.includes(`{${token}}`), token);
  replies.push({ stop_reason: 'refusal', content: [] });
  await assert.rejects(ask(client, form), /채우지 않겠다고/);
});
