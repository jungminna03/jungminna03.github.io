// 블로그 — 기술 일기 · 기술 독서 · 엣코더 글을 한 목록으로 모으고 태그로 나눈다

export const ALL = '전체';
export const DIARY = '기술 일기';
export const READING = '기술 독서';
export const ATCODER = '엣코더';
/** 글 종류. 글마다 하나씩 붙고, 글이 없어도 버튼이 있다 */
const KINDS = [DIARY, READING, ATCODER];

/**
 * @template {{ id: string, data: { title: string, date: Date, tags: string[], project?: string } }} D
 * @template {{ date: string, pick?: { titleKo: string, url: string }, review?: { title: string, url: string } }} R
 * @param {D[]} diary src/content/diary — tags 에 '엣코더' 가 있으면 엣코더 글, 없으면 기술 일기
 * @param {R[]} reading 읽은 글 (추천 기록 + 감상문)
 * @returns {{ posts: { title: string, date: string, tags: string[], diary?: D, reading?: R }[], tags: { name: string, count: number, project: boolean }[] }}
 */
export function buildBoard(diary, reading) {
  const posts = [
    ...diary.map((entry) => {
      const { title, date, tags, project } = entry.data;
      const kind = tags.includes(ATCODER) ? ATCODER : DIARY;
      return { title, date: date.toISOString().slice(0, 10), tags: [...new Set([kind, ...tags, ...(project ? [project] : [])])], diary: entry };
    }),
    ...reading.map((entry) => ({ title: entry.pick?.titleKo ?? entry.review?.title ?? '', date: entry.date, tags: [READING], reading: entry })),
  ].sort((a, b) => b.date.localeCompare(a.date) || (b.diary?.id ?? '').localeCompare(a.diary?.id ?? ''));

  const count = (name) => posts.filter((post) => post.tags.includes(name)).length;
  const written = new Set(diary.flatMap((entry) => entry.data.tags));
  const projects = new Set(diary.flatMap((entry) => entry.data.project ?? []));
  const rest = [...new Set([...written, ...projects])]
    .filter((name) => !KINDS.includes(name))
    .map((name) => ({ name, count: count(name), project: projects.has(name) }))
    .filter((tag) => written.has(tag.name) || tag.count > 1)
    .sort((a, b) => b.count - a.count);
  return {
    posts,
    tags: [{ name: ALL, count: posts.length, project: false }, ...KINDS.map((name) => ({ name, count: count(name), project: false })), ...rest],
  };
}

/**
 * GitHub 에서 글을 새로 쓰는 화면. 고른 태그가 채워져 있어서 제목과 본문만 쓰면 된다
 * @param {string} repo
 * @param {{ name: string, project?: boolean }} tag
 * @param {Date} [now]
 */
export function newPostUrl(repo, tag, now = new Date()) {
  const [date, time] = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', dateStyle: 'short', timeStyle: 'short' }).format(now).split(' ');
  const reading = tag.name === READING;
  const lines = ['title: ""', reading && 'url: ""', `date: ${date}`];
  if (tag.project) lines.push(`project: ${JSON.stringify(tag.name)}`);
  else if (![ALL, DIARY, READING].includes(tag.name)) lines.push(`tags: [${JSON.stringify(tag.name)}]`);
  const query = new URLSearchParams({
    filename: `${date}-${time.replace(':', '')}.md`, // 하루에 여러 편을 써도 겹치지 않게
    value: `---\n${lines.filter(Boolean).join('\n')}\n---\n\n`,
  });
  return `${repo}/new/main/src/content/${reading ? 'reading' : 'diary'}?${String(query).replaceAll('+', '%20')}`;
}
