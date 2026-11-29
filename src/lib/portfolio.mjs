// @ts-check
/**
 * 기술 일기 → 포트폴리오 데이터. /portfolio 페이지와 export 스크립트가 함께 쓴다.
 *
 * @typedef {{ id: string, title: string, date: Date, tags: string[], project?: string, summary?: string, period?: string, team?: string, role?: string, links?: Record<string, string>, skills: string[], highlight?: string }} Entry
 * @typedef {{ name: string, count: number }} Tally
 * @typedef {{ text: string, entry: Entry }} Highlight
 * @typedef {{ summary?: string, intro?: string, linked: string[], body?: string }} ProjectDoc  프로젝트 포폴(src/content/projects)에서 읽은 것
 * @typedef {{ name: string, entries: Entry[], from: Date, to: Date, summary?: string, period?: string, team?: string, role?: string, links: Record<string, string>, skills: string[], highlights: Highlight[], doc?: ProjectDoc }} Project
 */

/**
 * 대소문자를 무시하고 센다 (표시는 'unity' 보다 'Unity' 처럼 대문자가 섞인 표기 우선). 같은 글 안의 중복은 한 번만 센다.
 * @param {string[][]} lists
 * @returns {Tally[]}
 */
function tally(lists) {
  /** @type {Map<string, Tally>} */
  const counts = new Map();
  for (const list of lists) {
    for (const raw of new Set(list)) {
      const name = raw.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const item = counts.get(key) ?? { name, count: 0 };
      if (item.name === key && name !== key) item.name = name;
      item.count += 1;
      counts.set(key, item);
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/**
 * 기간 문자열 → 정렬 키 { end, start } (YYYYMM). '진행 중'이면 end 가 가장 크다. 날짜가 없으면 null
 * @param {string | undefined} period
 */
const periodKey = (period) => {
  const dates = [...(period ?? '').matchAll(/(\d{4})\.(\d{1,2})/g)].map((m) => Number(m[1]) * 100 + Number(m[2]));
  if (!dates.length) return null;
  const ongoing = /진행|현재|now|present/i.test(period ?? '');
  return { start: dates[0], end: ongoing ? 999999 : dates[dates.length - 1] };
};

/** @param {Entry} entry @returns {Highlight[]} */
const highlightOf = (entry) => (entry.highlight ? [{ text: entry.highlight, entry }] : []);

/**
 * @param {Entry[]} entries 최신순
 * @param {string[]} [extraSkills] 프로필에 직접 적은 기술 (skills 집계에만 더한다 — 공고 적합도용)
 * @param {Record<string, ProjectDoc>} [docs] 프로젝트 이름 → 프로젝트 포폴
 */
export function buildPortfolio(entries, extraSkills = [], docs = {}) {
  /** @type {Map<string, Entry[]>} */
  const groups = new Map();
  for (const entry of entries) {
    if (entry.project) groups.set(entry.project, [...(groups.get(entry.project) ?? []), entry]);
  }

  /** @type {Project[]} */
  const projects = [...groups].map(([name, list]) => {
    const sorted = [...list].sort((a, b) => a.date.valueOf() - b.date.valueOf());
    const doc = docs[name];
    // 포폴이 있으면 기술 태그는 포폴에 담긴(링크된) 노트의 것만
    const shown = doc ? sorted.filter((e) => doc.linked.includes(e.id)) : sorted;
    return {
      name,
      entries: sorted,
      from: sorted[0].date,
      to: sorted[sorted.length - 1].date,
      // 프로젝트 소개 항목은 그 값을 적은 가장 오래된 노트(프로젝트 노트)에서 가져온다
      summary: doc?.summary ?? sorted.find((e) => e.summary)?.summary,
      period: sorted.find((e) => e.period)?.period,
      team: sorted.find((e) => e.team)?.team,
      role: sorted.find((e) => e.role)?.role,
      // 링크는 모든 노트의 것을 합친다 (같은 이름이면 나중 노트가 덮어씀)
      links: Object.assign({}, ...sorted.map((e) => e.links)),
      skills: tally(shown.map((e) => e.skills)).map((t) => t.name),
      highlights: sorted.flatMap(highlightOf),
      doc,
    };
  });
  // 최근에 한 프로젝트가 위로: 진행 중 → 끝난 시점 최신순 → 시작 시점 최신순.
  // period 가 없으면 일기 날짜로, period 에 날짜가 없으면('교내 동아리' 등) 맨 뒤
  const ym = (/** @type {Date} */ d) => d.getFullYear() * 100 + d.getMonth() + 1;
  const keyOf = (/** @type {Project} */ p) => (p.period ? (periodKey(p.period) ?? { start: -1, end: -1 }) : { start: ym(p.from), end: ym(p.to) });
  projects.sort((a, b) => keyOf(b).end - keyOf(a).end || keyOf(b).start - keyOf(a).start || b.to.valueOf() - a.to.valueOf());

  return {
    count: entries.length,
    skills: tally([...entries.map((e) => e.skills), extraSkills]),
    // 포트폴리오에 보이는 기술 스택: 프로젝트 기술 태그만 모은다
    projectSkills: tally(projects.map((p) => p.skills)),
    topics: tally(entries.map((e) => e.tags)),
    projects,
    highlights: entries.flatMap(highlightOf),
  };
}

/**
 * 기술 스택을 분야별로 묶는다. 실제로 나온(tallied) 기술만 보여 주고, 프로필에 적은 분야 순서·기술 순서를 따른다.
 * 어느 분야에도 없는 기술은 '기타'로 (많이 쓴 순).
 * @param {{ name: string, skills: string[] }[]} groups
 * @param {Tally[]} tallied buildPortfolio().projectSkills
 * @returns {{ name: string, skills: string[] }[]}
 */
export function groupSkills(groups, tallied) {
  const used = new Set(tallied.map((t) => t.name.toLowerCase()));
  const grouped = new Set(groups.flatMap((g) => g.skills.map((s) => s.toLowerCase())));
  const rest = tallied.map((t) => t.name).filter((name) => !grouped.has(name.toLowerCase()));
  return [...groups.map((g) => ({ ...g, skills: g.skills.filter((s) => used.has(s.toLowerCase())) })), { name: '기타', skills: rest }].filter(
    (g) => g.skills.length > 0,
  );
}
