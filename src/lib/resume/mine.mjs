// 내 정보 — 공개 저장소에 둘 수 없는 값. 브라우저에만 저장하고 AI 에는 보내지 않는다.
// AI 는 {birth.y}年 같은 자리표시만 쓰고, 실제 값은 여기서 넣는다.

/** @type {{ key: string, label: string, type?: 'date' | 'lines' | 'photo', tokens?: string[] }[]} */
export const MINE = [
  { key: 'nameKana', label: '이름 (가타카나)', tokens: ['nameKana', 'name.ja'] },
  { key: 'nameHanja', label: '이름 (한자)' },
  { key: 'nameEn', label: '이름 (영문)' },
  { key: 'birth', label: '생년월일', type: 'date', tokens: ['birth.y', 'birth.m', 'birth.d', 'birth.era', 'age'] },
  { key: 'gender', label: '성별' },
  { key: 'postal', label: '우편번호' },
  { key: 'address', label: '주소' },
  { key: 'addressKana', label: '주소 (가타카나)' },
  { key: 'military', label: '병역' },
  { key: 'licenses', label: '자격증', type: 'lines' },
  { key: 'career', label: '경력', type: 'lines' },
  { key: 'photo', label: '증명사진', type: 'photo' },
];

const FIELD_OF = new Map(MINE.flatMap((field) => (field.tokens ?? [field.key]).map((token) => [token, field])));

/** AI 에 알려 줄 자리표시 목록 */
export const TOKENS = [...FIELD_OF].map(([token, field]) => [token, field.label]);

const ERAS = [['令和', 2019, '2019-05-01'], ['平成', 1989, '1989-01-08'], ['昭和', 1926, '1926-12-25']];

function birthParts(birth, today) {
  const [y, m, d] = birth.split('-').map(Number);
  const [era, first] = ERAS.find(([, , from]) => birth >= from) ?? ['', 1];
  const had = today.slice(5) >= birth.slice(5);
  return { 'birth.y': y, 'birth.m': m, 'birth.d': d, 'birth.era': `${era}${y === first ? '元' : y - first + 1}`, age: Number(today.slice(0, 4)) - y - (had ? 0 : 1) };
}

/**
 * 자리표시를 실제 값으로 바꾼다. 아직 적지 않은 값은 빈칸이 되고 missing 에 이름이 남는다.
 * 개인 정보만 적는 칸인데 아는 값이 하나도 없으면 年月日 같은 틀만 남기지 않고 통째로 비운다
 * @param {string} text @param {Record<string, string>} mine @param {string} today YYYY-MM-DD
 */
export function expand(text, mine, today) {
  // 일본 양식의 이름 칸: 한자 이름이 있으면 한자, 없으면 가타카나
  const values = { ...mine, 'name.ja': mine.nameHanja || mine.nameKana, ...(/^\d{4}-\d{2}-\d{2}$/.test(mine.birth ?? '') ? birthParts(mine.birth, today) : {}) };
  const missing = new Set();
  let known = 0;
  const out = text.replace(/\{([a-zA-Z.]+)\}/g, (match, token) => {
    const field = FIELD_OF.get(token);
    if (!field) return match;
    if (token === 'photo') return ''; // 그림은 글이 아니라 따로 넣는다
    if (values[token] === undefined || values[token] === '') missing.add(field.label);
    else known += 1;
    return values[token] ?? '';
  });
  const frameOnly = missing.size > 0 && !known && out.length <= 20;
  return { text: frameOnly ? '' : out, missing: [...missing], photo: text.includes('{photo}') };
}
